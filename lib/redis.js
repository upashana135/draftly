import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';

const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null, // 👈 REQUIRED
  enableReadyCheck: false,    // 👈 optional but recommended for serverless / local setups
});

// ✅ Log successful connection
connection.on("connect", () => {
  console.log("✅ Redis connected successfully");
});

// ⚠️ Log connection errors
connection.on("error", (err) => {
  console.error("❌ Redis connection error:", err);
});

export { Queue, Worker, connection };
