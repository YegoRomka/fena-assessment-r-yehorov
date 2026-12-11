FROM node:24-alpine AS base
RUN corepack enable
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile --offline
RUN pnpm --filter @orders/api... build

FROM base AS prod-deps
COPY . .
RUN rm -rf node_modules && pnpm install --frozen-lockfile --offline --prod --filter @orders/api...

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY pnpm-workspace.yaml package.json ./
COPY seed seed
COPY --from=prod-deps /app/node_modules node_modules
COPY --from=prod-deps /app/packages/shared/package.json packages/shared/
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=prod-deps /app/apps/backend/package.json apps/backend/
COPY --from=prod-deps /app/apps/backend/node_modules apps/backend/node_modules
COPY --from=build /app/apps/backend/dist apps/backend/dist
WORKDIR /app/apps/backend
USER node

FROM runtime AS worker
CMD ["node", "dist/src/worker.js"]

FROM runtime AS api
EXPOSE 3000
CMD ["node", "dist/src/main.js"]
