# QUANT NEXUS — Preview foundation

This is an isolated Preview implementation on `ai-hub-v1`. It does not replace the current production entry point.

## Phase 1 delivered
- Standalone mobile-first QUANT NEXUS interface at `/quant-nexus-preview.html`.
- Companion chat and Agent Planning modes.
- Browser speech input where supported and device speech output.
- Optional local memory note support is represented in the interface; no server-side memory store is enabled.
- New serverless endpoint at `/api/ai/nexus`.
- Server-side Telegram Mini App `initData` HMAC validation, one-day freshness check, bounded input/history, no-store responses, and a temporary per-instance rate guard.
- Existing hub endpoint and production entry point are untouched.

## Preview environment requirement
The Preview environment needs `TELEGRAM_BOT_TOKEN` to validate Mini App initData. Do not copy the production bot token into Preview without explicit approval. A dedicated test bot token is preferable. Existing Preview AI provider variables `AI_API_KEY`, `AI_BASE_URL`, and `AI_MODEL` are used by the endpoint.

## Important limits
- Agent mode currently plans work; it does not execute external actions.
- Rate limiting is per serverless instance and is not durable/shared. Before public launch, move quotas and rate limits to a shared database/Redis/KV store.
- Local memory is opt-in and device-local only; clearing browser storage clears it.
- Speech recognition depends on browser support and permissions. Speech synthesis depends on device/browser support.
- No subscription, billing, persistent chat history, media generation, or external app integrations are enabled.

## Next phase
1. Add a dedicated Preview Telegram bot token (or obtain explicit approval to use the existing bot token in Preview).
2. Redeploy and test Telegram signature validation from the Mini App.
3. Add durable per-user quotas, usage ledger, and shared rate limiting.
4. Implement typed tool registry and approval gates before enabling real agents.
5. Connect voice services and media providers only after cost and access review.
