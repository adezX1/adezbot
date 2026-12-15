
async function relay(sock, jid, { image, text, footer, buttons, quoted }) {
  const { generateWAMessageFromContent, prepareWAMessageMedia } = await import('@whiskeysockets/baileys');
  const header = image
    ? { hasMediaAttachment: true, ...(await prepareWAMessageMedia({ image }, { upload: sock.waUploadToServer })) }
    : { hasMediaAttachment: false };
  const msg = generateWAMessageFromContent(jid, {
    viewOnceMessage: { message: {
      messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
      interactiveMessage: { header, body: { text }, footer: { text: footer || '' }, nativeFlowMessage: { buttons } },
    } },
  }, { userJid: sock.user.id, quoted });
  const nodes = [{ tag: 'biz', attrs: {}, content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }] }];
  if (!jid.endsWith('@g.us')) nodes.push({ tag: 'bot', attrs: { biz_bot: '1' } });
  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id, additionalNodes: nodes });
}

// Parapanda format: { title, text, footer, image:{url}, buttons:[{id,text} | {name,buttonParamsJson}] }
export async function sendButtons(sock, jid, { title, text, footer, image, buttons = [], quoted } = {}) {
  const body = [title && `*${title}*`, text].filter(Boolean).join('\n\n');
  const flow = buttons.map((b) => (b.name
    ? { name: b.name, buttonParamsJson: b.buttonParamsJson }
    : { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: b.text, id: b.id }) }));
  return relay(sock, jid, { image, text: body, footer, buttons: flow, quoted });
}

// { text, footer, interactiveButtons:[{name,buttonParamsJson}] }
export async function sendInteractiveMessage(sock, jid, { text, footer, interactiveButtons = [], image } = {}, opts = {}) {
  return relay(sock, jid, { image, text, footer, buttons: interactiveButtons, quoted: opts.quoted });
}
