const { num } = require('./lib');

const ctx = (m) => m.message?.extendedTextMessage?.contextInfo || {};
const text = (c) => c.args.join(' ').trim();
const ownerOnly = (c) => { if (!c.isOwner) throw new Error('Owner only'); };

const target = (c) => {
  const info = ctx(c.m);
  const n = c.args.join('').replace(/\D/g, '');
  return info.mentionedJid?.[0] || info.participant || (n.length >= 8 ? `${n}@s.whatsapp.net` : null);
};
module.exports = {
  settings: (c) => {
    ownerOnly(c);
    const s = c.settings;
    const on = (v) => (v ? 'on ✅' : 'off ❌');
    return [`Prefix: ${s.prefix}`, `Mode: ${s.mode}`, `Autoview status: ${on(s.autoviewstatus)}`, `Autolike status: ${on(s.autolikestatus)}`, `Autoread: ${on(s.autoread)}`, `Autotyping: ${on(s.autotyping)}`, `Autorecording: ${on(s.autorecording)}`, `Always online: ${on(s.alwaysonline)}`, `Anticall: ${on(s.anticall)}`, '', `Change mode: ${c.prefix}mode public/private`, `Status views: ${c.prefix}autoviewstatus on/off`];
  },
  restart: async (c) => {
    ownerOnly(c);
    await c.sock.sendMessage(c.m.key.remoteJid, { text: 'Restarting...' });
    setTimeout(() => process.exit(0), 1500);
  },
  stats: (c) => {
    ownerOnly(c);
    return [`Memory: ${Math.round(process.memoryUsage().rss / 1048576)} MB`, `Uptime: ${Math.floor(process.uptime() / 60)} min`, `Node: ${process.version}`, `Mode: ${c.settings.mode}`];
  },
  mode: (c) => {
    ownerOnly(c);
    const v = (c.args[0] || '').toLowerCase();
    if (!['public', 'private'].includes(v)) return [`Mode: ${c.settings.mode}`, 'Use: .mode public / .mode private'];
    c.settings.mode = v;
    return { notify: { title: 'SETTINGS UPDATED', message: `Mode changed to ${v} ✅\nResets to the MODE setting after a restart` } };
  },
  block: async (c) => { ownerOnly(c); const t = target(c); if (!t) throw new Error('Reply, mention or type a number'); await c.sock.updateBlockStatus(t, 'block'); return ['Blocked ✅']; },
  unblock: async (c) => { ownerOnly(c); const t = target(c); if (!t) throw new Error('Reply, mention or type a number'); await c.sock.updateBlockStatus(t, 'unblock'); return ['Unblocked ✅']; },
  join: async (c) => {
    ownerOnly(c);
    const code = /chat\.whatsapp\.com\/([A-Za-z0-9]{10,})/.exec(text(c))?.[1];
    if (!code) throw new Error('Example: .join https://chat.whatsapp.com/XXXX');
    await c.sock.groupAcceptInvite(code);
    return ['Joined ✅'];
  },
  leave: async (c) => {
    ownerOnly(c);
    if (!c.m.key.remoteJid.endsWith('@g.us')) throw new Error('Use this in a group');
    await c.sock.sendMessage(c.m.key.remoteJid, { text: 'Goodbye 👋' });
    await c.sock.groupLeave(c.m.key.remoteJid);
  },
  setbio: async (c) => { ownerOnly(c); if (!text(c)) throw new Error('Type the new bio'); await c.sock.updateProfileStatus(text(c).slice(0, 139)); return ['Bio updated ✅']; },

};
