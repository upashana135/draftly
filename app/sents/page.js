"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useGmail } from "@/hooks/use-gmail"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Search, Clock, Mail, ArrowLeft } from "lucide-react"
import { useSession } from "next-auth/react"

export default function DraftsPage() {
  const router = useRouter()
  const { data:session } = useSession();
  const { fetchTokens, loadSentEmails, deleteDraft } = useGmail()

  const [sentEmails, setSentEmails] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")

  useEffect(() => {
    if (!session) {
      router.push("/")
    }

    const loadEmails = async () => {
      try {
        const token = await fetchTokens();
        const emailList = await loadSentEmails(token)
        console.log(emailList)
        setSentEmails(emailList)
      } catch (error) {
        console.error("Failed to load sent messages:", error)
      } finally {
        setLoading(false)
      }
    }

    loadEmails()
  }, [session, router])

  const handleEditDraft = (draftId) => {
    router.push(`/compose?draft=${draftId}`)
  }

  const handleBackToDashboard = () => {
    router.push("/dashboard")
  }

  const filteredSentEmails = sentEmails.filter((draft) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      draft.subject?.toLowerCase().includes(query) ||
      draft.to?.toLowerCase().includes(query) ||
      draft.snippet?.toLowerCase().includes(query)
    )
  })

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = (now - date) / (1000 * 60 * 60)

    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    } else if (diffInHours < 168) {
      // 7 days
      return date.toLocaleDateString([], { weekday: "short" })
    } else {
      return date.toLocaleDateString([], { month: "short", day: "numeric" })
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={handleBackToDashboard}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Inbox
              </Button>
              <div className="flex items-center gap-2">
                <Mail className="h-6 w-6 text-emerald-600" />
                <h1 className="text-2xl font-bold text-foreground">Sent Emails</h1>
                <Badge variant="secondary">{filteredSentEmails.length}</Badge>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <div className="max-w-4xl mx-auto">
          {/* Search Bar */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search sent emails..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Drafts List */}
          {filteredSentEmails.length === 0 ? (
            <Card>
              <CardContent className="py-12">
                <div className="text-center">
                  <Mail className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">{searchQuery ? "No email found" : "No sent emails yet"}</h3>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredSentEmails.map((email) => (
                <Card
                  key={email.id}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleEditDraft(email.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">
                            {email.date}
                          </span>
                        </div>

                        <div className="mb-2">
                          <div className="text-sm text-muted-foreground mb-1">To: {email.to_mail || "No recipient"}</div>
                          <h3 className="font-semibold text-foreground truncate">{email.subject || "No subject"}</h3>
                        </div>

                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {email.body || "No content"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
