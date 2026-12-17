// One message with picture, text and tappable buttons .
// If WhatsApp or the library refuses it, the caller falls back to picture + text.
// The menu picture is fetched from its URL and uploaded to WhatsApp once, then the same uploaded media is
// reused for every menu (refreshed every 6 hours). If the URL cannot be fetched, the local picture is used.
const headerCache = new Map();
const HEADER_TTL = 6 * 60 * 60 * 1000;
async function pictureHeader(sock, image, fallbackImage, prepareWAMessageMedia) {
  const key = image?.url || 'buffer';
  const hit = headerCache.get(key);
  if (hit && Date.now() - hit.at < HEADER_TTL) return hit.header;
  let media;
  try {
    media = await prepareWAMessageMedia({ image }, { upload: sock.waUploadToServer });
  } catch (e) {
    if (!fallbackImage) throw e;
    console.error('Menu picture URL failed, using local picture:', e.message);
    media = await prepareWAMessageMedia({ image: fallbackImage }, { upload: sock.waUploadToServer });
  }
  const header = { hasMediaAttachment: true, ...media };
  headerCache.set(key, { header, at: Date.now() });
  return header;
}

async function sendCard(sock, jid, { image, fallbackImage, text, footer = '', buttons = [], list, quoted, mentions = [] }) {
  const { generateWAMessageFromContent, prepareWAMessageMedia } = await import('@whiskeysockets/baileys');
  const header = image
    ? await pictureHeader(sock, image, fallbackImage, prepareWAMessageMedia)
    : { hasMediaAttachment: false };
  const msg = generateWAMessageFromContent(jid, {
    viewOnceMessage: {
      message: {
        messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
        interactiveMessage: {
          header,
          body: { text },
          footer: { text: footer },
          contextInfo: { mentionedJid: mentions },
          nativeFlowMessage: {
            buttons: [
              ...(list ? [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: list.button, sections: list.sections }) }] : []),
              ...buttons.map(([label, id]) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: label, id }) })),
            ],
          },
        },
      },
    },
  }, { userJid: sock.user.id, quoted });
  const nodes = [{ tag: 'biz', attrs: {}, content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }] }];
  if (!jid.endsWith('@g.us')) nodes.push({ tag: 'bot', attrs: { biz_bot: '1' } });
  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id, additionalNodes: nodes });
}

// Tries the button card first, then falls back to plain picture/text
async function sendWithButtons(sock, jid, opts) {
  if (process.env.BUTTONS !== 'off') {
    try { return await sendCard(sock, jid, opts); } catch (e) { console.error('Buttons failed:', e.message); }
  }
  const text = opts.fallback || opts.text;
  const plain = { text, mentions: opts.mentions };
  const content = opts.image ? { image: opts.fallbackImage || opts.image, caption: text, mentions: opts.mentions } : plain;
  return sock.sendMessage(jid, content, opts.quoted ? { quoted: opts.quoted } : undefined);
}

// Returns the command behind a tapped button
function tapped(message) {
  try {
    const json = message?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
    if (json) return String(JSON.parse(json).id || '');
  } catch {}
  return message?.templateButtonReplyMessage?.selectedId || message?.buttonsResponseMessage?.selectedButtonId || '';
}

module.exports = { sendWithButtons, tapped };
