"use strict";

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

  const checks = {
    telegramAuthentication: Boolean(process.env.TELEGRAM_BOT_TOKEN),
    aiProvider: Boolean(process.env.AI_API_KEY && process.env.AI_BASE_URL && process.env.AI_MODEL)
  };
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
