# QUANT NEXUS — Telegram Mini App

Nexus replaces the app's public home and existing preview route; the two HTML entry points share the same app, studio and terminal scripts. The existing Bot webhook, public URL and channel publishing code are not changed. The new interface does not aggregate, calculate or display trading signals. The optional market workspace reads public tickers and candles only. Its portfolio is manually entered and local-only; it does not place trades.

## Runtime
- Chat / code / planning: the existing owned Nexus implementation has been integrated with Telegram signed initData. It uses the configured OpenAI-compatible provider, never browser-exposed credentials.
- Music / images: optional server-side Fal integration. Explicitly enable with NEXUS_MEDIA_ENABLED=true, set FAL_KEY as a server secret, and specify NEXUS_MEDIA_TELEGRAM_IDS for the initial allowed accounts. Generation is metered upstream; do not enable it for production without an approved cost limit. No generation runs on page load. When disabled, the UI shows that state rather than a sample.
- Agent mode creates plans only. Repository access, background actions, premium checkout, and third-party integrations are not enabled by this release.
- Local verification: npm run verify:nexus. For production verification, check the exact SHA on the quantsignal-miniapp Vercel project, then open the official bot in Telegram and send a test chat message with genuine initData.

## Sources
- Existing Nexus service in this GitHub project: [quant-nexus-pro-design](https://github.com/nikolay21werner-del/qsminiappgithub/tree/quant-nexus-pro-design).
- [Official Telegram Mini App authorization](https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app).
- Settings icon adapted into an inline sprite from [Lucide](https://github.com/lucide-icons/lucide/blob/main/icons/settings.svg); full upstream license in THIRD_PARTY_LUCIDE_LICENSE.txt.
- [Fal Queue API](https://fal.ai/docs/documentation/model-apis/inference/queue), [FLUX.1 Schnell](https://fal.ai/models/fal-ai/flux/schnell/api), and [MiniMax Music 2.6](https://fal.ai/models/fal-ai/minimax-music/v2.6/api).
