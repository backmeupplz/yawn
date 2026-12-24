# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183

# Build the Vite app inside the image so the deployed site matches the repo. CI has checked the types.
FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json vite.config.ts index.html ./
COPY scripts/site.mjs scripts/i18n.mjs scripts/catalogue.mjs ./scripts/
COPY i18n ./i18n
COPY catalogue ./catalogue
COPY src ./src
COPY public ./public
RUN npm run build

# Serve the static build with Caddy behind Tugport's TLS proxy.
FROM caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0
# Drop once caddy:2-alpine is re-pushed with openssl >= 3.5.10 (same pin as homestill docs).
RUN apk upgrade --no-cache
# The recordings are not in here: the service mounts them at /srv/media (scripts/media-push.sh fills it).
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
