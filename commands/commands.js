const fs = require('fs');
const path = require('path');
const { num } = require('./lib');
const general = require('./general');
const { group, trackPresence } = require('./group');
const { autoviewstatus } = require('./settings');
const ownerCommands = require('./owner');
const { sendWithButtons } = require('./buttons');
const { quoteCard, BRAND } = require('./style');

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
  const total = Object.keys(commands).length;
  const mentions = [`${num(user)}@${user.split('@')[1]}`];
  const quoted = quoteCard(m, owner);
  const tableOf = (t) => [`╭────「 ${t} 」───`, '│◦➛╭───────────────', ...GROUPS[t].map((c, i) => `│◦➛ ${i + 1}. ${prefix}${c}`), '│◦➛╰─────────────', '╰──────────────'].join('\n');
  const cats = Object.keys(GROUPS);
  const header = [`👋 Hey, @${num(user)}`, '', `╭───〔 *${BRAND}* 〕──────┈`, `│✷│▸ *TOTAL PLUGINS*: ${total}`, '╰──────────────────┈⊷'].join('\n');
  const footer = 'ᴡʜᴀᴛꜱᴀᴘᴘ ʙᴏᴛ ʙʏ ᴀᴅᴇᴢ xᴍᴅ';

  if (view === 'menu') {
    const text = [header, '', 'Tap *Browse Categories* to see commands.'].join('\n');
    const rows = [...cats.map((t) => ({ title: `${cap(t)} Menu`, description: `${GROUPS[t].length} commands`, id: `${prefix}${t.toLowerCase()}menu` }))];
    const fallback = `${header}\n\n${table('CATEGORIES', [...cats.map((t) => `${prefix}${t.toLowerCase()}menu`)])}\n\n${footer}`;
    return sendWithButtons(sock, m.key.remoteJid, {
      image: fs.readFileSync(path.join(__dirname, 'bot.jpg')), text, footer, mentions, quoted, fallback,
      list: { button: 'Tap Here!', sections: [{ title: 'Browse Categories', rows }] },
    });
  }
  const body = tableOf(view);
  await sock.sendMessage(m.key.remoteJid, { text: `${header}\n\n${body}\n\n${footer}`, mentions }, { quoted });
}

const commands = {
  ...general,
  ...group,
  ...ownerCommands,
  autoviewstatus,
  menu: (c) => menu(c, 'menu'),
  ...Object.fromEntries(Object.keys(GROUPS).map((t) => [`${t.toLowerCase()}menu`, (c) => menu(c, t)])),
};

module.exports = { commands, trackPresence, GROUPS };
