"use strict";
// Public BingX perpetual market data only; no keys, orders or fabricated prices.
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  function send(status, body) { return res.status(status).json(body); }
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return send(405, { error: "method_not_allowed" });
  }
  const q = req.query || {};
  const symbol = q.symbol === undefined ? "ETH-USDT" : q.symbol;
  if (typeof symbol !== "string" || !/^[A-Z0-9]{1,24}-USDT$/.test(symbol))
    return send(400, { error: "invalid_symbol" });
  const kind = q.kind === undefined ? "ticker" : q.kind;
  const params = new URLSearchParams({ symbol });
  let path;
  if (kind === "ticker") {
    path = "/openApi/swap/v2/quote/ticker";
  } else if (kind === "klines") {
    path = "/openApi/swap/v3/quote/klines";
    const interval = q.interval === undefined ? "15m" : q.interval;
    if (!["1m","5m","15m","30m","1h","4h","1d"].includes(interval))
      return send(400, { error: "invalid_interval" });
    const limit = q.limit === undefined ? "100" : q.limit;
    if (typeof limit !== "string" || !/^\d{1,3}$/.test(limit) || Number(limit)<1 || Number(limit)>200)
      return send(400, { error: "invalid_limit" });
    params.set("interval", interval); params.set("limit", limit);
  } else return send(400, { error: "invalid_kind" });
  try {
    const response = await fetch("https://open-api.bingx.com" + path + "?" + params.toString(), {
      headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000), cache: "no-store"
    });
    if (!response.ok) return send(502, { error: "bingx_http_error", upstreamStatus: response.status });
    const body = await response.json();
    if (body.code !== 0 || !body.data) return send(502, { error: "bingx_api_error", upstreamCode: body.code });
    const receivedAt = new Date().toISOString();
    if (kind === "ticker") {
      const ticker = Array.isArray(body.data) ? body.data.find(t => t.symbol === symbol) : body.data;
      if (!ticker || ticker.symbol !== symbol || !Number.isFinite(Number(ticker.lastPrice)) || Number(ticker.lastPrice) <= 0)
        return send(502, { error: "bingx_invalid_ticker" });
      return send(200, { source: "BingX", market: "USDT perpetual", symbol, receivedAt, ticker });
    }
    if (!Array.isArray(body.data) || body.data.length === 0)
      return send(502, { error: "bingx_invalid_klines" });
    return send(200, { source: "BingX", market: "USDT perpetual", symbol, receivedAt, interval: params.get("interval"), candles: body.data });
  } catch (_) { return send(502, { error: "bingx_unavailable", source: "BingX" }); }
};
