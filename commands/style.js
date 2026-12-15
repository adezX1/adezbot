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

module.exports = { OWNER_NAME, BRAND, vcard, quoteCard };
