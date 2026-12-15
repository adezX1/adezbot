// Client for Gifted API (https://api.gifted.co.ke)
// Key: set GIFTED_APIKEY on your host. Without it the free test key "gifted" is used (lower rate limit).
// Never hard-code a personal key in the repo.
const BASE = (process.env.GIFTED_API || 'https://api.gifted.co.ke').replace(/\/+$/, '');
const apikey = () => process.env.GIFTED_APIKEY || 'gifted';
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

// YouTube through the API's stream mode. Tries several servers, first success wins.
const YT = {
  audio: [['ytmp3', { quality: '128kbps' }], ['dlmp3'], ['ytaudio'], ['yta'], ['ytmp3v2', { quality: '128' }]],
  video: [['ytmp4', { quality: '480p' }], ['dlmp4'], ['ytvideo'], ['ytv'], ['ytmp4v2', { quality: '360' }]],
};

async function youtube(url, type) {
  let last;
  for (const [name, extra] of YT[type]) {
    try {
      const res = await fetch(endpoint(`download/${name}`, { url, stream: 'true', ...extra }), { signal: AbortSignal.timeout(150000) });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !new RegExp(`^(${type}/|application/octet-stream)`).test(ct)) {
        await res.body?.cancel().catch(() => {});
        throw failure(res.status);
      }
      const data = await readLimited(res);
      if (data.length < 10000) throw new ApiError('API sent an empty file');
      return type === 'audio' ? { audio: data, mimetype: 'audio/mpeg' } : { video: data, mimetype: 'video/mp4' };
    } catch (e) {
      last = e;
      console.error('gifted', name, e.message);
      if (e.final) break;
    }
  }
  throw last || new ApiError('API failed');
}

// Finds the most likely download link inside an unknown JSON result
function urlsIn(v, key = '', out = []) {
  if (typeof v === 'string') { if (/^https?:\/\//i.test(v)) out.push([key, v]); }
  else if (Array.isArray(v)) v.forEach((x) => urlsIn(x, key, out));
  else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => urlsIn(x, k, out));
  return out;
}

function pickUrl(result, type) {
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

module.exports = { ApiError, json, youtube, media, fromUrl, pickUrl, text, items };
  
