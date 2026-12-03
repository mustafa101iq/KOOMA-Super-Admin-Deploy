# Coolify: Dockerfile Location = /Dockerfile | Build Context = /
# Runtime env: API_UPSTREAM=https://your-backend-origin (no /api path)

FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm config set fetch-retries 5 \
  && npm config set fetch-retry-mintimeout 20000 \
  && npm config set fetch-retry-maxtimeout 120000 \
  && npm ci --no-audit --no-fund

COPY index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json ./
COPY public ./public
COPY src ./src

ARG VITE_PLATFORM_API_BASE_URL=/api/v1/platform
ENV VITE_PLATFORM_API_BASE_URL=$VITE_PLATFORM_API_BASE_URL

RUN npm run build

FROM nginx:1.27-alpine AS final
RUN for attempt in 1 2 3 4 5; do \
    apk add --no-cache curl gettext && break; \
    if [ "$attempt" -eq 5 ]; then exit 1; fi; \
    sleep $((attempt * 5)); \
  done \
  && rm -f /etc/nginx/conf.d/default.conf

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY docker/docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

COPY --from=build /app/dist /usr/share/nginx/html

ENV API_UPSTREAM=

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS http://127.0.0.1/health || exit 1

ENTRYPOINT ["/docker-entrypoint.sh"]
