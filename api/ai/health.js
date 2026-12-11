"use strict";

const { getNexusConfig } = require("../../lib/nexus/provider");

module.exports = function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.statusCode = 405;
    return res.end(JSON.stringify({ error: "method_not_allowed" }));
  }

  const { botToken, ready: providerReady } = getNexusConfig();
  const checks = { telegramAuthentication: Boolean(botToken), aiProvider: providerReady };
  const ready = Object.values(checks).every(Boolean);
  res.statusCode = ready ? 200 : 503;
  return res.end(JSON.stringify({
    product: "QUANT NEXUS",
    platform: "QUANTSIGNAL AI",
    status: ready ? "ready" : "configuration_required",
    checks,
    capabilities: {
      chat: ready,
      agentPlanning: ready,
      externalToolExecution: false,
      persistentMemory: false,
      durableBackgroundAgents: false
    }
  }));
};
