// Tiny JSON file store (replaces Parapanda's sqlite/postgres). Lives in parapanda/data/.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data');

export function readJson(name, fallback) {
  try { return JSON.parse(fs.readFileSync(path.join(DIR, name), 'utf8')); } catch { return fallback; }
}
export function writeJson(name, value) {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(path.join(DIR, name), JSON.stringify(value, null, 2));
  } catch (e) { console.error('[store] write failed:', e.message); }
}
