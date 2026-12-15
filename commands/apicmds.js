// Commands powered by Gifted API (see gifted.js)
const { json, media, fromUrl, pickUrl, text: asText, items } = require('./gifted');
const { lock } = require('./download');

const ctx = (m) => m.message?.extendedTextMessage?.contextInfo || {};
const arg = (c) => c.args.join(' ').trim();
const need = (v, example) => { if (!v) throw new Error(example); return v; };
const send = (c, content) => c.sock.sendMessage(c.m.key.remoteJid, content, { quoted: c.m });

function onSite(value, hosts, label) {
  let u;
  try { u = new URL(value); } catch { throw new Error(`Send a ${label} link`); }
  if (u.protocol !== 'https:' || !hosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`))) throw new Error(`Send a ${label} link`);
  return u.href;
}

const nameOf = (r, link) => {
  const n = r && typeof r === 'object' && (r.filename || r.fileName || r.name || r.title);
  return String(n || decodeURIComponent(new URL(link).pathname.split('/').pop() || 'file')).replace(/[\\/:*?"<>|]/g, '_').slice(0, 80);
};

// Sends a file, or just its link when it is too big for WhatsApp
async function sendFile(c, r, link, fileName, mimetype) {
  try {
    await send(c, await fromUrl(link, 'file', fileName, mimetype));
  } catch (e) {
    if (!e.tooBig) throw e;
    return [fileName, 'Too big for WhatsApp. Download here:', link];
  }
}

const fileFrom = (endpoints, hosts, label, example) => (c) => lock(async () => {
  const url = onSite(need(arg(c), example), hosts, label);
  let r;
  let last;
  for (const name of endpoints) {
    try { r = await json(`download/${name}`, { url }); break; } catch (e) { last = e; if (e.final) throw e; }
  }
  if (!r) throw last;
  const link = pickUrl(r, 'file');
  if (!link) throw new Error('No download link found');
  return sendFile(c, r, link, nameOf(r, link));
});

const UPLOAD_EXT = { imageMessage: 'jpg', videoMessage: 'mp4', audioMessage: 'mp3', documentMessage: 'bin', stickerMessage: 'webp' };

module.exports = {
  // AI & search
  ai: async (c) => [asText(await json('ai/ai', { q: need(arg(c), 'Example: .ai what is node.js') }))],
  google: async (c) => {
    const found = items(await json('search/google', { q: need(arg(c), 'Example: .google node.js tutorial') })).slice(0, 5);
    if (!found.length) return ['No results'];
    return found.map((x, i) => [`${i + 1}. ${x.title || x.name || ''}`, x.link || x.url || '', x.snippet || x.description || ''].filter(Boolean).join('\n'));
  },
  quote: async () => {
    const r = await json('fun/quote');
    return [r && typeof r === 'object' && r.quote ? `${r.quote}${r.author ? `\n— ${r.author}` : ''}` : asText(r)];
  },
  waifu: async (c) => {
    const link = pickUrl(await json('anime/waifu'), 'image');
    if (!link) throw new Error('No image found');
    await send(c, await fromUrl(link, 'image'));
  },

  // Downloads
  spotify: (c) => lock(async () => {
    const url = onSite(need(arg(c), 'Example: .spotify https://open.spotify.com/track/...'), ['spotify.com', 'spotify.link'], 'Spotify');
    await send(c, await media(['spotifydlv4', 'spotifydlv3', 'spotifydlv2', 'spotifydl'], url, 'audio'));
  }),
  apk: (c) => lock(async () => {
    const r = await json('download/apkdl', { appName: need(arg(c), 'Example: .apk telegram') });
    const link = pickUrl(r, 'file');
    if (!link) throw new Error('App not found');
    const name = nameOf(r, link);
    return sendFile(c, r, link, name.endsWith('.apk') ? name : `${name}.apk`, 'application/vnd.android.package-archive');
  }),
  mediafire: fileFrom(['mediafire'], ['mediafire.com'], 'Mediafire', 'Example: .mediafire https://www.mediafire.com/file/...'),
  gdrive: fileFrom(['googledrive'], ['drive.google.com', 'docs.google.com'], 'Google Drive', 'Example: .gdrive https://drive.google.com/file/d/...'),

  // Tools
  carbon: async (c) => {
    const link = pickUrl(await json('tools/carbon', { code: need(arg(c), 'Example: .carbon console.log("hi")') }, { post: true }), 'image');
    if (!link) throw new Error('Could not make the image');
    await send(c, await fromUrl(link, 'image'));
  },
  upload: async (c) => {
    const msg = ctx(c.m).quotedMessage || c.m.message;
    const type = Object.keys(UPLOAD_EXT).find((t) => msg?.[t]);
    if (!type) throw new Error('Reply to an image, video, audio or file');
    if (Number(msg[type].fileLength || 0) > 20 * 1024 * 1024) throw new Error('File is too large (20 MB max)');
    const { downloadContentFromMessage } = await import('@whiskeysockets/baileys');
    const parts = [];
    for await (const chunk of await downloadContentFromMessage(msg[type], type.replace('Message', ''))) parts.push(chunk);
    const form = new FormData();
    form.append('file', new Blob([Buffer.concat(parts)], { type: msg[type].mimetype || 'application/octet-stream' }), msg[type].fileName || `upload.${UPLOAD_EXT[type]}`);
    const r = await json('tools/upload', {}, { form });
    return [pickUrl(r, 'file') || asText(r)];
  },
};
