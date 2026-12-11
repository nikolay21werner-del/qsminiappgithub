"use strict";

const { listTools } = require("../../lib/nexus/tool-registry");

module.exports = function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.statusCode = 405;
    return res.end(JSON.stringify({ error: "method_not_allowed" }));
  }

  return res.end(JSON.stringify({
    product: "QUANT NEXUS",
    platform: "QUANTSIGNAL AI",
    version: 1,
    tools: listTools()
  }));
};
