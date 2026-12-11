"use strict";
const { listTools } = require("../../lib/nexus/tool-registry");
const { getNexusConfig } = require("../../lib/nexus/provider");
module.exports = function handler(req, res) {
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  if(req.method!=="GET") {
    res.statusCode=405;
    res.setHeader("Allow","GET");
    return res.end(JSON.stringify({error:"method_not_allowed"}));
  }
  const { ready, botToken } = getNexusConfig();
  const catalogue = listTools().map(tool => (tool.provider==="configured-ai-provider" && tool.status==="available" && !(ready && botToken)) ? { ...tool, status:"disabled" } : tool);
  return res.end(JSON.stringify({product:"QUANT NEXUS",platform:"QUANTSIGNAL AI",version:1,tools:catalogue}));
};
