// Look and feel shared by every reply: the quoted contact card and the owner's contact card.
const crypto = require('crypto');

const OWNER_NAME = 'Arnold Adez';
const BRAND = 'ADEZ XMD';
// Name shown on the quoted contact card above every reply (change with the QUOTE_NAME variable)
const QUOTE_NAME = process.env.QUOTE_NAME || BRAND;

// vCard with WhatsApp business fields, so WhatsApp can show "Business account", Message and View business
const vcard = (owner) => [
  'BEGIN:VCARD',
  'VERSION:3.0',
  `N:;${OWNER_NAME};;;`,
  `FN:${OWNER_NAME}`,
  `ORG:${OWNER_NAME};`,
  `item1.TEL;waid=${owner}:+${owner}`,
  'item1.X-ABLabel:Mobile',
  `X-WA-BIZ-NAME:${OWNER_NAME}`,
  `X-WA-BIZ-DESCRIPTION:${BRAND}`,
  'END:VCARD',
].join('\n');

// A contact card used as the quoted message above each reply (shows "Contact: Arnold Adez")
function quoteCard(m, owner) {
  return {
    card: true,
    key: { remoteJid: m.key.remoteJid, fromMe: false, participant: `${owner}@s.whatsapp.net`, id: `ADEZ${crypto.randomBytes(8).toString('hex').toUpperCase()}` },
    message: { contactMessage: { displayName: QUOTE_NAME, vcard: vcard(owner).replace(`FN:${OWNER_NAME}`, `FN:${QUOTE_NAME}`) } },
  };
}


// Plugins write replies as "╭─❏ 「 TITLE」 ... ╰─── > ©Powered By ...". This turns that into the table style used
// by the menu and the bot's own replies, for every message the bot sends (text and captions).
const OLD_FOOTER = /^>\s*©.*(?:𝐀𝐃𝐄𝐙|ADEZ).*$/u;
function restyleText(text) {
  if (typeof text !== 'string' || !text.includes('╭─❏')) return text;
  return text.split('\n').map((line) => {
    const head = line.match(/^╭─❏\s*「\s*(.*?)\s*」\s*$/u);
    if (head) return `╭────「 ${head[1]} 」───`;
    if (/^╰─+$/.test(line)) return '╰──────────────';
    if (OLD_FOOTER.test(line.trim())) return 'ᴘᴏᴡᴇʀᴇᴅ ʙʏ ᴀᴅᴇᴢ ᴛᴇᴄʜ';
    if (line.trim() === '├') return null;
    const body = line.match(/^[│├]\s(.*)$/u);
    if (body) return `│◦➛ ${body[1]}`;
    return line;
  }).filter((l) => l !== null).join('\n');
}
function restyle(content) {
  if (!content || typeof content !== 'object') return content;
  const out = { ...content };
  if (typeof out.text === 'string') out.text = restyleText(out.text);
  if (typeof out.caption === 'string') out.caption = restyleText(out.caption);
  return out;
}

module.exports = { OWNER_NAME, BRAND, vcard, quoteCard, restyle, restyleText };
