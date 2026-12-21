FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends fontconfig fonts-liberation && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src src
COPY public public
COPY assets assets
COPY benchmark benchmark
RUN mkdir -p benchmark/results && chown node:node benchmark/results
USER node
ENV NODE_ENV=production MODE=ollama BIND_ADDRESS=0.0.0.0
EXPOSE 3000
CMD ["node","src/server.js"]
