import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import prisma from "../../../../lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  // 1️⃣ Get session
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2️⃣ Fetch Google account tokens from DB
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { accounts: true },
  });

  const googleAccount = user?.accounts.find(a => a.provider === "google");

  if (!googleAccount?.access_token) {
    return NextResponse.json({ error: "No Google access token found" }, { status: 401 });
  }

  // 3️⃣ Fetch latest 10 emails
  const gmailRes = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10",
    {
      headers: {
        Authorization: `Bearer ${googleAccount.access_token}`,
      },
    }
  );

  if (!gmailRes.ok) {
    const error = await gmailRes.json();
    return NextResponse.json({ error }, { status: 400 });
  }

  const messages = await gmailRes.json();

  // 4️⃣ Return messages
  return NextResponse.json(messages);
}
