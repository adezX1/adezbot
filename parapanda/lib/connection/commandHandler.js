// Plugin registry only. Adez's own handler (index.js) decides who may run what and calls the plugins.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pathToFileURL } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const commands = new Map();
export const failed = [];

async function walk(dir) {
  for (const item of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, item);
    if (fs.statSync(full).isDirectory()) { await walk(full); continue; }
    if (!item.endsWith('.js')) continue;
    try {
      const exported = (await import(pathToFileURL(full).href)).default;
      const list = Array.isArray(exported) ? exported : exported?.name ? [exported] : [];
      for (const cmd of list) {
        if (!cmd?.name || typeof cmd.execute !== 'function') continue;
        cmd._filePath = full;
        commands.set(cmd.name, cmd);
        for (const a of cmd.aliases || []) if (!commands.has(a)) commands.set(a, cmd);
      }
    } catch (e) {
      failed.push({ file: item, error: e.message });
      console.error(`Parapanda plugin failed: ${item} - ${e.message}`);
    }
  }
}

export async function loadCommands() {
  commands.clear();
  failed.length = 0;
  await walk(path.join(ROOT, 'plugins'));
  return commands;
}

export function getCommands() { return commands; }
