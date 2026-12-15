const fs = require('fs');
const { num, groupInfo } = require('./lib');
const { notify } = require('./notify');
const path = require('path');

const FILE = path.join(__dirname, '..', 'settings.json');
const NAMES = ['autoviewstatus', 'autolikestatus', 'autoread', 'autotyping', 'autorecording', 'alwaysonline', 'anticall'];

// Defaults come from env vars (AUTOREAD=on); changes made in chat are saved to settings.json
const GC = ['off', 'online', 'offline', 'typing', 'recording'];
const settings = { mode: process.env.MODE || 'private', prefix: process.env.PREFIX || '.', gcpresence: 'off', antilink: {} };
for (const n of NAMES) settings[n] = (process.env[n.toUpperCase()] || (n === 'autoviewstatus' ? 'on' : 'off')) === 'on';
try { Object.assign(settings, JSON.parse(fs.readFileSync(FILE))); } catch {}
const save = () => fs.writeFileSync(FILE, JSON.stringify(settings));

const show = () => [`mode: ${settings.mode}`, `prefix: ${settings.prefix}`, `gcpresence: ${settings.gcpresence}`, ...NAMES.map((n) => `${n}: ${settings[n] ? 'on' : 'off'}`)];

const commands = {
  settings: ({ isOwner }) => { if (!isOwner) throw new Error('Owner only'); return show(); },
};
commands.prefix = ({ args, isOwner }) => {
  if (!isOwner) throw new Error('Owner only');
  const v = (args[0] || '').trim();
  if (!v) return [`Current prefix: ${settings.prefix}`, `Use: ${settings.prefix}prefix <new prefix>`];
  if (v.length > 3) throw new Error('Prefix can be at most 3 characters');
  settings.prefix = v;
  save();
  return { notify: { title: 'PREFIX UPDATED', message: `New prefix set to ${v}.` } };
};

// Group presence: what the bot shows in group chats while it is running
commands.gcpresence = ({ args, isOwner }) => {
  if (!isOwner) throw new Error('Owner only');
  const v = (args[0] || '').toLowerCase();
  if (!GC.includes(v)) return '❌ Invalid value for *gcPresence*.\nUse: `off`, `online`, `offline`, `typing`, or `recording`.';
  settings.gcpresence = v;
  save();
  return { notify: { title: 'GROUP SETTINGS UPDATED', message: `✅ gcPresence updated to ${v}` } };
};

// Blocks links in a group: deletes them unless the sender is an admin or the owner
commands.antilink = async ({ sock, m, args, isOwner, prefix }) => {
  const g = await groupInfo(sock, m);
  if (!isOwner && !g.senderAdmin) throw new Error('Only group admins or the owner');
  const v = (args[0] || '').toLowerCase();
  if (!['on', 'off'].includes(v)) return [`antilink is ${settings.antilink[g.jid] ? 'on' : 'off'}`, `Use: ${prefix}antilink on / off`];
  if (v === 'on') settings.antilink[g.jid] = true; else delete settings.antilink[g.jid];
  save();
  const warn = v === 'on' && !g.botAdmin ? '\n⚠️ Make the bot a group admin so it can delete links.' : '';
  return { notify: { title: v === 'on' ? 'ANTILINK ACTIVATED' : 'ANTILINK DEACTIVATED', message: (v === 'on' ? 'Links sent by members will be deleted.' : 'Members can send links again.') + warn } };
};

async function antilink(sock, m) {
  const msg = m.message?.ephemeralMessage?.message || m.message;
  const text = msg?.conversation || msg?.extendedTextMessage?.text || msg?.imageMessage?.caption || msg?.videoMessage?.caption || '';
  if (!/(https?:\/\/|www\.|chat\.whatsapp\.com\/)\S+/i.test(text)) return;
  const owner = process.env.OWNER_NUMBER || '254111783552';
  const sender = m.key.participant || m.key.participantAlt || '';
  if ([owner, ...(process.env.SUDO || '').split(',')].includes(num(sender))) return;
  const g = await groupInfo(sock, m);
  if (g.senderAdmin || !g.botAdmin) return;
  await sock.sendMessage(g.jid, { delete: m.key });
  await notify(sock, g.jid, { title: 'ANTILINK', message: `Link from @${num(sender)} was removed.`, owner, mentions: [sender] });
}

for (const n of NAMES) {
  commands[n] = ({ args, isOwner, prefix }) => {
    if (!isOwner) throw new Error('Owner only');
    const v = (args[0] || '').toLowerCase();
    if (!['on', 'off'].includes(v)) return [`${n} is ${settings[n] ? 'on' : 'off'}`, `Use: ${prefix}${n} on / off`];
    settings[n] = v === 'on';
    save();
    return { notify: { title: 'SETTINGS UPDATED', message: `${n} turned ${v}` } };
  };
}

// Runs for every incoming message
async function auto(sock, m) {
  const jid = m.key.remoteJid;
  if (m.key.fromMe || !m.message || m.message.protocolMessage || m.message.reactionMessage) return;
  if (jid === 'status@broadcast') {
    if (settings.autoviewstatus) await sock.readMessages([m.key]);
    const from = m.key.participantAlt || m.key.participant;
    if (settings.autolikestatus && from) {
      await sock.sendMessage(jid, { react: { text: '💚', key: m.key } }, { statusJidList: [from, `${sock.user.id.split(':')[0]}@s.whatsapp.net`] });
    }
    return;
  }
  if (settings.autoread) await sock.readMessages([m.key]);
  if (jid.endsWith('@g.us') && settings.antilink[jid]) await antilink(sock, m).catch((e) => console.error('antilink:', e.message));
  if (jid.endsWith('@g.us') && settings.gcpresence !== 'off') {
    const type = { online: 'available', offline: 'unavailable', typing: 'composing', recording: 'recording' }[settings.gcpresence];
    if (type === 'composing' || type === 'recording') {
      await sock.sendPresenceUpdate(type, jid);
      setTimeout(() => sock.sendPresenceUpdate('paused', jid).catch(() => {}), 5000);
    } else await sock.sendPresenceUpdate(type);
    return;
  }
  if (settings.alwaysonline) await sock.sendPresenceUpdate('available');
  if (settings.autotyping || settings.autorecording) {
    await sock.sendPresenceUpdate(settings.autorecording ? 'recording' : 'composing', jid);
    setTimeout(() => sock.sendPresenceUpdate('paused', jid).catch(() => {}), 5000);
  }
}

async function call(sock, calls) {
  if (!settings.anticall) return;
  for (const c of calls) if (c.status === 'offer') await sock.rejectCall(c.id, c.from);
}

module.exports = { settings, save, commands, auto, call, NAMES };
