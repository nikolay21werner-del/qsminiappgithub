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

## Reels Studio
User flow: 9:16 portrait → 5/8-second Seedance clip → generated MiniMax instrumental or an uploaded MP3/M4A excerpt → merged MP4. Portrait edit models: Nano Banana 3 by default and GPT Image 2.6 Sunburst in Pro. User photos are re-encoded as JPEG on the device; price checks use provider sample inputs and never send a personal photo, audio, or prompt. Audio upload limit: 1.9 MB. This workflow does not post anywhere. Save generated assets promptly: output URLs are temporary and can be opened by anyone with the link.

Rollout: requires existing allowlisted NEXUS_MEDIA_ENABLED, FAL_KEY and NEXUS_MEDIA_TELEGRAM_IDS configuration, then explicit NEXUS_REELS_ENABLED=true and NEXUS_REELS_MAX_ESTIMATE_USD (0 < number ≤ 10). Set a hard spend cap with the provider before enabling. The app asks the user to confirm each paid step after showing the quoted amount in USD. fal estimates are not final prices. If provider estimation is unavailable, an optional NEXUS_REELS_ESTIMATES_USD JSON object sets operator-verified per-action estimates for keys portrait:nano, portrait:sunburst, video:5, video:8, music, and mix. Missing quotes block generation. Short-lived quotes, asset validation, and local instance quotas are not a replacement for a provider-side spending cap. Never commit credentials or enable these settings merely to test UI.

- [Google portrait edit API](https://fal.ai/models/google/nano-banana-3/edit/api)
- [Sunburst portrait edit API](https://fal.ai/models/openai/gpt-image-2.6/sunburst/edit/api)
- [Seedance 2.5 Flash](https://fal.ai/models/bytedance/seedance-2.5/flash/image-to-video/api)
- [FFmpeg audio/video merge](https://fal.ai/models/fal-ai/ffmpeg-api/merge-audio-video/api)
- [fal pricing estimates](https://fal.ai/docs/documentation/model-apis/pricing)
- Local verification: node --test scripts/verify-reels.cjs.

## Creative home and template gallery
The default launch is the creative studio, using original Nexus branding and the reference navigation pattern: Home, Gallery, Create, History, Chat. Gallery search, genre filters, Favorites, template preview and Telegram deep links are implemented. The bot accepts only the six allowlisted trend IDs from /start; it never uses user-provided domains. The Direct From Photo video path crops locally to 9:16 prior to any upload and uses the same explicit per-step cost quote and approval as Reels Studio. Core chat, code, voice and tools remain available.

History is device-local and separated by Telegram account for ordinary use. It saves only links to completed files, not originals or prompts. These links can be public to anyone who has them and expire at the provider. No wallet ledger, referral reward or checkout is implemented. Digital in-app payments would use [Telegram Stars](https://core.telegram.org/bots/payments-stars), with durable settlement/idempotency and refunds prior to activation. Current bot's chat token, webhook URL and config requirements are unchanged; nothing is charged when loading the gallery or opening a template.

Reference: [public Matrix AI screenshots](https://versumo.app/telegram/matrixai_robot). Thumbnails are newly created original assets, not copied from the reference.

## Matrix-inspired tools: documented parity
Reference inspected: [public Matrix AI site](https://app.matrixai.art/). The public homepage showed the trend catalog and entry points for images, video, audio and AI chat. The advanced panels prompt for Telegram sign-in; private implementation, exact tariff tiers, hidden tools and partner terms were not inspected.

- Studio UI: create from text, edit 1–3 photos, text-to-video with optional generated audio, video from combined photo/video/audio references, direct photo-to-video, music with lyrics or instrumental music, and the Reels MP4 workflow. Optional reference files must fit the single-request payload budget, so short MP4 and MP3/M4A excerpts are supported. Pricing is shown before submitting, using a rate-checked estimate and quote tied to the selected model, duration, ratio, sound, and reference count. A lab quote uses stock, not user media.
- Local tools: selectable assistant roles (server-side allowlist), FAQ, 3×3 JPG collage and reorder on-device without uploads, search, favourites, history of files, and shareable template links.
- Referral attribution: optional server-side persistent counters with opaque per-account links. Disabled by default. To enable, configure NEXUS_REFERRALS_ENABLED, NEXUS_REFERRAL_SECRET (at least 32 characters), UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, existing bot token, and QSI_BOT_WEBHOOK_SECRET. Use a valid Telegram secret webhook and a test account before rollout. First starts are deduplicated and records expire after 180 days. No reward balances, cash payouts or charges.
- Real media generation still needs the provider opt-in and allowlist described under Reels Studio. New models are fixed allowlist choices from [fal image API](https://fal.ai/models/google/nano-banana-3/api) and [fal video API](https://fal.ai/models/bytedance/seedance-2.5/flash/reference-to-video/api).
- Paid packs, redeemable promo codes and partner rewards are intentionally not activated. Actual checkout inside Telegram must use [Telegram Stars](https://core.telegram.org/bots/payments-stars) and needs the owner's pricing, support terms, durable payment/credit records, and successful-payment/refund testing with a separate test environment. Do not copy the other app's rates or payment configuration.

### Stars test mode only
Optional sandbox checkout uses Telegram's separate /test/ Bot API, not the production payments endpoint. Environment: NEXUS_STARS_TEST_ENABLED=true, NEXUS_STARS_TEST_BOT_TOKEN (must differ from production), NEXUS_STARS_TEST_WEBHOOK_SECRET (24+ characters), NEXUS_STARS_TEST_TELEGRAM_IDS, and Upstash credentials. Test webhook path is /api/telegram/bot-webhook?view=stars-test. It verifies pre-checkout payer/currency/price and applies the test balance once per confirmed invoice. Test credits are not spending credits and cannot trigger media generation. The test mode is off by default. Real checkout, redeemable promotions, referral rewards, and payouts require a separate release.

## Film home and projects
The opening screen has three original cinematic images (Photo / Video / Music), a touch- and keyboard-controlled deck without autoplay, and direct links to the existing templates. The contact sheet is a compressed WebP and no video or WebGL runs on the opening screen. The project list stores up to 20 explicit local drafts per Telegram user/device. It saves text, model, aspect, duration and audio options only. It never saves reference files, credentials, or request tokens. Reopening or saving a draft does not submit a generation nor an estimate.
