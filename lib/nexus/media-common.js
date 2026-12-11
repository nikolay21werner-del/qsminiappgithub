"use strict";
const { createHmac, timingSafeEqual } = require("node:crypto");
const QUEUE = "https://queue.fal.run";
const MINUTE=60_000;
const USER_ID=/^[1-9]\d{0,15}$/;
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

module.exports={config,hmac,telegramUser,reserve,send,askFal};
