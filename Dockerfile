FROM node:22-slim
RUN apt-get update && apt-get install -y ffmpeg curl ca-certificates git && rm -rf /var/lib/apt/lists/*
RUN curl -fL https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux -o /usr/local/bin/yt-dlp && chmod +x /usr/local/bin/yt-dlp
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
CMD ["node","index.js"]
