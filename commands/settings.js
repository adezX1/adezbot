const fs = require('fs');
const path = require('path');
const { num, groupInfo } = require('./lib');
const { notify } = require('./notify');

const FILE = path.join(__dirname, '..', 'settings.json');
const NAMES = ['autoviewstatus', 'autolikestatus', 'autoread', 'autotyping', 'autorecording', 'alwaysonline', 'anticall'];

// Set these with environment variables (AUTOREAD=on). The mode command saves to settings.json
const settings = { mode: process.env.MODE || 'private', prefix: process.env.PREFIX || '.', antilink: {} };
for (const n of NAMES) settings[n] = (process.env[n.toUpperCase()] || (n === 'autoviewstatus' ? 'on' : 'off')) === 'on';
try { Object.assign(settings, JSON.parse(fs.readFileSync(FILE))); } catch {}
const save = () => fs.writeFileSync(FILE, JSON.stringify(settings));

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

function autoviewstatus({ args, isOwner, prefix }) {
  if (!isOwner) throw new Error('Owner only');
  const v = (args[0] || '').toLowerCase();
  if (!['on', 'off'].includes(v)) return [`autoviewstatus is ${settings.autoviewstatus ? 'on' : 'off'}`, `Use: ${prefix}autoviewstatus on / off`];
  settings.autoviewstatus = v === 'on';
  save();
  return { notify: { title: 'SETTINGS UPDATED', message: `autoviewstatus turned ${v}` } };
}

module.exports = { autoviewstatus, settings, save, auto, call };
