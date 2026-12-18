# Learn & Play family server: the built app plus a small API, no outside packages.
# Build from the repository root:  docker build -f server/Dockerfile -t learn-and-play .
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080 HOST=0.0.0.0 DATA_DIR=/data STATIC_DIR=/app/dist NODE_NO_WARNINGS=1
COPY --from=build /app/dist ./dist
COPY server/server.ts ./server/server.ts
# Everything the server imports from the app (shared rules: family merge, Comet and Turbo economies)
COPY --from=build /app/src ./src
VOLUME /data
EXPOSE 8080
CMD ["node", "server/server.ts"]
