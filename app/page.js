"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { signIn, useSession } from "next-auth/react";
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Mail, Sparkles, Shield, Zap } from "lucide-react"
import { useRouter } from "next/navigation"

export default function HomePage() {
  // const { loading } = useAuth()
  const [loading, setLoading] = useState(true)
  const [isSigningIn, setIsSigningIn] = useState(false)
  const { data:session } = useSession();
  const router = useRouter()

  useEffect(() => {
    if (session) {
      router.push("/dashboard")
    }
    setLoading(false)
  }, [session, router])

  const handleGoogleSignIn = async () => {
    try {
      signIn("google");
      setIsSigningIn(true)
    } catch (error) {
      console.error("Sign in failed:", error)
    } finally {
      setIsSigningIn(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Mail className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail className="h-8 w-8 text-primary" />
              <h1 className="text-2xl font-bold text-foreground">Draftly</h1>
            </div>
            <Button onClick={handleGoogleSignIn} disabled={isSigningIn || loading} className="hover:cursor-pointer">
              {isSigningIn ? "Signing in..." : "Sign in with Google"}
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-6xl font-bold text-foreground mb-6 text-balance">
            AI-Powered Email Management
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto text-pretty">
            Transform your Gmail experience with intelligent reply generation, smart drafts, and seamless email
            management.
          </p>
          <Button
            size="lg"
            onClick={handleGoogleSignIn}
            disabled={isSigningIn || loading}
            className="text-lg px-8 py-3 hover:cursor-pointer"
          >
            <Mail className="mr-2 h-5 w-5" />
            {isSigningIn ? "Connecting..." : "Connect Your Gmail"}
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <Card className="border-border hover:shadow-lg transition-shadow">
            <CardHeader>
              <Sparkles className="h-12 w-12 text-primary mb-4" />
              <CardTitle>AI Reply Generation</CardTitle>
              <CardDescription>
                Generate intelligent, context-aware email replies with advanced AI technology.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-border hover:shadow-lg transition-shadow">
            <CardHeader>
              <Shield className="h-12 w-12 text-primary mb-4" />
              <CardTitle>Secure Gmail Integration</CardTitle>
              <CardDescription>
                Safely connect your Gmail account with OAuth 2.0 authentication and secure API access.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-border hover:shadow-lg transition-shadow">
            <CardHeader>
              <Zap className="h-12 w-12 text-primary mb-4" />
              <CardTitle>Smart Draft Management</CardTitle>
              <CardDescription>
                Organize, edit, and manage your email drafts with an intuitive, Gmail-like interface.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* How it Works */}
        <div className="text-center">
          <h3 className="text-3xl font-bold text-foreground mb-8">How Draftly Works</h3>
          <div className="grid md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                1
              </div>
              <h4 className="font-semibold mb-2">Connect Gmail</h4>
              <p className="text-sm text-muted-foreground">Securely link your Gmail account</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                2
              </div>
              <h4 className="font-semibold mb-2">Read Emails</h4>
              <p className="text-sm text-muted-foreground">Browse and open your incoming messages</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                3
              </div>
              <h4 className="font-semibold mb-2">Generate Replies</h4>
              <p className="text-sm text-muted-foreground">Let AI create smart, contextual responses</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                4
              </div>
              <h4 className="font-semibold mb-2">Manage Drafts</h4>
              <p className="text-sm text-muted-foreground">Edit, save, and send your messages</p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card/50 mt-16">
        <div className="container mx-auto px-4 py-8 text-center text-muted-foreground">
          <p>&copy; 2025 Draftly. Built with Next.js and AI technology.</p>
        </div>
      </footer>
    </div>
  )
}
