import fs from 'node:fs';
import path from 'node:path';
import { config, log } from './config.js';

const file = () => path.join(config.dataDir, 'store.json');
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

export function merge(target, patch) {
  if (!isObj(target) || !isObj(patch)) return patch;
  const out = { ...target };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    out[k] = isObj(v) && isObj(target[k]) ? merge(target[k], v) : v;
  }
  return out;
}

export function defaultConfig() {
  return {
    automod: {
      enabled: true, bannedWords: ['free nitro', 'crypto giveaway'], blockInvites: true, blockLinks: false,
      allowedDomains: ['discord.com', 'youtube.com', 'github.com'],
      antiSpam: { enabled: true, messages: 6, seconds: 8 },
      antiCaps: { enabled: true, percent: 75, minLength: 14 },
      antiMention: { enabled: true, maxMentions: 6 },
      action: 'timeout', muteMinutes: 10, notify: false,
    },
    logging: { enabled: true, channelId: null, events: { messages: true, members: true, moderation: true, roles: true, voice: false } },
    welcome: {
      enabled: true, channelId: null, embed: true, accent: '#F2A93B',
      message: 'Welcome {user} to **{server}**. You are member #{count}.',
      goodbye: { enabled: false, channelId: null, message: '{name} left the server.' },
    },
    levels: {
      enabled: true, minXp: 15, maxXp: 25, cooldownSeconds: 60, announce: true, announceChannelId: null,
      rewards: [{ level: 5, roleId: null }, { level: 10, roleId: null }, { level: 25, roleId: null }],
    },
    roles: { autoroles: [], panels: [] },
    tickets: {
      enabled: true, panelChannelId: null, categoryId: null, supportRoleId: null,
      title: 'Support', body: 'Press the button below and a private channel opens for you and the team.', maxOpenPerUser: 1,
    },
    autoresponders: {
      enabled: true,
      rules: [{ id: 'rule-help', trigger: 'help', match: 'contains', reply: 'Open a ticket with the button in #support and someone will pick it up.', enabled: true }],
    },
    giveaways: { enabled: true, defaultMinutes: 1440 },
    voice: { hubChannelId: null, nameTemplate: "{user}'s room", userLimit: 0 },
    starboard: { enabled: false, channelId: null, threshold: 3, emoji: '⭐' },
    plan: 'free',
  };
}

function blank(meta = {}) {
  return {
    meta: { id: meta.id || '', name: meta.name || '', icon: meta.icon || null, members: meta.members || 0, owner: !!meta.owner },
    config: defaultConfig(),
    counters: { messages: 0, joins: 0, automodActions: 0, ticketsOpened: 0, commands: 0 },
    daily: {}, levels: {}, coins: {}, profiles: {}, warnings: {}, tickets: {}, giveaways: {}, audit: [], activity: [],
    ai: { tokensUsed: 0, month: new Date().toISOString().slice(0, 7) },
  };
}

class Store {
  constructor() { this.data = { version: 1, guilds: {} }; this.dirty = false; this.t = null; }

  init() {
    fs.mkdirSync(config.dataDir, { recursive: true });
    if (fs.existsSync(file())) {
      try { this.data = { version: 1, guilds: {}, ...JSON.parse(fs.readFileSync(file(), 'utf8')) }; }
      catch (e) { log('store', `unreadable store.json: ${e.message}`); }
    }
    return this;
  }

  flush() {
    if (!this.dirty) return;
    this.dirty = false;
    const tmp = `${file()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, file());
  }

  touch() {
    this.dirty = true;
    clearTimeout(this.t);
    this.t = setTimeout(() => this.flush(), 300);
    if (this.t.unref) this.t.unref();
  }

  guild(id, meta) {
    if (!id) return null;
    const cur = this.data.guilds[id];
    if (!cur) { this.data.guilds[id] = blank(meta); this.touch(); return this.data.guilds[id]; }
    const merged = merge(blank(cur.meta), cur);
    if (meta) merged.meta = { ...merged.meta, ...meta };
    this.data.guilds[id] = merged;
    return merged;
  }

  saveConfig(id, patch, actor = 'dashboard') {
    const g = this.guild(id);
    g.config = merge(g.config, patch);
    this.audit(id, { type: 'config', actor, detail: Object.keys(patch).join(', ').slice(0, 160) });
    this.touch();
    return g.config;
  }

  audit(id, entry) {
    const g = this.guild(id);
    g.audit.unshift({ at: new Date().toISOString(), ...entry });
    g.audit = g.audit.slice(0, 300);
    this.touch();
  }

  activity(id, entry) {
    const g = this.guild(id);
    g.activity.unshift({ at: new Date().toISOString(), ...entry });
    g.activity = g.activity.slice(0, 200);
    this.touch();
  }

  bump(id, key, by = 1) {
    const g = this.guild(id);
    g.counters[key] = (g.counters[key] || 0) + by;
    const day = new Date().toISOString().slice(0, 10);
    g.daily[day] = g.daily[day] || { messages: 0, joins: 0, automodActions: 0 };
    if (g.daily[day][key] !== undefined) g.daily[day][key] += by;
    this.touch();
  }

  all() { return Object.values(this.data.guilds); }
}

export const store = new Store().init();
