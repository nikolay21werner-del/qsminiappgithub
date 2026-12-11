"use strict";

// Public capability catalogue and integration registry for QUANT NEXUS.
// This file contains metadata only. It never stores credentials or executes tools.
// A module becomes "available" only after a real provider adapter is implemented,
// configured in Preview, and covered by tests.

const TOOLS = [
  { id: "nexus-chat", name: "NEXUS Chat", category: "assistant", status: "available", description: "Core conversational assistant, reasoning and help.", provider: "configured-ai-provider", requiresKey: true },
  { id: "nexus-writer", name: "AI Writer", category: "content", status: "available", description: "Draft posts, scripts, emails, descriptions and plans.", provider: "configured-ai-provider", requiresKey: true },
  { id: "nexus-translator", name: "AI Translator", category: "language", status: "available", description: "Translate and adapt text while preserving tone.", provider: "configured-ai-provider", requiresKey: true },
  { id: "research", name: "Research & Web", category: "research", status: "planned", description: "Source-backed web research, summaries and comparisons.", provider: "search-provider", requiresKey: true },
  { id: "image-studio", name: "Image Studio", category: "creative", status: "planned", description: "Generate, edit and transform images.", provider: "image-provider", requiresKey: true },
  { id: "video-studio", name: "Video Studio", category: "creative", status: "planned", description: "Create short videos, scenes and social clips.", provider: "video-provider", requiresKey: true },
  { id: "voice-input", name: "Voice Input", category: "voice", status: "preview", description: "Dictation through the device keyboard; browser speech recognition depends on WebView permissions.", provider: "device-browser", requiresKey: false },
  { id: "voice-output", name: "Voice Output", category: "voice", status: "preview", description: "Read assistant responses aloud using device speech synthesis.", provider: "device-browser", requiresKey: false },
  { id: "audio-studio", name: "Audio Studio", category: "voice", status: "planned", description: "Speech generation, transcription and audio processing.", provider: "audio-provider", requiresKey: true },
  { id: "code-assistant", name: "Code Assistant", category: "development", status: "available", description: "Text-based help with code, debugging and implementation plans. No repository access.", provider: "configured-ai-provider", requiresKey: true },
  { id: "document-reader", name: "Document Intelligence", category: "productivity", status: "planned", description: "Extract, summarize and analyze user-provided documents.", provider: "document-runtime", requiresKey: false },
  { id: "memory", name: "Persistent Memory", category: "productivity", status: "planned", description: "Private, user-controlled memory synchronized across sessions and devices.", provider: "database", requiresKey: false },
  { id: "agent-runner", name: "AI Agents", category: "agents", status: "planned", description: "Run resumable multi-step tasks with progress, permissions and approvals.", provider: "durable-worker", requiresKey: true },
  { id: "automation", name: "Workflow Automation", category: "automation", status: "planned", description: "Scheduled and event-driven workflows with audit history.", provider: "workflow-engine", requiresKey: false },
  { id: "integrations", name: "External Integrations", category: "connectors", status: "planned", description: "Connect approved apps and services through scoped permissions.", provider: "connector-adapters", requiresKey: false }
];

const STATUS = new Set(["available", "preview", "planned", "disabled"]);

function listTools() {
  return TOOLS.map((tool) => ({ ...tool }));
}

function getTool(id) {
  return TOOLS.find((tool) => tool.id === id) || null;
}

function isToolAvailable(id) {
  const tool = getTool(id);
  return Boolean(tool && tool.status === "available");
}

module.exports = { listTools, getTool, isToolAvailable, STATUS };
