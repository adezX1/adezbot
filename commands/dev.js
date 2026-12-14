const dns = require('dns');
const net = require('net');
const http = require('http');
const https = require('https');

// Block private and local addresses so users cannot probe the server's network
const block = new net.BlockList();
for (const [ip, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]]) block.addSubnet(ip, bits);

const link = (c) => {
  const v = (c.args[0] || '').trim();
  if (!v) throw new Error(`Send a link, e.g. ${c.prefix}ss google.com`);
  const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
  if (!['http:', 'https:'].includes(u.protocol) || net.isIP(u.hostname) || u.hostname.startsWith('[') || !u.hostname.includes('.')) throw new Error('Send a public website address');
  return u;
};
const lookup = (host, opts, cb) => dns.lookup(host, { family: 4, all: true }, (e, list) => {
  if (e || !list.length || list.some((a) => block.check(a.address))) return cb(e || new Error('Address not allowed'));
  if (opts.all) return cb(null, list);
  cb(null, list[0].address, 4);
});

const get = (u) => new Promise((ok, no) => {
  const req = (u.protocol === 'https:' ? https : http).get(u, { lookup, family: 4, signal: AbortSignal.timeout(20000) }, (res) => {
    const parts = [];
    let size = 0;
    res.on('data', (d) => {
      size += d.length;
      if (size > 2e6) return req.destroy(new Error('Page is too large'));
      parts.push(d);
    });
    res.on('end', () => ok({ status: res.statusCode, headers: res.headers, body: Buffer.concat(parts) }));
    res.on('error', no);
  });
  req.on('error', no);
});

module.exports = {
  ss: async (c) => {
    const u = link(c);
    const res = await fetch(`https://image.thum.io/get/width/1200/crop/900/noanimate/${u.href}`, { signal: AbortSignal.timeout(60000) });
    if (!res.ok || !String(res.headers.get('content-type')).startsWith('image/')) throw new Error('Screenshot failed');
    await c.sock.sendMessage(c.m.key.remoteJid, { image: Buffer.from(await res.arrayBuffer()), caption: u.href }, { quoted: c.m });
  },
  web: async (c) => {
    const u = link(c);
    const r = await get(u);
    const title = /<title[^>]*>([^<]*)/i.exec(r.body.toString())?.[1].trim();
    return [`URL: ${u.href}`, `Status: ${r.status}`, `Title: ${title || '-'}`, `Server: ${r.headers.server || '-'}`, `Type: ${r.headers['content-type'] || '-'}`, `Size: ${Math.ceil(r.body.length / 1024)} KB`, ...(r.headers.location ? [`Redirects to: ${r.headers.location}`] : [])];
  },
  source: async (c) => {
    const u = link(c);
    const r = await get(u);
    await c.sock.sendMessage(c.m.key.remoteJid, { document: r.body, fileName: `${u.hostname}.html`, mimetype: 'text/html' }, { quoted: c.m });
  },
  headers: async (c) => Object.entries((await get(link(c))).headers).map(([k, v]) => `${k}: ${String(v).slice(0, 150)}`),
  dns: async (c) => (await dns.promises.lookup(link(c).hostname, { all: true })).map((a) => a.address),
};
