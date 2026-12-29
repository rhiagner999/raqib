import {
  Client, GatewayIntentBits, Partials, Events, EmbedBuilder, PermissionFlagsBits,
  SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType,
} from 'discord.js';
import { config, log, planAtLeast } from '../config.js';
import { store } from '../store.js';
import { answer } from '../ai/index.js';
import { profileCard, renderProfilePng, avatarDataUri } from './profile.js';
import { PLANS } from '../config.js';

const seen = new Map(); // userId -> [timestamps]
const recent = new Map(); // guildId:userId -> { content, at }

const xpFor = (level) => (level - 1) ** 2 * 60;
const levelFor = (xp) => Math.floor(Math.sqrt(Math.max(xp, 0) / 60)) + 1;

function cfg(guildId) { return store.guild(guildId).config; }

function audit(guildId, entry) { store.activity(guildId, entry); }

async function logTo(guild, family, embed) {
  const c = cfg(guild.id);
  if (!c.logging.enabled || !c.logging.channelId) return;
  if (c.logging.events?.[family] === false) return;
  const ch = guild.channels.cache.get(c.logging.channelId);
  if (ch?.isTextBased()) await ch.send({ embeds: [embed] }).catch(() => {});
}

const commands = [
  new SlashCommandBuilder().setName('ban').setDescription('Ban a member')
    .addUserOption((o) => o.setName('member').setDescription('Who').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Why'))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  new SlashCommandBuilder().setName('kick').setDescription('Kick a member')
    .addUserOption((o) => o.setName('member').setDescription('Who').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Why'))
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
  new SlashCommandBuilder().setName('timeout').setDescription('Timeout a member')
    .addUserOption((o) => o.setName('member').setDescription('Who').setRequired(true))
    .addIntegerOption((o) => o.setName('minutes').setDescription('For how long').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Why'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName('warn').setDescription('Warn a member')
    .addUserOption((o) => o.setName('member').setDescription('Who').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Why').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName('purge').setDescription('Delete recent messages')
    .addIntegerOption((o) => o.setName('count').setDescription('How many (1-100)').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('rank').setDescription('Show XP and level')
    .addUserOption((o) => o.setName('member').setDescription('Whose rank')),
  new SlashCommandBuilder().setName('leaderboard').setDescription('Top members by XP'),
  new SlashCommandBuilder().setName('profile').setDescription('Your Raqib profile card')
    .addUserOption((o) => o.setName('member').setDescription('Whose profile')),
  new SlashCommandBuilder().setName('ask').setDescription('Ask RaqibX about this server')
    .addStringOption((o) => o.setName('question').setDescription('Your question').setRequired(true)),
  new SlashCommandBuilder().setName('digest').setDescription('RaqibX digest for this server'),
  new SlashCommandBuilder().setName('ticketpanel').setDescription('Post the ticket panel here')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName('rolepanel').setDescription('Post a button panel for a role')
    .addRoleOption((o) => o.setName('role').setDescription('Role to hand out').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
].map((c) => c.toJSON());

async function startBot() {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent,
      GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildModeration,
    ],
    partials: [Partials.Message, Partials.Channel, Partials.GuildMember],
  });

  client.once(Events.ClientReady, async (c) => {
    log('bot', `signed in as ${c.user.tag} · ${c.guilds.cache.size} guilds`);
    try { await c.application.commands.set(commands); log('bot', `${commands.length} commands registered`); } catch (e) { log('bot', `command registration failed: ${e.message}`); }
    for (const guild of c.guilds.cache.values()) store.guild(guild.id, { id: guild.id, name: guild.name, icon: guild.iconURL(), members: guild.memberCount });
    store.flush();
  });

  /* ── messages: automod, levels, autoresponders ─────────────── */
  client.on(Events.MessageCreate, async (msg) => {
    if (!msg.inGuild() || msg.author.bot) return;
    const c = cfg(msg.guild.id);
    store.bump(msg.guild.id, 'messages');

    // automod
    if (c.automod.enabled && !msg.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
      const text = msg.content.toLowerCase();
      const hits = [];
      if (c.automod.blockInvites && /discord\.(gg|com\/invite)\//i.test(msg.content)) hits.push('invite link');
      if (c.automod.blockLinks && /https?:\/\//i.test(msg.content) && !c.automod.allowedDomains.some((d) => msg.content.includes(d))) hits.push('link');
      c.automod.bannedWords.forEach((w) => { if (w && text.includes(w.toLowerCase())) hits.push(`word: ${w}`); });
      if (c.automod.antiCaps.enabled) {
        const letters = text.replace(/[^a-z]/g, ''); const caps = text.replace(/[^A-Z]/g, '');
        if (letters.length >= c.automod.antiCaps.minLength && caps.length / letters.length > c.automod.antiCaps.percent / 100) hits.push('caps');
      }
      if (c.automod.antiMention.enabled && msg.mentions.users.size > c.automod.antiMention.maxMentions) hits.push('mention spam');
      if (c.automod.antiSpam.enabled) {
        const key = `${msg.guild.id}:${msg.author.id}`;
        const list = (seen.get(key) || []).filter((t) => Date.now() - t < c.automod.antiSpam.seconds * 1000);
        list.push(Date.now()); seen.set(key, list);
        const prev = recent.get(key);
        if (prev && prev.content === text && Date.now() - prev.at < 8000) hits.push('repeat');
        recent.set(key, { content: text, at: Date.now() });
        if (list.length > c.automod.antiSpam.messages) hits.push('spam');
      }
      if (hits.length) {
        await msg.delete().catch(() => {});
        if (c.automod.action === 'timeout') await msg.member.timeout(c.automod.muteMinutes * 60_000, `automod: ${hits[0]}`).catch(() => {});
        store.bump(msg.guild.id, 'automodActions');
        audit(msg.guild.id, { type: 'automod', title: `${hits[0]} removed`, detail: `#${msg.channel.name} · ${msg.author.tag}${c.automod.action === 'timeout' ? ` · muted ${c.automod.muteMinutes}m` : ''}` });
        const embed = new EmbedBuilder().setColor(0xf2a93b).setTitle('Message removed')
          .setDescription(`${hits.join(', ')} · #${msg.channel.name} · ${msg.author}${c.automod.action === 'timeout' ? ` muted ${c.automod.muteMinutes}m` : ''}`);
        await logTo(msg.guild, 'moderation', embed);
        if (c.automod.notify) {
          const notice = await msg.channel.send({ embeds: [new EmbedBuilder().setColor(0xff7a2f).setDescription(`${msg.author}, that was removed: ${hits[0]}.`)] }).catch(() => null);
          if (notice) setTimeout(() => notice.delete().catch(() => {}), 6000);
        }
        return;
      }
    }

    // levels
    if (c.levels.enabled) {
      const g = store.guild(msg.guild.id);
      const rec = g.levels[msg.author.id] || { xp: 0, level: 1, at: 0 };
      if (Date.now() - (rec.at || 0) > c.levels.cooldownSeconds * 1000) {
        const gain = c.levels.minXp + Math.floor(Math.random() * Math.max(1, c.levels.maxXp - c.levels.minXp));
        rec.xp += gain; rec.at = Date.now();
        const next = levelFor(rec.xp);
        if (next > rec.level) {
          rec.level = next;
          const reward = c.levels.rewards.find((r) => r.level === next && r.roleId);
          if (reward) await msg.member.roles.add(reward.roleId).catch(() => {});
          if (c.levels.announce) {
            const ch = c.levels.announceChannelId ? msg.guild.channels.cache.get(c.levels.announceChannelId) : msg.channel;
            if (ch?.isTextBased()) ch.send(`Level ${next} — ${msg.author}.`).catch(() => {});
          }
          audit(msg.guild.id, { type: 'level', title: `Level ${next} reached`, detail: `${msg.author.username}${reward ? ' · reward role assigned' : ''}` });
        }
        g.levels[msg.author.id] = rec;
        const mult = PLANS[c.plan]?.coinMultiplier || 1;
        g.coins[msg.author.id] = Math.round((g.coins[msg.author.id] || 0) + gain * mult);
        store.bump(msg.guild.id, 'xpGranted');
      }
    }

    // autoresponders
    if (c.autoresponders.enabled) {
      for (const rule of c.autoresponders.rules.filter((r) => r.enabled)) {
        const t = rule.trigger.toLowerCase();
        const hit = rule.match === 'exact' ? msg.content.trim().toLowerCase() === t : msg.content.toLowerCase().includes(t);
        if (hit) { await msg.reply({ content: rule.reply, allowedMentions: { repliedUser: false } }).catch(() => {}); break; }
      }
    }
  });

  /* ── members: welcome, autoroles, log ──────────────────────── */
  client.on(Events.GuildMemberAdd, async (member) => {
    const c = cfg(member.guild.id);
    store.bump(member.guild.id, 'joins');
    for (const roleId of c.roles.autoroles) await member.roles.add(roleId).catch(() => {});
    if (c.welcome.enabled && c.welcome.channelId) {
      const ch = member.guild.channels.cache.get(c.welcome.channelId);
      if (ch?.isTextBased()) {
        const text = c.welcome.message.replace(/\{user\}/g, `${member}`).replace(/\{server\}/g, member.guild.name)
          .replace(/\{count\}/g, member.guild.memberCount).replace(/\{name\}/g, member.user.username);
        if (c.welcome.embed) {
          const tierImg = `${config.publicUrl}/assets/tier-${{ free: 'watcher', pro: 'lamp', raqibx: 'glacier', raqibx_plus: 'nightwatch' }[c.plan] || 'watcher'}.png`;
          await ch.send({ embeds: [new EmbedBuilder().setColor(c.welcome.accent || '#F2A93B').setDescription(text).setThumbnail(tierImg)] }).catch(() => {});
        } else await ch.send(text).catch(() => {});
      }
    }
    audit(member.guild.id, { type: 'member', title: 'Member joined', detail: member.user.tag });
    await logTo(member.guild, 'members', new EmbedBuilder().setColor(0x3dd68c).setDescription(`${member.user.tag} joined · member #${member.guild.memberCount}`));
  });

  client.on(Events.GuildMemberRemove, async (member) => {
    const c = cfg(member.guild.id);
    if (c.welcome.goodbye.enabled && c.welcome.goodbye.channelId) {
      const ch = member.guild.channels.cache.get(c.welcome.goodbye.channelId);
      if (ch?.isTextBased()) ch.send(c.welcome.goodbye.message.replace(/\{name\}/g, member.user.username).replace(/\{server\}/g, member.guild.name)).catch(() => {});
    }
    await logTo(member.guild, 'members', new EmbedBuilder().setColor(0x8b8f9a).setDescription(`${member.user.tag} left`));
  });

  /* ── logging: deletes and edits ────────────────────────────── */
  client.on(Events.MessageDelete, async (msg) => {
    if (!msg.inGuild() || msg.author?.bot) return;
    await logTo(msg.guild, 'messages', new EmbedBuilder().setColor(0xff5a5f)
      .setDescription(`Message deleted in #${msg.channel.name} by ${msg.author?.tag || 'unknown'}`)
      .addFields({ name: 'Content', value: (msg.content || '—').slice(0, 900) }));
  });

  client.on(Events.MessageUpdate, async (_old, msg) => {
    if (!msg.inGuild() || msg.author?.bot || !msg.content) return;
    await logTo(msg.guild, 'messages', new EmbedBuilder().setColor(0x7aa2ff)
      .setDescription(`Message edited in #${msg.channel.name} by ${msg.author.tag}`)
      .addFields({ name: 'Now', value: msg.content.slice(0, 900) }));
  });

  /* ── interactions: commands, tickets, role buttons ─────────── */
  client.on(Events.InteractionCreate, async (i) => {
    try {
      if (i.isButton()) {
        if (i.customId === 'ticket:open') {
          const c = cfg(i.guild.id);
          const existing = Object.entries(store.guild(i.guild.id).tickets).find(([, t]) => t.userId === i.user.id && t.status === 'open');
          if (existing && c.tickets.maxOpenPerUser <= 1) return i.reply({ content: 'You already have a ticket open.', ephemeral: true });
          const ch = await i.guild.channels.create({
            name: `ticket-${i.user.username}`.slice(0, 90), type: ChannelType.GuildText, parent: c.tickets.categoryId || undefined,
            permissionOverwrites: [
              { id: i.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
              { id: i.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
              ...(c.tickets.supportRoleId ? [{ id: c.tickets.supportRoleId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }] : []),
            ],
          });
          const g = store.guild(i.guild.id);
          g.tickets[ch.id] = { userId: i.user.id, user: i.user.username, subject: 'Support request', openedAt: new Date().toISOString(), status: 'open' };
          store.bump(i.guild.id, 'ticketsOpened');
          audit(i.guild.id, { type: 'ticket', title: 'Ticket opened', detail: `${i.user.username} · #${ch.name}` });
          await ch.send({ content: `${i.user} — someone will be with you.`, components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket:close').setLabel('Close ticket').setStyle(ButtonStyle.Secondary))] });
          return i.reply({ content: `Opened ${ch}.`, ephemeral: true });
        }
        if (i.customId === 'ticket:close') {
          const g = store.guild(i.guild.id);
          if (g.tickets[i.channel.id]) { g.tickets[i.channel.id].status = 'closed'; audit(i.guild.id, { type: 'ticket', title: 'Ticket closed', detail: `#${i.channel.name}` }); }
          await i.reply({ content: 'Closing in 5 seconds.' });
          setTimeout(() => i.channel.delete().catch(() => {}), 5000);
          return;
        }
        if (i.customId.startsWith('role:')) {
          const roleId = i.customId.split(':')[1];
          const has = i.member.roles.cache.has(roleId);
          await (has ? i.member.roles.remove(roleId) : i.member.roles.add(roleId)).catch(() => {});
          return i.reply({ content: has ? 'Role removed.' : 'Role added.', ephemeral: true });
        }
        return;
      }

      if (!i.isChatInputCommand()) return;
      const c = cfg(i.guild.id);
      const ephemeral = { ephemeral: true };

      if (i.commandName === 'ban' || i.commandName === 'kick') {
        const user = i.options.getUser('member'); const reason = i.options.getString('reason') || 'no reason given';
        const member = await i.guild.members.fetch(user.id).catch(() => null);
        if (!member) return i.reply({ content: 'That member is not here.', ...ephemeral });
        await (i.commandName === 'ban' ? member.ban({ reason }) : member.kick(reason));
        audit(i.guild.id, { type: 'moderation', title: `${i.commandName} · ${user.tag}`, detail: reason });
        await logTo(i.guild, 'moderation', new EmbedBuilder().setColor(0xf2a93b).setDescription(`${user.tag} was ${i.commandName}ned by ${i.user.tag} · ${reason}`));
        return i.reply({ content: `${user.tag}: ${i.commandName} done.`, ...ephemeral });
      }

      if (i.commandName === 'timeout') {
        const user = i.options.getUser('member'); const minutes = i.options.getInteger('minutes');
        const member = await i.guild.members.fetch(user.id).catch(() => null);
        if (!member) return i.reply({ content: 'That member is not here.', ...ephemeral });
        await member.timeout(minutes * 60_000, i.options.getString('reason') || 'no reason given');
        audit(i.guild.id, { type: 'moderation', title: `Timeout · ${user.tag}`, detail: `${minutes}m` });
        return i.reply({ content: `${user.tag} muted for ${minutes}m.`, ...ephemeral });
      }

      if (i.commandName === 'warn') {
        const user = i.options.getUser('member'); const reason = i.options.getString('reason');
        const g = store.guild(i.guild.id);
        g.warnings[user.id] = g.warnings[user.id] || [];
        g.warnings[user.id].push({ reason, by: i.user.id, at: new Date().toISOString() });
        audit(i.guild.id, { type: 'moderation', title: `Warning · ${user.tag}`, detail: reason });
        return i.reply({ content: `${user.tag} warned (${g.warnings[user.id].length} total).`, ...ephemeral });
      }

      if (i.commandName === 'purge') {
        const count = Math.min(100, Math.max(1, i.options.getInteger('count')));
        const deleted = await i.channel.bulkDelete(count, true);
        audit(i.guild.id, { type: 'moderation', title: 'Purge', detail: `${deleted.size} messages in #${i.channel.name}` });
        return i.reply({ content: `Removed ${deleted.size} messages.`, ...ephemeral });
      }

      if (i.commandName === 'rank') {
        const user = i.options.getUser('member') || i.user;
        const rec = store.guild(i.guild.id).levels[user.id] || { xp: 0, level: 1 };
        const next = xpFor(rec.level + 1);
        return i.reply({ embeds: [new EmbedBuilder().setColor(0xf2a93b).setTitle(user.username)
          .setDescription(`Level ${rec.level} · ${rec.xp} XP\n${next - rec.xp} XP to level ${rec.level + 1}`)] });
      }

      if (i.commandName === 'leaderboard') {
        const top = Object.entries(store.guild(i.guild.id).levels).sort((a, b) => b[1].xp - a[1].xp).slice(0, 10);
        return i.reply({ embeds: [new EmbedBuilder().setColor(0xf2a93b).setTitle('Leaderboard')
          .setDescription(top.map(([id, v], n) => `${n + 1}. <@${id}> — level ${v.level} · ${v.xp} XP`).join('\n') || 'No XP yet.')] });
      }

      if (i.commandName === 'profile') {
        await i.deferReply();
        const user = i.options.getUser('member') || i.user;
        const member = await i.guild.members.fetch(user.id).catch(() => null);
        const g = store.guild(i.guild.id);
        const rec = g.levels[user.id] || { xp: 0, level: 1 };
        const ranked = Object.entries(g.levels).sort((a, b) => b[1].xp - a[1].xp);
        const rank = (ranked.findIndex(([id]) => id === user.id) + 1) || ranked.length + 1;
        const model = {
          name: member?.displayName || user.username,
          avatarUrl: await avatarDataUri(user.displayAvatarURL({ extension: 'png', size: 256 })),
          serverIconUrl: i.guild.iconURL({ extension: 'png', size: 128 }) ? await avatarDataUri(i.guild.iconURL({ extension: 'png', size: 128 })) : '',
          tier: c.plan || 'free', level: rec.level, xp: rec.xp, xpNext: xpFor(rec.level + 1),
          rep: 0, coins: g.coins[user.id] || 0, rank, background: g.profiles?.[user.id]?.equipped || 'ink',
          joined: member?.joinedAt ? member.joinedAt.toISOString().slice(0, 7) : '—',
        };
        const png = await renderProfilePng(model);
        if (png) return i.editReply({ files: [{ attachment: png, name: 'raqib-profile.png' }] });
        return i.editReply({ content: 'Card rendering is unavailable (install @resvg/resvg-js).' });
      }

      if (i.commandName === 'ask' || i.commandName === 'digest') {
        if (!planAtLeast(c.plan, 'raqibx')) return i.reply({ content: 'RaqibX is not active on this server. It is $14.99 a month and covers the AI features in the dashboard and here.', ...ephemeral });
        await i.deferReply();
        const question = i.commandName === 'digest' ? 'Write the weekly digest' : i.options.getString('question');
        const out = await answer(question, store.guild(i.guild.id), client);
        return i.editReply({ embeds: [new EmbedBuilder().setColor(0x5fe3c0).setTitle('RaqibX').setDescription(out.reply).setFooter({ text: `${out.engine} · ${out.tokens} tokens` })] });
      }

      if (i.commandName === 'ticketpanel') {
        await i.channel.send({ embeds: [new EmbedBuilder().setColor(0xf2a93b).setTitle(c.tickets.title).setDescription(c.tickets.body)],
          components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket:open').setLabel('Open a ticket').setStyle(ButtonStyle.Primary))] });
        return i.reply({ content: 'Panel posted.', ...ephemeral });
      }

      if (i.commandName === 'rolepanel') {
        const role = i.options.getRole('role');
        await i.channel.send({ components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`role:${role.id}`).setLabel(role.name).setStyle(ButtonStyle.Secondary))] });
        return i.reply({ content: 'Panel posted.', ...ephemeral });
      }
    } catch (err) {
      log('bot', `interaction failed: ${err.message}`);
      if (i.isRepliable() && !i.replied) i.reply({ content: 'That did not work.', ephemeral: true }).catch(() => {});
    }
  });

  await client.login(config.token);
  return client;
}

export { startBot };
