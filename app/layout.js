import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Suspense } from "react"
import { AuthProvider } from "@/components/auth-provider"
import Providers from "@/components/Providers";
import "./globals.css"

export const metadata = {
  title: "Draftly - AI-Powered Email Management",
  description: "Manage your Gmail with AI-powered reply generation and smart drafts",
  generator: "upashana",
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable}`}>
        {/* <AuthProvider>
          <Suspense fallback={null}>{children}</Suspense>
        </AuthProvider> */}
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
