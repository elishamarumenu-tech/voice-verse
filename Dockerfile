# Multi-stage production build for Voice Verse
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN npm install

COPY shared ./shared
COPY client ./client
RUN npm run build --workspace=client

FROM node:22-alpine AS runtime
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

EXPOSE 4000
CMD ["node", "server/src/index.js"]
