import { google } from "googleapis";
import prisma from "./prisma";

export async function getOAuth2ClientForUser(userId) {
  // fetch account for this user
  const account = await prisma.account.findFirst({
    where: { userId, provider: "google" }
  });

  if (!account) throw new Error("Google account not found for user");

  const oAuth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  // supply refresh_token so it can refresh access tokens
  oAuth2Client.setCredentials({
    refresh_token: account.refresh_token,
    access_token: account.access_token
  });

  // force-get a fresh access token (optional but recommended)
  const res = await oAuth2Client.getAccessToken();
  if (res?.token) {
    oAuth2Client.setCredentials({
      access_token: res.token,
      refresh_token: account.refresh_token
    });
  }

  return { oAuth2Client, account };
}
