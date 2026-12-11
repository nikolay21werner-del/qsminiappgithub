# QUANT NEXUS — AI Tool Catalogue

QUANT NEXUS is the central assistant inside QUANTSIGNAL AI. The goal is to provide one interface for AI chat, creative tools, voice, research, coding, documents, agents and automations.

This catalogue is intentionally honest about implementation status. A tool marked Planned is not yet connected and must not be presented as working. The public catalogue endpoint is `GET /api/ai/tools`.

## Current capabilities

| Module | Status | Notes |
|---|---|---|
| NEXUS Chat | Available | Uses the existing configured OpenAI-compatible chat-completions provider. |
| AI Writer | Available | Writer skill runs through the same chat provider. |
| AI Translator | Available | Translator skill runs through the same chat provider. |
| Voice Input | Preview | Uses browser speech recognition where supported. |
| Voice Output | Preview | Uses device speech synthesis where supported. |
| Agent Planning | Preview | Produces plans only; it does not execute external actions. |
| Local Memory Note | Preview | Stored on the current device only; not synchronized. |

## Planned modules

1. Research & Web — search adapter, source capture, citations and freshness checks.
2. Image Studio — image generation and editing provider adapters.
3. Video Studio — text/image-to-video and clip workflows.
4. Audio Studio — transcription, speech generation and audio processing.
5. Code Assistant — code generation, review, debugging and repository workflows.
6. Document Intelligence — secure upload, extraction, summarization and analysis.
7. Persistent Memory — user-controlled profile and conversation memory in a database.
8. AI Agents — durable task execution, checkpoints, retries and approval gates.
9. Workflow Automation — scheduled and event-driven jobs.
10. External Integrations — scoped connectors with per-user authorization.

## Provider strategy

Do not hard-wire the whole product to one vendor. Each provider should implement a small adapter behind a stable internal interface. The platform should support:
- one default chat provider already configured through Preview environment variables;
- optional alternative model providers behind server-side adapters;
- separate image, video, audio and search providers;
- graceful fallback when a provider is unavailable;
- per-feature cost limits and provider health checks.

Credentials belong only in Vercel environment variables or a dedicated secret manager. Never commit API keys, bot tokens or user credentials to GitHub or browser code.

## Security and autonomy rules

- All tool execution must happen server-side.
- Every tool has a typed input schema and output schema.
- User identity must be verified before private data or actions are available.
- Read-only actions can be enabled separately from write actions.
- Sending messages, publishing content, spending money, deleting data or changing accounts requires explicit confirmation.
- Keep an audit record of tool name, user, time, outcome and approval reference; do not log secrets or full sensitive payloads.
- Agent tasks need durable storage, checkpoints, timeouts, retry limits and a kill switch.
- Never claim an external action succeeded unless the provider confirms success.

## Important status definition

- **Available** — implemented and connected end-to-end.
- **Preview** — partially implemented, limited to supported devices or preview environments.
- **Planned** — catalogue entry only; not yet connected.
- **Disabled** — intentionally unavailable.

The catalogue is not a claim that every AI service on the internet is already integrated. Each provider integration requires a supported API, credentials, cost review, terms review and testing.
