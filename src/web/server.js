import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import { config, inviteUrl, log, PLANS, planAtLeast } from '../config.js';
import { store } from '../store.js';
import { answer, AI_FEATURES } from '../ai/index.js';
import { BACKGROUNDS, backgroundSvg, byId } from '../cards/backgrounds.js';

const DAY = 86_400_000;
const dayKey = (d) => d.toISOString().slice(0, 10);

/** Demo guild so the dashboard is fully browsable before a bot token exists. */
function demoGuild() {
  const now = Date.now();
  const daily = {};
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(now - i * DAY);
    daily[dayKey(d)] = {
      messages: 900 + Math.round(Math.sin(i) * 180 + Math.random() * 260),
      joins: 18 + Math.round(Math.random() * 34),
      automodActions: 3 + Math.round(Math.random() * 16),
    };
  }
  const g = store.guild('demo-luxor', { id: 'demo-luxor', name: 'Luxor Lounge', members: 1284, owner: true });
  g.config.plan = 'raqibx';
  g.counters = { messages: 148_233, joins: 2_411, automodActions: 412, ticketsOpened: 96, commands: 8_940 };
  g.daily = daily;
  g.activity = [
    { at: new Date(now - 4 * 60_000).toISOString(), type: 'automod', title: 'Invite link removed', detail: '#general · sender muted 10m' },
    { at: new Date(now - 26 * 60_000).toISOString(), type: 'member', title: '41 accounts joined in 7 minutes', detail: 'RaqibX flagged the burst, 38 queued for review' },
    { at: new Date(now - 62 * 60_000).toISOString(), type: 'ticket', title: 'Ticket #96 opened', detail: 'Payment question · assigned to Support' },
    { at: new Date(now - 96 * 60_000).toISOString(), type: 'config', title: 'Automod action changed', detail: 'delete → timeout · by @mohammed' },
    { at: new Date(now - 140 * 60_000).toISOString(), type: 'level', title: 'Level 10 reached', detail: 'sara · reward role assigned' },
  ];
  g.audit = [
    { at: new Date(now - 96 * 60_000).toISOString(), type: 'config', actor: 'mohammed', detail: 'automod.action, automod.muteMinutes' },
    { at: new Date(now - 5 * 3_600_000).toISOString(), type: 'config', actor: 'mohammed', detail: 'welcome.channelId' },
    { at: new Date(now - 2 * DAY).toISOString(), type: 'plan', actor: 'mohammed', detail: 'pro → raqibx' },
  ];
  g.tickets = {
    't-96': { userId: 'u1', user: 'sara', subject: 'Payment question', openedAt: new Date(now - 62 * 60_000).toISOString(), status: 'open' },
    't-95': { userId: 'u2', user: 'omar', subject: 'Role not applied', openedAt: new Date(now - 3 * 3_600_000).toISOString(), status: 'open' },
    't-94': { userId: 'u3', user: 'nour', subject: 'Report a member', openedAt: new Date(now - 9 * 3_600_000).toISOString(), status: 'closed' },
  };
  g.giveaways = {
    'g-1': { prize: 'Nitro Classic · 1 month', channel: '#events', endsAt: new Date(now + 2 * DAY).toISOString(), entries: 214, winners: 1, status: 'running' },
  };
  g.levels = { sara: { xp: 1840, level: 6 }, omar: { xp: 4200, level: 9 }, nour: { xp: 640, level: 4 }, youssef: { xp: 9100, level: 13 } };
  g.ai = { tokensUsed: 1_240_000, month: new Date().toISOString().slice(0, 7) };
  g.coins = g.coins || {};
  g.coins['demo-user'] = g.coins['demo-user'] || 3200;
  g.profiles = g.profiles || {};
  g.profiles['demo-user'] = g.profiles['demo-user'] || { owned: ['ink'], equipped: 'ink' };
  return g;
}

function bootstrap(req) {
  const demo = config.demo;
  const guilds = demo
    ? [{ id: 'demo-luxor', name: 'Luxor Lounge', members: 1284, plan: 'raqibx', owner: true }]
    : store.all().map((g) => ({ id: g.meta.id, name: g.meta.name, members: g.meta.members, plan: g.config.plan, owner: g.meta.owner }));
  const activeId = req.query.guild || guilds[0]?.id;
  const g = demo ? demoGuild() : store.guild(activeId);
  return {
    mode: demo ? 'demo' : 'live',
    me: demo ? { id: 'demo', name: 'mohammed', avatar: '/assets/raqib-avatar.svg' } : req.session?.user || null,
    guilds,
    guild: g && {
      id: g.meta.id, name: g.meta.name, members: g.meta.members,
      config: g.config, counters: g.counters, daily: g.daily, activity: g.activity, audit: g.audit,
      levels: g.levels, tickets: g.tickets, giveaways: g.giveaways, ai: g.ai,
    },
    plans: PLANS,
    ai: { features: AI_FEATURES, configured: Boolean(config.aiKey), plan: g?.config.plan || 'free', tokensUsed: g?.ai?.tokensUsed || 0, quota: PLANS[g?.config.plan || 'free'].aiTokens, dailyCap: PLANS[g?.config.plan || 'free'].aiDailyMessages },
    invite: inviteUrl(),
  };
}

export function startWeb(bot = null) {
  const app = express();
  app.use(express.json({ limit: '256kb' }));
  app.use(express.static(path.join(process.cwd(), 'public'), { extensions: ['html'] }));
  app.get('/dashboard', (req, res) => res.sendFile(path.join(process.cwd(), 'public/dashboard.html')));

  app.get('/api/bootstrap', (req, res) => res.json(bootstrap(req)));
  app.get('/api/invite', (req, res) => res.json({ url: inviteUrl() }));

  app.patch('/api/guilds/:id', (req, res) => {
    const { id } = req.params;
    if (config.demo) { store.saveConfig('demo-luxor', req.body, 'demo'); return res.json({ ok: true, config: store.guild('demo-luxor').config }); }
    const cfg = store.saveConfig(id, req.body, req.session?.user?.name || 'dashboard');
    res.json({ ok: true, config: cfg });
  });

  app.post('/api/ai/chat', async (req, res) => {
    const question = String(req.body?.message || '').slice(0, 2000);
    const g = config.demo ? demoGuild() : store.guild(req.body?.guildId);
    if (!question) return res.status(400).json({ error: 'empty message' });
    if (!planAtLeast(g.config.plan, 'raqibx')) return res.status(402).json({ error: 'RaqibX is not active on this server', upgrade: true });
    try {
      const out = await answer(question, g, bot);
      g.ai = g.ai || { tokensUsed: 0 };
      g.ai.tokensUsed = (g.ai.tokensUsed || 0) + out.tokens;
      res.json(out);
    } catch (err) {
      log('ai', err.message);
      res.status(500).json({ error: err.message });
    }
  });

  const shopState = (g) => {
    const profile = g.profiles?.['demo-user'] || { owned: ['ink'], equipped: 'ink' };
    return { coins: g.coins?.['demo-user'] || 0, equipped: profile.equipped, items: BACKGROUNDS.map((b) => ({ ...b, owned: profile.owned.includes(b.id), equipped: profile.equipped === b.id })) };
  };

  app.get('/api/backgrounds', (req, res) => {
    const g = config.demo ? demoGuild() : store.guild(req.query.guild || store.all()[0]?.meta.id);
    res.json(shopState(g));
  });

  app.get('/api/backgrounds/:id/preview.svg', (req, res) => {
    const b = byId(req.params.id);
    res.type('image/svg+xml').send(`<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">${backgroundSvg(b.id, '#5FE3C0')}<rect x="0" y="0" width="512" height="512" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2"/></svg>`);
  });

  app.post('/api/backgrounds/:id/buy', (req, res) => {
    const g = config.demo ? demoGuild() : store.guild(req.body?.guildId || store.all()[0]?.meta.id);
    const b = byId(req.params.id);
    g.profiles = g.profiles || {}; g.coins = g.coins || {};
    const profile = (g.profiles['demo-user'] = g.profiles['demo-user'] || { owned: ['ink'], equipped: 'ink' });
    if (profile.owned.includes(b.id)) return res.json({ ok: true, ...shopState(g) });
    const balance = g.coins['demo-user'] || 0;
    if (balance < b.price) return res.status(402).json({ error: 'Not enough coins', balance, price: b.price });
    g.coins['demo-user'] = balance - b.price;
    profile.owned.push(b.id);
    profile.equipped = b.id;
    store.audit(g.meta.id, { type: 'shop', actor: 'demo-user', detail: `bought background ${b.name}` });
    res.json({ ok: true, ...shopState(g) });
  });

  app.post('/api/backgrounds/:id/equip', (req, res) => {
    const g = config.demo ? demoGuild() : store.guild(req.body?.guildId || store.all()[0]?.meta.id);
    const b = byId(req.params.id);
    const profile = (g.profiles['demo-user'] = g.profiles['demo-user'] || { owned: ['ink'], equipped: 'ink' });
    if (!profile.owned.includes(b.id)) return res.status(403).json({ error: 'Not owned' });
    profile.equipped = b.id;
    res.json({ ok: true, ...shopState(g) });
  });

  app.get('/healthz', (req, res) => res.json({ ok: true, mode: config.demo ? 'demo' : 'live', bot: Boolean(bot?.isReady?.()) }));

  const server = app.listen(config.port, () => log('web', `http://localhost:${config.port} (${config.demo ? 'demo' : 'live'})`));
  return server;
}
