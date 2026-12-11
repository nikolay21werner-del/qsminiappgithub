# QUANT NEXUS — Phase 3: modular AI platform foundation

## Goal

Turn QUANT NEXUS into the central command interface for the QUANTSIGNAL AI ecosystem without replacing the existing Telegram bot identity or touching Production.

## Added foundation

- `lib/nexus/tool-registry.js`: single source of truth for AI capability metadata and status.
- `api/ai/tools.js`: read-only JSON endpoint exposing the capability catalogue.
- `QUANT_NEXUS_TOOL_CATALOG.md`: module inventory, provider strategy, security model and status definitions.

## Architecture direction

Telegram Mini App / future web client
  -> QUANT NEXUS API
  -> identity and permission layer
  -> skill router
  -> typed tool registry
  -> provider adapters
  -> durable task runner (for long-running agents)
  -> database, audit log and usage limits

The existing chat endpoint remains the default assistant path. The catalogue endpoint does not execute actions and does not expose secrets.

## Implementation order

1. Smoke-test the existing Telegram Preview flow with a dedicated test bot.
2. Add the tool catalogue to the Preview interface and let users see which modules are ready.
3. Implement a provider adapter interface and health checks.
4. Add persistent database-backed chat history, memory and per-user quotas.
5. Connect research, image, video and audio providers one at a time.
6. Add typed tool execution with read-only/write classification and explicit approval.
7. Add a durable agent runner and workflow scheduler.
8. Add evaluations, security testing, cost ceilings and monitoring before public release.

## Non-goals for this phase

- No claim that every external AI service is connected.
- No autonomous publishing, purchases, account changes or destructive actions.
- No production bot token or Production deployment changes.
- No secrets committed to GitHub.
