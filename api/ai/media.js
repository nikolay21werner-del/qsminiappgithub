"use strict";

const { timingSafeEqual } = require("node:crypto");
const referrals=require("../../lib/nexus/referrals");
const starsTest=require("../../lib/nexus/stars-test");
const {config,hmac,telegramUser,reserve,send,askFal}=require("../../lib/nexus/media-common");

const JOB_LIFETIME = 3_600_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MODELS = Object.freeze({
  image: Object.freeze({ endpoint: "/fal-ai/flux/schnell", app: "/fal-ai/flux" }),
  music: Object.freeze({ endpoint: "/fal-ai/minimax-music/v2.6", app: "/fal-ai/minimax-music" })
});
const submitQuota = new Map(), checkQuota = new Map();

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

module.exports = async function handler(req, res) {
  if(starsTest.scope(req,"stars-test"))return starsTest.invoice(req,res);
  if(referrals.verifyScope(req))return referrals.handle(req,res);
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
