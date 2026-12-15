// Notification card: owner profile picture, name, a decorative check, a title and a message.
// Uses WhatsApp's link-preview card (externalAdReply), so it works with the existing Baileys setup.
// Any command can return { notify: { title, message } } and index.js sends it with this.
const fs = require('fs');
const path = require('path');

const NAME = process.env.NOTIFY_NAME || 'adezX';
const LINK = process.env.NOTIFY_LINK || 'https://whatsapp.com/channel/0029Vb8N0xYLikgHxdGh790m';

let avatar = null;
// Owner profile picture, kept for 30 minutes. Falls back to the bot picture if it is private or unavailable.
async function ownerAvatar(sock, owner) {
  if (avatar && Date.now() - avatar.at < 30 * 60 * 1000) return avatar.buf;
  let buf;
  try {
    const url = await sock.profilePictureUrl(`${owner}@s.whatsapp.net`, 'image');
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (res.ok) buf = Buffer.from(await res.arrayBuffer());
  } catch {}
  buf = buf || fs.readFileSync(path.join(__dirname, 'bot.jpg'));
  avatar = { buf, at: Date.now() };
  return buf;
}

async function notify(sock, jid, { title, message, owner, mentions }) {
  const thumbnail = await ownerAvatar(sock, owner);
  return sock.sendMessage(jid, {
    text: `*${String(title).toUpperCase()}*\n${message}`,
    mentions,
    contextInfo: {
      externalAdReply: { title: `${NAME} ✔️`, body: 'View details', thumbnail, mediaType: 1, renderLargerThumbnail: false, showAdAttribution: false, sourceUrl: LINK },
    },
  });
}

module.exports = { notify };
