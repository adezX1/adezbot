// Parapanda settings on a JSON file. prefix, mode, gcPresence, autoViewStatus and autoLikeStatus
// are shared with Adez's own settings (bind() below), so both bots always agree.
import { OWNER_NUMBER } from '../../config.js';
import { readJson, writeJson } from './store.js';

export const DEFAULTS = {
  botName: 'ADEZ XMD',
  botFooter: 'ᴡʜᴀᴛꜱᴀᴘᴘ ʙᴏᴛ ʙʏ ᴀᴅᴇᴢ xᴍᴅ',
  ownerName: 'Arnold Adez',
  ownerNumber: OWNER_NUMBER,
  timezone: 'Africa/Nairobi',
  prefix: '.',
  mode: 'private',
  autoViewStatus: 'true',
  autoLikeStatus: 'false',
  likeEmojis: '💛,❤️,💜,🤍,💙',
  dmPresence: 'off',
  gcPresence: 'off',
  antiDelete: 'false',
  antiEdit: 'false',
  chatbot: 'false',
  useButtons: 'false',
  footer: 'ᴡʜᴀᴛꜱᴀᴘᴘ ʙᴏᴛ ʙʏ ᴀᴅᴇᴢ xᴍᴅ',
  autoJoinGroup: 'false',
  autoFollowChannel: 'false',
  newsletterJid: '',
  newsletterReact: 'false',
  newsletterEmojis: '❤️,💛,👍,💜,😮,🤍,💙',
};

// Parapanda key -> Adez key
const SHARED = { prefix: 'prefix', mode: 'mode', gcPresence: 'gcpresence', autoViewStatus: 'autoviewstatus', autoLikeStatus: 'autolikestatus' };
const BOOL = new Set(['autoViewStatus', 'autoLikeStatus']);
const ON = ['true', 'on', '1', 'yes'];

const cache = { ...DEFAULTS, ...readJson('settings.json', {}) };
if (process.env.BUTTONS === 'on') cache.useButtons = 'true';
let shared = null;
let onChange = () => {};

export function bind(obj, save) { shared = obj; onChange = save || (() => {}); }
export async function initSettings() {}

export function getSetting(key) {
  if (shared && SHARED[key]) {
    const v = shared[SHARED[key]];
    return BOOL.has(key) ? String(!!v) : String(v ?? DEFAULTS[key]);
  }
  return cache[key] ?? DEFAULTS[key] ?? null;
}

export function isEnabled(key) {
  const v = getSetting(key);
  return v !== null && ON.includes(String(v).toLowerCase().trim());
}

export async function setSetting(key, value) {
  if (shared && SHARED[key]) {
    shared[SHARED[key]] = BOOL.has(key) ? ON.includes(String(value).toLowerCase()) : String(value);
    onChange();
    return;
  }
  cache[key] = String(value);
  const own = { ...cache };
  for (const k of Object.keys(SHARED)) delete own[k];
  writeJson('settings.json', own);
}

export function getAllSettings() {
  const all = { ...DEFAULTS, ...cache };
  for (const k of Object.keys(SHARED)) all[k] = getSetting(k);
  return all;
}
