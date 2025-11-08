import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { NextResponse } from "next/server";

// export async function GET() {
//   const session = await getServerSession(authOptions);

//   if (!session?.user?.email) {
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   }

//   const user = await prisma.user.findUnique({
//     where: { email: session.user.email },
//     include: { accounts: true },
//   });

//   const googleAccount = user?.accounts.find(a => a.provider === "google");

//   return NextResponse.json({
//     accessToken: googleAccount?.access_token,
//     refreshToken: googleAccount?.refresh_token,
//   });
// }



export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const account = await prisma.account.findFirst({
    where: { user: { email: session.user.email }, provider: "google" },
  });

  if (!account) {
    return Response.json({ error: "No account found" }, { status: 404 });
  }

  // Check expiry
  const now = Math.floor(Date.now() / 1000);
  if (account.expires_at && account.expires_at > now) {
    return NextResponse.json({ accessToken: account.access_token });
  }

  // Refresh token if expired
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: account.refresh_token,
    }),
  });

  const refreshed = await response.json();

  if (!response.ok) {
    console.error("Failed to refresh access token:", refreshed);
    return NextResponse.json({ error: "Failed to refresh token" }, { status: 500 });
  }

  await prisma.account.update({
    where: { id: account.id },
    data: {
      access_token: refreshed.access_token,
      expires_at: Math.floor(Date.now() / 1000 + refreshed.expires_in),
    },
  });

  return NextResponse.json({ 
    accessToken: refreshed.access_token,
    refreshToken: account.refresh_token,
  });
}