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

// Titles are sometimes in small caps (Eʀʀᴏʀ): turn them into plain letters so they can be matched
const SMALL = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ';
const plain = (t) => [...String(t)].map((c) => (SMALL.includes(c) ? 'abcdefghijklmnopqrstuvwxyz'[SMALL.indexOf(c)] : c)).join('').toLowerCase();

// First match wins. Used to put an emoji on replies and in front of titles.
const TITLE_EMOJI = [
  [/error|failed|invalid|denied/, '❌'],
  [/usage|example|help/, '📋'],
  [/delete|\bdel\b|clear|remove|wipe/, '🗑️'],
  [/video|movie|clip|mp4|film|tv/, '🎬'],
  [/audio|music|play|song|mp3|lyric|spotify|shazam/, '🎵'],
  [/image|photo|sticker|pic|wallpaper|logo|canvas|toimg/, '🖼️'],
  [/download|\bdl\b|apk|mediafire|mega|drive|upload/, '📥'],
  [/search|find|lookup|stalk|google|wiki/, '🔎'],
  [/warn/, '⚠️'],
  [/group|admin|promote|demote|member|tag/, '👥'],
  [/link|url|web|support|shorten/, '🔗'],
  [/pin/, '📌'],
  [/theme|color|wallpaper/, '🎨'],
  [/\bai\b|gpt|gemini|groq|chat|bard|claude|deepseek/, '🤖'],
  [/game|dice|coin|chess|ttt|trivia/, '🎮'],
  [/weather/, '🌤️'],
  [/translat|language/, '🌐'],
  [/qr/, '🔳'],
  [/password|encrypt|hash|base64|secure/, '🔐'],
  [/time|uptime|runtime|clock/, '⏱️'],
  [/stat|info|profile|check/, '📊'],
  [/vote|poll/, '🗳️'],
  [/success|done|saved|updated|enabled|added|set\b/, '✅'],
];
const startsWithEmoji = (t) => /^[\p{Extended_Pictographic}\u2705\u274c]/u.test(t.trim());
function titleEmoji(title) {
  const t = plain(title);
  for (const [re, e] of TITLE_EMOJI) if (re.test(t)) return e;
  return '';
}
// Emoji for a reply that has no (useful) title, judged by its first line
function bodyEmoji(text) {
  const t = plain(text.split('\n')[0]);
  if (/not |cannot|can't|couldn't|only|invalid|failed|wrong|error|no .* found|missing|unable|denied/.test(t)) return '❌';
  if (/success|done|updated|enabled|disabled|added|removed|turned|deleted|saved|set to|sent/.test(t)) return '✅';
  return '';
}

// Emoji the bot reacts with on a command, instead of the plain ✅ (errors stay ❌)
const COMMAND_EMOJI = {
  ping: '🏓', menu: '📋', alive: '✅', runtime: '⏱️', uptime: '⏱️', owner: '👑', stats: '📊', settings: '⚙️', mode: '⚙️', restart: '🔄',
  block: '🚫', unblock: '✅', join: '➕', leave: '👋', setbio: '✏️', autoviewstatus: '👀',
  add: '➕', remove: '🚪', kick: '🚪', promote: '⬆️', demote: '⬇️', mute: '🔇', unmute: '🔊', close: '🔒', open: '🔓', link: '🔗', revoke: '♻️',
  tagall: '📢', hidetag: '📢', poll: '🗳️', vote: '🗳️', del: '🗑️', delete: '🗑️', clearchat: '🗑️', antilink: '🛡️', groupinfo: 'ℹ️', creategc: '🆕',
  play: '🎵', song: '🎵', ytmp3: '🎵', tikaudio: '🎵', spotify: '🎵', soundcloud: '🎵', shazam: '🎵', lyrics: '🎵',
  video: '🎬', yt: '🎬', ytmp4: '🎬', tikdl: '🎬', fbdl: '🎬', igdl: '🎬', twtdl: '🎬', movie: '🎬', tomp4: '🎬',
  sticker: '🖼️', toimg: '🖼️', image: '🖼️', wallpaper: '🖼️', removebg: '🖼️', take: '🖼️', emix: '🖼️',
  ai: '🤖', gpt: '🤖', gemini: '🤖', groq: '🤖', adezai: '🤖', imagine: '🎨',
  weather: '🌤️', translate: '🌐', tr: '🌐', qr: '🔳', screenshot: '📸', ss: '📸', apk: '📥', mediafire: '📥', gitclone: '📥',
  google: '🔎', wiki: '🔎', github: '🔎', yts: '🔎', hug: '🤗', kiss: '😘', slap: '👋', support: '💬',
};
const emojiFor = (name) => COMMAND_EMOJI[String(name).toLowerCase()] || '✅';

function restyleText(text) {
  if (typeof text !== 'string' || !text.includes('╭─❏')) return text;
  let title = '';
  const body = [];
  for (const line of text.split('\n')) {
    const head = line.match(/^╭─❏\s*「\s*(.*?)\s*」\s*$/u);
    if (head) { title = title || head[1]; continue; }
    if (/^╰─+$/.test(line) || OLD_FOOTER.test(line.trim()) || line.trim() === '├') continue;
    const row = line.match(/^[│├]\s?(.*)$/u);
    body.push(row ? row[1] : line);
  }
  // Drop blank lines at the ends and doubled blank lines
  const out = body.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const long = out.split('\n').filter(Boolean).length >= 3;
  const emoji = titleEmoji(title) || (long ? '' : bodyEmoji(out));
  // Longer replies keep their title as a bold first line; short ones just get an emoji in front
  if (long && title) return `*${emoji ? emoji + ' ' : ''}${title}*\n${out}`;
  return emoji && !startsWithEmoji(out) ? `${emoji} ${out}` : out;
}
function restyle(content) {
  if (!content || typeof content !== 'object') return content;
  const out = { ...content };
  if (typeof out.text === 'string') out.text = restyleText(out.text);
  if (typeof out.caption === 'string') out.caption = restyleText(out.caption);
  return out;
}

module.exports = { OWNER_NAME, BRAND, vcard, quoteCard, restyle, restyleText, emojiFor };
