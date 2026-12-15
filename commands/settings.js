const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'settings.json');
const NAMES = ['autoviewstatus', 'autolikestatus', 'autoread', 'autotyping', 'autorecording', 'alwaysonline', 'anticall'];

// Defaults come from env vars (AUTOREAD=on); changes made in chat are saved to settings.json
const settings = { mode: process.env.MODE || 'private' };
for (const n of NAMES) settings[n] = (process.env[n.toUpperCase()] || (n === 'autoviewstatus' ? 'on' : 'off')) === 'on';
try { Object.assign(settings, JSON.parse(fs.readFileSync(FILE))); } catch {}
const save = () => fs.writeFileSync(FILE, JSON.stringify(settings));

const show = () => [`mode: ${settings.mode}`, ...NAMES.map((n) => `${n}: ${settings[n] ? 'on' : 'off'}`)];

const commands = {
  settings: ({ isOwner }) => { if (!isOwner) throw new Error('Owner only'); return show(); },
};
for (const n of NAMES) {
  commands[n] = ({ args, isOwner, prefix }) => {
    if (!isOwner) throw new Error('Owner only');
    const v = (args[0] || '').toLowerCase();
    if (!['on', 'off'].includes(v)) return [`${n} is ${settings[n] ? 'on' : 'off'}`, `Use: ${prefix}${n} on / off`];
    settings[n] = v === 'on';
    save();
    return [`${n}: ${v}`];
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
