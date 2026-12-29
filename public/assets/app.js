/* Raqib dashboard — shell, state, and the server pages. */
const S = { boot: null, page: 'overview', g: null, ai: [] };
let SHOP = { items: [], coins: 0 };

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (msg) => {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200);
};
const when = (iso) => {
  const d = new Date(iso); const m = Math.round((Date.now() - d) / 60000);
  if (m < 1) return 'now'; if (m < 60) return `${m}m ago`; if (m < 1440) return `${Math.round(m / 60)}h ago`;
  return `${Math.round(m / 1440)}d ago`;
};
const num = (n) => Number(n || 0).toLocaleString('en-US');

const TITLES = {
  overview: ['Overview', 'What happened while you were away'],
  automod: ['Automod', 'Rules, words, and what happens when they are broken'],
  moderation: ['Moderation', 'Warnings and recent actions'],
  logging: ['Action log', 'One channel, every event, one shape'],
  welcome: ['Welcome', 'What a new member sees first'],
  levels: ['Levels', 'XP, cooldowns and role rewards'],
  roles: ['Roles', 'Autoroles and button panels'],
  tickets: ['Tickets', 'The support desk'],
  autoresponders: ['Autoresponders', 'Triggers that answer once'],
  giveaways: ['Giveaways', 'Timed draws'],
  voice: ['Temp voice', 'Join to create a room'],
  'x-assistant': ['RaqibX · Assistant', 'Ask about the server, grounded in its numbers'],
  'x-moderation': ['RaqibX · AI moderation', 'Verdicts for the messages automod flagged'],
  'x-digest': ['RaqibX · Digest', 'One message a day'],
  'x-usage': ['RaqibX · Usage', 'Tokens, quota and what is on'],
  cards: ['Profile cards', 'Backgrounds bought with coins'],
  plans: ['Plans and badges', 'Four tiers, four badges, real perks'],
  settings: ['Settings', 'Plan, backup and branding'],
  audit: ['Audit trail', 'Who changed what, and when'],
};

/* ── components ─────────────────────────────────────────────── */
function card(title, body, extra = '') {
  return `<div class="card"><div class="ch"><h3>${esc(title)}</h3>${extra}</div>${body}</div>`;
}
function toggleRow(label, desc, on, path, cls = '') {
  return `<div class="toggle-row">
    <div class="grow"><div class="t">${esc(label)}</div><div class="d">${esc(desc)}</div></div>
    <div class="switch ${cls} ${on ? 'on' : ''}" data-toggle="${path}"></div>
  </div>`;
}
function field(label, inner, hint = '') {
  return `<div class="field"><label>${esc(label)}</label>${inner}${hint ? `<div class="hint">${esc(hint)}</div>` : ''}</div>`;
}
function statCard(label, value, sub) {
  return `<div class="card card-tight"><div class="mono">${esc(label)}</div><div class="stat">${esc(value)}<small>${esc(sub)}</small></div></div>`;
}
function sparkline(days, key, color = '#F2A93B') {
  const vals = days.map(([, v]) => v[key] || 0);
  const max = Math.max(...vals, 1);
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * 300},${56 - (v / max) * 48}`).join(' ');
  return `<svg viewBox="0 0 300 56" preserveAspectRatio="none" style="width:100%;height:56px">
    <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2"/>
    <polyline points="0,56 ${pts} 300,56" fill="${color}22" stroke="none"/></svg>`;
}
function barChart(days) {
  const max = Math.max(...days.map(([, v]) => v.messages || 0), 1);
  return `<div style="display:flex;align-items:flex-end;gap:8px;height:120px">${days.map(([d, v]) => `
    <div style="flex:1;display:grid;gap:6px;justify-items:center">
      <div style="width:100%;border-radius:5px 5px 0 0;background:linear-gradient(180deg,#F2A93B,#FF7A2F);height:${Math.max(4, ((v.messages || 0) / max) * 96)}px" title="${num(v.messages)} messages"></div>
      <div class="mono" style="font-size:9px;letter-spacing:.06em">${d.slice(8)}</div>
    </div>`).join('')}</div>`;
}
function planGate(page) {
  const plan = S.g.config.plan || 'free';
  if (plan === 'raqibx') return false;
  $('#view').innerHTML = `<div class="card" style="border-color:rgba(95,227,192,.3);background:linear-gradient(180deg,rgba(95,227,192,.07),var(--surface))">
    <div class="empty"><img src="/assets/raqib-x.svg" alt="">
      <h3>RaqibX is not active on this server</h3>
      <p>${esc(TITLES[page][1])}. RaqibX is $14.99 per server per month, with 10M tokens included.</p>
      <button class="btn btn-glacier" data-act="upgrade">Start RaqibX</button></div></div>`;
  return true;
}

/* ── pages ──────────────────────────────────────────────────── */
const pages = {};

pages.overview = () => {
  const g = S.g; const days = Object.entries(g.daily).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-14);
  const last7 = days.slice(-7);
  const messages = last7.reduce((n, [, v]) => n + (v.messages || 0), 0);
  const joins = last7.reduce((n, [, v]) => n + (v.joins || 0), 0);
  const auto = last7.reduce((n, [, v]) => n + (v.automodActions || 0), 0);
  const open = Object.values(g.tickets).filter((t) => t.status === 'open').length;
  return `
    <div class="grid g4">
      ${statCard('Messages · 7d', num(messages), `${num(g.counters.messages)} all time`)}
      ${statCard('Joins · 7d', num(joins), `${num(g.counters.joins)} all time`)}
      ${statCard('Automod actions', num(auto), `${open} tickets open`)}
      ${statCard('RaqibX tokens', `${(S.boot.ai.tokensUsed / 1e6).toFixed(1)}M`, `of ${(S.boot.ai.quota / 1e6).toFixed(0)}M this month`)}
    </div>
    <div class="grid g23">
      <div class="grid">
        <div class="card"><div class="ch"><h3>Messages per day</h3><span class="mono">14 days</span></div>${barChart(days)}</div>
        <div class="card"><div class="ch"><h3>RaqibX digest</h3><span class="badge badge-glacier">AI</span></div>
          <p style="font-size:13.5px;color:var(--text-2);line-height:1.7">Joins rose to ${num(joins)} this week. ${auto} messages were removed, mostly invite links. ${open} tickets are open; the oldest is a payment question. Nothing needs a human tonight.</p>
          <div style="display:flex;gap:10px;margin-top:16px"><button class="btn btn-glacier btn-sm" data-goto="x-assistant">Ask RaqibX</button><button class="btn btn-ghost btn-sm" data-goto="x-digest">Full digest</button></div>
        </div>
      </div>
      <div class="grid">
        <div class="card"><div class="ch"><h3>Activity</h3><span class="mono">live</span></div>
          ${g.activity.slice(0, 6).map((a) => `<div class="row"><div class="grow"><div class="t">${esc(a.title)}</div><div class="d">${esc(a.detail)}</div></div><div class="when">${when(a.at)}</div></div>`).join('')}
        </div>
        <div class="card"><div class="ch"><h3>Modules</h3></div>
          ${['automod', 'logging', 'welcome', 'levels', 'tickets'].map((k) => `<div class="row"><div class="grow"><div class="t">${k[0].toUpperCase() + k.slice(1)}</div><div class="d">${S.g.config[k].enabled ? 'on' : 'off'}</div></div><div class="switch ${S.g.config[k].enabled ? 'on' : ''}" data-toggle="${k}.enabled"></div></div>`).join('')}
        </div>
      </div>
    </div>`;
};

pages.automod = () => {
  const a = S.g.config.automod;
  return `
    <div class="grid g23">
      <div>
        ${card('Automod', `
          ${toggleRow('Automod on', 'Remove or mute what the rules catch', a.enabled, 'automod.enabled')}
          ${toggleRow('Invite links', 'discord.gg and discord.com/invite', a.blockInvites, 'automod.blockInvites')}
          ${toggleRow('Any link', 'Only allowed domains get through', a.blockLinks, 'automod.blockLinks')}
          ${toggleRow('Repeat spam', `${a.antiSpam.messages} messages in ${a.antiSpam.seconds}s`, a.antiSpam.enabled, 'automod.antiSpam.enabled')}
          ${toggleRow('Caps lock', `${a.antiCaps.percent}% caps over ${a.antiCaps.minLength} characters`, a.antiCaps.enabled, 'automod.antiCaps.enabled')}
          ${toggleRow('Mention spam', `more than ${a.antiMention.maxMentions} mentions`, a.antiMention.enabled, 'automod.antiMention.enabled')}
          ${toggleRow('Tell the channel', 'Post a short notice, then delete it', a.notify, 'automod.notify')}
        `)}
        ${card('Banned words', `<div class="chips" id="words">${a.bannedWords.map((w) => `<span class="wordchip">${esc(w)}<button data-word="${esc(w)}">×</button></span>`).join('')}</div>
          <div style="display:flex;gap:10px;margin-top:14px"><input id="newword" type="text" placeholder="add a word or phrase"><button class="btn btn-ghost btn-sm" data-act="addword">Add</button></div>`,
    `<span class="mono">${a.bannedWords.length} rules</span>`)}
      </div>
      <div>
        ${card('When something is caught', `
          ${field('Action', `<select id="am-action">${['delete', 'timeout', 'warn', 'log'].map((x) => `<option ${a.action === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`)}
          ${field('Timeout length', `<input id="am-mute" type="number" value="${a.muteMinutes}" min="1">`, 'minutes')}
          <button class="btn btn-primary btn-sm" data-act="save-automod">Save changes</button>`)}
        ${card('Try a message', `<textarea id="am-test" placeholder="Paste a message here and Raqib tells you what it would do."></textarea>
          <button class="btn btn-ghost btn-sm" style="margin-top:12px" data-act="test">Test</button>
          <div id="am-result" style="margin-top:14px"></div>`)}
      </div>
    </div>`;
};

pages.logging = () => {
  const l = S.g.config.logging;
  return `<div class="grid g2">
    ${card('Action log', `
      ${toggleRow('Logging on', 'Send every event to one channel', l.enabled, 'logging.enabled')}
      ${field('Channel', `<select id="log-channel"><option value="">not set</option>${['#mod-log', '#staff-log', '#audit'].map((c) => `<option ${l.channelId === c ? 'selected' : ''}>${c}</option>`).join('')}</select>`)}
      ${toggleRow('Messages', 'edits and deletions', l.events.messages, 'logging.events.messages')}
      ${toggleRow('Members', 'joins and leaves', l.events.members, 'logging.events.members')}
      ${toggleRow('Moderation', 'bans, kicks, timeouts, warnings', l.events.moderation, 'logging.events.moderation')}
      ${toggleRow('Roles', 'role and nickname changes', l.events.roles, 'logging.events.roles')}
      ${toggleRow('Voice', 'channel joins and leaves', l.events.voice, 'logging.events.voice')}
      <button class="btn btn-primary btn-sm" data-act="save-logging">Save changes</button>`)}
    ${card('What a log entry looks like', `
      <div style="background:#0A0C10;border:1px solid var(--line);border-left:3px solid var(--saffron);border-radius:10px;padding:14px">
        <div style="font-weight:600;font-size:13px">Message removed</div>
        <div style="color:var(--dim);font-size:12.5px;margin-top:6px">#general · invite link · sender muted 10m · by Raqib automod</div>
        <div class="mono" style="margin-top:10px">03:14 · today</div>
      </div>
      <p style="color:var(--dim);font-size:13px;margin-top:16px">Every entry names the rule that fired and who it acted on. Nothing is summarised away.</p>`)}
  </div>`;
};

pages.welcome = () => {
  const w = S.g.config.welcome;
  const preview = esc(w.message).replace(/\{user\}/g, '@sara').replace(/\{server\}/g, S.g.name).replace(/\{count\}/g, '1,285').replace(/\{name\}/g, 'sara').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  return `<div class="grid g2">
    ${card('Welcome message', `
      ${toggleRow('Welcome on', 'Greet every new member', w.enabled, 'welcome.enabled')}
      ${field('Channel', `<select id="w-channel"><option value="">not set</option>${['#welcome', '#general', '#lobby'].map((c) => `<option ${w.channelId === c ? 'selected' : ''}>${c}</option>`).join('')}</select>`)}
      ${field('Message', `<textarea id="w-msg">${esc(w.message)}</textarea>`, '{user} {server} {count} {name}')}
      ${toggleRow('Send as an embed', 'Coloured card instead of plain text', w.embed, 'welcome.embed')}
      <button class="btn btn-primary btn-sm" data-act="save-welcome">Save changes</button>`)}
    ${card('Preview', `<div style="background:#0A0C10;border:1px solid var(--line);border-radius:12px;padding:16px">
        <div style="display:flex;gap:10px;align-items:center"><img src="/assets/raqib-avatar.svg" style="width:32px;height:32px;border-radius:50%"><b style="font-size:13.5px">Raqib</b><span class="mono">APP</span></div>
        <div style="margin-top:10px;border-left:3px solid ${esc(w.accent)};background:#12151C;border-radius:8px;padding:12px 14px;font-size:13.5px;color:var(--text-2)">${preview}</div>
      </div>`,
    `<span class="mono">live</span>`)}
  </div>`;
};

pages.levels = () => {
  const l = S.g.config.levels;
  const top = Object.entries(S.g.levels).sort((a, b) => b[1].xp - a[1].xp).slice(0, 5);
  return `<div class="grid g2">
    ${card('Levels', `
      ${toggleRow('Levels on', 'XP for every message, once a minute', l.enabled, 'levels.enabled')}
      ${field('XP per message', `<div style="display:flex;gap:10px"><input id="xp-min" type="number" value="${l.minXp}"><input id="xp-max" type="number" value="${l.maxXp}"></div>`, 'between these two, randomly')}
      ${field('Cooldown', `<input id="xp-cool" type="number" value="${l.cooldownSeconds}">`, 'seconds between XP for one member')}
      ${toggleRow('Announce level ups', 'One short line in the channel', l.announce, 'levels.announce')}
      <button class="btn btn-primary btn-sm" data-act="save-levels">Save changes</button>`)}
    ${card('Leaderboard', `${top.map(([name, v], i) => `<div class="row"><div style="width:22px" class="mono">${i + 1}</div><div class="grow"><div class="t">${esc(name)}</div><div class="d">level ${v.level}</div></div><div class="when">${num(v.xp)} xp</div></div>`).join('') || '<p class="muted">No XP yet.</p>'}`,
      `<span class="mono">top 5</span>`)}
  </div>`;
};

/* ── shell ──────────────────────────────────────────────────── */
function render() {
  const [title, sub] = TITLES[S.page] || ['Dashboard', ''];
  $('#page-title').textContent = title;
  $('#page-sub').textContent = sub;
  document.querySelectorAll('.snav').forEach((a) => a.classList.toggle('on', a.dataset.page === S.page));
  const gated = S.page.startsWith('x-') && S.page !== 'x-usage' && (S.g.config.plan || 'free') !== 'raqibx';
  if (gated && planGate(S.page)) return;
  const fn = pages[S.page];
  $('#view').innerHTML = fn ? fn() : '<div class="card">Not built yet.</div>';
  wire();
}

function setPath(path, value) {
  const parts = path.split('.');
  let obj = S.g.config;
  for (let i = 0; i < parts.length - 1; i += 1) obj = obj[parts[i]];
  obj[parts[parts.length - 1]] = value;
}

function wire() {
  document.querySelectorAll('[data-toggle]').forEach((el) => {
    el.addEventListener('click', () => {
      const path = el.dataset.toggle;
      const parts = path.split('.');
      let obj = S.g.config;
      for (let i = 0; i < parts.length - 1; i += 1) obj = obj[parts[i]];
      const key = parts[parts.length - 1];
      obj[key] = !obj[key];
      el.classList.toggle('on', obj[key]);
      save({ [parts[0]]: S.g.config[parts[0]] });
    });
  });
  document.querySelectorAll('[data-goto]').forEach((el) => el.addEventListener('click', () => { S.page = el.dataset.goto; render(); }));
  const up = $('[data-act="upgrade"]');
  if (up) up.addEventListener('click', () => toast('Checkout is not wired yet — plan stays free in this build'));
  const add = $('[data-act="addword"]');
  if (add) add.addEventListener('click', () => {
    const v = $('#newword').value.trim(); if (!v) return;
    S.g.config.automod.bannedWords.push(v); save({ automod: S.g.config.automod }); render();
  });
  document.querySelectorAll('[data-word]').forEach((b) => b.addEventListener('click', () => {
    S.g.config.automod.bannedWords = S.g.config.automod.bannedWords.filter((w) => w !== b.dataset.word);
    save({ automod: S.g.config.automod }); render();
  }));
  const test = $('[data-act="test"]');
  if (test) test.addEventListener('click', () => {
    const text = $('#am-test').value.toLowerCase(); const a = S.g.config.automod;
    const hits = [];
    if (a.blockInvites && /discord\.(gg|com\/invite)/.test(text)) hits.push('invite link');
    a.bannedWords.forEach((w) => { if (text.includes(w.toLowerCase())) hits.push(`banned word: ${w}`); });
    if (a.antiCaps.enabled) { const letters = text.replace(/[^a-z]/g, ''); const caps = text.replace(/[^A-Z]/g, ''); if (letters.length >= a.antiCaps.minLength && caps.length / letters.length > a.antiCaps.percent / 100) hits.push('caps lock'); }
    $('#am-result').innerHTML = hits.length
      ? `<div class="badge badge-bad">would act</div><p style="margin-top:10px;font-size:13px">${esc(hits.join(' · '))} → ${esc(a.action)}${a.action === 'timeout' ? ` for ${a.muteMinutes}m` : ''}</p>`
      : '<div class="badge badge-ok">clean</div><p style="margin-top:10px;font-size:13px;color:var(--dim)">Nothing in this message breaks a rule.</p>';
  });
  const map = {
    'save-automod': () => { const a = S.g.config.automod; a.action = $('#am-action').value; a.muteMinutes = Number($('#am-mute').value) || 10; save({ automod: a }); },
    'save-logging': () => { const l = S.g.config.logging; l.channelId = $('#log-channel').value || null; save({ logging: l }); },
    'save-welcome': () => { const w = S.g.config.welcome; w.channelId = $('#w-channel').value || null; w.message = $('#w-msg').value; save({ welcome: w }); },
    'save-levels': () => { const l = S.g.config.levels; l.minXp = Number($('#xp-min').value) || 15; l.maxXp = Number($('#xp-max').value) || 25; l.cooldownSeconds = Number($('#xp-cool').value) || 60; save({ levels: l }); },
  };
  Object.entries(map).forEach(([act, fn]) => { const b = $(`[data-act="${act}"]`); if (b) b.addEventListener('click', fn); });
}

async function save(patch) {
  try {
    await fetch(`/api/guilds/${S.g.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch) });
    toast('Saved');
  } catch { toast('Could not save'); }
}

async function boot() {
  S.boot = await fetch('/api/bootstrap').then((r) => r.json());
  SHOP = await fetch('/api/backgrounds').then((r) => r.json()).catch(() => ({ items: [], coins: 0 }));
  S.g = S.boot.guild;
  $('#guild-name').textContent = S.g.name;
  $('#guild-meta').textContent = `${num(S.g.members)} members`;
  $('#guild-initial').textContent = S.g.name.slice(0, 1);
  $('#who-name').textContent = S.boot.me?.name || S.boot.mode;
  $('#live').textContent = S.boot.mode === 'demo' ? 'Demo data' : 'Bot online';
  $('#plan-foot').innerHTML = `${S.boot.plans[S.g.config.plan].name} plan · <a href="#" style="color:var(--saffron)">Upgrade</a>`;
  document.querySelectorAll('.snav').forEach((a) => a.addEventListener('click', () => { S.page = a.dataset.page; render(); }));
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-bg]');
    if (!btn) return;
    const item = SHOP.items.find((b) => b.id === btn.dataset.bg);
    const path = item.owned ? 'equip' : 'buy';
    const res = await fetch(`/api/backgrounds/${item.id}/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ guildId: S.g.id }) });
    const data = await res.json();
    if (!res.ok) return toast(data.error || 'That did not work');
    SHOP = data; render(); toast(item.owned ? 'Equipped' : `Bought ${item.name}`);
  });
  render();
}

boot();
