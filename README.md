<div align="center">🤖 ADEZ XMD

THE NEXT GENERATION WHATSAPP BOT

<img src="https://files.catbox.moe/czqwsn.jpg" width="160" alt="ADEZ XMD Developer"/>POWERED BY ADEZ TECH

<img src="https://readme-typing-svg.demolab.com?font=Orbitron&weight=700&size=24&pause=1000&color=00E5FF&center=true&vCenter=true&width=500&lines=WELCOME+TO+ADEZ+XMD;FAST+%7C+SMART+%7C+POWERFUL;WHATSAPP+AUTOMATION+REDEFINED" />""Pair Bot" (https://img.shields.io/badge/PAIR%20YOUR%20BOT-25D366?style=for-the-badge&logo=whatsapp)" (https://adezpair.onrender.com/)

""GitHub" (https://img.shields.io/badge/GITHUB-REPOSITORY-black?style=for-the-badge&logo=github)" (https://github.com/adezX1/adezbot)

"Stars" (https://img.shields.io/github/stars/adezX1/adezbot?style=for-the-badge)
"Forks" (https://img.shields.io/github/forks/adezX1/adezbot?style=for-the-badge)

</div>---

🌟 ABOUT ADEZ XMD

ADEZ XMD is a powerful WhatsApp Multi-Device automation bot developed by Arnold Adez, under ADEZ TECH.

Designed to provide a smarter, faster and more enjoyable WhatsApp experience.

✨ FEATURES

- ⚡ Fast command execution
- 🤖 AI-powered assistance
- 🎵 Music downloads
- 🎬 Video downloads
- 📸 Sticker creation
- 👥 Group administration
- 🛡️ Anti-link protection
- 🎮 Entertainment commands
- 🌐 Web utilities
- 🔄 Multi-device support
- 🧩 72 Parapanda plugins
- 📋 Automatic command menus

📱 PAIR YOUR WHATSAPP

Connect your WhatsApp account using the official ADEZ XMD pairing website.

<div align="center">🔗 ADEZ XMD PAIRING WEBSITE

""PAIR NOW" (https://img.shields.io/badge/GENERATE_PAIRING_CODE-25D366?style=for-the-badge&logo=whatsapp)" (https://adezpair.onrender.com/)

</div>How to pair:

1. Open the pairing website.
2. Enter your WhatsApp number with country code.
3. Generate your pairing code.
4. Open WhatsApp.
5. Select Linked Devices.
6. Select Link a Device.
7. Enter your pairing code.
8. Copy the generated session credentials into your hosting environment.

---

🚀 DEPLOYMENT GUIDES

ADEZ XMD supports different deployment environments.

Platform| Deployment method
Termux| Android terminal
Render| Docker
Heroku| Container deployment
Railway| GitHub / Docker
VPS / Linux| Node.js
Katabump| Node.js panel

1. 📱 DEPLOY ON TERMUX

<details>
<summary><b>Click here for Termux installation instructions</b></summary>Requirements

- Android phone
- Termux application
- Internet connection
- ADEZ XMD session credentials

Step 1: Install Termux

Download Termux from:

https://f-droid.org/packages/com.termux/

Step 2: Update Termux

pkg update && pkg upgrade -y

Step 3: Install dependencies

pkg install nodejs-lts git ffmpeg nano -y

Step 4: Clone ADEZ XMD

git clone https://github.com/adezX1/adezbot.git

Step 5: Enter the bot directory

cd adezbot

Step 6: Install npm packages

npm install

Step 7: Configure environment variables

cp .env.example .env
nano .env

Add your configuration:

SESSION_ID=YOUR_SESSION_ID
OWNER_NUMBER=254XXXXXXXXX
PREFIX=.
MODE=private
QUOTE_NAME=ADEZ XMD
PREFER_PARAPANDA=on
GIFTED_APIKEY=YOUR_API_KEY

Save your file.

Step 8: Start ADEZ XMD

npm start

<sub>Keep Termux running while the bot operates. Android battery restrictions may stop background processes.</sub>

</details>2. ☁️ DEPLOY ON RENDER

<details>
<summary><b>Click here for Render deployment instructions</b></summary>Step 1: Open Render

https://render.com/

Create an account or log in.

Step 2: Connect GitHub

Authorize Render to access your GitHub repositories.

Step 3: Create a Web Service

1. Select New.
2. Select Web Service.
3. Connect your GitHub repository.
4. Choose "adezX1/adezbot".

Step 4: Configure deployment

Setting| Value
Repository| "adezX1/adezbot"
Branch| "main"
Runtime| Docker
Dockerfile| "Dockerfile"

The repository already contains its Dockerfile.

Step 5: Add environment variables

Open Environment and add:

SESSION_ID=YOUR_SESSION_ID
OWNER_NUMBER=254XXXXXXXXX
PREFIX=.
MODE=private
QUOTE_NAME=ADEZ XMD
NOTIFY_NAME=adezX
PREFER_PARAPANDA=on
GIFTED_APIKEY=YOUR_API_KEY

You can also configure:

APP_URL=https://YOUR-RENDER-SERVICE.onrender.com

Step 6: Deploy

Click Deploy Web Service.

Wait for the Docker build and deployment to finish.

Step 7: Check your bot

Open your Render service URL and check its status page.

Pair your WhatsApp account using:

https://adezpair.onrender.com/

Important: Use persistent storage if your deployment requires files to survive restarts. Keep session credentials in environment variables.

</details>3. 🟣 DEPLOY ON HEROKU

<details>
<summary><b>Click here for Heroku deployment instructions</b></summary>Step 1: Open Heroku

https://www.heroku.com/

Create an account.

Step 2: Install Heroku CLI

https://devcenter.heroku.com/articles/heroku-cli

Step 3: Clone ADEZ XMD

git clone https://github.com/adezX1/adezbot.git

cd adezbot

Step 4: Login

heroku login

Step 5: Create an application

heroku create YOUR_APP_NAME

Step 6: Enable container stack

heroku stack:set container -a YOUR_APP_NAME

Step 7: Configure environment variables

heroku config:set SESSION_ID=YOUR_SESSION_ID -a YOUR_APP_NAME

heroku config:set OWNER_NUMBER=254XXXXXXXXX -a YOUR_APP_NAME

heroku config:set PREFIX=. -a YOUR_APP_NAME

heroku config:set MODE=private -a YOUR_APP_NAME

heroku config:set QUOTE_NAME="ADEZ XMD" -a YOUR_APP_NAME

heroku config:set PREFER_PARAPANDA=on -a YOUR_APP_NAME

heroku config:set GIFTED_APIKEY=YOUR_API_KEY -a YOUR_APP_NAME

heroku config:set HEROKU_APP_NAME=YOUR_APP_NAME -a YOUR_APP_NAME

Step 8: Connect the repository

heroku git:remote -a YOUR_APP_NAME

Step 9: Deploy

git push heroku main

The existing "heroku.yml" and "Dockerfile" provide the container deployment configuration.

Step 10: Start the bot

heroku ps:scale web=1 -a YOUR_APP_NAME

Step 11: Check logs

heroku logs --tail -a YOUR_APP_NAME

Important: Heroku container deployment requires an eligible paid Heroku plan. Its temporary filesystem resets on restarts, so use session environment variables.

</details>4. 🚄 DEPLOY ON RAILWAY

<details>
<summary><b>Click here for Railway deployment instructions</b></summary>Step 1: Open Railway

https://railway.com/

Step 2: Login with GitHub

Authorize Railway to access your repository.

Step 3: Create a project

1. Select New Project.
2. Choose Deploy from GitHub Repo.
3. Select "adezX1/adezbot".

Step 4: Configure Docker

Railway can use the existing Dockerfile in the repository.

Step 5: Add environment variables

Open Variables and add:

SESSION_ID=YOUR_SESSION_ID
OWNER_NUMBER=254XXXXXXXXX
PREFIX=.
MODE=private
QUOTE_NAME=ADEZ XMD
PREFER_PARAPANDA=on
GIFTED_APIKEY=YOUR_API_KEY

Step 6: Deploy

Start the deployment and wait for the build to finish.

Step 7: Generate domain

Open Settings and generate a public domain if you need a publicly accessible status page.

Step 8: Monitor logs

Check deployment logs to confirm that ADEZ XMD connects successfully.

</details>5. 🖥️ DEPLOY ON VPS / LINUX

<details>
<summary><b>Click here for VPS deployment instructions</b></summary>Step 1: Update Linux

sudo apt update && sudo apt upgrade -y

Step 2: Install dependencies

sudo apt install git curl ffmpeg -y

Install Node.js 20 or later using an appropriate Node.js installation method.

Step 3: Clone repository

git clone https://github.com/adezX1/adezbot.git

cd adezbot

Step 4: Install packages

npm install

Step 5: Configure environment

cp .env.example .env

nano .env

Add your session and bot configuration.

Step 6: Start bot

npm start

Optional: Keep bot running with PM2

npm install -g pm2

pm2 start index.js --name adez-xmd

pm2 save

pm2 startup

Check the bot:

pm2 status

pm2 logs adez-xmd

</details>6. 🧩 DEPLOY ON KATABUMP / NODE PANELS

<details>
<summary><b>Click here for panel deployment instructions</b></summary>1. Open your hosting panel.
2. Create a Node.js server.
3. Select Node.js 20 or later.
4. Upload your ADEZ XMD project files or connect the repository.
5. Install dependencies using:

npm install

6. Configure the environment variables in the Startup or Variables tab.
7. Set the startup command:

npm start

8. Start your server.
9. Check the console for connection errors.

For sticker and image conversion, ensure FFmpeg is installed.

</details>---

🔐 ENVIRONMENT VARIABLES

Configure the following variables according to your deployment platform.

Variable| Description| Default
"SESSION_ID"| WhatsApp session credentials| Required*
"SESSION"| Alternative session credentials| Required*
"OWNER_NUMBER"| Bot owner's number| "254111783552"
"SUDO"| Additional owner numbers| None
"PREFIX"| Command prefix| "."
"MODE"| Bot mode| "private"
"QUOTE_NAME"| Name displayed on quoted replies| "ADEZ XMD"
"NOTIFY_NAME"| Notification name| "adezX"
"NOTIFY_LINK"| Notification destination| Configurable
"BUTTONS"| Parapanda buttons| "on"
"APP_URL"| Public application URL| Configurable
"GIFTED_APIKEY"| Gifted API key| "gifted"
"GIFTED_API_KEY"| Alternative Gifted API key| Supported
"PREFER_PARAPANDA"| Prefer Parapanda duplicate commands| "off"
"HEROKU_APP_NAME"| Heroku application name| None
"API_KEYS"| Gemini keys for OCR| None

Set either "SESSION_ID" or "SESSION", using the credentials provided by the pairing service.

Example .env

SESSION_ID=YOUR_SESSION_ID
OWNER_NUMBER=254XXXXXXXXX
PREFIX=.
MODE=private
QUOTE_NAME=ADEZ XMD
NOTIFY_NAME=adezX
NOTIFY_LINK=https://whatsapp.com/channel/YOUR_CHANNEL
BUTTONS=on
PREFER_PARAPANDA=on
GIFTED_APIKEY=YOUR_GIFTED_API_KEY

Never publish your session ID or API keys in a public repository.

---

📋 COMMAND MENU

Command| Description
".menu"| Main menu
".menu2"| Full command list
".help"| Command help
".ping"| Check bot speed
".alive"| Check bot status
".play"| Music downloader
".video"| Video downloader
".tiktok"| TikTok downloader
".spotify"| Spotify downloader
".apk"| APK search
".mediafire"| MediaFire downloader
".gdrive"| Google Drive downloader
".ai"| AI assistant
".google"| Google search
".quote"| Random quote
".waifu"| Waifu command
".sticker"| Create stickers
".toimg"| Convert sticker to image
".antilink"| Group link protection
".prefix"| Change command prefix
".promote"| Promote group member
".demote"| Demote group member
".hidetag"| Hidden group tag
".tagall"| Tag all members
".leave"| Leave group
".revoke"| Reset group invite link
".settings"| Bot settings
".autoviewstatus"| Automatic status viewing
".gcpresence"| Manage group presence
".carbon"| Code image generator
".upload"| Upload a file
".ss"| Website screenshot
".web"| Website utility

More commands are available through ".menu2".

🧩 PARAPANDA PLUGINS

ADEZ XMD includes 72 Parapanda plugins.

They run inside ADEZ XMD and use the bot's existing prefix, mode and owner permissions.

To enable Parapanda preference:

PREFER_PARAPANDA=on

Some commands share names with existing ADEZ commands. This setting allows the Parapanda versions to take priority where supported.

🎬 MEDIA DOWNLOAD SYSTEM

ADEZ XMD supports several media download services.

- YouTube
- TikTok
- Instagram
- Facebook
- X
- Spotify
- MediaFire
- Google Drive

The download system prioritizes the Gifted API endpoints, with additional fallback services.

📊 STATUS PAGE

Open your deployed service's public URL to view the status page.

For Render:

https://YOUR-BOT-NAME.onrender.com

🛠️ TROUBLESHOOTING

Problem| Possible solution
Bot not connecting| Check session credentials
Invalid session| Generate a new pairing session
npm installation error| Check Node.js version
FFmpeg error| Install FFmpeg
Download failure| Check Gifted API configuration
Render deployment failure| Inspect Docker build logs
Heroku startup failure| Check config vars and container logs
Commands not working| Check prefix and bot mode

👨‍💻 OFFICIAL DEVELOPER

<div align="center"><img src="https://files.catbox.moe/czqwsn.jpg" width="190" alt="Arnold Adez"/>ARNOLD ADEZ

CREATOR & DEVELOPER OF ADEZ XMD

POWERED BY ADEZ TECH

""GitHub" (https://img.shields.io/badge/GitHub-adezX1-black?style=for-the-badge&logo=github)" (https://github.com/adezX1)

</div>🔗 OFFICIAL LINKS

Platform| Link
GitHub Repository| https://github.com/adezX1/adezbot
Pairing Website| https://adezpair.onrender.com/
Developer GitHub| https://github.com/adezX1
Developer Image| https://files.catbox.moe/czqwsn.jpg

❤️ CREDITS

- ADEZ TECH — Project development and branding.
- Arnold Adez — Creator and developer.
- Parapanda — Integrated plugin ecosystem.
- Open-source contributors and libraries.

⚠️ DISCLAIMER

- This project is intended for legitimate WhatsApp automation.
- Do not use ADEZ XMD for spam, harassment or abuse.
- Keep session credentials and API keys private.
- Respect WhatsApp's terms and applicable laws.
- Third-party services may change or become unavailable.

---

<div align="center">🚀 ADEZ XMD

SMARTER MESSAGING. POWERFUL AUTOMATION.

POWERED BY ADEZ TECH

DEVELOPED BY ARNOLD ADEZ

""STAR THIS REPOSITORY" (https://img.shields.io/badge/⭐_STAR_THIS_REPOSITORY-000000?style=for-the-badge)" (https://github.com/adezX1/adezbot)

© 2026 ADEZ TECH. ALL RIGHTS RESERVED.

</div>
