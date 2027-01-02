FROM node:24.24.0-alpine3.25 AS build
WORKDIR /app
# Manifests first: npm ci runs again only when a dependency changes.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY architecture/package.json architecture/
COPY e2e/package.json e2e/
COPY packages/api-contract/package.json packages/api-contract/
COPY packages/pyramid/package.json packages/pyramid/
RUN npm ci
COPY . .
RUN npm run build

FROM node:24.24.0-alpine3.25
WORKDIR /app
# The API is bundled into one file, so there is no node_modules here.
COPY --from=build /app/dist dist
ENV API_HOST=0.0.0.0 PORT=8080 SITE_ROOT=dist
EXPOSE 8080
USER 1000:1000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --start-interval=1s \
  CMD wget -qO /dev/null "http://127.0.0.1:$PORT/healthz"
CMD ["node", "dist/api/main.mjs"]
