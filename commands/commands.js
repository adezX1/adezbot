const fs = require('fs');
const path = require('path');
const { num, ids, groupInfo } = require('./lib');
const metaCommand = require('./meta');
const dev = require('./dev');
const prefs = require('./settings');
const { download, search } = require('./download');
const extra = require('./extra');
const more = require('./more');
const apicmds = require('./apicmds');
const { sendWithButtons } = require('./buttons');
const { quoteCard, BRAND } = require('./style');

const presence = new Map();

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

const table = (title, list) => [`*${title}*`, ...list.map((c, i) => `${i + 1}. ${c}`)].join('\n');

const GROUPS = {
  GENERAL: ['menu', 'menu2', 'menu3', 'fullmenu', 'ping', 'alive', 'runtime', 'owner'],
  GROUP: ['meta', 'addmetaai', 'removemetaai', 'add', 'kick', 'promote', 'demote', 'mute', 'unmute', 'close', 'open', 'link', 'revoke', 'tagall', 'hidetag', 'listonline', 'groupinfo', 'groupname', 'gcdesc', 'del', 'poll', 'disap1', 'disap7', 'disap90', 'disapoff', 'approveall', 'rejectall', 'creategc'],
  DOWNLOAD: ['play', 'video', 'yts', 'download', 'ytmp3', 'ytmp4', 'tiktok', 'tikaudio', 'igdl', 'fbdl', 'twtdl', 'soundcloud', 'bilibili', 'douyin', 'pinterest', 'threads', 'reddit', 'vimeo', 'aio', 'gitclone', 'npmdl', 'spotify', 'apk', 'mediafire', 'gdrive'],
  AI: ['ai', 'google', 'quote', 'waifu'],
  TOOLS: ['sticker', 'toimg', 'carbon', 'upload', 'calc', 'jid', 'time', 'dice', 'flip', 'password', 'base64', 'unbase64', 'sha256', 'reverse', 'upper', 'lower', 'length', 'random', 'pick'],
  DEV: ['ss', 'web', 'source', 'headers', 'dns'],
  SETTINGS: ['settings', 'prefix', 'gcpresence', ...prefs.NAMES],
  OWNER: ['restart', 'stats', 'mode', 'block', 'unblock', 'join', 'leave', 'setbio'],
};


function greeting() {
  const h = Number(new Date().toLocaleString('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', hourCycle: 'h23' }));
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 17 && h < 21) return 'Good evening';
  return 'Good night';
}

const menuButtons = (prefix) => [['📜 Full Menu', `${prefix}menu2`], ['👥 Group', `${prefix}groupmenu`], ['🎬 Download', `${prefix}downloadmenu`], ['🔧 Tools', `${prefix}toolsmenu`], ['🏓 Ping', `${prefix}ping`]];

const cap = (t) => t[0] + t.slice(1).toLowerCase();

// view: 'menu' (picture + Browse Categories list), 'full' (menu2, every table),
// 'reply' (menu3, one tap button per category) or a category name
async function menu({ sock, m, prefix, owner }, view) {
  const user = m.key.fromMe ? sock.user.id : m.key.participant || m.key.remoteJid;
  const total = Object.keys(commands).length;
  const mentions = [`${num(user)}@${user.split('@')[1]}`];
  const quoted = quoteCard(m, owner);
  const tableOf = (t) => table(t, GROUPS[t].map((c) => prefix + c));
  const cats = Object.keys(GROUPS);
  const header = [`👋 Hey, @${num(user)}`, '', `╭───〔 *${BRAND}* 〕──────┈`, `│✷│▸ *TOTAL PLUGINS*: ${total}`, '╰──────────────────┈⊷'].join('\n');
  const footer = 'ᴡʜᴀᴛꜱᴀᴘᴘ ʙᴏᴛ ʙʏ ᴀᴅᴇᴢ xᴍᴅ';

  if (view === 'menu') {
    const text = [header, '', 'Tap *Browse Categories* to see commands.', '', 'You can as well use:', `┃ ${prefix}menu2 (Full Text List)`, `┃ ${prefix}menu3 (Interactive Reply Menu)`].join('\n');
    const rows = [...cats.map((t) => ({ title: `${cap(t)} Menu`, description: `${GROUPS[t].length} commands`, id: `${prefix}${t.toLowerCase()}menu` })), { title: 'Full Menu', description: 'Every command', id: `${prefix}menu2` }];
    const fallback = `${header}\n\n${table('CATEGORIES', [...cats.map((t) => `${prefix}${t.toLowerCase()}menu`), `${prefix}menu2`])}\n\n${footer}`;
    return sendWithButtons(sock, m.key.remoteJid, {
      image: fs.readFileSync(path.join(__dirname, 'bot.jpg')), text, footer, mentions, quoted, fallback,
      list: { button: 'Tap Here!', sections: [{ title: 'Browse Categories', rows }] },
    });
  }
  if (view === 'reply') {
    const text = [header, '', 'Tap a category to open it.'].join('\n');
    const fallback = `${header}\n\n${table('CATEGORIES', cats.map((t) => `${prefix}${t.toLowerCase()}menu`))}`;
    return sendWithButtons(sock, m.key.remoteJid, { text, footer, mentions, quoted, fallback, buttons: cats.map((t) => [`${cap(t)}`, `${prefix}${t.toLowerCase()}menu`]) });
  }
  const body = view === 'full' ? cats.map(tableOf).join('\n\n') : tableOf(view);
  await sock.sendMessage(m.key.remoteJid, { text: `${header}\n\n${body}\n\n${footer}`, mentions }, { quoted });
}

const commands = {
  ...extra,
  ...more,
  ...apicmds,
  ...dev,
  ...prefs.commands,
  menu: (c) => menu(c, 'menu'),
  menu2: (c) => menu(c, 'full'),
  fullmenu: (c) => menu(c, 'full'),
  menu3: (c) => menu(c, 'reply'),
  ...Object.fromEntries(Object.keys(GROUPS).map((t) => [`${t.toLowerCase()}menu`, (c) => menu(c, t)])),
  ping: ({ m }) => [`Pong! ${Math.max(0, Date.now() - Number(m.messageTimestamp) * 1000)} ms`],
  addmetaai: (c) => meta(c, ['add', ...c.args]),
  removemetaai: (c) => meta(c, ['remove', ...c.args]),
  meta: (c) => meta(c, c.args),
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
  yts: async ({ args }) => {
    if (!args.length) throw new Error('Type what to search');
    return (await search(args.join(' '))).map((v, i) => `${i + 1}. ${v.title} (${v.duration})\n${v.url}`);
  },
  play: (c) => download(c, c.args.join(' '), 'audio', { searchOk: true }),
  video: (c) => download(c, c.args.join(' '), 'video', { searchOk: true }),
  download: (c) => download(c, c.args.join(' '), 'video', { searchOk: true }),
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

module.exports = { commands, trackPresence, menuButtons };
