"use strict";
const { telegramUser, send } = require("../../lib/nexus/media-common");
const MODELS = Object.freeze({
  klein: "@cf/black-forest-labs/flux-2-klein-4b",
  schnell: "@cf/black-forest-labs/flux-1-schnell"
});
const MAX_RESPONSE = 8 * 1024 * 1024;

function create({env=process.env, transport=globalThis.fetch, now=Date.now}={}) {
  let day = "", busy = false;
  const attempts = new Set();
  const PUBLIC_DAILY_CAP = 5;
  return async function handler(req, res) {
    const {MONTEIR_CF_IMAGE_FREE:flag, MONTEIR_CF_ACCOUNT_ID:account,
      MONTEIR_CF_IMAGE_TOKEN:token, MONTEIR_CF_IMAGE_OWNER:photoOwner, MONTEIR_CF_IMAGE_PUBLIC:publicFlag, MONTEIR_BOT_TOKEN:bot} = env;
    const owner = photoOwner || env.MONTEIR_AURORA_OWNER_ID;
    const isPublic = publicFlag === "true";
    const configured = flag === "true" && /^[a-f0-9]{32}$/i.test(account || "") &&
      /^[A-Za-z0-9_-]{20,128}$/.test(token || "") && (isPublic || /^[1-9]\d{0,15}$/.test(owner || "")) &&
      /^\d{5,20}:[A-Za-z0-9_-]{20,100}$/.test(bot || "");
    if (req.method === "GET") return send(res, 200, configured && isPublic ? {enabled:true, mode:"public", dailyCap:PUBLIC_DAILY_CAP} : {enabled:configured});
    if (req.method !== "POST") return send(res, 405, { error: "method_not_allowed" });
    if (!configured) return send(res, 503, { error: "image_not_enabled" });
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || ""))
      return send(res, 415, { error: "json_required" });
    let body;
    try {
      if (Number(req.headers["content-length"]) > 16000) return send(res, 413, { error: "payload_too_large" });
      let size = 0;
      const parts = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 16000) return send(res, 413, { error: "payload_too_large" });
        parts.push(chunk);
      }
      body = JSON.parse(Buffer.concat(parts).toString("utf8"));
    } catch { return send(res, 400, { error: "invalid_json" }); }
    const time = now();
    const id = telegramUser(body?.initData, bot, time);
    if (!id) return send(res, 401, { error: "telegram_required" });
    if (!isPublic && id !== owner) return send(res, 403, { error: "owner_only" });
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || Array.from(prompt).length > 600) return send(res, 400, {error:"invalid_prompt"});
    const model = body.model ?? (isPublic ? "schnell" : "klein");
    if (typeof model !== "string" || !Object.hasOwn(MODELS, model) || (isPublic && model !== "schnell"))
      return send(res, 400, {error:"invalid_model"});
    if (busy) return send(res, 429, {error:"request_in_progress"});
    const today = new Date(time).toISOString().slice(0, 10);
    if (day !== today) { day = today; attempts.clear(); }
    if (attempts.has(id)) return send(res, 429, {error:isPublic ? "user_daily_limit" : "pilot_limit"});
    if (attempts.size >= (isPublic ? PUBLIC_DAILY_CAP : 1)) return send(res, 429, {error:"daily_capacity"});
    // Reserve before the outbound call, including on errors or timeouts.
    attempts.add(id);
    busy = true;
    try {
      const headers = {Authorization:"Bearer " + token, Accept:"application/json"};
      let payload;
      if (model === "schnell") {
        headers["Content-Type"] = "application/json";
        payload = JSON.stringify({prompt, steps:4});
      } else {
        payload = new FormData();
        payload.set("prompt", prompt);
        payload.set("width", "1024");
        payload.set("height", "1024");
      }
      const response = await transport("https://api.cloudflare.com/client/v4/accounts/" + account + "/ai/run/" + MODELS[model], {
        method:"POST", headers, body:payload, redirect:"error", signal:AbortSignal.timeout(25000)
      });
      if (!response.ok) {
        await response.body?.cancel().catch(() => {});
        return send(res, response.status === 429 ? 429 : 502, {error:"cloudflare_rejected"});
      }
      const reader = response.body.getReader(), chunks = [];
      let size = 0;
      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_RESPONSE) { await reader.cancel(); return send(res, 502, {error:"image_too_large"}); }
        chunks.push(value);
      }
      const json = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      const image = json?.result?.image;
      if (json?.success !== true || typeof image !== "string" || image.length % 4 !== 0 ||
          !/^[A-Za-z0-9+/]+={0,2}$/.test(image)) return send(res, 502, {error:"invalid_image"});
      const bytes = Buffer.from(image,"base64"), header = bytes.subarray(0,8).toString("hex");
      const mimeType = header === "89504e470d0a1a0a" ? "image/png" :
        header.startsWith("ffd8ff") ? "image/jpeg" :
        bytes.toString("ascii",0,4)==="RIFF" && bytes.toString("ascii",8,12)==="WEBP" ? "image/webp" : null;
      if (!mimeType) return send(res, 502, {error:"invalid_image"});
      return send(res, 200, {mimeType, image});
    } catch { return send(res, 502, {error:"cloudflare_unavailable"}); }
    finally { busy = false; }
  };
}
module.exports = create();
module.exports.create = create;
