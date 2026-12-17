const fs = require('fs');
const path = require('path');
const { num } = require('./lib');
const general = require('./general');
const { group, trackPresence } = require('./group');
const { autoviewstatus } = require('./settings');
const ownerCommands = require('./owner');
const { sendWithButtons } = require('./buttons');
const { quoteCard, BRAND } = require('./style');

// Menu picture: set BOT_IMAGE_URL to your own link. It is fetched once, then reused for every menu.
const BOT_IMAGE_URL = process.env.BOT_IMAGE_URL || 'https://files.catbox.moe/czqwsn.jpg';

const SUPPORT = process.env.SUPPORT_LINK || 'wa.me/adeztech';

const table = (title, list) => [`*${title}*`, ...list.map((c, i) => `${i + 1}. ${c}`)].join('\n');

const GROUPS = {
  GENERAL: ['menu', ...Object.keys(general)],
  GROUP: Object.keys(group),
  OWNER: [...Object.keys(ownerCommands), 'autoviewstatus'],
};

const cap = (t) => t[0] + t.slice(1).toLowerCase();

// view: 'menu' (picture + Browse Categories list) or a category name
async function menu({ sock, m, prefix, owner }, view) {
  const user = m.key.fromMe ? sock.user.id : m.key.participant || m.key.remoteJid;
  const total = new Set(Object.values(GROUPS).flat()).size;
  const mentions = [`${num(user)}@${user.split('@')[1]}`];
  const quoted = quoteCard(m, owner);
  const tableOf = (t) => [`╭────「 ${t} 」───`, '│◦➛╭───────────────', ...GROUPS[t].map((c, i) => `│◦➛ ${i + 1}. ${prefix}${c}`), '│◦➛╰─────────────', '╰──────────────'].join('\n');
  const cats = Object.keys(GROUPS);
  const header = [`👋 Hey, @${num(user)}`, '', `╭───〔 *${BRAND}* 〕──────┈`, `│✷│▸ *TOTAL PLUGINS*: ${total}`, '╰──────────────────┈⊷'].join('\n');
  const footer = 'ᴡʜᴀᴛꜱᴀᴘᴘ ʙᴏᴛ ʙʏ ᴀᴅᴇᴢ xᴍᴅ';
  const support = `💬 Support: ${SUPPORT}`;

  if (view === 'menu') {
    const text = [header, '', 'Tap *Browse Categories* to see commands.', '', `💬 Support: ${SUPPORT}`].join('\n');
    const rows = [...cats.map((t) => ({ title: t === 'AI' ? 'AI' : cap(t), description: `${GROUPS[t].length} commands`, id: `${prefix}menu ${t.toLowerCase()}` }))];
    const fallback = `${header}\n\n${table('CATEGORIES', [...cats.map((t) => `${prefix}menu ${t.toLowerCase()}`)])}\n\n${support}\n${footer}`;
    return sendWithButtons(sock, m.key.remoteJid, {
      image: { url: BOT_IMAGE_URL }, fallbackImage: fs.readFileSync(path.join(__dirname, 'bot.jpg')), text, footer, mentions, quoted, fallback,
      list: { button: 'Tap Here!', sections: Array.from({ length: Math.ceil(rows.length / 10) }, (_, i) => ({ title: i ? `More Categories ${i + 1}` : 'Browse Categories', rows: rows.slice(i * 10, i * 10 + 10) })) },
    });
  }
  const body = tableOf(view);
  await sock.sendMessage(m.key.remoteJid, { text: `${header}\n\n${body}\n\n${support}\n${footer}`, mentions }, { quoted });
}

const commands = {
  ...general,
  ...group,
  ...ownerCommands,
  autoviewstatus,
  // One menu command: .menu shows the categories, .menu <category> shows that category
  menu: (c) => { const t = String(c.args?.[0] || '').toUpperCase(); return menu(c, Object.hasOwn(GROUPS, t) ? t : 'menu'); },
};

module.exports = { commands, trackPresence, GROUPS };
