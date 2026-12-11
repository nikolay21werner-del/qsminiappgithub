# QUANT NEXUS — Phase 2 foundation

This phase continues only on `ai-hub-v1` Preview. The existing production entry point, main branch, bot username and public bot link are unchanged.

## Added in Phase 2

- An on-demand skill router at `lib/nexus/skills.js`.
- Initial specialist modes: Business Builder, Developer, Writer, Translator, Research Analyst and Execution Coach.
- The Nexus API selects one skill from the user's request and adds its instructions to the model context.
- A user-editable memory note in the Preview UI. It is stored in browser local storage on that device and is sent only while Local memory is enabled.
- Explicit Vercel function limits for the Nexus endpoint.

## OpenClaw research and adaptation

OpenClaw is a full personal-assistant runtime with a Gateway, channels, tools, sessions and a skill/plugin system. Its core runtime is designed for a persistent host, so copying the monorepo into this static/Vercel project would be an unsafe and incompatible shortcut.

This project independently implements a small on-demand skill router based on the same broad pattern. No OpenClaw source files have been copied into this repository in this phase. If source code is reused later, it must be a narrowly selected module with dependencies reviewed and its MIT license and notices preserved.

## Current limitations

- The assistant still uses the existing OpenAI-compatible chat-completions endpoint.
- Skills provide specialist instructions; they are not yet executable external tools.
- Agent mode plans work but does not yet execute multi-step actions.
- Memory is device-local only, not synchronized across devices or backed up on a server.
- There is no durable task queue, database, shared quota ledger, or persistent scheduler yet.
- External actions must remain disabled until a typed tool registry, per-user permissions, explicit confirmation flow, audit log and durable storage are implemented.

## Required before end-to-end Telegram testing

Preview currently has the AI provider variables, but it does not have a dedicated `TELEGRAM_BOT_TOKEN`. Do not copy the Production token into Preview. Add a dedicated test-bot token to the Preview environment, or obtain explicit approval to use the existing bot token there. The main bot username and link do not need to change.

## Next engineering phases

1. Configure a dedicated Preview bot token and test Telegram initData verification.
2. Add durable storage for private user profile, chat history, tasks and usage accounting.
3. Add a typed tool registry with allowlists, schema validation and approval-required classification.
4. Add a durable agent runner and resumable task queue; only then enable selected integrations.
5. Add evaluations, abuse controls, budget limits and monitoring before any public rollout.
