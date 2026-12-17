// Load .env if present (Katabump, VPS). Real environment variables always win.
try {
  for (const line of require('fs').readFileSync(require('path').join(__dirname, '.env'), 'utf8').split('\n')) {
    const t = line.trim();
    const i = t.indexOf('=');
    if (!t || t.startsWith('#') || i < 1) continue;
    const k = t.slice(0, i).trim();
    if (!(k in process.env)) process.env[k] = t.slice(i + 1).trim().replace(/^["']|["']$/g, '');
  }
} catch { /* no .env file */ }

const express = require('express');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const pino = require('pino');
const { commands, trackPresence } = require('./commands/commands');
const { tapped, sendWithButtons } = require('./commands/buttons');
const { quoteCard, restyle, emojiFor } = require('./commands/style');
const { notify } = require('./commands/notify');

// Group commands whose plain result is shown as a notification card
const GROUP_NOTICE = new Set(['mute', 'unmute', 'close', 'open', 'groupname', 'gcdesc', 'disap1', 'disap7', 'disap90', 'disapoff']);

const prefs = require('./commands/settings');
const wendy = require('./commands/wendy');
const { GROUPS } = require('./commands/commands');

const OWNER = process.env.OWNER_NUMBER || '254111783552';
const MODE = process.env.MODE || 'private';
const { settings } = prefs;
const AUTH = path.join(__dirname, 'session');

// Plain reply used for the bot's own commands. Short answers are sent as they are, longer ones get a bold title.
const box = (lines, title = '𝐀𝐃𝐄𝐙 𝐗𝐌𝐃©') => (lines.filter((l) => l !== '').length >= 3 ? [`*${title}*`, ...lines] : lines).join('\n');

// Accepts SESSION_ID (ADEZ~...) or SESSION (ADEZ;;;...)
function loadSession() {
  if (fs.existsSync(path.join(AUTH, 'creds.json'))) return;
  const id = (process.env.SESSION_ID || process.env.SESSION || '').trim();
  const unzip = (data) => zlib.gunzipSync(Buffer.from(data, 'base64'));
  const [head, data] = id.split(';;;');
  let creds;
  if (id.startsWith('ADEZ~')) creds = unzip(id.slice(5));
  else if (head === 'ADEZ' && data) creds = Buffer.from(JSON.parse(unzip(data).toString()).files['creds.json'], 'base64');
  else throw new Error('Set SESSION_ID or SESSION from your pair site');
  fs.mkdirSync(AUTH, { recursive: true });
  fs.writeFileSync(path.join(AUTH, 'creds.json'), creds);
}


// Small "connected" alert: one Tap Here! list with Menu, Ping, Alive and Settings.
// Only a list is used (the same card type the menu uses): mixing a list with quick-reply buttons is not reliably delivered.
async function connectedCard(sock, self) {
  const p = settings.prefix;
  const text = ['*𝐀𝐃𝐄𝐙 𝐗𝐌𝐃© 𝐂𝐎𝐍𝐍𝐄𝐂𝐓𝐄𝐃 ✦*', `Prefix: ${p}  |  Mode: ${settings.mode}`].join('\n');
  const rows = [
    { title: 'Menu', description: 'Browse all commands', id: `${p}menu` },
    { title: 'Ping', description: 'Check speed', id: `${p}ping` },
    { title: 'Alive', description: 'Check the bot is online', id: `${p}alive` },
    { title: 'Settings', description: 'View bot settings', id: `${p}settings` },
  ];
  await sendWithButtons(sock, self, {
    text,
    footer: 'POWERED BY ADEZ TECH',
    list: { button: 'Tap Here!', sections: [{ title: 'Quick Actions', rows }] },
    fallback: `${text}\n\n${p}menu  ${p}ping  ${p}alive  ${p}settings`,
  });
  console.log('Connected alert sent');
}

let announced = false;
let lastDrop = null;
let lastNotice = 0;
let online = false;

async function start() {
  const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, DisconnectReason } = await import('@whiskeysockets/baileys');
  const { state, saveCreds } = await useMultiFileAuthState(AUTH);
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }), markOnlineOnConnect: false });
  sock.ev.on('creds.update', saveCreds);
  trackPresence(sock);
  // Every reply that quotes a message quotes the Arnold Adez contact card instead
  const rawSend = sock.sendMessage.bind(sock);
  // A plugin's final ✅ reaction becomes the command's own emoji (🎵 play, 🎬 video, 🗑️ del...). ⌛ and ❌ stay.
  const reactAs = new Map();
  const swapReaction = (c) => {
    const e = c?.react?.text === '✅' && reactAs.get(c.react.key?.id);
    return e && e !== '✅' ? { ...c, react: { ...c.react, text: e } } : c;
  };
  sock.sendMessage = (jid, content, opts) => rawSend(jid, swapReaction(restyle(content)), opts?.quoted?.key && !opts.quoted.card ? { ...opts, quoted: quoteCard(opts.quoted, OWNER) } : opts);
  sock.ev.on('call', (calls) => prefs.call(sock, calls).catch(console.error));

  sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
    if (connection) console.log('Connection:', connection, connection === 'close' ? `code ${lastDisconnect?.error?.output?.statusCode} ${lastDisconnect?.error?.message || ''}` : '');
    if (connection) online = connection === 'open';
    if (connection === 'open') {
      console.log('𝐀𝐃𝐄𝐙 𝐗𝐌𝐃© connected');
      if (!announced) {
        announced = true;
        await new Promise((r) => setTimeout(r, 5000));
        const self = `${sock.user.id.split(':')[0].split('@')[0]}@s.whatsapp.net`;
        await connectedCard(sock, self).catch((e) => { announced = false; console.error('Alert failed:', e.message); });
      } else if (lastDrop && Date.now() - lastNotice > 120000) {
        // A notice cannot be sent while offline, so the drop is reported once the bot is back
        lastNotice = Date.now();
        const self = `${sock.user.id.split(':')[0].split('@')[0]}@s.whatsapp.net`;
        const when = new Date(lastDrop.at).toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi' });
        await notify(sock, self, { title: 'BOT DISCONNECTED', message: `Connection lost at ${when} (code ${lastDrop.code}).\nReconnected ✅`, owner: OWNER }).catch((e) => console.error('Notify failed:', e.message));
        lastDrop = null;
      }
    } else if (connection === 'close') {
      const closeCode = lastDisconnect?.error?.output?.statusCode;
      const conflict = /conflict/i.test(lastDisconnect?.error?.message || '');
      if (closeCode === DisconnectReason.loggedOut && !conflict) {
        console.error('Logged out. Pair again and update SESSION.');
      } else {
        // A "conflict" means the same session was opened somewhere else (often the old instance during a
        // redeploy). It is not a logout: wait a bit and reconnect instead of staying offline.
        lastDrop = lastDrop || { code: lastDisconnect?.error?.output?.statusCode ?? 'unknown', at: Date.now() };
        // 440 = another copy is using this session: wait longer so they do not keep kicking each other
        const wait = closeCode === 440 || conflict ? 30000 : 3000;
        setTimeout(() => start().catch(console.error), wait);
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    for (const m of messages) {
      // Own commands can arrive as 'append'; only accept recent ones so history is not replayed
      const recent = Date.now() / 1000 - Number(m.messageTimestamp) < 60;
      if (type !== 'notify' && !(m.key.fromMe && recent)) continue;
      if (type === 'notify') await prefs.auto(sock, m).catch(console.error);
      if (m.key.remoteJid === 'status@broadcast') continue;
      // Unwrap disappearing messages
      if (m.message?.ephemeralMessage) m.message = m.message.ephemeralMessage.message;
      const text = tapped(m.message) || m.message?.conversation || m.message?.extendedTextMessage?.text || m.message?.imageMessage?.caption || m.message?.videoMessage?.caption || '';
      const PREFIX = settings.prefix;
      if (!text.startsWith(PREFIX)) {
        // Auto reply follows the bot mode: in private mode only the owner gets answers
        if (type === 'notify' && (settings.mode !== 'private')) await wendy.chat(commands, { sock, m, owner: OWNER, isOwner: false, prefix: PREFIX, mode: settings.mode, settings }, text).catch((e) => console.error('AI:', e.message));
        continue;
      }
      const [first, ...args] = text.slice(PREFIX.length).trim().split(/\s+/);
      const sender = [m.key.participant, m.key.participantPn, m.key.participantAlt, m.key.remoteJid, m.key.remoteJidAlt, m.key.senderPn].filter(Boolean).map((j) => j.endsWith('@g.us') ? '' : j.split('@')[0].split(':')[0]);
      const isOwner = !!m.key.fromMe || sender.some((n) => n && [OWNER, ...(process.env.SUDO || '').split(',')].includes(n));
      if (settings.mode === 'private' && !isOwner) continue;
      const name = first.toLowerCase();
      if (!Object.hasOwn(commands, name)) continue;
      console.log('Command:', name);
      reactAs.set(m.key.id, emojiFor(name));
      setTimeout(() => reactAs.delete(m.key.id), 10 * 60 * 1000);
      const react = (emoji) => sock.sendMessage(m.key.remoteJid, { react: { text: emoji, key: m.key } }).catch(console.error);
      let lines;
      let emoji = '✅';
      try {
        lines = await commands[name]({ sock, m, args, owner: OWNER, isOwner, prefix: PREFIX, mode: settings.mode, settings });
      } catch (e) {
        console.error(name, e.message);
        if (e.message === 'Owner only') lines = 'Command meant for owners only.';
        else { lines = [`❌ ${e.message}`]; emoji = '❌'; }
      }
      if (lines === wendy.HANDLED) continue;
      if (name === 'mode') prefs.save();
      if (Array.isArray(lines) && GROUP_NOTICE.has(name) && emoji === '✅') lines = { notify: { title: 'GROUP SETTINGS UPDATED', message: lines.join('\n') } };
      await react(emoji === '✅' ? emojiFor(name) : emoji);
      if (lines?.notify) {
        await notify(sock, m.key.remoteJid, { ...lines.notify, owner: OWNER }).catch(async (e) => {
          console.error('Notify failed:', e.message);
          await sock.sendMessage(m.key.remoteJid, { text: box([lines.notify.message], lines.notify.title) }, { quoted: m }).catch(console.error);
        });
      } else if (lines) await sock.sendMessage(m.key.remoteJid, { text: typeof lines === 'string' ? lines : box(lines, name) }, { quoted: m }).catch(console.error);
    }
  });
}

const app = express();
app.get('/', (_, res) => res.sendFile(path.join(__dirname, 'status.html')));
app.get('/health', (_, res) => res.json({ status: 'ok', connected: online, uptime: Math.floor(process.uptime()) }));
app.get('/status', (_, res) => res.sendFile(path.join(__dirname, 'status.html')));
app.listen(process.env.PORT || process.env.SERVER_PORT || 3000);

// Keep alive: ping our public URL every 5 minutes, retry quickly if it fails
const URL_BASE = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || (process.env.HEROKU_APP_NAME ? `https://${process.env.HEROKU_APP_NAME}.herokuapp.com` : '') || '').replace(/\/+$/, '');
async function keepAlive() {
  let wait = 5 * 60 * 1000;
  try {
    const r = await fetch(`${URL_BASE}/health`, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`status ${r.status}`);
    console.log('Keep alive: ok');
  } catch (e) {
    console.error('Keep alive failed:', e.message);
    wait = 60 * 1000;
  }
  setTimeout(keepAlive, wait);
}
if (URL_BASE) setTimeout(keepAlive, 30000);
else console.log('Keep alive off: set APP_URL (Heroku: set HEROKU_APP_NAME)');

process.on('unhandledRejection', (e) => console.error('Unhandled:', e?.message || e));

loadSession();
wendy.load(commands, GROUPS)
  .catch((e) => console.error('Plugin import failed:', e.message))
  .then(start)
  .catch((e) => { console.error(e); process.exit(1); });
