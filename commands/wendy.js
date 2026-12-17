// Adds the imported plugins and ADEZ AI to the command list. Adezbot's own commands win on a name clash.
let ai = null;
const autoChats = new Set();
// Returned so index.js does not add its own reaction over the plugin's
const HANDLED = Symbol('handled');

async function load(commands, groups) {
  const bridge = await import('../wendy/bridge.js');
  ai = await import('../wendy/adezai.js');
  const wendy = await bridge.load();
  const own = new Set(Object.keys(commands));
  const wrap = (name) => async (c) => { await bridge.run(name, c); return HANDLED; };

  const added = [];
  for (const name of Object.keys(wendy.commands)) if (!own.has(name)) { commands[name] = wrap(name); added.push(name); }
  for (const [alias, name] of Object.entries(wendy.aliases)) if (!Object.hasOwn(commands, alias) && added.includes(name)) commands[alias] = wrap(name);

  commands.adezai = async (c) => {
    const chat = c.m.key.remoteJid;
    const input = c.args.join(' ').trim();
    if (['on', 'off'].includes(input.toLowerCase())) {
      if (!c.isOwner) throw new Error('Owner only');
      if (input.toLowerCase() === 'on') autoChats.add(chat); else { autoChats.delete(chat); ai.reset(chat); }
      return [`ADEZ AI auto reply ${input.toLowerCase()} in this chat`];
    }
    if (!input) return [`Use ${c.prefix}adezai <question>, or ${c.prefix}adezai on/off`];
    return answer(commands, c, input);
  };
  // Put every plugin command in the menu of the folder it came from (Downloader, Group, AI...)
  const byCategory = {};
  for (const name of added) (byCategory[(wendy.categories[name] || 'Other').toUpperCase()] ||= []).push(name);
  byCategory.AI = ['adezai', ...(byCategory.AI || [])];
  for (const [cat, names] of Object.entries(byCategory)) {
    groups[cat] = [...new Set([...(groups[cat] || []), ...names.sort()])];
  }
  // Keep the built-in three first, then the rest A-Z
  const order = ['GENERAL', 'GROUP', 'OWNER'];
  const sorted = Object.keys(groups).sort((a, b) => (order.includes(a) ? order.indexOf(a) : 99) - (order.includes(b) ? order.indexOf(b) : 99) || a.localeCompare(b));
  const copy = sorted.map((k) => [k, groups[k]]);
  for (const k of Object.keys(groups)) delete groups[k];
  for (const [k, v] of copy) groups[k] = v;
  console.log(`Imported plugins: ${added.length} in ${Object.keys(byCategory).length} categories`);
}

async function answer(commands, c, input) {
  const r = await ai.ask(c.m.key.remoteJid, input);
  if (r.name && Object.hasOwn(commands, r.name)) return commands[r.name]({ ...c, args: r.args.split(/\s+/).filter(Boolean) });
  await c.sock.sendMessage(c.m.key.remoteJid, { text: r.text || 'Try a command from the menu.' }, { quoted: c.m });
  return HANDLED;
}

// Plain messages in chats where auto reply is on (groups: only replies to the bot or mentions)
async function chat(commands, c, text) {
  const jid = c.m.key.remoteJid;
  if (!ai || !text || c.m.key.fromMe || !autoChats.has(jid)) return;
  if (jid.endsWith('@g.us')) {
    const num = (j) => String(j || '').split('@')[0].split(':')[0];
    const me = [c.sock.user.id, c.sock.user.lid].filter(Boolean).map(num);
    const info = c.m.message?.extendedTextMessage?.contextInfo;
    if (![info?.participant, ...(info?.mentionedJid || [])].some((j) => j && me.includes(num(j)))) return;
  }
  await answer(commands, { ...c, args: [] }, text);
}

module.exports = { load, chat, HANDLED };
