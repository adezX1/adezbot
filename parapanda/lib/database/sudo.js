// Sudo users on a JSON file. NOTE: the original Parapanda DEV_NUMBERS list (5 developer phone
// numbers that were always super-users) is intentionally empty here.
import { OWNER_NUMBER } from '../../config.js';
import { getSetting } from './settings.js';
import { readJson, writeJson } from './store.js';

export const DEV_NUMBERS = [];

let list = readJson('sudo.json', []);
const num = (j = '') => String(j).split('@')[0].split(':')[0].replace(/\D/g, '');
const envSudo = () => (process.env.SUDO || '').split(',').map((s) => s.replace(/\D/g, '')).filter(Boolean);

export async function getSudoNumbers() { return [...new Set([...list, ...envSudo()])]; }
export function sudoNow() { return [...new Set([...list, ...envSudo()])]; }

export async function setSudo(number) {
  const n = num(number);
  if (!n || list.includes(n)) return false;
  list.push(n);
  writeJson('sudo.json', list);
  return true;
}

export async function delSudo(number) {
  const n = num(number);
  if (!list.includes(n)) return false;
  list = list.filter((x) => x !== n);
  writeJson('sudo.json', list);
  return true;
}

export async function isSuperUser(jid, sock) {
  if (!jid) return false;
  const n = num(jid);
  if (!n) return false;
  if (n === OWNER_NUMBER) return true;
  try { if ((getSetting('ownerNumber') || '').split(',').map((x) => x.trim()).includes(n)) return true; } catch {}
  const bot = num(sock?.user?.id);
  if (bot && n === bot) return true;
  const botLid = num(sock?.user?.lid);
  if (botLid && n === botLid) return true;
  return sudoNow().includes(n);
}
