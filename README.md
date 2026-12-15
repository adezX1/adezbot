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
| `BUTTONS` | `off` hides buttons | on |
| `APP_URL` | Address for keep-alive | Render URL |
| `COOKIES_FILE` | Cookies file for blocked downloads | none |

\*Set one of the two. Never share it or commit it to GitHub.

## Commands
- `.menu` / `.fullmenu` — all commands
- `.play <song>`, `.video <name>`, `.tiktok <link>` — downloads
- `.settings`, `.autoviewstatus on|off` — auto settings
- `.ss <site>`, `.web <site>` — dev tools
- `.ping`, `.alive` — check the bot

## Status page
Open `https://your-bot.onrender.com`.
