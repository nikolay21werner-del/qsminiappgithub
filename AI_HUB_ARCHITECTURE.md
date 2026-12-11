# QUANTSIGNAL AI HUB — V1 Architecture

## Product decision
International, general-purpose AI productivity hub. Preserve the existing brand and Telegram bot username. Remove crypto-market, trading, and signal positioning from the new product experience.

## V1 scope
- AI Assistant: general-purpose chat.
- AI Writer: posts, captions, product descriptions, emails, scripts.
- AI Translator: translation with tone/context controls.
- Profile: language, plan, usage indicator, support link placeholder.
- Creative Studio and Business AI: visible roadmap items only; do not imply they are operational in V1.

## Languages
- English default for international users.
- Russian available at launch.
- Locale hint may be read from Telegram WebApp user.language_code, but it is never used for authorization.

## Architecture
- Telegram Bot: entry point, /start, /help, launch Mini App, notifications.
- Telegram Mini App: mobile-first web frontend.
- Vercel serverless API: server-side AI proxy; provider secrets stay in environment variables.
- AI provider: OpenAI-compatible API configured by AI_API_KEY, AI_BASE_URL, AI_MODEL.
- V1 persistence: no personal chat history stored server-side; short conversation history remains in browser memory only.
- Later persistence: managed database for user profiles, quotas, subscription status, and usage ledger.
- Payments: add only after provider, target countries, merchant eligibility, tax/refund policy, and Telegram payment requirements are confirmed.

## Initial plans (hypotheses; not yet chargeable)
- FREE: small daily usage allowance.
- PRO: higher monthly allowance and access to all text tools.
- ULTRA: larger allowance and future media tools.
Prices and quotas must be validated against AI provider costs before enabling payment.

## Security and cost controls
- Never expose AI_API_KEY in frontend code.
- Enforce request body, message length, and conversation history limits in the API.
- Add per-user rate limits and durable usage accounting before public launch.
- Validate Telegram initData server-side before granting account-specific entitlements.
- Do not trust initDataUnsafe, client-side plan labels, or browser counters for billing.
- Return explicit configuration/provider errors; never fabricate AI responses.

## Rollout
1. Build isolated V1 preview on branch ai-hub-v1; do not modify production main.
2. Configure and verify the AI provider secret in Vercel Preview environment.
3. Test on iPhone inside Telegram and in a normal browser.
4. Replace legacy crypto copy in the bot welcome message only after preview approval.
5. Add authentication, persistent quotas, subscription billing, admin tools, and legal pages before public paid launch.
