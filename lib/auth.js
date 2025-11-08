// Google OAuth configuration and utilities
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
export const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET

// Gmail API scopes needed for the application
export const GMAIL_SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/gmail.compose",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
]

// Mock authentication functions (to be implemented with actual OAuth)
export async function signInWithGoogle() {
  // TODO: Implement actual Google OAuth flow
  console.log("Google OAuth sign in")
  return {
    user: {
      id: "mock-user-id",
      email: "user@example.com",
      name: "John Doe",
      picture: "/diverse-user-avatars.png",
    },
    accessToken: "mock-access-token",
  }
}

export async function signOut() {
  // TODO: Implement sign out logic
  console.log("User signed out")
}

export function getStoredAuth() {
  // TODO: Get stored authentication from localStorage/cookies
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("draftly-auth")
    return stored ? JSON.parse(stored) : null
  }
  return null
}

export function storeAuth(authData) {
  // TODO: Store authentication data
  if (typeof window !== "undefined") {
    localStorage.setItem("draftly-auth", JSON.stringify(authData))
  }
}

export function clearAuth() {
  // TODO: Clear stored authentication
  if (typeof window !== "undefined") {
    localStorage.removeItem("draftly-auth")
  }
}
