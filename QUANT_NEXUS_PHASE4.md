# QUANT NEXUS — Phase 4: request security and readiness

## Implemented on `ai-hub-v1`

- Removed browser-supplied `systemExtra` from the trusted system-prompt path. Assistant and agent-planning instructions now live on the server.
- Kept the accepted conversation roles restricted to `user` and `assistant`; client history is capped and each message is length-limited.
- Added a hard 6,000-character prompt limit and capped history at eight messages.
- Kept Telegram Mini App HMAC verification, 24-hour initData freshness validation, and per-instance request throttling.
- Added `GET /api/ai/health`, which reports only boolean configuration checks and explicitly distinguishes planning from real tool execution.
- Corrected the AI Tool Universe category filters so they match the server-owned catalogue categories.

## Current capability truth

| Capability | State |
|---|---|
| AI chat through configured model provider | Implemented, requires Preview Telegram auth + provider env |
| Assistant / agent planning modes | Implemented; planning only |
| Local voice input/output | Browser/device preview |
| Tool catalogue | Implemented, metadata only |
| External actions / tool execution | Not implemented |
| Cross-device persistent memory | Not implemented |
| Durable background agents / scheduler | Not implemented |
| Shared durable rate limits | Not implemented; current guard is per serverless instance |

## Preview readiness

Open `/api/ai/health` on the Preview deployment. It never returns tokens or secret values. Chat will remain unavailable until the Preview environment has its own test `TELEGRAM_BOT_TOKEN`, plus `AI_API_KEY`, `AI_BASE_URL` and `AI_MODEL`.

Do not copy the Production bot token into Preview. Use a dedicated test bot and configure its token directly in Vercel Environment Variables.

## Next engineering stage

1. Add automated tests for Telegram initData verification, input validation, mode handling and rate limits.
2. Add durable storage and user-scoped consent controls for memory.
3. Add a typed server-side tool registry with JSON schemas, read/write classification, per-tool permission checks, approval gates, audit events and idempotency.
4. Add a durable worker/queue for long-running tasks. Do not run browser automation or long agent jobs inside a short Vercel request.
5. Connect one real provider-backed tool at a time and only mark it available after end-to-end tests.
