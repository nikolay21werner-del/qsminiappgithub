"use strict";

const { createHmac, timingSafeEqual } = require("node:crypto");

const QUEUE = "https://queue.fal.run";
const JOB_LIFETIME = 3_600_000;
const MINUTE = 60_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const USER_ID = /^[1-9]\d{0,15}$/;
const MODELS = Object.freeze({
  image: Object.freeze({ endpoint: "/fal-ai/flux/schnell", app: "/fal-ai/flux" }),
  music: Object.freeze({ endpoint: "/fal-ai/minimax-music/v2.6", app: "/fal-ai/minimax-music" })
});
const submitQuota = new Map(), checkQuota = new Map();

function config() {
  const members = new Set(String(process.env.NEXUS_MEDIA_TELEGRAM_IDS || "")
    .split(",").map(x => x.trim()).filter(x => USER_ID.test(x)).slice(0, 100));
  const key = String(process.env.FAL_KEY || "").trim();
  const telegram = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN || "";
  const enabled = process.env.NEXUS_MEDIA_ENABLED === "true" && members.size > 0 && Boolean(key && telegram);
  return { enabled, members, key, telegram };
}

function hmac(key, text) {
  return createHmac("sha256", key).update(text).digest();
}

function telegramUser(initData, botToken, now = Date.now()) {
  if (typeof initData !== "string" || initData.length === 0 || initData.length > 10_000) return null;
  const fields = [...new URLSearchParams(initData)];
  if (fields.length < 3 || new Set(fields.map(([k]) => k)).size !== fields.length) return null;
  const params = new Map(fields);
  const hash = params.get("hash");
  const authRaw = params.get("auth_date");
  if (typeof hash !== "string" || !/^[0-9a-f]{64}$/i.test(hash) || !/^\d{1,12}$/.test(authRaw || "")) return null;
  const clock = Math.floor(now / 1000), authDate = Number(authRaw);
  if (!Number.isSafeInteger(authDate) || authDate < clock - 86400 || authDate > clock + 60) return null;
  const check = fields.filter(([k]) => k !== "hash").sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([k, v]) => k + "=" + v).join("\n");
  const signature = hmac(hmac("WebAppData", botToken), check);
  if (!timingSafeEqual(signature, Buffer.from(hash, "hex"))) return null;
  try {
    const id = JSON.parse(params.get("user")).id;
    return Number.isSafeInteger(id) && id > 0 ? String(id) : null;
  } catch { return null; }
}

function jobSignature(body, member, botToken) {
  const secret = hmac(botToken, "QUANT-NEXUS:media-job:v1");
  return hmac(secret, member + "\n" + body);
}
function signJob(kind, requestId, member, botToken, now) {
  const body = Buffer.from(JSON.stringify({ kind, requestId, expires: now + JOB_LIFETIME })).toString("base64url");
  return body + "." + jobSignature(body, member, botToken).toString("base64url");
}
function getJob(job, member, botToken, now) {
  if (typeof job !== "string" || !/^[a-zA-Z0-9_-]{1,250}\.[a-zA-Z0-9_-]{43}$/.test(job)) return null;
  const [body, token] = job.split(".");
  if (!timingSafeEqual(Buffer.from(token,"base64url"), jobSignature(body, member, botToken))) return null;
  try {
    const { kind, requestId, expires } = JSON.parse(Buffer.from(body, "base64url"));
    if (!Object.hasOwn(MODELS, kind) || typeof requestId !== "string" || !UUID.test(requestId) ||
        !Number.isSafeInteger(expires) || expires <= now || expires - now > JOB_LIFETIME) return null;
    return { kind, requestId };
  } catch { return null; }
}

function reserve(map, member, userLimit, globalLimit, now) {
  for (const [k,v] of map) if (now - v.start >= MINUTE) map.delete(k);
  const total = map.get("*") || { start: now, used: 0 };
  const perUser = map.get(member) || { start: now, used: 0 };
  if (total.used >= globalLimit || perUser.used >= userLimit) return false;
  total.used++; perUser.used++;
  map.set("*", total); map.set(member, perUser);
  return true;
}
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.end(JSON.stringify(body));
}

function mediaFile(kind, data) {
  if (kind === "image" && Array.isArray(data?.has_nsfw_concepts) && data.has_nsfw_concepts[0]) return null;
  const file = kind === "image" ? data?.images?.[0] : data?.audio;
  if (typeof file?.url !== "string" || file.url.length > 1500) return null;
  try {
    const u = new URL(file.url);
    if (u.protocol !== "https:" || u.username || u.password || u.port || u.hash ||
        !/^(?:[a-z0-9-]+\.)?fal\.media$/i.test(u.hostname) || !u.pathname.startsWith("/files/")) return null;
    const type = kind === "image" && /\.(jpeg|jpg)$/i.test(u.pathname) ? "image/jpeg"
      : kind === "image" && /\.png$/i.test(u.pathname) ? "image/png"
      : kind === "music" && /\.mp3$/i.test(u.pathname) ? "audio/mpeg" : null;
    if (!type || (file.content_type && ![type, "audio/mp3", "application/octet-stream"].includes(file.content_type))) return null;
    return { url: u.href, mimeType: type };
  } catch { return null; }
}

async function askFal(key, path, input) {
  const opts = { redirect: "error", signal: AbortSignal.timeout(6000),
    headers: { Authorization: "Key " + key, Accept: "application/json" } };
  if (input) {
    opts.method = "POST";
    opts.headers["Content-Type"] = "application/json";
    opts.headers["X-Fal-Store-IO"] = "0";
    opts.headers["X-Fal-No-Retry"] = "1";
    opts.headers["X-Fal-Request-Start-Timeout"] = "240";
    opts.headers["X-Fal-Object-Lifecycle-Preference"] = '{"expiration_duration_seconds":3600}';
    opts.body = JSON.stringify(input);
  }
  const response = await fetch(QUEUE + path, opts);
  if (!response.ok) return { status: response.status };
  return { status: response.status, data: await response.json() };
}

module.exports = async function handler(req, res) {
  const setup = config();
  if (req.method === "GET") return send(res, 200, { enabled: setup.enabled, kinds: { image: setup.enabled, music: setup.enabled } });
  if (req.method !== "POST") { res.setHeader("Allow","GET, POST"); return send(res, 405, { error: "method_not_allowed" }); }
  if (!setup.enabled) return send(res, 503, { error: "media_not_enabled" });
  if (!/^application\/json(?:\s*;|$)/i.test(String(req.headers?.["content-type"] || ""))) return send(res, 415, { error: "json_required" });
  if (Number(req.headers?.["content-length"]) > 24_000) return send(res, 413, { error: "payload_too_large" });
  let body = req.body;
  if (typeof body === "string") {
    if (body.length > 24_000) return send(res, 413, { error: "payload_too_large" });
    try { body = JSON.parse(body); } catch { return send(res, 400, { error: "invalid_json" }); }
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return send(res, 400, { error: "invalid_body" });
  const now = Date.now();
  const member = telegramUser(body.initData, setup.telegram, now);
  if (!member) return send(res, 401, { error: "telegram_required" });
  if (!setup.members.has(member)) return send(res, 403, { error: "media_access_denied" });
  const action = body.action;
  if (action !== "submit" && action !== "check") return send(res, 400, { error: "invalid_action" });

  try {
    if (action === "submit") {
      const kind = body.kind;
      if (typeof kind !== "string" || !Object.hasOwn(MODELS, kind)) return send(res, 400, { error: "invalid_kind" });
      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      const lyrics = typeof body.lyrics === "string" ? body.lyrics.trim() : "";
      const len = Array.from(prompt).length;
      if (len < (kind === "music" ? 10 : 1) || len > 2000 ||
          (kind === "music" && Array.from(lyrics).length > 3500)) return send(res, 400, { error: "invalid_prompt" });
      if (!reserve(submitQuota, member, 1, 8, now)) {
        res.setHeader("Retry-After","60"); return send(res, 429, { error: "media_rate_limited" });
      }
      const input = kind === "image"
        ? { prompt, image_size: "square_hd", num_images: 1, output_format: "jpeg", enable_safety_checker: true }
        : { prompt, ...(lyrics ? { lyrics } : {}), is_instrumental: !lyrics, lyrics_optimizer: false,
            enable_safety_checker: true, audio_setting: { format: "mp3" } };
      const { data } = await askFal(setup.key, MODELS[kind].endpoint, input);
      if (typeof data?.request_id !== "string" || !UUID.test(data.request_id)) return send(res, 502, { error: "media_provider_submit_failed" });
      return send(res, 202, {
        job: signJob(kind, data.request_id, member, setup.telegram, now),
        status: "queued", kind, pollAfterMs: 4000
      });
    }
    const job = getJob(body.job, member, setup.telegram, now);
    if (!job) return send(res, 400, { error: "media_job_invalid_or_expired" });
    if (!reserve(checkQuota, member, 22, 200, now)) {
      res.setHeader("Retry-After","60"); return send(res, 429, { error: "media_rate_limited" });
    }
    const path = MODELS[job.kind].app + "/requests/" + job.requestId;
    const info = await askFal(setup.key, path + "/status");
    if (info.status === 404) return send(res, 410, { error: "media_job_expired" });
    const kind = job.kind;
    if (info.data?.status === "IN_QUEUE") return send(res, 200, { status: "queued", kind, pollAfterMs: 4000 });
    if (info.data?.status === "IN_PROGRESS") return send(res, 200, { status: "running", kind, pollAfterMs: 4000 });
    if (info.data?.status !== "COMPLETED") return send(res, 502, { error: "media_provider_status_failed" });
    const result = await askFal(setup.key, path);
    if (result.status === 404) return send(res, 410, { error: "media_job_expired" });
    const file = mediaFile(kind, result.data);
    if (!file) return send(res, 502, { error: "media_result_unavailable" });
    return send(res, 200, { status: "complete", kind, ...file });
  } catch { return send(res, 502, { error: "media_provider_unavailable" }); }
};
