const { execFile } = require('child_process');
const fs = require('fs/promises');
const fsSync = require('fs');
const os = require('os');
const gifted = require('./gifted');
const path = require('path');

// Sites each download command accepts (a link is checked before yt-dlp runs)
const SITES = {
  youtube: ['youtube.com', 'youtu.be'],
  tiktok: ['tiktok.com'],
  instagram: ['instagram.com'],
  facebook: ['facebook.com', 'fb.watch', 'fb.com'],
  twitter: ['twitter.com', 'x.com'],
  soundcloud: ['soundcloud.com', 'on.soundcloud.com'],
  bilibili: ['bilibili.com', 'b23.tv'],
  douyin: ['douyin.com', 'iesdouyin.com'],
  pinterest: ['pinterest.com', 'pin.it'],
  threads: ['threads.net', 'threads.com'],
  reddit: ['reddit.com', 'redd.it'],
  vimeo: ['vimeo.com'],
};
const ALL = Object.values(SITES).flat();

function checkUrl(value, site) {
  const hosts = site ? SITES[site] : ALL;
  let u;
  try { u = new URL(value); } catch { throw new Error('Send a valid link'); }
  if (u.protocol !== 'https:' || !hosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`))) {
    throw new Error(site ? `Send a ${site} link` : 'Supported: YouTube, TikTok, Instagram, Facebook, X, SoundCloud, Pinterest, Threads, Reddit, Vimeo, Bilibili, Douyin');
  }
  return u.href;
}


// Cookies for YouTube's bot check. Give ONE of:
//   COOKIES_B64   base64 of cookies.txt (works on any host)
//   COOKIES_FILE  path to cookies.txt (e.g. /etc/secrets/cookies.txt on Render)
// yt-dlp rewrites the cookie file and Render secret files are read-only,
// so we always work from a writable copy in the temp folder.
const COOKIES_PATH = (() => {
  try {
    const dest = path.join(os.tmpdir(), 'yt-cookies.txt');
    if (process.env.COOKIES_B64) fsSync.writeFileSync(dest, Buffer.from(process.env.COOKIES_B64, 'base64'));
    else if (process.env.COOKIES_FILE) fsSync.copyFileSync(process.env.COOKIES_FILE, dest);
    else return null;
    console.log('yt-dlp cookies loaded');
    return dest;
  } catch (e) {
    console.error('yt-dlp cookies not loaded:', e.message);
    return null;
  }
})();

const run = (args) => new Promise((resolve, reject) => {
  execFile('yt-dlp', ['--js-runtimes', 'node', '--no-playlist', '--no-warnings', ...(COOKIES_PATH ? ['--cookies', COOKIES_PATH] : []), ...args], { timeout: 180000, maxBuffer: 5 * 1024 * 1024 }, (err, out, stderr) => {
    if (!err) return resolve(out);
    const text = String(stderr || err.message);
    console.error('yt-dlp:', text.slice(-500));
    if (/confirm you.re not a bot|Sign in to confirm/i.test(text)) {
      reject(new Error(COOKIES_PATH
        ? 'YouTube blocked the server and the cookies look expired. Owner: re-export cookies.txt'
        : 'YouTube blocked the server. Owner: add YouTube cookies (COOKIES_B64 or COOKIES_FILE)'));
    } else {
      reject(new Error('Download failed. Try another link or song'));
    }
  });
});

async function search(query, count = 5) {
  try {
    const found = await gifted.ytSearch(query, count);
    if (found.length) return found;
  } catch (e) { console.error('gifted search:', e.message); }
  const out = await run(['--flat-playlist', '--print', '%(title)s\t%(duration_string)s\t%(id)s', '--', `ytsearch${count}:${query}`]);
  return out.trim().split('\n').filter(Boolean).map((line) => {
    const [title, duration, id] = line.split('\t');
    return { title, duration, url: `https://www.youtube.com/watch?v=${id}` };
  });
}

let busy = false;
const lock = async (fn) => {
  if (busy) throw new Error('Another download is running. Try again shortly');
  busy = true;
  try { return await fn(); } finally { busy = false; }
};

const IMAGES = ['.jpg', '.jpeg', '.png', '.webp'];

// Which site a link belongs to (a key of SITES), or undefined
function siteOf(href) {
  const host = new URL(href).hostname;
  return Object.keys(SITES).find((s) => SITES[s].some((h) => host === h || host.endsWith(`.${h}`)));
}

// Gifted API endpoints used when yt-dlp fails on these sites
const FALLBACK = {
  tiktok: ['tiktok', 'tiktokdlv2', 'tiktokdlv3', 'tiktokdlv4', 'tiktokdlv5'],
  instagram: ['instadl', 'instadlv2'],
  facebook: ['facebook', 'facebookv2', 'facebookv3'],
  twitter: ['twitter', 'twitterdl', 'twitterdlv2'],
  soundcloud: ['soundclouddl'],
  pinterest: ['pinterest', 'pinterestdlv2', 'pinterestdlv3', 'pinterestdlv4'],
};

async function viaYtDlp(target, type) {
  let dir;
  try {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dl-'));
    const format = type === 'audio'
      ? ['-f', 'bestaudio/best', '-x', '--audio-format', 'mp3', '--max-filesize', '20M']
      : ['-f', 'bv*[height<=480]+ba/b[height<=480]/b', '-S', 'vcodec:h264,acodec:aac', '--merge-output-format', 'mp4', '--max-filesize', '40M'];
    await run([...format, '-o', path.join(dir, 'file.%(ext)s'), '--', target]);
    const file = (await fs.readdir(dir))[0];
    if (!file) throw new Error('No file. It may be too large');
    const data = await fs.readFile(path.join(dir, file));
    const ext = path.extname(file).toLowerCase();
    if (ext === '.mp3') return { audio: data, mimetype: 'audio/mpeg' };
    if (ext === '.mp4') return { video: data, mimetype: 'video/mp4' };
    if (IMAGES.includes(ext)) return { image: data };
    return { document: data, mimetype: 'application/octet-stream', fileName: file };
  } finally {
    if (dir) await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

// One download at a time to protect server memory.
// Every site goes through Gifted API first (works on Heroku, Katabump, Render, anywhere),
// then yt-dlp is tried only if it happens to be installed on the host.
// site: restrict links to one site; searchOk: plain words search YouTube
const hasYtDlp = () => new Promise((ok) => execFile('yt-dlp', ['--version'], { timeout: 8000 }, (e) => ok(!e)));

async function download({ sock, m }, input, type, { site, searchOk = false } = {}) {
  if (!input) throw new Error(searchOk ? 'Type a song or video name after the command, e.g. .play faded' : 'Put the link after the command, e.g. .tiktok <link>');
  return lock(async () => {
    let target;
    if (/^https?:\/\//i.test(input)) target = checkUrl(input, site);
    else if (searchOk) {
      const [hit] = await search(input, 1).catch(() => []);
      if (!hit) throw new Error('No results found');
      target = hit.url;
    } else throw new Error('Send a link');

    const kind = siteOf(target);
    let content = null;
    let apiError = null;
    if (kind === 'youtube') {
      content = await gifted.youtube(target, type).catch((e) => {
        if (e.tooBig) throw e;
        apiError = e;
        console.error('gifted youtube:', e.message);
        return null;
      });
    } else if (FALLBACK[kind]) {
      content = await gifted.media(FALLBACK[kind], target, type).catch((e) => {
        if (e.tooBig) throw e;
        apiError = e;
        console.error('gifted', kind, e.message);
        return null;
      });
    }
    if (!content) {
      if (!(await hasYtDlp())) throw new Error(apiError ? `${apiError.message}. Try again in a moment` : 'Download failed. Try another link');
      try {
        content = await viaYtDlp(target, type);
      } catch (e) {
        throw apiError && /Download failed/.test(e.message) ? new Error(`${apiError.message}. Try again in a moment`) : e;
      }
    }
    await sock.sendMessage(m.key.remoteJid, content, { quoted: m });
  });
}

// Fetches a small file from a fixed host, refusing anything bigger than max bytes
async function fetchLimited(url, max) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`Not found (${res.status})`);
  if (Number(res.headers.get('content-length') || 0) > max) throw new Error('File is too large');
  const parts = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > max) throw new Error('File is too large');
    parts.push(chunk);
  }
  return Buffer.concat(parts);
}

async function sendDocument({ sock, m }, data, fileName, mimetype) {
  await sock.sendMessage(m.key.remoteJid, { document: data, fileName, mimetype }, { quoted: m });
}

async function gitclone(c, link) {
  const hit = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(link || '');
  if (!hit) throw new Error('Example: .gitclone https://github.com/user/repo');
  const [, owner, repo] = hit;
  const data = await fetchLimited(`https://codeload.github.com/${owner}/${repo}/zip/HEAD`, 40 * 1024 * 1024);
  await sendDocument(c, data, `${repo}.zip`, 'application/zip');
}

async function npmdl(c, name) {
  if (!/^(@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/.test(name || '')) throw new Error('Example: .npmdl express');
  const info = JSON.parse((await fetchLimited(`https://registry.npmjs.org/${name.replace('/', '%2f')}/latest`, 1024 * 1024)).toString());
  const tarball = info?.dist?.tarball;
  if (!tarball || !tarball.startsWith('https://registry.npmjs.org/')) throw new Error('Package not found');
  const data = await fetchLimited(tarball, 20 * 1024 * 1024);
  await sendDocument(c, data, `${name.replace(/[@/]/g, '_')}-${info.version}.tgz`, 'application/gzip');
}

module.exports = { download, search, checkUrl, gitclone, npmdl, lock };
