# Stage 1: Install production dependencies
FROM node:22-trixie-slim AS dependencies

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --omit=dev


# Stage 2: Hardened runtime image
FROM node:22-trixie-slim AS runtime

RUN apt-get update \
    && apt-get upgrade -y \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

ENV NODE_ENV=production

COPY --from=dependencies --chown=node:node \
    /app/node_modules ./node_modules

COPY --chown=node:node . .

# Remove unnecessary runtime package managers
RUN rm -rf /usr/local/lib/node_modules/npm \
           /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm \
           /usr/local/bin/npx \
           /usr/local/bin/corepack \
           /usr/local/bin/yarn \
           /usr/local/bin/yarnpkg \
           /opt/yarn* \
    && mkdir -p /app/uploads \
    && chown -R node:node /app/uploads

USER node

EXPOSE 4000

CMD ["node", "index.js"]
