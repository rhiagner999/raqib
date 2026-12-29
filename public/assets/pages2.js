/* Raqib dashboard — remaining pages. Loaded after app.js. */
Object.assign(pages, {
  moderation: () => `<div class="grid g23">
      ${card('Recent moderation', S.g.activity.filter((a) => a.type === 'automod' || a.type === 'config').slice(0, 6)
        .map((a) => `<div class="row"><div class="grow"><div class="t">${esc(a.title)}</div><div class="d">${esc(a.detail)}</div></div><div class="when">${when(a.at)}</div></div>`).join('') || '<p class="muted">Nothing yet.</p>')}
      ${card('Commands', `<div class="row"><div class="grow"><div class="t">/ban /kick /timeout</div><div class="d">with a reason, written to the log</div></div><span class="badge">staff</span></div>
        <div class="row"><div class="grow"><div class="t">/warn /warnings</div><div class="d">stored per member, shown in the dashboard</div></div><span class="badge">staff</span></div>
        <div class="row"><div class="grow"><div class="t">/purge /slowmode</div><div class="d">bulk clean-up with an audit line</div></div><span class="badge">staff</span></div>`)}
    </div>`,

  roles: () => `${card('Autoroles on join', `<div class="chips">${(S.g.config.roles.autoroles.length ? S.g.config.roles.autoroles : ['Members']).map((r) => `<span class="wordchip">${esc(r)}</span>`).join('')}</div>
      <p style="color:var(--dim);font-size:13px;margin-top:14px">Roles are added the moment a member joins.</p>`)}
    ${card('Button panels', `<div class="row"><div class="grow"><div class="t">Pick your roles</div><div class="d">#start-here · 6 buttons · 412 presses</div></div><span class="badge badge-ok">live</span></div>
      <div class="row"><div class="grow"><div class="t">Notifications</div><div class="d">#roles · 3 buttons · 128 presses</div></div><span class="badge badge-ok">live</span></div>
      <button class="btn btn-ghost btn-sm" style="margin-top:16px">New panel</button>`)}`,

  tickets: () => `<div class="grid g4">
      ${statCard('Open', Object.values(S.g.tickets).filter((t) => t.status === 'open').length, 'waiting on staff')}
      ${statCard('Closed · 30d', num(S.g.counters.ticketsOpened - Object.values(S.g.tickets).filter((t) => t.status === 'open').length), 'with transcripts')}
      ${statCard('Median first reply', '6m', 'last 30 days')}
      ${statCard('RaqibX summaries', '38', 'on RaqibX')}
    </div>
    ${card('Tickets', `<table><thead><tr><th>#</th><th>Subject</th><th>Member</th><th>Opened</th><th>Status</th></tr></thead><tbody>
      ${Object.entries(S.g.tickets).map(([id, t]) => `<tr><td class="mono-cell">${esc(id)}</td><td>${esc(t.subject)}</td><td>${esc(t.user)}</td><td class="muted">${when(t.openedAt)}</td><td><span class="badge ${t.status === 'open' ? 'badge-lamp' : ''}">${esc(t.status)}</span></td></tr>`).join('')}
    </tbody></table>`, `<span class="mono">${Object.keys(S.g.tickets).length} total</span>`)}`,

  autoresponders: () => card('Rules', `<table><thead><tr><th>Trigger</th><th>Match</th><th>Reply</th><th></th></tr></thead><tbody>
      ${S.g.config.autoresponders.rules.map((r) => `<tr><td class="mono-cell">${esc(r.trigger)}</td><td class="muted">${esc(r.match)}</td><td>${esc(r.reply)}</td><td><span class="badge ${r.enabled ? 'badge-ok' : ''}">${r.enabled ? 'on' : 'off'}</span></td></tr>`).join('')}
    </tbody></table>`, `<span class="mono">${S.g.config.autoresponders.rules.length} rules</span>`),

  giveaways: () => card('Giveaways', `<table><thead><tr><th>Prize</th><th>Channel</th><th>Ends</th><th>Entries</th><th>Status</th></tr></thead><tbody>
      ${Object.entries(S.g.giveaways).map(([id, g]) => `<tr><td>${esc(g.prize)}</td><td class="muted">${esc(g.channel)}</td><td class="muted">${when(g.endsAt)}</td><td class="mono-cell">${num(g.entries)}</td><td><span class="badge ${g.status === 'running' ? 'badge-lamp' : ''}">${esc(g.status)}</span></td></tr>`).join('')}
    </tbody></table>
    <p style="color:var(--dim);font-size:13px;margin-top:16px">Entry is a button press. Raqib records who entered, so a reroll is instant.</p>`),

  voice: () => card('Temp voice', `${toggleRow('Join to create', 'A member joins the hub, Raqib makes them a room', Boolean(S.g.config.voice.hubChannelId), 'voice.enabled')}
      ${field('Hub channel', `<select><option>not set</option><option>Join to create</option></select>`)}
      ${field('Room name', `<input type="text" value="${esc(S.g.config.voice.nameTemplate)}">`, '{user} is replaced with the member name')}
      <button class="btn btn-primary btn-sm" data-act="save-voice">Save changes</button>`),

  'x-assistant': () => `<div class="grid g23">
      <div class="card"><div class="ch"><h3>Ask RaqibX</h3><span class="badge badge-glacier">AI</span></div>
        <div class="chat" id="chat">
          <div class="msg ai"><div class="av">RX</div><div class="body">I can read this server: moderation, joins and raids, tickets, levels, and the weekly digest. Ask about one, or ask me to draft a rule.</div></div>
        </div>
        <div class="composer"><input id="ask" type="text" placeholder="Why did joins spike last night?"><button class="btn btn-glacier btn-sm" data-act="ask">Ask</button></div>
        <div class="suggest"><button data-q="What did automod do this week?">Automod this week</button><button data-q="Any raid risk?">Raid risk</button><button data-q="Open tickets">Open tickets</button><button data-q="Write the weekly digest">Digest</button></div>
      </div>
      <div>${card('What it can read', `${['Server counters', 'Automod actions', 'Open tickets', 'Levels and XP', 'Audit trail'].map((x) => `<div class="row"><div class="grow"><div class="t">${x}</div></div><span class="badge badge-ok">read</span></div>`).join('')}
        <p style="color:var(--dim);font-size:12.5px;margin-top:14px">It never acts on its own. Anything that changes the server comes back as a proposal you confirm.</p>`)}
        ${card('Engine', `<div class="row"><div class="grow"><div class="t">${S.boot.ai.configured ? 'Model connected' : 'Local engine'}</div><div class="d">${S.boot.ai.configured ? 'AI_API_KEY is set' : 'No AI_API_KEY — answers come from the server data itself'}</div></div><span class="badge">${S.boot.ai.configured ? 'model' : 'local'}</span></div>`)}
      </div>
    </div>`,

  'x-moderation': () => `${card('Review queue', `<table><thead><tr><th>Message</th><th>Verdict</th><th>Reason</th><th>Action</th></tr></thead><tbody>
      <tr><td>discord.gg/x9k2 — "join my server"</td><td><span class="badge badge-bad">remove</span></td><td>Invite link, third offence</td><td class="muted">mute 10m</td></tr>
      <tr><td>"free nitro here" ×3</td><td><span class="badge badge-bad">remove</span></td><td>Scam pattern, new account</td><td class="muted">ban queued</td></tr>
      <tr><td>all caps rant in #general</td><td><span class="badge">allow</span></td><td>Caps, but a member in good standing</td><td class="muted">none</td></tr>
      <tr><td>40 joins in 7 minutes</td><td><span class="badge badge-bad">raid</span></td><td>38 accounts under 7 days old, no avatars</td><td class="muted">38 bans queued</td></tr>
    </tbody></table>`, `<span class="badge badge-glacier">4 waiting</span>`)}
    ${card('Rules in plain language', `<textarea placeholder="Delete crypto spam and mute repeat senders for an hour."></textarea>
      <div style="display:flex;gap:10px;margin-top:12px"><button class="btn btn-glacier btn-sm" data-act="nlrule">Write the rule</button><span class="mono" style="align-self:center">becomes automod config</span></div>`)}`,

  'x-digest': () => `<div class="card"><div class="ch"><h3>Tonight's digest</h3><span class="badge badge-glacier">drafts at 21:00</span></div>
      <div style="background:#0A1412;border:1px solid rgba(95,227,192,.25);border-radius:12px;padding:18px;font-size:13.5px;line-height:1.75;color:#D8F3EA">
        <b>Raqib · daily</b><br>
        Messages: ${num(Object.values(S.g.daily).slice(-1)[0]?.messages || 0)} yesterday, ${num(Object.values(S.g.daily).slice(-2)[0]?.messages || 0)} the day before.<br>
        Joins: ${num(Object.values(S.g.daily).slice(-1)[0]?.joins || 0)}. One burst, 38 accounts queued.<br>
        Automod: ${num(Object.values(S.g.daily).slice(-1)[0]?.automodActions || 0)} actions, mostly invite links.<br>
        Tickets: ${Object.values(S.g.tickets).filter((t) => t.status === 'open').length} open, oldest 1h 2m.<br>
        Nothing needs a human tonight.
      </div>
      <div style="display:flex;gap:10px;margin-top:16px"><button class="btn btn-ghost btn-sm">Send to #staff</button><button class="btn btn-ghost btn-sm">Change time</button></div></div>`,

  'x-usage': () => `<div class="grid g4">
      ${statCard('Tokens used', `${(S.boot.ai.tokensUsed / 1e6).toFixed(2)}M`, `of ${(S.boot.ai.quota / 1e6).toFixed(0)}M`)}
      ${statCard('Plan', S.boot.plans[S.g.config.plan].name, `$${S.boot.plans[S.g.config.plan].price} / server`)}
      ${statCard('Answers', '1,204', 'this month')}
      ${statCard('Avg per answer', '1.0k', 'tokens')}
    </div>
    ${card('Features on this server', S.boot.ai.features.map((f) => `<div class="row"><div class="grow"><div class="t">${esc(f.name)}</div><div class="d">${esc(f.line)}</div></div><span class="badge">${esc(f.where)}</span><span class="badge badge-ok">on</span></div>`).join(''), `<span class="badge badge-glacier">RaqibX</span>`)}`,

  cards: () => `<div class="grid g4" id="shop">
    ${SHOP.items.map((b) => `<div class="card" style="border-color:${b.equipped ? 'rgba(242,169,59,.45)' : 'var(--line)'}">
      <img src="/api/backgrounds/${b.id}/preview.svg" alt="" style="width:100%;border-radius:12px;border:1px solid var(--line)">
      <div style="display:flex;align-items:center;gap:8px;margin-top:12px"><b style="font-size:14px">${esc(b.name)}</b>
        ${b.equipped ? '<span class="badge badge-lamp">equipped</span>' : b.owned ? '<span class="badge badge-ok">owned</span>' : `<span class="badge">${b.price} coins</span>`}</div>
      <div class="d" style="color:var(--dim);font-size:12px;margin-top:4px">${esc(b.note)}</div>
      <button class="btn ${b.equipped ? 'btn-ghost' : 'btn-primary'} btn-sm" style="margin-top:12px" data-bg="${b.id}" ${b.equipped ? 'disabled' : ''}>
        ${b.equipped ? 'Active' : b.owned ? 'Equip' : `Buy · ${b.price}`}</button>
    </div>`).join('')}
  </div>
  ${card('Your balance', `<div class="row"><div class="grow"><div class="t">Coins</div><div class="d">earned with XP, multiplied by your plan</div></div><span class="mono-cell">${num(SHOP.coins)}</span></div>
    <p style="color:var(--dim);font-size:12.5px;margin-top:12px">A background costs 250–1,500 coins, so a few weeks of chatting buys one.</p>`)}`,

  settings: () => `<div class="grid g2">
      ${card('Plan', `<div class="row"><div class="grow"><div class="t">${S.boot.plans[S.g.config.plan].name}</div><div class="d">${S.g.config.plan === 'raqibx' ? 'AI on both surfaces, 10M tokens' : 'core modules only'}</div></div><button class="btn btn-primary btn-sm" data-act="upgrade">Change plan</button></div>
        <p style="color:var(--dim);font-size:12.5px;margin-top:14px">Checkout is not wired in this build. Plans are stored per server so the gating is real.</p>`)}
      ${card('Backup', `<p style="color:var(--text-2);font-size:13.5px">One JSON file holds every setting, level and ticket. Export it, keep it, or restore it on another server.</p>
        <div style="display:flex;gap:10px;margin-top:16px"><button class="btn btn-ghost btn-sm" data-act="export">Export settings</button><button class="btn btn-ghost btn-sm">Restore</button></div>`)}
      ${card('Danger zone', `<p style="color:var(--dim);font-size:13.5px">Removing Raqib deletes the store for this server. Discord keeps its own audit log.</p>
        <button class="btn btn-danger btn-sm" style="margin-top:16px">Remove Raqib</button>`)}
    </div>`,

  audit: () => card('Audit trail', `<table><thead><tr><th>When</th><th>Who</th><th>What changed</th></tr></thead><tbody>
      ${S.g.audit.map((a) => `<tr><td class="muted">${when(a.at)}</td><td>${esc(a.actor)}</td><td class="mono-cell">${esc(a.detail)}</td></tr>`).join('')}
    </tbody></table>`, `<span class="mono">${S.g.audit.length} entries</span>`),
});

/* chat wiring */
document.addEventListener('click', async (e) => {
  const q = e.target.closest('[data-q]');
  if (q) { $('#ask').value = q.dataset.q; document.querySelector('[data-act="ask"]').click(); }
  if (e.target.matches('[data-act="ask"]')) {
    const input = $('#ask'); const text = input.value.trim(); if (!text) return;
    const chat = $('#chat');
    chat.insertAdjacentHTML('beforeend', `<div class="msg me"><div class="av">YOU</div><div class="body">${esc(text)}</div></div>`);
    input.value = '';
    chat.insertAdjacentHTML('beforeend', '<div class="msg ai" id="thinking"><div class="av">RX</div><div class="body">Reading the server…</div></div>');
    chat.scrollTop = chat.scrollHeight;
    try {
      const r = await fetch('/api/ai/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: text, guildId: S.g.id }) });
      const d = await r.json();
      $('#thinking').remove();
      chat.insertAdjacentHTML('beforeend', `<div class="msg ai"><div class="av">RX</div><div class="body">${esc(d.reply || d.error || 'No answer.')}<div class="mono" style="margin-top:8px">${esc(d.engine || 'error')} · ${num(d.tokens || 0)} tokens</div></div></div>`);
    } catch {
      $('#thinking').remove();
      chat.insertAdjacentHTML('beforeend', '<div class="msg ai"><div class="av">RX</div><div class="body">The request did not complete.</div></div>');
    }
    chat.scrollTop = chat.scrollHeight;
  }
});

if (typeof S !== 'undefined' && S.boot) render();

function badgeSvg(tier) {
  const c = { ash: '#8B8F9A', lamp: '#F2A93B', glacier: '#5FE3C0', ember: '#FF7A2F' }[tier] || '#8B8F9A';
  const open = { ash: 1, lamp: 1.5, glacier: 2, ember: 2.6 }[tier] || 1;
  const rings = { ash: 0, lamp: 0, glacier: 1, ember: 2 }[tier] || 0;
  return `<svg viewBox="0 0 100 100" width="54" height="54" style="flex:0 0 auto">
    <circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="3"/>
    ${rings >= 1 ? `<circle cx="50" cy="50" r="24" fill="none" stroke="${c}" stroke-width="1.4" opacity=".5"/>` : ''}
    ${rings >= 2 ? `<circle cx="50" cy="50" r="16" fill="none" stroke="${c}" stroke-width="1.2" opacity=".35"/>` : ''}
    <path d="M${50 - 26} 50c8-${8 * open} 17-${11 * open} 26-${11 * open}s18 ${3 * open} 26 ${11 * open}c-8 ${8 * open}-17 ${11 * open}-26 ${11 * open}s-18 -${3 * open}-26 -${11 * open}Z" fill="none" stroke="${c}" stroke-width="3"/>
    <circle cx="50" cy="50" r="${5 + open}" fill="${c}"/>
  </svg>`;
}

pages.plans = () => {
  const plans = S.boot.plans;
  const order = ['free', 'pro', 'raqibx', 'raqibx_plus'];
  const current = S.g.config.plan || 'free';
  return `<div class="grid g4">
    ${order.map((k) => {
      const p = plans[k];
      const isNow = k === current;
      return `<div class="card" style="border-color:${isNow ? 'rgba(242,169,59,.45)' : 'var(--line)'}">
        <div style="display:flex;align-items:center;gap:12px">${window.medallionFor(k, 76)}
          <div><div style="font-weight:600;font-size:15px">${esc(p.name)}</div><div class="mono">${isNow ? 'current plan' : `$${p.price} / server`}</div></div>
        </div>
        <div style="margin-top:16px;display:grid;gap:7px;font-size:12.5px;color:var(--text-2)">
          <div>Coins ×${p.coinMultiplier}</div>
          <div>${p.servers} server${p.servers > 1 ? 's' : ''}</div>
          <div>Logs kept ${p.logRetentionDays} days</div>
          <div>${p.aiTokens ? `${(p.aiTokens / 1e6)}M AI tokens · ${p.aiDailyMessages} AI messages/day` : 'no AI layer'}</div>
          <div>${esc(p.support)} support</div>
        </div>
        <button class="btn ${isNow ? 'btn-ghost' : 'btn-primary'} btn-sm" style="margin-top:16px" data-act="upgrade" ${isNow ? 'disabled' : ''}>${isNow ? 'Active' : `Switch to ${esc(p.name)}`}</button>
      </div>`;
    }).join('')}
  </div>
  ${card('What a badge unlocks', `<div class="row"><div class="grow"><div class="t">Coins and XP</div><div class="d">multiplier applied to every earn event, per server</div></div><span class="badge">×1 → ×3</span></div>
    <div class="row"><div class="grow"><div class="t">Daily AI limit</div><div class="d">RaqibX answers per day before it asks you to top up</div></div><span class="badge badge-glacier">0 → 2,000</span></div>
    <div class="row"><div class="grow"><div class="t">Log retention</div><div class="d">how far back the dashboard and audit trail reach</div></div><span class="badge">7 → 365 days</span></div>
    <div class="row"><div class="grow"><div class="t">Server slots</div><div class="d">how many servers one subscription covers</div></div><span class="badge">1 → 25</span></div>`, '<span class="mono">wired in src/config.js</span>')}`;
};
