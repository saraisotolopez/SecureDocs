# SecureDocs API (Node 20, imagen ligera)
FROM node:20-alpine

ENV NODE_ENV=production
WORKDIR /app

# Dependencias primero: aprovecha la caché de capas de Docker
COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY web ./web

USER node
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=3s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "src/server.js"]
