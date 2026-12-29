# Raqib

An all-in-one Discord bot with a website, a full control dashboard, and **RaqibX**, its AI layer.

Raqib keeps the rules, keeps the record, and speaks once. The character is an owl on the night shift with a lantern: papyrus on ink, one lamp colour, and glacier eyes for RaqibX.

Built after studying **ProBot** (probot.io) and **Vetox** (vetox.io). The notes are in [`docs/research.md`](docs/research.md).

## What is in the box

| Surface | What it does |
| --- | --- |
| Bot (`src/bot`) | Automod (words, invites, links, caps, mentions, spam, repeats), moderation commands with logging, action log, welcome/goodbye, levels with role rewards, autoroles, button role panels, tickets with close, autoresponders, `/ask` and `/digest` for RaqibX |
| Dashboard (`public/dashboard.html`) | 17 pages: overview, automod with a rule tester, moderation, action log, welcome with live preview, levels, roles, tickets, autoresponders, giveaways, temp voice, RaqibX assistant / AI moderation / digest / usage, settings, audit trail |
| Site (`public/index.html`) | The public page: modules, RaqibX, dashboard preview, pricing, FAQ |
| AI (`src/ai`) | RaqibX: answers grounded in the server's own numbers, plan-gated, token-metered. Uses `AI_API_KEY` when set, otherwise a local engine reads the same data |
| Store (`src/store.js`) | One JSON file: config, counters, levels, warnings, tickets, giveaways, audit, activity |

## Plans

- **Free** — every core module, dashboard included.
- **Pro** ($4.99 / server / month) — role-scoped access, audit export, backup and restore, custom branding.
- **RaqibX** ($14.99 / server / month) — Pro plus the AI layer, 10M tokens a month.

The plan is stored per server and the gating is real: without `raqibx`, the AI pages show the upgrade panel and `/ask` refuses. **Checkout is not wired in this build.**

## Run it

```bash
npm install
cp .env.example .env      # fill DISCORD_TOKEN, DISCORD_CLIENT_ID, SESSION_SECRET
npm start                 # bot + dashboard on http://localhost:3000
```

Without `DISCORD_TOKEN` it starts in **demo mode**: the dashboard is fully browsable with demo data, no Discord needed.

```bash
npm run demo              # force demo mode
```

## Environment

See [`.env.example`](.env.example). The three that matter:

- `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` — from the Discord Developer Portal
- `PUBLIC_URL` — used for the OAuth2 redirect
- `AI_API_KEY` (optional) — any OpenAI-compatible endpoint, with `AI_BASE_URL` and `AI_MODEL`

## Status, honestly

Working: the site, the dashboard with demo and live data paths, the AI answer path, the bot's modules and commands, the store, the audit trail.

Not finished: the GitHub push, the Discord application (needs a token from the portal), Discord OAuth2 login for the dashboard (`src/web/server.js` has the hook, the flow is not written yet), and plan checkout.

## Licence

MIT.
