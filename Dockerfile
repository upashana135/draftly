# Stage 1: Build
FROM node:22-alpine AS builder
WORKDIR /app


# Install dependencies
COPY package*.json ./
RUN npm install --frozen-lockfile

# Copy all source files
COPY . .

# Generate Prisma client for linux-musl (Docker target)
RUN npx prisma generate

# Build Next.js app
RUN npm run build

# Stage 2: Production
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

# Install Postgres client (for pg_isready)
RUN apk add --no-cache postgresql-client

# Copy everything from builder
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/lib/generated/prisma ./lib/generated/prisma

EXPOSE 3000

# Copy wait-for-postgres script
COPY wait-for-postgres.sh ./
RUN chmod +x ./wait-for-postgres.sh

# Sync DB and start app
CMD sh -c "npx prisma db push && npm run start"
