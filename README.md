# 𝐀𝐃𝐄𝐙 𝐗𝐌𝐃©

WhatsApp bot by Arnold Adez.

## Deploy on Render
1. Push these files to a GitHub repo.
2. Create a **Web Service** with runtime **Docker**.
3. Add a session variable (below) and deploy.

## Settings
| Variable | Meaning | Default |
|---|---|---|
| `SESSION_ID` | `ADEZ~...` from the pair site | required* |
| `SESSION` | `ADEZ;;;...` from the pair hub | required* |
| `OWNER_NUMBER` | Owner number with country code | `254111783552` |
| `SUDO` | Extra owner numbers, comma separated | none |
| `PREFIX` | Command prefix | `.` |
| `MODE` | `private` or `public` | `private` |
| `QUOTE_NAME` | Name on the contact card quoted above every reply | `ADEZ XMD` |
| `NOTIFY_NAME` | Name on notification cards | `adezX` |
| `NOTIFY_LINK` | Link opened by the card's "View details" | your channel |
| `BUTTONS` | `off` hides buttons | on |
| `APP_URL` | Address for keep-alive | Render URL |
| `COOKIES_FILE` | Cookies file for blocked downloads (e.g. `/etc/secrets/cookies.txt`) | none |
| `COOKIES_B64` | Same cookies, as base64 text | none |
| `GIFTED_APIKEY` | Your Gifted API key (api.gifted.co.ke). Free test key `gifted` is used if empty | `gifted` |

\*Set one of the two. Never share it or commit it to GitHub.

## Commands
- `.menu` (picture + Browse Categories list), `.menu2` (full text list)
- `.antilink on|off` — delete links in a group (admins/owner)
- `.prefix <new>` — change the prefix (owner)
- `.gcpresence off|online|offline|typing|recording` — group presence (owner)
- `.play <song>`, `.video <name>`, `.tiktok <link>` — downloads
- `.spotify <link>`, `.apk <name>`, `.mediafire <link>`, `.gdrive <link>` — more downloads
- `.ai <question>`, `.google <query>`, `.quote`, `.waifu` — AI and fun
- `.carbon <code>`, `.upload` (reply to a file) — tools
- `.settings`, `.autoviewstatus on|off` — auto settings
- `.ss <site>`, `.web <site>` — dev tools
- `.ping`, `.alive` — check the bot

## Status page
Open `https://your-bot.onrender.com`.

## Downloads
YouTube downloads go through Gifted API first (YouTube blocks server IPs), then yt-dlp. TikTok, Instagram, Facebook, X, SoundCloud and Pinterest use yt-dlp first, then the API.
