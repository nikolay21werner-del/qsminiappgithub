"use strict";

function getNexusConfig() {
  const env = process.env;
  const botToken = env.TELEGRAM_BOT_TOKEN || env.BOT_TOKEN || "";
  const alias = (env.AI_PROVIDER || "").toLowerCase();
  const mode = (env.AI_AUTH_MODE || (alias === "vercel-ai-gateway" ? "oidc" : "")).toLowerCase();
  const noKey = mode === "none" || /^(1|true|yes)$/i.test(env.AI_ALLOW_NO_KEY || "");
  const gateway = mode === "oidc";
  const apiKey = gateway ? (env.AI_GATEWAY_API_KEY || env.VERCEL_OIDC_TOKEN || "") : (env.AI_API_KEY || env.OPENAI_API_KEY || "");
  const base = (env.AI_BASE_URL || (gateway ? "https://ai-gateway.vercel.sh/v1" : "https://api.openai.com/v1")).replace(/\/+$/, "");
  const model = env.AI_MODEL || env.OPENAI_MODEL || (gateway ? "openai/gpt-4o-mini" : "gpt-4o-mini");
  const ready = Boolean((apiKey || (!gateway && noKey)) && /^https:\/\//i.test(base) && model);
  return { botToken, base, model, ready, apiKey: noKey && !gateway ? "" : apiKey };
}

module.exports = { getNexusConfig };
