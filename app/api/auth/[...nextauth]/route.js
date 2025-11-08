import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import prisma from "../../../../lib/prisma";
import { readUserMailQueue } from "../../../../lib/readUserMailQueue";

export const authOptions = {
    adapter: PrismaAdapter(prisma),
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            authorization: {
                params: {
                    // request offline access & consent so refresh_token is returned
                    access_type: "offline",
                    prompt: "consent",
                    scope: "openid email profile https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/gmail.send",
                }
            }
        })
    ],
    secret: process.env.NEXTAUTH_SECRET,
    session: { strategy: "database" },
    callbacks: {
      async signIn({ user, account }) {
        if (account?.provider === "google") {

          //added
          const existingUser = await prisma.user.findUnique({
            where: { email: user.email },
          });
          let isReplyPromptExist = false; //false
          let dbUser;
          if (!existingUser) {
            dbUser = await prisma.user.create({
              data: { email: user.email, name: user.name },
            });
            isReplyPromptExist = false;
          } else {
            dbUser = existingUser;
            isReplyPromptExist = existingUser.replyPrompt ? true : false;
            console.log('isReplyPromptExist', isReplyPromptExist)
          }

          //commented
          // // Ensure user exists in DB
          // const dbUser = await prisma.user.upsert({
          //   where: { email: user.email },
          //   update: {},
          //   create: {
          //     email: user.email,
          //     name: user.name,
          //   },
          // });

          // Now safely link account
          await prisma.account.upsert({
            where: {
              provider_providerAccountId: {
                provider: account.provider,
                providerAccountId: account.providerAccountId,
              },
            },
            update: {
              access_token: account.access_token,
              refresh_token: account.refresh_token,
              expires_at: account.expires_at,
            },
            create: {
              userId: dbUser.id,   // ✅ guaranteed to exist
              type: account.type,
              provider: account.provider,
              providerAccountId: account.providerAccountId,
              access_token: account.access_token,
              refresh_token: account.refresh_token,
              expires_at: account.expires_at,
              token_type: account.token_type,
              scope: account.scope,
              id_token: account.id_token,
            },
          });

          // ✅ Enqueue Gmail sync job for first-time user
          if (!isReplyPromptExist) {
            await readUserMailQueue.add("sync-gmail-sent-mails", {
              userId: dbUser.id,
              accessToken: account.access_token,
              refreshToken: account.refresh_token,
            },{
              attempts: 3,
              backoff: { type: "exponential", delay: 5000 },
            });
          }
        }
        return true;
      },

      // 🧠 add this section
      async jwt({ token, account, user }) {
        // Initial sign in
        if (account && user) {
          token.accessToken = account.access_token;
          token.refreshToken = account.refresh_token;
          token.expiresAt = Date.now() + account.expires_in * 1000;
          token.userId = user.id;
          return token;
        }

        // If access token is still valid, return it
        if (Date.now() < token.expiresAt) {
          return token;
        }

        // Else, refresh it using the refresh token
        try {
          const response = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
              client_id: process.env.GOOGLE_CLIENT_ID,
              client_secret: process.env.GOOGLE_CLIENT_SECRET,
              grant_type: "refresh_token",
              refresh_token: token.refreshToken,
            }),
          });

          const refreshedTokens = await response.json();

          if (!response.ok) throw refreshedTokens;

          token.accessToken = refreshedTokens.access_token;
          token.expiresAt = Date.now() + refreshedTokens.expires_in * 1000;

          // Optionally save new token in DB
          await prisma.account.updateMany({
            where: { userId: token.userId, provider: "google" },
            data: {
              access_token: refreshedTokens.access_token,
              expires_at: Math.floor(Date.now() / 1000 + refreshedTokens.expires_in),
            },
          });

          return token;
        } catch (error) {
          console.error("Error refreshing access token:", error);
          token.error = "RefreshAccessTokenError";
          return token;
        }
      },

      async session({ session, token }) {
        if (token) {
          session.user.id = token.userId;
          session.accessToken = token.accessToken;
          session.error = token.error;
        }
        return session;
      },
    },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
