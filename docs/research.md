# What ProBot and Vetox actually do

Two products were studied before building Raqib: **ProBot** (probot.io) and **Vetox** (vetox.io). Both were read from their own documentation and public pages, not from screenshots.

## ProBot

Source: `docs.probot.io` (module list and per-module pages). probot.io itself is a client-rendered app; the docs are the honest surface.

Around twenty modules in six families:

| Family | Modules |
| --- | --- |
| Moderation & safety | Moderation, Automod, Autoban, Action Log, Slowmode |
| Channels & messages | Autoresponder, Auto Message, Auto Delete, Auto Purge, Message Embedder, Voice-Text Linking |
| Roles & onboarding | Welcome, Announcements, Autoroles, Reaction Roles |
| Community | Levels, Economy, Points, Giveaways, Starboard, Fun |
| Member tools | Tickets (dashboard-deployed panel, private channels, transcripts) |

Pattern: one dashboard page per module, each with its own toggles, and a per-command control layer on top. ProBot's pitch is breadth — the same server can run everything on one bot.

## Vetox

Source: `vetox.io`, `vetox.io/features`, `vetox.io/pricing`, and the per-feature pages.

Eleven server categories plus five account categories:

- **Server:** General, AI, Moderation, Community, Customization, Communication, Notifications, Tickets, Applications, Monitoring & Data, Administration.
- **Account:** Main (personal dashboard, cross-server profile, daily reward), Subscriptions, Utilities, Vito (its own currency, with a developer API), Leaderboard.

Details worth copying and worth going past:

1. **AI is a paid tier with metered tokens.** Vetox sells Basic $4.99, Max $7.99, Black $17.99 per server per month; the AI tier is the one with a token allowance (10M/month) and token top-ups. AI moderation and AI server control are gated behind it.
2. **Administration is a module, not an afterthought.** Role-scoped dashboard access and an audit trail of who changed which setting are sold as a feature.
3. **Monitoring & Data** bundles activity insight, a configurable audit log, and full server backup and restore.
4. **Sign-in flow:** Discord OAuth → choose a server you manage → open a section. Every public feature page says this in the same words, which is why the dashboard in this repo uses exactly that flow.
5. **Cross-server identity:** a public profile, a leaderboard, a currency ledger. That is a product on its own, and Raqib deliberately does not copy it — no economy, no profile page.

## What Raqib took, and what it left

**Taken:** the module depth of ProBot, the dashboard-first framing of Vetox, the AI-as-a-tier model with metered tokens, role-scoped admin and an audit trail, and backup as a first-class feature.

**Left:** the economy and currency, the cross-server profile, the marketplace of add-ons, and the AI features that only exist to sell tokens.

**Added, on top of both:** every module's rules can be tested before they are saved (paste a message, Raqib says what it would do); the AI answers from the server's own numbers instead of a generic chat box; and the whole product is one Node process with one JSON file, so a small server owner can self-host it.

## Sources

- https://docs.probot.io/ — module index and per-module pages
- https://probot.io/ — landing page
- https://vetox.io/ — landing page and dashboard preview
- https://vetox.io/features — the eleven server categories and five account categories
- https://vetox.io/features/moderation — per-feature detail, including what is gated behind a paid plan
- https://vetox.io/dashboard — the sign-in flow and personal dashboard description
- https://vetox.io/pricing — Basic / Max / Black, token allowances
