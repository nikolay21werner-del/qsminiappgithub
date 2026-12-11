"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { pipeline } = require("node:stream/promises");

const root = __dirname;
const env = process.env;
const routes = new Map([
  ["/api/ai/chat", require("./api/ai/chat")],
  ["/api/ai/health", require("./api/ai/health")],
  ["/api/ai/media", require("./api/ai/media")],
  ["/api/ai/nexus", require("./api/ai/nexus")],
  ["/api/ai/reels", require("./api/ai/reels")],
  ["/api/ai/tools", require("./api/ai/tools")],
  ["/api/bingx/market", require("./api/bingx/market")],
]);
const bybit = require("./api/bybit/[endpoint]");
const webhook = require("./api/telegram/bot-webhook");
const publicRootFiles = new Set([
  "index.html", "quant-nexus-preview.html", "styles.css", "override.css",
  "premium-theme.css", "nexus-singularity.css", "nexus-terminal.css",
  "api.js", "app.js", "i18n.js", "nexus-app.js", "nexus-film-home.js",
  "nexus-lab.js", "nexus-reels.js", "nexus-studio.js", "nexus-terminal.js",
  "nexus-trends.js", "nexus-winter.css",
]);
const types = {
  ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8",
  ".js":"text/javascript; charset=utf-8", ".png":"image/png",
  ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".webp":"image/webp",
  ".avif":"image/avif", ".svg":"image/svg+xml", ".gif":"image/gif",
  ".ico":"image/x-icon", ".mp4":"video/mp4", ".mp3":"audio/mpeg",
  ".webm":"video/webm", ".wav":"audio/wav", ".woff2":"font/woff2",
};
const appSecurity = require("./vercel.json").headers[0].headers.find(({key}) => key === "Content-Security-Policy").value;

function json(res, status, value) {
  res.writeHead(status, {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});
  res.end(JSON.stringify(value));
}

const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "geolocation=(), microphone=(self), camera=()");
  res.setHeader("Content-Security-Policy", appSecurity);
  try {
    const rawPath = (req.url || "/").split("?")[0];
    const decoded = decodeURIComponent(rawPath);
    if (!decoded.startsWith("/") || decoded.startsWith("//") || /[\\\u0000-\u001F]/.test(decoded) ||
        decoded.split("/").some(part => part === "." || part === "..")) {
      return json(res, 400, {error:"invalid_path"});
    }
    const url = new URL(req.url, "http://localhost");
    req.query = Object.fromEntries(url.searchParams);
    if (decoded === "/healthz") {
      if (req.method !== "GET") return json(res, 405, {error:"method_not_allowed"});
      return json(res, 200, {ok:true, host:"timeweb"});
    }
    if (decoded === "/api/telegram/bot-webhook") {
      const expected = env.QSI_BOT_WEBHOOK_SECRET;
      if (env.TIMEWEB_TELEGRAM_WEBHOOK_ENABLED !== "1" || !expected || !env.NEXUS_PUBLIC_URL) {
        return json(res, 503, {error:"webhook_disabled"});
      }
      const got = Buffer.from(String(req.headers["x-telegram-bot-api-secret-token"] || ""));
      const want = Buffer.from(expected);
      if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) {
        return json(res, 401, {error:"unauthorized"});
      }
      return await webhook(req, res);
    }
    if (routes.has(decoded)) return await routes.get(decoded)(req, res);
    const match = /^\/api\/bybit\/([a-z0-9-]+)$/.exec(decoded);
    if (match) {
      req.query.endpoint = match[1];
      return await bybit(req, res);
    }
    const rel = decoded === "/" ? "index.html" : decoded.slice(1);
    const asset = /^assets\/(?:[\w.-]+\/)*[\w.-]+$/.test(rel) &&
      !rel.split("/").some(s => s.startsWith("."));
    const type = types[path.extname(rel).toLowerCase()];
    if (!type || !(publicRootFiles.has(rel) || asset)) return json(res, 404, {error:"not_found"});
    if (!["GET", "HEAD"].includes(req.method)) return json(res, 405, {error:"method_not_allowed"});
    const file = path.join(root, rel);
    const stat = await fs.promises.stat(file).catch(() => null);
    if (!stat?.isFile()) return json(res, 404, {error:"not_found"});
    res.writeHead(200, {
      "Content-Type":type,
      "Content-Length":stat.size,
      "Cache-Control":asset ? "public, max-age=3600" : "no-cache",
    });
    if (req.method === "HEAD") return res.end();
    await pipeline(fs.createReadStream(file), res);
  } catch (error) {
    if (!res.headersSent) json(res, error instanceof URIError ? 400 : 500, {error:error instanceof URIError ? "invalid_path" : "internal"});
    else if (!res.writableEnded) res.destroy();
  }
});
server.requestTimeout = 30_000;
server.headersTimeout = 10_000;
server.listen(Number(env.PORT || 3000), "0.0.0.0", () => console.log("QUANT NEXUS server ready"));
