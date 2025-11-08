"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
// import { useAuth } from "@/components/auth-provider"
import { useGmail } from "@/hooks/use-gmail"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Edit3, Trash2, Search, Plus, Clock, Mail, ArrowLeft } from "lucide-react"
import { useSession } from "next-auth/react"

export default function DraftsPage() {
  const router = useRouter()
  const { data:session } = useSession();
  // const { isAuthenticated } = useAuth()
  const { fetchTokens, getDrafts, deleteDraft } = useGmail()

  const [drafts, setDrafts] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [deleting, setDeleting] = useState(null)

  useEffect(() => {
    if (!session) {
      router.push("/")
    }

    const loadDrafts = async () => {
      try {
        const token = await fetchTokens();
        const draftList = await getDrafts(token)
        console.log("d", draftList)
        setDrafts(draftList)
      } catch (error) {
        console.error("Failed to load drafts:", error)
      } finally {
        setLoading(false)
      }
    }

    loadDrafts()
  }, [session, router])

  const handleEditDraft = (draftId) => {
    router.push(`/compose?draft=${draftId}`)
  }

  const handleDeleteDraft = async (draftId) => {
    try {
      setDeleting(draftId)
      await deleteDraft(draftId)
      setDrafts(drafts.filter((draft) => draft.id !== draftId))
    } catch (error) {
      console.error("Failed to delete draft:", error)
    } finally {
      setDeleting(null)
    }
  }

  const handleNewDraft = () => {
    router.push("/compose")
  }

  const handleBackToDashboard = () => {
    router.push("/dashboard")
  }

  const filteredDrafts = drafts.filter((draft) => {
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
                <h1 className="text-2xl font-bold text-foreground">Drafts</h1>
                <Badge variant="secondary">{filteredDrafts.length}</Badge>
              </div>
            </div>

            {/* <Button onClick={handleNewDraft}>
              <Plus className="h-4 w-4 mr-2" />
              New Draft
            </Button> */}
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
                placeholder="Search drafts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Drafts List */}
          {filteredDrafts.length === 0 ? (
            <Card>
              <CardContent className="py-12">
                <div className="text-center">
                  <Mail className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">{searchQuery ? "No drafts found" : "No drafts yet"}</h3>
                  <p className="text-muted-foreground mb-4">
                    {searchQuery ? "Try adjusting your search terms" : "Start composing your first email draft"}
                  </p>
                  {!searchQuery && (
                    <Button onClick={handleNewDraft}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create New Draft
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredDrafts.map((draft) => (
                <Card
                  key={draft.id}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleEditDraft(draft.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          {/* <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">
                            {formatDate(draft.updatedAt || draft.createdAt)}
                          </span> */}
                          <Badge variant="outline" className="text-xs">
                            Draft
                          </Badge>
                        </div>

                        <div className="mb-2">
                          <div className="text-sm text-muted-foreground mb-1">To: {draft.to || "No recipient"}</div>
                          <h3 className="font-semibold text-foreground truncate">{draft.subject || "No subject"}</h3>
                        </div>

                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {draft.snippet || draft.body || "No content"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleEditDraft(draft.id)
                          }}
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteDraft(draft.id)
                          }}
                          disabled={deleting === draft.id}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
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
