FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --omit=dev

COPY --chown=node:node . .

RUN mkdir -p /app/uploads \
    && chown -R node:node /app/uploads

ENV NODE_ENV=production

USER node

EXPOSE 4000

CMD ["node", "index.js"]
