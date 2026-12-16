// ADEZ AI: the chat assistant (adapted from Wendy's autoai). Needs GROQ_API_KEY.
import { groqChat } from './lib/groqChat.js';

// Commands the AI may run by itself. Nothing that touches groups, contacts or settings.
const SAFE = new Set(['play', 'ytmp3', 'ytmp4', 'spotify', 'tikdl', 'tikaudio', 'igdl', 'fbdl', 'twtdl', 'alldl', 'image', 'pinterest', 'wallpaper', 'imagine', 'weather', 'google', 'wiki', 'lyrics', 'movie', 'yts', 'tr', 'technews', 'shorten']);

const SYSTEM = `You are ADEZ AI, the WhatsApp assistant of ADEZ XMD. Helpful, direct, efficient.
Rules:
1. When a request maps to a bot command, output EXACTLY one line: CMD:<command> <args>. Nothing else.
2. Commands: ${[...SAFE].join(', ')}. For tr: CMD:tr <2-letter code> <text>.
3. Otherwise chat normally, with no CMD line.
4. Never start a sentence with "I". Never say "Certainly", "Of course", "Sure!", "Great question" or "Happy to help".
5. Plain text, no markdown. 1-3 sentences unless the content needs more. Emojis sparingly.
6. If asked who made you or what you are: ADEZ AI, made by Arnold Adez.
7. Reply in the same language the user writes in.
8. Friendly and professional. Answer first. Ask one short question if unclear.`;

const memory = new Map();

export async function ask(chatKey, text) {
  const history = memory.get(chatKey) || [];
  const { reply } = await groqChat({ messages: [{ role: 'system', content: SYSTEM }, ...history, { role: 'user', content: text }] });
  memory.set(chatKey, [...history, { role: 'user', content: text }, { role: 'assistant', content: reply }].slice(-16));
  const cmd = /^CMD:\s*(\S+)\s*(.*)$/.exec(reply.trim());
  if (cmd && SAFE.has(cmd[1].toLowerCase())) return { name: cmd[1].toLowerCase(), args: cmd[2] };
  return { text: reply.replace(/^CMD:.*$/gm, '').trim() || 'Try asking that another way.' };
}

export const reset = (chatKey) => memory.delete(chatKey);
