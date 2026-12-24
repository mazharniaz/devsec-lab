# ---- Build stage: alpine + toolchain to compile native modules (bcrypt) ----
FROM node:26-alpine AS build
RUN apk add --no-cache python3 make g++
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src

# ---- Runtime stage: tiny alpine, no toolchain ----
FROM node:26-alpine
RUN apk upgrade --no-cache
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/src ./src
COPY package.json ./
# Runtime runs `node src/server.js` and never needs npm — remove it and its CVEs
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]