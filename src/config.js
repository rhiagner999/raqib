import 'dotenv/config';
import path from 'node:path';

const env = (k, d = '') => (process.env[k] ?? d).trim();

export const config = {
  token: env('DISCORD_TOKEN'),
  clientId: env('DISCORD_CLIENT_ID'),
  clientSecret: env('DISCORD_CLIENT_SECRET'),
  publicUrl: env('PUBLIC_URL', 'http://localhost:3000').replace(/\/+$/, ''),
  sessionSecret: env('SESSION_SECRET') || 'dev-secret-change-me',
  port: Number(env('PORT', '3000')),
  dataDir: path.resolve(env('DATA_DIR', './data')),
  ownerIds: env('OWNER_IDS').split(',').map((s) => s.trim()).filter(Boolean),
  aiKey: env('AI_API_KEY'),
  aiBase: env('AI_BASE_URL', 'https://api.openai.com/v1').replace(/\/+$/, ''),
  aiModel: env('AI_MODEL', 'gpt-4o-mini'),
  get hasBot() { return Boolean(this.token && this.clientId); },
  get hasOAuth() { return Boolean(this.clientId && this.clientSecret); },
  get demo() { return !this.hasBot; },
};

export const PLANS = {
  free: {
    key: 'free', rank: 0, name: 'Watcher', price: 0, badge: 'ash',
    coinMultiplier: 1, servers: 1, logRetentionDays: 7, aiTokens: 0, aiDailyMessages: 0, support: 'community',
  },
  pro: {
    key: 'pro', rank: 1, name: 'Lamp', price: 4.99, badge: 'lamp',
    coinMultiplier: 1.5, servers: 3, logRetentionDays: 30, aiTokens: 0, aiDailyMessages: 0, support: 'email',
    perks: ['Server backup and restore', 'Audit export', 'Custom branding'],
  },
  raqibx: {
    key: 'raqibx', rank: 2, name: 'Glacier', price: 14.99, badge: 'glacier',
    coinMultiplier: 2, servers: 10, logRetentionDays: 90, aiTokens: 10_000_000, aiDailyMessages: 500, support: 'priority',
    perks: ['Everything in Lamp', 'AI moderation queue', 'Digest, wizard, ticket summaries'],
  },
  raqibx_plus: {
    key: 'raqibx_plus', rank: 3, name: 'Nightwatch', price: 24.99, badge: 'ember',
    coinMultiplier: 3, servers: 25, logRetentionDays: 365, aiTokens: 30_000_000, aiDailyMessages: 2000, support: 'dedicated',
    perks: ['Everything in Glacier', 'Server badge', 'Dedicated support'],
  },
};

/** True when a plan reaches the tier that owns a feature. */
export function planAtLeast(plan, required = 'raqibx') {
  const have = PLANS[plan]?.rank ?? 0;
  return have >= (PLANS[required]?.rank ?? 0);
}

export function inviteUrl(clientId = config.clientId) {
  const p = new URLSearchParams({
    client_id: clientId || 'YOUR_CLIENT_ID',
    permissions: '1100054267094',
    scope: 'bot applications.commands',
  });
  return `https://discord.com/oauth2/authorize?${p.toString()}`;
}

export function log(scope, message) {
  console.log(`[${new Date().toISOString().slice(11, 19)}] ${scope.padEnd(6)} ${message}`);
}
