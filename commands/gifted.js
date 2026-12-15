// Client for Gifted API (https://api.gifted.co.ke)
// Key: set GIFTED_APIKEY on your host. Without it the free test key "gifted" is used (lower rate limit).
// Never hard-code a personal key in the repo.
const BASE = (process.env.GIFTED_API || 'https://api.gifted.co.ke').replace(/\/+$/, '');
const apikey = () => process.env.GIFTED_APIKEY || process.env.GIFTED_API_KEY || 'gifted';
const MP3_API = (process.env.MP3_API_URL || 'https://mcow.gifted.co.ke').replace(/\/+$/, '');
const YTS_API = (process.env.YTS_API_URL || 'https://yts.gifted.co.ke').replace(/\/+$/, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAX_BYTES = 40 * 1024 * 1024;

// final = trying another endpoint will not help (bad key, rate limit, file too big)
class ApiError extends Error {
  constructor(message, { final = false, tooBig = false } = {}) {
    super(message);
    this.final = final || tooBig;
    this.tooBig = tooBig;
  }
}

function endpoint(name, params = {}) {
  const u = new URL(`${BASE}/api/${name}`);
  u.searchParams.set('apikey', apikey());
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, String(v));
  return u;
}

function failure(status) {
  if (status === 401) return new ApiError('API key rejected. Owner: set a valid GIFTED_APIKEY', { final: true });
  if (status === 403) return new ApiError('API refused the request (403). Owner: set a valid GIFTED_APIKEY', { final: true });
  if (status === 429) return new ApiError('API is busy. Try again in a few seconds', { final: true });
  return new ApiError(`API error (${status})`);
}

// Calls an endpoint that answers with JSON and returns its "result"
async function json(name, params = {}, { post = false, form } = {}) {
  let res;
  try {
    if (form) {
      form.append('apikey', apikey());
      res = await fetch(`${BASE}/api/${name}`, { method: 'POST', body: form, signal: AbortSignal.timeout(120000) });
    } else if (post) {
      res = await fetch(`${BASE}/api/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ apikey: apikey(), ...params }), signal: AbortSignal.timeout(60000) });
    } else {
      res = await fetch(endpoint(name, params), { signal: AbortSignal.timeout(60000) });
    }
  } catch (e) {
    throw new ApiError(e.name === 'TimeoutError' ? 'API timed out' : 'Could not reach the API');
  }
  let body = null;
  try { body = await res.json(); } catch { /* not JSON */ }
  if (!res.ok || !body || body.success === false || (body.status && body.status !== 200) || body.error) {
    throw failure(res.ok ? Number(body?.status) || 500 : res.status);
  }
  if (body.result === undefined || body.result === null) throw new ApiError('API returned nothing');
  return body.result;
}

async function readLimited(res, max = MAX_BYTES) {
  if (Number(res.headers.get('content-length') || 0) > max) {
    await res.body?.cancel().catch(() => {});
    throw new ApiError('File is too large for WhatsApp', { tooBig: true });
  }
  const parts = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > max) throw new ApiError('File is too large for WhatsApp', { tooBig: true });
    parts.push(chunk);
  }
  return Buffer.concat(parts);
}

// Turns downloaded bytes into a WhatsApp message. hint: 'audio' | 'video' | 'image' | 'file'
function asContent(data, contentType, hint, fileName, mimetype) {
  const ct = String(contentType || '').split(';')[0].toLowerCase();
  if (hint === 'file') return { document: data, mimetype: mimetype || (ct && ct !== 'text/html' ? ct : 'application/octet-stream'), fileName: fileName || 'file' };
  if (ct.startsWith('video/')) return { video: data, mimetype: 'video/mp4' };
  if (ct.startsWith('image/')) return { image: data };
  if (ct.startsWith('audio/')) return { audio: data, mimetype: ct === 'audio/mpeg' ? ct : 'audio/mpeg' };
  if (hint === 'audio') return { audio: data, mimetype: 'audio/mpeg' };
  if (hint === 'image') return { image: data };
  return { video: data, mimetype: 'video/mp4' };
}

// Downloads a direct link (one the API handed back) into a WhatsApp message
async function fromUrl(link, hint, fileName, mimetype) {
  if (!/^https?:\/\//i.test(link)) throw new ApiError('API gave a bad link');
  let res;
  try { res = await fetch(link, { signal: AbortSignal.timeout(120000) }); } catch { throw new ApiError('Could not download the file'); }
  if (!res.ok) { await res.body?.cancel().catch(() => {}); throw new ApiError(`Download link failed (${res.status})`); }
  const data = await readLimited(res);
  if (data.length < 500) throw new ApiError('API sent an empty file');
  return asContent(data, res.headers.get('content-type'), hint, fileName, mimetype);
}

// ---- YouTube, same flow as Parapanda ----
// Search: yts.gifted.co.ke (no yt-dlp needed, works on any host)
async function ytSearch(query, count = 5) {
  let res;
  try { res = await fetch(`${YTS_API}/?q=${encodeURIComponent(query)}`, { signal: AbortSignal.timeout(20000) }); } catch { throw new ApiError('Search service unreachable'); }
  if (!res.ok) throw new ApiError(`Search failed (${res.status})`);
  const body = await res.json().catch(() => null);
  return (body?.videos || []).filter((v) => v.type === 'video').slice(0, count).map((v) => ({
    title: v.name, url: v.url, duration: v.duration, views: v.views, thumbnail: v.thumbnail, author: v.author,
  }));
}

// Endpoint names Parapanda uses, tried one after another
const AUDIO_ENDPOINTS = ['ytmp3v2', 'ytaudio', 'yta', 'ytmp3', 'savetubemp3', 'savemp3'];
const VIDEO_ENDPOINTS = ['ytmp4v2', 'ytvideo', 'ytv', 'ytmp4', 'savetubemp4', 'savemp4'];

// Tries each endpoint (with a short retry) and returns the first result that has a link
async function waterfall(url, endpoints, { retries = 1, delay = 1500 } = {}) {
  let last;
  for (const ep of endpoints) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const r = await json(`download/${ep}`, { url });
        const link = typeof r === 'object' ? (r.download_url || r.link || r.url || r.audio || r.video || pickUrl(r, 'file')) : null;
        if (!link) throw new ApiError(`${ep}: no download link`);
        return { ...r, download_url: link, endpoint: ep };
      } catch (e) {
        last = e;
        console.error('gifted', ep, e.message);
        if (e.final) throw e;
        if (attempt < retries) await sleep(delay);
      }
    }
  }
  throw last || new ApiError('All download services failed');
}

async function youtube(url, type) {
  let link;
  // Audio: mcow server first (no key needed), then the main API
  if (type === 'audio') {
    try {
      const res = await fetch(`${MP3_API}/api/yta?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(40000) });
      const body = await res.json().catch(() => null);
      if (body?.success && body.result?.download_url) link = body.result.download_url;
    } catch (e) { console.error('mcow yta:', e.message); }
  }
  if (!link) link = (await waterfall(url, type === 'audio' ? AUDIO_ENDPOINTS : VIDEO_ENDPOINTS)).download_url;
  return fromUrl(link, type);
}

// Finds the most likely download link inside an unknown JSON result
function urlsIn(v, key = '', out = []) {
  if (typeof v === 'string') { if (/^https?:\/\//i.test(v)) out.push([key, v]); }
  else if (Array.isArray(v)) v.forEach((x) => urlsIn(x, key, out));
  else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => urlsIn(x, k, out));
  return out;
}

function pickUrl(result, type) {
  // Exact fields used by the Gifted endpoints (tiktok: video/music, facebook: hd_video/sd_video,
  // instagram: download_url, twitter: videoUrls[].url)
  if (result && typeof result === 'object' && !Array.isArray(result)) {
    const r = result;
    const keys = type === 'audio'
      ? ['music', 'audio', 'download_url', 'link', 'url']
      : type === 'image'
        ? ['image', 'url', 'download_url', 'link']
        : ['video', 'hd_video', 'sd_video', 'download_url', 'video_url', 'link', 'url'];
    for (const k of keys) if (typeof r[k] === 'string' && /^https?:\/\//i.test(r[k])) return r[k];
    const vu = Array.isArray(r.videoUrls) ? r.videoUrls.find((x) => x?.url) : null;
    if (vu && type !== 'audio') return vu.url;
  }
  const skip = /thumb|cover|poster|avatar|icon|preview|photo/i;
  const want = type === 'audio' ? /mp3|audio|music|download/i : type === 'image' ? /image|img|url|link/i : /nowm|hd|video|mp4|play|download|link|url/i;
  const score = ([k, v]) => (skip.test(k) ? -3 : 0) + (want.test(k) ? 2 : 0) + (/\.(mp4|mp3|m4a|webm|apk|zip|jpe?g|png|webp)(\?|$)/i.test(v) ? 3 : 0);
  const best = urlsIn(result).sort((a, b) => score(b) - score(a))[0];
  return best ? best[1] : null;
}

// Link-based download through the JSON endpoints, trying each name in turn
async function media(names, url, type) {
  let last;
  for (const name of names) {
    try {
      const result = await json(`download/${name}`, { url });
      const link = pickUrl(result, type);
      if (!link) throw new ApiError('API gave no download link');
      return await fromUrl(link, type);
    } catch (e) {
      last = e;
      console.error('gifted', name, e.message);
      if (e.final) break;
    }
  }
  throw last || new ApiError('API failed');
}

const text = (r) => {
  if (typeof r === 'string') return r;
  if (r && typeof r === 'object') for (const k of ['response', 'answer', 'text', 'message', 'content', 'quote']) if (typeof r[k] === 'string') return r[k];
  return JSON.stringify(r).slice(0, 1500);
};
const items = (r) => (Array.isArray(r) ? r : r && typeof r === 'object' ? Object.values(r).find(Array.isArray) || [] : []);

module.exports = { ApiError, json, youtube, ytSearch, waterfall, media, fromUrl, pickUrl, text, items };

