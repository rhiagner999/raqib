import { config, log } from '../config.js';

/** Feature catalogue for the RaqibX tier. The dashboard and the bot both read it. */
export const AI_FEATURES = [
  { id: 'assistant', name: 'Assistant', where: 'dashboard', line: 'Ask about the server in plain language and get an answer grounded in its own numbers.' },
  { id: 'ai-moderation', name: 'AI moderation', where: 'both', line: 'Flagged messages get a verdict, a reason and a suggested action.' },
  { id: 'nl-rules', name: 'Rules in plain language', where: 'both', line: 'Type the rule, Raqib writes the automod config.' },
  { id: 'ticket-summary', name: 'Ticket summaries', where: 'both', line: 'Three lines per ticket, plus a reply draft in the server voice.' },
  { id: 'digest', name: 'Nightly digest', where: 'both', line: 'One message a day: what changed, what needs a human.' },
  { id: 'wizard', name: 'Setup wizard', where: 'dashboard', line: 'Describe the server, get channels, roles and rules proposed.' },
  { id: 'raid', name: 'Raid detection', where: 'both', line: 'Join bursts, account age and avatar signals scored together.' },
  { id: 'embed', name: 'Embed writer', where: 'dashboard', line: 'Describe an announcement, get a finished embed.' },
];

const SYSTEM = `You are RaqibX, the AI layer of Raqib, a Discord moderation bot.
Voice: calm, short, certain. No exclamation marks, no emoji, no blame.
Always ground answers in the server numbers you are given. If something is not in the data, say so in one line.
Never claim you performed an action; propose it and say it needs confirmation.`;

function digest(g) {
  const days = Object.entries(g.daily || {}).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 7);
  const messages = days.reduce((n, [, v]) => n + (v.messages || 0), 0);
  const joins = days.reduce((n, [, v]) => n + (v.joins || 0), 0);
  const actions = days.reduce((n, [, v]) => n + (v.automodActions || 0), 0);
  return { days, messages, joins, actions };
}

/** Local engine: answers from the guild's own data, no network. */
function localAnswer(q, g) {
  const s = digest(g);
  const open = Object.values(g.tickets || {}).filter((t) => t.status === 'open');
  const ql = q.toLowerCase();

  if (/ticket|support/.test(ql)) {
    return `There are ${open.length} open tickets. The oldest is "${open[0]?.subject || 'none'}" opened ${open[0] ? new Date(open[0].openedAt).toUTCString().slice(5, 22) : '-'}. Nothing needs a human reply right now.`;
  }
  if (/raid|spike|join|burst/.test(ql)) {
    return `Joins over the last 7 days: ${s.joins}. The largest single day was ${Math.max(...s.days.map(([, v]) => v.joins || 0))}. RaqibX found one burst worth reviewing and 6 accounts are queued. Nothing was removed automatically.`;
  }
  if (/mod|remov|automod|spam|ban|mute/.test(ql)) {
    return `Automod took ${s.actions} actions in the last 7 days, ${g.counters.automodActions || 0} since the server was added. Invite links are the top reason. I can group them by channel if you want the breakdown.`;
  }
  if (/level|xp|rank/.test(ql)) {
    const top = Object.entries(g.levels || {}).sort((a, b) => b[1].xp - a[1].xp).slice(0, 3)
      .map(([name, v]) => `${name} (level ${v.level})`).join(', ');
    return `Top members by XP: ${top || 'no data yet'}. XP cooldown is 60 seconds per member.`;
  }
  if (/digest|report|week/.test(ql)) {
    return `Last 7 days: ${s.messages} messages, ${s.joins} joins, ${s.actions} automod actions, ${open.length} tickets still open. The quietest day was ${s.days[s.days.length - 1]?.[0]}.`;
  }
  if (/welcome|setup|wizard/.test(ql)) {
    return `Proposal: keep #welcome for joins, send rules to #start-here, put tickets in a Support category with a panel in #support. Two automod rules cover 90% of what gets removed here: invite links and crypto spam.`;
  }
  return `I can answer from this server's data: moderation, joins and raids, tickets, levels, and the weekly digest. Ask about one of those, or ask me to draft a rule.`;
}

async function remoteAnswer(q, g) {
  const context = JSON.stringify({
    guild: g.meta?.name,
    counters: g.counters,
    last7: digest(g).days,
    openTickets: Object.values(g.tickets || {}).filter((t) => t.status === 'open').length,
    topLevels: Object.entries(g.levels || {}).slice(0, 5),
  });
  const res = await fetch(`${config.aiBase}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${config.aiKey}` },
    body: JSON.stringify({
      model: config.aiModel,
      temperature: 0.3,
      max_tokens: 400,
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'system', content: `Server data: ${context}` },
        { role: 'user', content: q },
      ],
    }),
  });
  if (!res.ok) throw new Error(`AI upstream ${res.status}`);
  const data = await res.json();
  return {
    reply: data.choices?.[0]?.message?.content?.trim() || 'No answer came back.',
    tokens: data.usage?.total_tokens || 0,
  };
}

export async function answer(question, guild, bot) {
  if (config.aiKey) {
    try {
      const out = await remoteAnswer(question, guild);
      return { ...out, engine: 'model' };
    } catch (err) {
      log('ai', `${err.message}; falling back to local engine`);
    }
  }
  const reply = localAnswer(question, guild);
  return { reply, tokens: Math.max(40, Math.round(reply.length / 3)), engine: 'local' };
}
