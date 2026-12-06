# Stage 1: Build React application
FROM node:22-bookworm-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

ARG VITE_API_URL=/api

ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build


# Stage 2: Serve React application
FROM nginx:alpine

RUN apk upgrade --no-cache

COPY --from=builder /app/dist /usr/share/nginx/html

COPY nginx-main.conf /etc/nginx/nginx.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --chmod=755 start-nginx.sh /usr/local/bin/start-nginx

USER 101:101

EXPOSE 8080

ENTRYPOINT ["/usr/local/bin/start-nginx"]
