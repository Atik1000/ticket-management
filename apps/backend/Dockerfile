# --- Build stage ---
FROM node:20-alpine AS builder
WORKDIR /app

# Install OS deps required by bcrypt + prisma
RUN apk add --no-cache python3 make g++ openssl

COPY package*.json ./
COPY prisma ./prisma
RUN npm install

COPY tsconfig.json nest-cli.json ./
COPY src ./src
RUN npx prisma generate && npm run build

# Remove dev deps
RUN npm prune --omit=dev

# --- Runtime stage ---
FROM node:20-alpine AS runner
WORKDIR /app
RUN apk add --no-cache openssl
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./

# Uploads volume mount point (configurable via UPLOAD_DIR)
RUN mkdir -p /app/uploads
VOLUME ["/app/uploads"]

EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
