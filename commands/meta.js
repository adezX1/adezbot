/* meta.js — $meta : Add or remove Meta AI from a group
 * Category : group
 * Main Channel   : https://whatsapp.com/channel/0029VbDJuzDEAKWGZMbtV63B
 * Backup Channel : https://whatsapp.com/channel/0029VbDg9dTC1FuDE9R6rK0l
 * Credits : DaraTech
 */
'use strict';
const isAdmin = require('../lib/isAdmin');
const { invalidateGroupCache } = require('../lib/isAdmin');
const META_AI_JID = '867051314767696@bot';

function normalizeGroupJid(value) {
  if (typeof value !== 'string') return null;
  const c = value.trim().replace(/^<|>$/g, '');
  const local = c.toLowerCase().endsWith('@g.us') ? c.slice(0, -5) : c;
  return /^\d+(?:-\d+)*$/.test(local) ? `${local}@g.us` : null;
}

async function metaCommand(sock, chatId, senderId, message, args = [], isOwnerOrSudo = false) {
  const isGroup = chatId.endsWith('@g.us');
  const t = args.map(v => String(v).trim()).filter(Boolean);
  const first = (t[0] || (isGroup ? 'add' : '')).toLowerCase().replace(/^-/, '');
  const action = ['add', 'remove'].includes(first) ? first : null;
  const usage = '👾 *Meta AI group command*\n\nIn a group: `.meta -add` or `.meta -remove`\nOwner DM: `.meta -add <group-jid>` or `.meta -remove <group-jid>`';
  const reply = text => sock.sendMessage(chatId, { text }, { quoted: message });
  if (!action) return reply(usage);

  let target = chatId;
  if (isGroup) {
    if (t.length > 1) return reply('⚠️ Use a group JID only from DM.');
  } else {
    if (!isOwnerOrSudo) return reply('❌ Only the owner or sudo can manage Meta AI from DM.');
    if (t.length !== 2) return reply(usage);
    target = normalizeGroupJid(t[1]);
    if (!target) return reply('⚠️ Invalid group JID. It should end in `@g.us`.');
  }

  let info;
  try { info = await sock.groupMetadata(target); }
  catch { return reply('❌ I could not access that group. Check the JID and that the bot is a member.'); }
  const name = info.subject || 'the group';

  invalidateGroupCache(target);
  const { isSenderAdmin, isBotAdmin } = await isAdmin(sock, target, senderId);
  if (isGroup && !isSenderAdmin && !isOwnerOrSudo) return reply('🚫 Only group admins or the owner can use this.');
  if (action === 'remove' && !isBotAdmin) return reply(`⚠️ The bot must be an admin in *${name}* to remove Meta AI.`);
  if (action === 'add' && info.memberAddMode === false && !isBotAdmin) return reply(`⚠️ Only admins can add members in *${name}*. Make the bot an admin.`);

  let result;
  try {
    await reply(`👾 ${action === 'add' ? 'Adding Meta AI to' : 'Removing Meta AI from'} *${name}*...`).catch(() => {});
    result = await sock.groupParticipantsUpdate(target, [META_AI_JID], action);
  } catch (e) {
    console.error('[meta]', e.message);
    return reply(`❌ Could not ${action} Meta AI. ${e.message}`);
  }
  const status = String(result?.[0]?.status ?? '');
  if (status === '200') {
    invalidateGroupCache(target);
    return reply(`✅ Meta AI was ${action === 'add' ? 'added to' : 'removed from'} *${name}*.`);
  }
  if (action === 'add' && status === '409') return reply(`ℹ️ Meta AI is already in *${name}*.`);
  if (action === 'remove' && ['404', '406'].includes(status)) return reply(`ℹ️ Meta AI is not in *${name}*.`);
  if (status === '403') return reply('❌ WhatsApp rejected the request. Check the group permissions.');
  return reply(`❌ Could not ${action} Meta AI. Status: ${status || 'unknown'}.`);
}

module.exports = metaCommand;
module.exports.META_AI_JID = META_AI_JID;
module.exports.normalizeGroupJid = normalizeGroupJid;
