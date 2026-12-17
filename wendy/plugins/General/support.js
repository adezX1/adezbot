import { sendInteractive } from '../../lib/sendInteractive.js';
export default async (context) => {
  const { client, m } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

  const message = `╭─❏ 「 Sᴜᴘᴘᴏʀᴛ Lɪɴᴋs」
│ 💬 *Support / Owner*
│ https://wa.me/adeztech
│
│ 📢 *Channel*
│ https://whatsapp.com/channel/0029Vb8N0xYLikgHxdGh790m
╰───────────────
> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 𝐀𝐃𝐄𝐙 𝐗𝐌𝐃`;

  try {
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
    await client.sendMessage(
      m.chat,
      { text: message }
    );
  } catch (error) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    console.error("Support command error:", error);
    await sendInteractive(client, m, `╭─❏ 「 Eʀʀᴏʀ」
│ Failed to send support links.\n│ Try again later.\n╰───────────────\n> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 𝐀𝐃𝐄𝐙 𝐗𝐌𝐃`);
  }
};
