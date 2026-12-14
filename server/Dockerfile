# Build from the repository root:
#   docker build -f server/Dockerfile .
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /app
# The whole workspace, so pnpm-lock.yaml matches pnpm-workspace.yaml.
COPY . .
RUN pnpm install --frozen-lockfile --filter @splits-explorer/server \
  && pnpm --filter @splits-explorer/server build \
  && pnpm --filter @splits-explorer/server deploy --prod --legacy /out

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out/package.json ./
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /out/dist ./dist
USER node
EXPOSE 8080
CMD ["node", "dist/index.js"]
