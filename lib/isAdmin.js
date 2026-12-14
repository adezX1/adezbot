const cache = new Map();
const num = j => String(j || '').split('@')[0].split(':')[0];

async function isAdmin(sock, groupJid, senderId) {
  let meta = cache.get(groupJid);
  if (!meta) { meta = await sock.groupMetadata(groupJid); cache.set(groupJid, meta); }
  const admins = meta.participants.filter(p => p.admin);
  const has = ids => {
    const set = ids.map(num).filter(Boolean);
    return admins.some(p => [p.id, p.lid, p.phoneNumber].map(num).some(x => x && set.includes(x)));
  };
  return { isSenderAdmin: has([senderId]), isBotAdmin: has([sock.user?.id, sock.user?.lid]) };
}
module.exports = isAdmin;
module.exports.invalidateGroupCache = jid => cache.delete(jid);
