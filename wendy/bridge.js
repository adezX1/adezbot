// Runs Wendy-style plugins inside Adezbot.
import { getContentType, downloadContentFromMessage, jidNormalizedUser } from '@whiskeysockets/baileys';
import { commands, aliases, categories, commandsReady } from './handlers/commandHandler.js';
import { smsg } from './handlers/smsg.js';
import { getSettings } from './database/config.js';

async function download(msg) {
  const node = msg.msg || msg.message?.[getContentType(msg.message)] || msg;
  const type = (node.mimetype || '').startsWith('image/webp') ? 'sticker' : (msg.mtype || '').replace('Message', '') || node.mimetype?.split('/')[0];
  const chunks = [];
  for await (const c of await downloadContentFromMessage(node, type === 'application' ? 'document' : type)) chunks.push(c);
  return Buffer.concat(chunks);
}

export async function load() {
  await commandsReady;
  return { commands, aliases, categories };
}

export async function run(name, { sock, m: raw, args, isOwner, prefix, mode }) {
  sock.decodeJid ||= (j) => (j ? jidNormalizedUser(j) : j);
  sock.downloadMediaMessage ||= download;
  const m = smsg(sock, { ...raw }, null, raw.key.remoteJid);
  m.reactKey = raw.key;
  m.reply = (t) => sock.sendMessage(m.chat, { text: String(t) }, { quoted: raw });
  m.download = () => download(m);

  let groupMetadata = null, participants = [], isAdmin = false, isBotAdmin = false;
  if (m.isGroup) {
    groupMetadata = await sock.groupMetadata(m.chat);
    participants = groupMetadata.participants;
    const num = (j) => String(j || '').split('@')[0].split(':')[0];
    const has = (list) => participants.some((p) => p.admin && [p.id, p.lid, p.phoneNumber].some((x) => x && list.includes(num(x))));
    isAdmin = has([raw.key.participant, raw.key.participantAlt, m.sender].filter(Boolean).map(num));
    isBotAdmin = has([sock.user.id, sock.user.lid].filter(Boolean).map(num));
    m.metadata = groupMetadata;
    m.isAdmin = isAdmin;
    m.isBotAdmin = isBotAdmin;
  }

  const text = args.join(' ');
  // Plugins read the typed command from m.body, so keep it in step with name and args
  m.body = m.text = `${prefix}${name} ${text}`.trim();
  const settings = { ...(await getSettings()), prefix, mode };
  await commands[name]({
    client: sock, m, args: [...args], text, q: text, prefix, settings, mode,
    botname: 'ADEZ XMD', author: 'Arnold Adez', packname: 'ADEZ XMD', pushname: raw.pushName || 'User',
    Owner: isOwner, isOwner, IsOwner: isOwner, isDev: isOwner,
    isAdmin, isBotAdmin, groupMetadata, participants, isGroup: m.isGroup,
    botNumber: jidNormalizedUser(sock.user.id), fakeQuoted: raw, fq: raw, store: null,
  });
}
