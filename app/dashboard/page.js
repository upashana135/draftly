"use client"

import { useState, useEffect } from "react"
import { useGmail } from "@/hooks/use-gmail"
import { EmailListItem } from "@/components/email-list-item"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Mail, Search, RefreshCw, PenTool, Inbox, Send, FileText, LogOut } from "lucide-react"
import { useRouter } from "next/navigation"
import { useSession, signOut } from "next-auth/react"

export default function DashboardPage() {
  const { data:session } = useSession();
  const { emails, drafts, loading, error, loadEmails } = useGmail()
  const [selectedEmail, setSelectedEmail] = useState(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("inbox")
  const router = useRouter()

  useEffect(() => {
    if (!session) {
      router.push("/")
    }
  }, [session, router])


  // Filter emails based on search query
  const filteredEmails = emails.filter((email) => {
    const searchLower = searchQuery.toLowerCase()
    const subject = email.payload.headers.find((h) => h.name === "Subject")?.value || ""
    const from = email.payload.headers.find((h) => h.name === "From")?.value || ""
    return (
      subject.toLowerCase().includes(searchLower) ||
      from.toLowerCase().includes(searchLower) ||
      email.snippet.toLowerCase().includes(searchLower)
    )
  })


  useEffect(()=>{
    console.log('filteredEmails', filteredEmails.length, emails.length, loading)
  },[filteredEmails])

  const handleEmailClick = (email) => {
    setSelectedEmail(email)
    router.push(`/email/${email.id}`)
  }

  const handleCompose = () => {
    router.push("/compose")
  }

  const handleDrafts = () => {
    router.push("/drafts")
  }

  const handleSents = () => {
    router.push("/sents")
  }

  const handleRefresh = () => {
    loadEmails()
  }

  const handleLogout = async () => {
    signOut()
    router.push("/")
  }

  if (!session) {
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
              <div className="flex items-center gap-2">
                <Mail className="h-8 w-8 text-primary" />
                <h1 className="text-2xl font-bold text-foreground">Draftly</h1>
              </div>
              <Badge variant="outline" className="text-xs">
                Dashboard
              </Badge>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <img
                  src={session?.user?.image || "/diverse-user-avatars.png"}
                  alt={session?.user?.name || "User"}
                  className="h-8 w-8 rounded-full"
                />
                <span className="text-sm font-medium text-foreground">{session?.user?.name}</span>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button onClick={handleCompose} className="w-full justify-start">
                  <PenTool className="h-4 w-4 mr-2" />
                  Compose
                </Button>
                <Button variant="outline" onClick={handleRefresh} className="w-full justify-start bg-transparent">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </CardContent>
            </Card>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-lg">Folders</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button
                  variant={activeTab === "inbox" ? "default" : "ghost"}
                  onClick={() => setActiveTab("inbox")}
                  className="w-full justify-start"
                >
                  <Inbox className="h-4 w-4 mr-2" />
                  Inbox
                  <Badge variant="secondary" className="ml-auto">
                    {emails.filter((e) => e.labelIds?.includes("UNREAD")).length}
                  </Badge>
                </Button>
                {/* <Button
                  variant={activeTab === "drafts" ? "default" : "ghost"}
                  onClick={handleDrafts}
                  className="w-full justify-start"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Drafts
                  <Badge variant="secondary" className="ml-auto">
                    {drafts.length}
                  </Badge>
                </Button> */}
                <Button variant="ghost" className="w-full justify-start" onClick={handleSents}>
                  <Send className="h-4 w-4 mr-2" />
                  Sent
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">
                    {activeTab === "inbox" ? "Inbox" : "Drafts"} ({filteredEmails.length})
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search emails..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 w-64"
                      />
                    </div>
                  </div>
                </div>
              </CardHeader>
              <Separator />
              <CardContent className="p-0">
                {loading ? (
                  <div className="p-8">
                    <LoadingSpinner size="lg" />
                    <p className="text-center text-muted-foreground mt-4">Loading emails...</p>
                  </div>
                ) : error ? (
                  <div className="p-8 text-center">
                    <p className="text-destructive mb-4">Failed to load emails: {error}</p>
                    <Button onClick={handleRefresh} variant="outline">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Try Again
                    </Button>
                  </div>
                ) : filteredEmails.length === 0 ? (
                  <div className="p-8 text-center">
                    <Mail className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">
                      {searchQuery ? "No emails match your search." : "No emails found."}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {filteredEmails.map((email) => (
                      <div key={email.id} className="p-4">
                        <EmailListItem
                          email={email}
                          onClick={handleEmailClick}
                          isSelected={selectedEmail?.id === email.id}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
