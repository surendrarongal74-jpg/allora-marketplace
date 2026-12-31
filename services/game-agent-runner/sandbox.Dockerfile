FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends git python3 make g++ ca-certificates && rm -rf /var/lib/apt/lists/*
RUN npm install --global game-anything@latest
WORKDIR /workspace
RUN game-anything init
