const { num, ids, groupInfo } = require('./lib');
const metaCommand = require('./meta');
const { notify } = require('./notify');
const { settings, save } = require('./settings');

const presence = new Map();

const ctx = (m) => m.message?.extendedTextMessage?.contextInfo || {};

async function admin({ sock, m, isOwner }, needBot = true) {
  const g = await groupInfo(sock, m);
  if (!isOwner && !g.senderAdmin) throw new Error('Only group admins or the owner');
  if (needBot && !g.botAdmin) throw new Error('Make the bot a group admin first');
  return g;
}

async function member(c, action, jid) {
  const g = await admin(c);
  if (!jid) throw new Error(action === 'add' ? 'Type the number with country code' : 'Reply to or mention the member');
  if (action === 'demote' && num(jid) === c.owner) throw new Error('I will not demote the owner');
  const [r] = await c.sock.groupParticipantsUpdate(g.jid, [jid], action);
  if (String(r?.status) !== '200') throw new Error(`WhatsApp refused (status ${r?.status})`);
  return ['Done ✅'];
}
const picked = (m) => ctx(m).mentionedJid?.[0] || ctx(m).participant;

const setting = (value, label) => async (c) => {
  const g = await admin(c);
  await c.sock.groupSettingUpdate(g.jid, value);
  return [label];
};

const text = (c) => c.args.join(' ').trim();
const disappearing = (seconds, label) => async (c) => { const g = await admin(c); await c.sock.groupToggleEphemeral(g.jid, seconds); return [label]; };
const requests = (action) => async (c) => {
  const g = await admin(c);
  const list = await c.sock.groupRequestParticipantsList(g.jid);
  if (!list.length) return ['No pending requests'];
  await c.sock.groupRequestParticipantsUpdate(g.jid, list.map((p) => p.jid || p.phone_number), action);
  return [`${action === 'approve' ? 'Approved' : 'Rejected'} ${list.length} request(s) ✅`];
};

const meta = ({ sock, m, isOwner }, args) => {
  const chat = m.key.remoteJid;
  const sender = m.key.fromMe ? sock.user.id : m.key.participant || chat;
  return metaCommand(sock, chat, sender, m, args, isOwner).then(() => null);
};

async function adminGroup({ sock, m, isOwner }, needBot) {
  const g = await groupInfo(sock, m);
  if (!isOwner && !g.senderAdmin) throw new Error('Only group admins or the owner');
  if (needBot && !g.botAdmin) throw new Error('Make the bot a group admin first');
  return g;
}

// Blocks links in a group: deletes them unless the sender is an admin or the owner
const antilinkCommand = async ({ sock, m, args, isOwner, prefix }) => {
  const g = await groupInfo(sock, m);
  if (!isOwner && !g.senderAdmin) throw new Error('Only group admins or the owner');
  const v = (args[0] || '').toLowerCase();
  if (!['on', 'off'].includes(v)) return [`antilink is ${settings.antilink[g.jid] ? 'on' : 'off'}`, `Use: ${prefix}antilink on / off`];
  if (v === 'on') settings.antilink[g.jid] = true; else delete settings.antilink[g.jid];
  save();
  const warn = v === 'on' && !g.botAdmin ? '\n⚠️ Make the bot a group admin so it can delete links.' : '';
  return { notify: { title: v === 'on' ? 'ANTILINK ACTIVATED' : 'ANTILINK DEACTIVATED', message: (v === 'on' ? 'Links sent by members will be deleted.' : 'Members can send links again.') + warn } };
};

const group = {
  meta: (c) => meta(c, c.args),
  addmetaai: (c) => meta(c, ['add', ...c.args]),
  removemetaai: (c) => meta(c, ['remove', ...c.args]),
  add: (c) => { const n = c.args.join('').replace(/\D/g, ''); return member(c, 'add', n.length >= 8 ? `${n}@s.whatsapp.net` : null); },
  promote: (c) => member(c, 'promote', picked(c.m)),
  demote: (c) => member(c, 'demote', picked(c.m)),
  kick: async (c) => {
    const g = await adminGroup(c, true);
    const info = c.m.message?.extendedTextMessage?.contextInfo || {};
    const who = info.mentionedJid?.[0] || info.participant;
    if (!who) throw new Error('Reply to or mention the member');
    const protectedIds = [c.sock.user.id, c.sock.user.lid, c.owner].filter(Boolean).map(num);
    const member = g.meta.participants.find((p) => ids(p).includes(num(who)));
    if ((member ? ids(member) : [num(who)]).some((i) => protectedIds.includes(i))) throw new Error('I will not kick the owner or myself');
    const [r] = await c.sock.groupParticipantsUpdate(g.jid, [who], 'remove');
    if (String(r?.status) !== '200') throw new Error(`WhatsApp refused (status ${r?.status})`);
    return ['Removed ✅'];
  },
  tagall: async (c) => {
    const g = await adminGroup(c, false);
    const mentions = g.meta.participants.map((p) => p.id);
    await c.sock.sendMessage(g.jid, { text: [c.args.join(' ') || 'Attention everyone', ...mentions.map((j) => `@${num(j)}`)].join('\n'), mentions });
  },
  listonline: async (c) => {
    const g = await adminGroup(c, false);
    presence.delete(g.jid);
    await c.sock.presenceSubscribe(g.jid);
    for (const p of g.meta.participants.slice(0, 100)) await c.sock.presenceSubscribe(p.id).catch(() => {});
    await new Promise((r) => setTimeout(r, c.wait ?? 8000));
    const online = [...(presence.get(g.jid) || [])];
    if (!online.length) return ['No members detected online', 'Privacy settings can hide status'];
    await c.sock.sendMessage(g.jid, { text: ['*Online now*', ...online.map((j) => `• @${num(j)}`)].join('\n'), mentions: online });
  },
  mute: setting('announcement', 'Group closed 🔇'),
  unmute: setting('not_announcement', 'Group opened 🔊'),
  link: async (c) => { const g = await admin(c); return [`https://chat.whatsapp.com/${await c.sock.groupInviteCode(g.jid)}`]; },
  revoke: async (c) => { const g = await admin(c); await c.sock.groupRevokeInvite(g.jid); return ['Group link reset ✅']; },
  hidetag: async (c) => {
    const g = await admin(c, false);
    await c.sock.sendMessage(g.jid, { text: c.args.join(' ') || 'Attention', mentions: g.meta.participants.map((p) => p.id) });
  },
  groupinfo: async ({ sock, m }) => { const g = await groupInfo(sock, m); return [g.meta.subject, `Members: ${g.meta.participants.length}`, `Admins: ${g.meta.participants.filter((p) => p.admin).length}`]; },
  del: async (c) => {
    const i = ctx(c.m);
    if (!i.stanzaId) throw new Error('Reply to the message to delete');
    const mine = [c.sock.user.id, c.sock.user.lid].filter(Boolean).map(num).includes(num(i.participant));
    if (c.m.key.remoteJid.endsWith('@g.us')) await admin(c, !mine);
    else if (!c.isOwner || !mine) throw new Error('I can only delete my own messages here');
    await c.sock.sendMessage(c.m.key.remoteJid, { delete: { remoteJid: c.m.key.remoteJid, id: i.stanzaId, participant: i.participant, fromMe: mine } });
  },
  groupname: async (c) => { const g = await admin(c); if (!text(c)) throw new Error('Type the new name'); await c.sock.groupUpdateSubject(g.jid, text(c).slice(0, 100)); return ['Name changed ✅']; },
  gcdesc: async (c) => { const g = await admin(c); await c.sock.groupUpdateDescription(g.jid, text(c).slice(0, 2000)); return ['Description changed ✅']; },
  close: setting('announcement', 'Group closed 🔇'),
  open: setting('not_announcement', 'Group opened 🔊'),
  disap1: disappearing(86400, 'Disappearing messages: 24 hours'),
  disap7: disappearing(604800, 'Disappearing messages: 7 days'),
  disap90: disappearing(7776000, 'Disappearing messages: 90 days'),
  disapoff: disappearing(0, 'Disappearing messages: off'),
  approveall: requests('approve'),
  rejectall: requests('reject'),
  poll: async (c) => {
    const [question, ...options] = text(c).split('|').map((s) => s.trim()).filter(Boolean);
    if (!question || options.length < 2 || options.length > 12) throw new Error('Example: .poll Best day? | Friday | Saturday');
    await c.sock.sendMessage(c.m.key.remoteJid, { poll: { name: question, values: options, selectableCount: 1 } });
  },
  creategc: async (c) => {
    if (!c.isOwner) throw new Error('Owner only');
    if (!text(c)) throw new Error('Type the group name');
    const g = await c.sock.groupCreate(text(c).slice(0, 100), []);
    return [`Created: ${g.subject}`, `https://chat.whatsapp.com/${await c.sock.groupInviteCode(g.id)}`];
  },

  antilink: antilinkCommand,
};

function trackPresence(sock) {
  sock.ev.on('presence.update', ({ id, presences }) => {
    if (!id.endsWith('@g.us')) return;
    const set = presence.get(id) || new Set();
    for (const [who, p] of Object.entries(presences)) {
      if (['available', 'composing', 'recording'].includes(p.lastKnownPresence)) set.add(who);
    }
    presence.set(id, set);
  });
}

module.exports = { group, trackPresence };
