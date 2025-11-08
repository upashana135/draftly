"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { useGmail } from "@/hooks/use-gmail"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ArrowLeft, Reply, ReplyAll, Forward, Archive, Trash2, Star, Mail, Sparkles, MoreVertical } from "lucide-react"
import { getHeaderValue, formatEmailDate, getSenderName, decodeEmailBody, getEmailBody } from "@/lib/gmail-api"
import { useSession } from "next-auth/react"

export default function EmailDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { data:session } = useSession();
  // const { isAuthenticated } = useAuth()
  const { getEmailById } = useGmail()
  const [email, setEmail] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!session) {
      router.push("/")
      return
    }

    if (params.id) {
      const fetchEmail = async () => {
        setLoading(true)
        try {
          if(!email){
            const emailData = await getEmailById(params.id)
            setEmail(emailData)
          }
        } catch (error) {
          console.error('Failed to fetch email:', error)
        } finally {
          setLoading(false)
        }
      }

      fetchEmail()
    }
  }, [params.id, session, getEmailById, router])

  const handleBack = () => {
    router.push("/dashboard")
  }

  const handleReply = () => {
    router.push(`/reply/${params.id}`)
  }

  const handleReplyAll = () => {
    router.push(`/reply/${params.id}?type=all`)
  }

  const handleForward = () => {
    router.push(`/reply/${params.id}?type=forward`)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!email) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Mail className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Email not found</h2>
          <p className="text-muted-foreground mb-4">The email you're looking for doesn't exist.</p>
          <Button onClick={handleBack}>Back to Inbox</Button>
        </div>
      </div>
    )
  }

  const fromHeader = getHeaderValue(email.payload.headers, "From")
  const toHeader = getHeaderValue(email.payload.headers, "To")
  const subject = getHeaderValue(email.payload.headers, "Subject")
  const date = getHeaderValue(email.payload.headers, "Date")
  const senderName = getSenderName(fromHeader)
  const senderEmail = fromHeader.includes("<") ? fromHeader.match(/<(.+)>/)?.[1] : fromHeader
  const formattedDate = formatEmailDate(date)
  const emailBody = email.payload.body?.data ? decodeEmailBody(email.payload.body.data) : email.snippet

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={handleBack}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Inbox
              </Button>
              <div className="flex items-center gap-2">
                <Mail className="h-6 w-6 text-primary" />
                <h1 className="text-xl font-bold text-foreground">Draftly</h1>
              </div>
            </div>

            {/* <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Archive className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm">
                <Star className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm">
                <Trash2 className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </div> */}
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <div className="max-w-4xl mx-auto">
          {/* Email Header */}
          <Card className="mb-6">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h1 className="text-2xl font-bold text-foreground mb-4 text-balance">{subject || "(No Subject)"}</h1>
                  <div className="flex items-center gap-4 mb-4">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${senderName}`} />
                      <AvatarFallback>{senderName.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-foreground">{senderName}</span>
                        <span className="text-sm text-muted-foreground">&lt;{senderEmail}&gt;</span>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        to {getHeaderValue(email.payload.headers, "To")}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-muted-foreground">{formattedDate}</div>
                      {email.labelIds?.includes("UNREAD") && (
                        <Badge variant="secondary" className="mt-1">
                          Unread
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Email Body */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="prose prose-sm max-w-none">
                <div dangerouslySetInnerHTML={{ __html: getEmailBody(email.payload) }}></div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-wrap gap-3">
                {/* <Button onClick={handleReply} className="flex-1 sm:flex-none">
                  <Reply className="h-4 w-4 mr-2" />
                  Reply
                </Button> */}
                {/* <Button variant="outline" onClick={handleReplyAll} className="flex-1 sm:flex-none bg-transparent">
                  <ReplyAll className="h-4 w-4 mr-2" />
                  Reply All
                </Button>
                <Button variant="outline" onClick={handleForward} className="flex-1 sm:flex-none bg-transparent">
                  <Forward className="h-4 w-4 mr-2" />
                  Forward
                </Button> */}
                <Separator orientation="vertical" className="hidden sm:block h-8" />
                <Button variant="secondary" onClick={handleReply} className="flex-1 sm:flex-none">
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generate AI Reply 
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
