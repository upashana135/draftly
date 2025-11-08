import { Worker } from "bullmq";
// import { connection } from "../lib/redis";
import prisma from "../lib/prisma.js";
import fetch from "node-fetch";
import IORedis from 'ioredis';
import 'dotenv/config';


const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";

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


const gmailWorker = new Worker(
  "readUserMailQueue",
  async (job) => {
    const { userId, accessToken, refreshToken } = job.data;

    console.log(`📬 Syncing sent emails for user ${userId}`);

    // Fetch last 100 sent emails
    const listRes = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages?q=in:sent&maxResults=100",
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    const listData = await listRes.json();

    if (!listData.messages) {
      console.log("No sent messages found.");
      return;
    }

    // Fetch full details for each message
    const details = [];
    for (const msg of listData.messages) {
      const res = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const data = await res.json();
      details.push(data);
    }

    parseSentEmails(details)
    const formattedEmails = parseSentEmails(details);
    // console.log(formattedEmails)

    const promptData = JSON.stringify(formattedEmails);

    const body = {
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are an assistant that analyzes a user's sent emails and extracts their writing tone, structure, and personality style into a single summarized prompt.",
        },
        {
          role: "user",
          content: `Here are sample outgoing emails in JSON array format: ${promptData}\n\nPlease summarize the user's writing style as a reusable prompt.`,
        },
      ],
    };

    const response = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API Error: ${error}`);
    }

    const data = await response.json();
    const summary = data.choices?.[0]?.message?.content || "";

    // console.log("🧠 Writing style summary received.");
    // console.log(summary)

    await prisma.user.update({
      where: { id: userId },
      data: { replyPrompt: summary },
    });

    console.log(`✅ Synced ${details.length} sent emails for user ${userId} & generated reply prompt.`);
  },
  { connection }
);

gmailWorker.on("completed", (job) => {
  console.log(`🎉 Job ${job.id} completed`);
});

gmailWorker.on("failed", (job, err) => {
  console.error(`❌ Job ${job.id} failed:`, err);
});

export default gmailWorker;





function parseSentEmails(sentEmailDetails) {
  return sentEmailDetails.map(email => {
    const headers = email.payload?.headers || [];
    const toHeader = headers.find(h => h.name.toLowerCase() === 'to');
    const subjectHeader = headers.find(h => h.name.toLowerCase() === 'subject');
    const bodyPart = email.payload?.parts?.find(p => p.mimeType === 'text/plain');
    const date = headers.find(h => h.name.toLowerCase() === 'date');

    // Decode Base64 email body (Gmail API uses URL-safe Base64)
    let body = '';
    if (bodyPart?.body?.data) {
      const decoded = Buffer.from(bodyPart.body.data, 'base64').toString('utf-8');
      body = decoded.trim();
    }

    return {
      to_mail: toHeader?.value || '',
      subject: subjectHeader?.value || '',
      body: body || '',
      date: date?.value || ''
    };
  });
}