# Multi-stage production build for Voice Verse
# Uses Node 24+ for built-in node:sqlite support (permanent protected Bible DB)
FROM node:24-alpine AS builder
WORKDIR /app

COPY package.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN npm install

COPY shared ./shared
COPY client ./client
RUN npm run build --workspace=client

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000
ENV HOST=0.0.0.0

COPY package.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN npm install --omit=dev --workspace=server

COPY shared ./shared
COPY server ./server
COPY --from=builder /app/client/dist ./client/dist

# Ensure KJV (public domain) and Telugu IRV 2019 (CC BY-SA 4.0) JSON exist for first-boot SQLite seed
RUN if [ ! -f server/data/bibles/en_kjv.json ]; then node server/scripts/fetch-kjv.js; fi \
 && if [ ! -f server/data/bibles/te.json ]; then node server/scripts/fetch-telugu.js; fi

EXPOSE 4000
CMD ["node", "server/src/index.js"]
