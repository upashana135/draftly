FROM node:22-alpine
WORKDIR /workers

COPY package*.json ./
RUN npm install --frozen-lockfile

COPY . .

# Generate Prisma client for linux-musl
RUN npx prisma generate

# Command to run worker
CMD sh -c "npx prisma db push && node workers/gmailWorker.js"
