# 𝐀𝐃𝐄𝐙 𝐗𝐌𝐃©

WhatsApp bot by Arnold Adez.

## Deploy on Render
1. Push these files to a GitHub repo.
2. Create a **Web Service** with runtime **Docker**.
3. Add a session variable (below) and deploy.

## Deploy on Heroku
1. Create the app, then set the stack to container: `heroku stack:set container -a YOUR_APP`
2. Config vars: `SESSION_ID`, `OWNER_NUMBER`, `HEROKU_APP_NAME` (your app name, for keep-alive), optional `GIFTED_APIKEY`.
3. Push the repo. `heroku.yml` builds the Dockerfile (ffmpeg + yt-dlp included).
4. Scale the web dyno: `heroku ps:scale web=1`.
Heroku's disk resets on every restart, so the bot logs in again from `SESSION_ID` each time.

## Deploy on Katabump (or any Node panel / VPS)
1. Upload the files, pick a **Node 20+** egg, startup command `npm start`.
2. Set `SESSION_ID`, `OWNER_NUMBER` etc. in the Startup/Variables tab, or copy `.env.example` to `.env`.
3. yt-dlp and ffmpeg are not installed on panels. Downloads still work because every site goes through Gifted API first. Only `.sticker`/`.toimg` need ffmpeg.

## Parapanda commands
All 72 Parapanda plugins live in `parapanda/plugins` and run inside Adez (same prefix, mode and owner rules). 53 are new, the other 19 share a name with an Adez command (ai, ping, stats, close, open, demote, promote, hidetag, leave, link, revoke, tagall, play, video, tiktok, yts, sticker, upload, settings) so the Adez version stays. Set `PREFER_PARAPANDA=on` to use the Parapanda version of those instead.
They show up in `.menu` / `.menu2` under their category. `.help` lists them too.

| Variable | Used by |
|---|---|
| `API_KEYS` | `.ocr` (Gemini keys, comma separated) |
| `BUTTONS=on` | Turn on tap buttons in Parapanda commands (off by default, same as Parapanda) |

Parapanda data (sudo list, extra settings) is saved in `parapanda/data/`. On Heroku this resets on restart, so use the `SUDO` variable for permanent sudo numbers.
Parapanda's built-in developer numbers (always super-users in the original) are removed.
Parapanda's background features (antidelete, antiedit, chatbot, auto-join, newsletter react) are NOT part of Adez, so those toggles in Parapanda's settings do nothing here.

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
| `GIFTED_API_KEY` | Same as `GIFTED_APIKEY` (either name works) | `gifted` |
| `HEROKU_APP_NAME` | Heroku app name, used for keep-alive | none |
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
Same flow as Parapanda. `.play`/`.video` search with yts.gifted.co.ke, then try the mcow server and the Gifted endpoint list (ytmp3v2, ytaudio, yta, ... / ytmp4v2, ytvideo, ytv, ...) one after another. TikTok, Instagram, Facebook and X use their Gifted endpoints. yt-dlp is only a backup, if the host has it.
