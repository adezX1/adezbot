// ADEZ XMD official channel.
// The JID is resolved from the invite link at runtime (needs a live connection).
export const CHANNEL_LINK = 'https://whatsapp.com/channel/0029Vb8N0xYLikgHxdGh790m';
export const CHANNEL_CODE = '0029Vb8N0xYLikgHxdGh790m';

let _jid = process.env.CHANNEL_JID || '';
globalThis.CHANNEL_JID = _jid;

export const getChannelJid = () => _jid;

export async function resolveChannelJid(client) {
    if (_jid) return _jid;
    try {
        const meta = await client.newsletterMetadata('invite', CHANNEL_CODE, 'GUEST');
        if (meta?.id) { _jid = meta.id; globalThis.CHANNEL_JID = _jid; }
    } catch (e) {
        console.log('Channel JID lookup failed:', e?.message);
    }
    return _jid;
}
