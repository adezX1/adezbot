const { OWNER_NAME, vcard } = require('./style');

const uptime = () => { const s = Math.floor(process.uptime()); return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m ${s % 60}s`; };

module.exports = {
  ping: ({ m }) => ['🏓 *𝐀𝐃𝐄𝐙 𝐗𝐌𝐃©*', `⚡ Speed: ${Math.max(0, Date.now() - Number(m.messageTimestamp) * 1000)} ms`],
  alive: () => ['✅ *𝐀𝐃𝐄𝐙 𝐗𝐌𝐃©* is online', `⏱️ Uptime: ${uptime()}`],
  runtime: () => [`⏱️ Uptime: ${uptime()}`],
  owner: async ({ sock, m, owner }) => {
    await sock.sendMessage(m.key.remoteJid, { contacts: { displayName: OWNER_NAME, contacts: [{ vcard: vcard(owner) }] } }, { quoted: m });
  },
};
