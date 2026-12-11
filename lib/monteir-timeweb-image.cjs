"use strict";

const ENDPOINT = "https://api.timeweb.ai/v1/images/generations";
const MODEL = "black_forest_labs/flux-2-max";
const MAX_RESPONSE_BYTES = 16 * 1024 * 1024;

class ImageGatewayError extends Error {
  constructor(code, status) {
    super(code);
    this.name = "ImageGatewayError";
    this.status = status;
  }
}

// No implicit network transport and no process.env reads. Not wired to a public
// generation route. Activation needs an explicit bounded paid pilot.
function createImageClient({ transport } = {}) {
  if (typeof transport !== "function") throw new TypeError("Image transport is required");
  return async function generateImage({ key, prompt } = {}) {
    if (typeof key !== "string" || !/^[A-Za-z0-9._~+\/=-]{16,512}$/.test(key))
      throw new ImageGatewayError("invalid_key");
    if (typeof prompt !== "string" || !prompt.trim() || Array.from(prompt.trim()).length > 600)
      throw new ImageGatewayError("invalid_prompt");

    let response;
    try {
      response = await transport(ENDPOINT, {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json", Accept: "application/json" },
        // Only fields present in Timeweb's FLUX.2 [max] example.
        body: JSON.stringify({ model: MODEL, prompt: prompt.trim() }),
        redirect: "error",
        signal: AbortSignal.timeout(25000)
      });
    } catch { throw new ImageGatewayError("timeweb_image_unavailable"); }

    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      throw new ImageGatewayError("timeweb_image_rejected", response.status);
    }
    const result = await readResult(response);
    if (!Array.isArray(result?.data) || result.data.length !== 1)
      throw new ImageGatewayError("invalid_image_reply");

    const entry = result.data[0];
    if (typeof entry?.url === "string" && entry.url.length <= 4096) {
      try {
        const url = new URL(entry.url);
        if (url.protocol === "https:" && !url.username && !url.password && !url.port && !url.hash)
          // Metadata only; do not fetch or expose in the Mini App until the host is verified.
          return { type: "provider-url", url: url.href };
      } catch {}
    }
    const b64 = entry?.b64_json;
    if (typeof b64 === "string" && b64.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(b64)) {
      const bytes = Buffer.from(b64, "base64");
      const mimeType = bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) ? "image/png"
        : bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex")) ? "image/jpeg"
        : bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" ? "image/webp"
        : null;
      if (mimeType) return { type: "image-bytes", mimeType, bytes };
    }
    throw new ImageGatewayError("invalid_image_reply");
  };
}

async function readResult(response) {
  const reader = response.body?.getReader();
  if (!reader) throw new ImageGatewayError("invalid_image_reply");
  try {
    let count = 0;
    const chunks = [];
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      count += value.byteLength;
      if (count > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new ImageGatewayError("image_reply_too_large");
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch (error) {
    if (error instanceof ImageGatewayError) throw error;
    throw new ImageGatewayError("invalid_image_reply");
  } finally { reader.releaseLock(); }
}

module.exports = { createImageClient, ENDPOINT, MODEL };
