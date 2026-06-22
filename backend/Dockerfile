# Backend Production Dockerfile for the NestJS API (builds from `api/` source)
FROM node:20-alpine AS builder

WORKDIR /app

# install tools required for building
RUN apk add --no-cache python3 make g++

# copy package manifests and install all deps (including dev for build)
COPY api/package*.json ./
RUN npm ci --legacy-peer-deps

# copy source and build
COPY api/ ./
RUN mkdir -p public
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# copy only what's needed to run
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public

EXPOSE 5002

CMD ["node", "dist/main"]
