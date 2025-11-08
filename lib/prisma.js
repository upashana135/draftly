import { PrismaClient } from "../lib/generated/prisma/index.js";

const globalForPrisma = globalThis; 

const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: ["warn"], // optional for debugging
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
