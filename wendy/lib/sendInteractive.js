export async function sendInteractive(client, m, text) {
  return client.sendMessage(m.chat, { text });
}
