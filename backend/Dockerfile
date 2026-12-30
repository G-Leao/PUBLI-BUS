FROM node:20-slim

# O Prisma precisa do OpenSSL para gerar e rodar o client.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY prisma ./prisma
RUN npx prisma generate

COPY src ./src
RUN mkdir -p uploads && chown -R node:node /app

USER node
EXPOSE 4000

# Aplica as migrations versionadas no banco do compose e sobe a API.
# O seed de desenvolvimento fica manual, uma vez, pelo README.
CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]
