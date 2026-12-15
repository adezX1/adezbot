// Bridge: runs every Parapanda plugin (parapanda/plugins) as an Adez command.
// Adez keeps its own handler for prefix, mode and owner checks; this file only adapts the plugins.
const path = require('path');
const { pathToFileURL } = require('url');
const { groupInfo } = require('./lib');

const BASE = path.join(__dirname, '..', 'parapanda');
const imp = (p) => import(pathToFileURL(path.join(BASE, p)).href);
const MENU = { general: 'GENERAL', groups: 'GROUP', group: 'GROUP', downloader: 'DOWNLOAD', owner: 'OWNER', media: 'TOOLS', uploader: 'TOOLS', tools: 'TOOLS', ai: 'AI' };

let serialize = null;
let lists = null;
let sudoNow = () => [];
const loaded = { names: [], skipped: [], failed: [] };

const wrap = (cmd) => async (c) => {
  const inGroup = c.m.key.remoteJid.endsWith('@g.us');
  if (cmd.owner && !c.isOwner) throw new Error('Owner only');
  if (cmd.group && !inGroup) throw new Error('Use this in a group');
  if (cmd.private && inGroup) throw new Error('Use this in a private chat');
  if ((cmd.admin || cmd.botAdmin) && inGroup) {
    const g = await groupInfo(c.sock, c.m);
    if (cmd.admin && !c.isOwner && !g.senderAdmin) throw new Error('Only group admins or the owner');
    if (cmd.botAdmin && !g.botAdmin) throw new Error('Make the bot a group admin first');
  }
  const pm = await serialize(c.sock, { ...c.m });
  // Parapanda splits on single spaces so multi-line text keeps its line breaks
  const args = pm.body.startsWith(c.prefix) ? pm.body.slice(c.prefix.length).trim().split(/ +/).slice(1) : c.args;
  await cmd.execute(c.sock, pm, args);
};

// commands: Adez's command table. registerGroup: adds a menu category.
async function init(commands, prefs, registerGroup) {
  try {
    (await imp('lib/database/settings.js')).bind(prefs.settings, prefs.save);
    sudoNow = (await imp('lib/database/sudo.js')).sudoNow;
    serialize = (await imp('lib/connection/serialize.js')).serialize;
    lists = await imp('lib/connection/handleListResponse.js');
    const reg = await imp('lib/connection/commandHandler.js');
    await reg.loadCommands();
    loaded.failed = reg.failed;
    const preferPanda = process.env.PREFER_PARAPANDA === 'on';
    const groups = {};
    for (const [name, cmd] of reg.getCommands()) {
      if (Object.hasOwn(commands, name) && !preferPanda) { if (name === cmd.name) loaded.skipped.push(name); continue; }
      commands[name] = wrap(cmd);
      if (name === cmd.name) {
        const g = MENU[String(cmd.category || 'misc').toLowerCase()] || String(cmd.category || 'misc').toUpperCase();
        (groups[g] = groups[g] || []).push(name);
        loaded.names.push(name);
      }
    }
    for (const [g, list] of Object.entries(groups)) registerGroup(g, list.sort());
    console.log(`Parapanda: ${loaded.names.length} commands added, ${loaded.skipped.length} kept as Adez versions, ${loaded.failed.length} failed`);
  } catch (e) {
    console.error('Parapanda plugins not loaded:', e.message);
  }
}

// Button taps and list choices (upload service picker, gsettings, ...)
async function onMessage(sock, m) {
  if (!lists || !(m.message?.interactiveResponseMessage || m.message?.listResponseMessage)) return;
  const pm = await serialize(sock, { ...m });
  await lists.handleInteractiveResponse(sock, pm);
  await lists.handleListResponse(sock, pm);
}

module.exports = { init, onMessage, sudo: () => sudoNow(), loaded };
