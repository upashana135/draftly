"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { useGmail } from "@/hooks/use-gmail"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
// import { ArrowLeft, Send, Save, Trash2, Sparkles, Loader2 } from "lucide-react"
import { decodeEmailBody, getEmailBody, getHeaderValue, getSenderName } from "@/lib/gmail-api"
import { replyTypes } from "@/lib/ai-reply"
import { useSession } from "next-auth/react"
import {
  ArrowLeft, Send, Save, Trash2, Sparkles, Loader2,
  Paperclip,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  Link,
  Smile,
} from "lucide-react"

export default function ReplyPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { getEmailById, sendEmailMessage, saveDraftMessage } = useGmail()

  const [email, setEmail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [saving, setSaving] = useState(false)
  const [generatingReply, setGeneratingReply] = useState(false)

  // Form state
  const [to, setTo] = useState("")
  const [cc, setCc] = useState("")
  const [bcc, setBcc] = useState("")
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [attachments, setAttachments] = useState("")
  const [replyType, setReplyType] = useState("reply")
  const [aiReplyType, setAiReplyType] = useState("professional")
  const { data:session } = useSession();

  useEffect(() => {
    if (!session) {
      router.push("/")
      return
    }

    const type = searchParams.get("type") || "reply"
    setReplyType(type)

    if (params.id) {
      console.log('params.id', params.id)

      const fetchEmail = async () => {
        setLoading(true)
        try {
          if(!email){
            const emailData = await getEmailById(params.id)
            setEmail(emailData)
            setupReplyFields(emailData, type)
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

  const setupReplyFields = (emailData, type) => {
    const fromHeader = getHeaderValue(emailData.payload.headers, "From")
    const toHeader = getHeaderValue(emailData.payload.headers, "To")
    const subjectHeader = getHeaderValue(emailData.payload.headers, "Subject")

    switch (type) {
      case "reply":
        setTo(fromHeader)
        setSubject(subjectHeader.startsWith("Re:") ? subjectHeader : `Re: ${subjectHeader}`)
        break
      case "all":
        setTo(fromHeader)
        setCc(toHeader)
        setSubject(subjectHeader.startsWith("Re:") ? subjectHeader : `Re: ${subjectHeader}`)
        break
      case "forward":
        setTo("")
        setSubject(subjectHeader.startsWith("Fwd:") ? subjectHeader : `Fwd: ${subjectHeader}`)
        setBody(
          `\n\n---------- Forwarded message ---------\nFrom: ${fromHeader}\nSubject: ${subjectHeader}\n\n${emailData.snippet}`,
        )
        break
      default:
        setTo(fromHeader)
        setSubject(subjectHeader.startsWith("Re:") ? subjectHeader : `Re: ${subjectHeader}`)
    }
  }

  const handleBack = () => {
    router.push(`/email/${params.id}`)
  }

  const handleSend = async () => {
    try {
      setSending(true)
      const emailData = {
        to: to.trim(),
        cc: cc.trim(),
        bcc: bcc.trim(),
        subject: subject.trim(),
        body: body.trim(),
        attachments: attachments
      }
      await sendEmailMessage(emailData)
      router.push("/dashboard")
    } catch (error) {
      console.error("Failed to send email:", error)
    } finally {
      setSending(false)
    }
  }

  const handleSaveDraft = async () => {
    try {
      setSaving(true)
      const draftData = {
        to,
        cc,
        bcc,
        subject,
        body,
      }
      await saveDraftMessage(draftData)
    } catch (error) {
      console.error("Failed to save draft:", error)
    } finally {
      setSaving(false)
    }
  }

  // const handleGenerateReply = async () => {
  //   try {
  //     setGeneratingReply(true)

  //     const response = await fetch("/api/generate-reply", {
  //       method: "POST",
  //       headers: {
  //         "Content-Type": "application/json",
  //       },
  //       body: JSON.stringify({
  //         emailContent: {
  //           subject: getHeaderValue(email.payload.headers, "Subject"),
  //           body: email.snippet,
  //           from: getHeaderValue(email.payload.headers, "From"),
  //         },
  //         replyType: aiReplyType,
  //       }),
  //     })

  //     if (!response.ok) {
  //       throw new Error("Failed to generate reply")
  //     }

  //     const data = await response.json()
  //     setBody(data.reply.content)
  //   } catch (error) {
  //     console.error("Failed to generate reply:", error)
  //     // Fallback to simple reply
  //     const fallbackReply = `Thank you for your email. I'll review this and get back to you soon.\n\nBest regards`
  //     setBody(fallbackReply)
  //   } finally {
  //     setGeneratingReply(false)
  //   }
  // }

  const handleGenerateReply = async () => {
    try {
      setGeneratingReply(true);

      const response = await fetch("/api/generate-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailContent: {
            subject,
            body: `Context: Composing new email with subject "${subject}"`,
            from: "New Email",
          },
          replyType: aiReplyType,
        }),
      });

      // Parse JSON from backend
      const data = await response.json();

      // If backend returned an error, show it in alert
      if (!data.status) {
        alert(data.error); // <-- This shows: "Your writing style prompt has not been generated yet. Please generate it first."
        console.error("Backend error:", data.error);
        return;
      }

      // Success: set AI-generated reply
      setBody(data.reply?.content || "");

    } catch (error) {
      console.error("Unexpected error:", error);
      alert("An unexpected error occurred. Please try again.");

      // Fallback content
      setBody("Thank you for your interest. I'll be happy to help you.\n\nBest regards");
    } finally {
      setGeneratingReply(false);
    }
  };

  const handleDiscard = () => {
    router.push(`/email/${params.id}`)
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
          <h2 className="text-xl font-semibold mb-2">Email not found</h2>
          <Button onClick={() => router.push("/dashboard")}>Back to Inbox</Button>
        </div>
      </div>
    )
  }

  const getReplyTypeLabel = () => {
    switch (replyType) {
      case "all":
        return "Reply All"
      case "forward":
        return "Forward"
      default:
        return "Reply"
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={handleBack}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-foreground">Compose {getReplyTypeLabel()}</h1>
                <Badge variant="outline">{getReplyTypeLabel()}</Badge>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleSaveDraft} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Save Draft
              </Button>
              <Button onClick={handleSend} disabled={sending || !to.trim() || !body?.trim()}>
                {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                Send
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <div className="max-w-4xl mx-auto">
          {/* Original Email Context */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">Original Message</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground">
                <div className="mb-2">
                  <strong>From:</strong> {getSenderName(getHeaderValue(email.payload.headers, "From"))}
                </div>
                <div className="mb-2">
                  <strong>Subject:</strong> {getHeaderValue(email.payload.headers, "Subject")}
                </div>
                <div className="bg-muted p-3 rounded-md mt-3">
                  {/* <p className="line-clamp-3">{email.snippet}</p> */}
                  {/* <div dangerouslySetInnerHTML={{ __html: email.snippet }}></div> */}
                  <div dangerouslySetInnerHTML={{ __html: getEmailBody(email.payload) }}></div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Compose Form */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Compose {getReplyTypeLabel()}</CardTitle>
                <div className="flex items-center gap-3">
                  <Select value={aiReplyType} onValueChange={setAiReplyType}>
                    <SelectTrigger className="w-60">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="w-60"> 
                      {replyTypes.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          <div className="text-left">
                            <div className="font-medium">{type.label}</div>
                            <div className="text-xs text-muted-foreground">{type.description}</div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button variant="secondary" onClick={handleGenerateReply} disabled={generatingReply}>
                    {generatingReply ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4 mr-2" />
                    )}
                    {generatingReply ? 'Generate AI Reply' : 'Generating AI Reply'}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">To</label>
                <Input
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="recipient@example.com"
                  className="w-full"
                />
              </div>

              {(cc || replyType === "all") && (
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">CC</label>
                  <Input
                    value={cc}
                    onChange={(e) => setCc(e.target.value)}
                    placeholder="cc@example.com"
                    className="w-full"
                  />
                </div>
              )}

              {bcc && (
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">BCC</label>
                  <Input
                    value={bcc}
                    onChange={(e) => setBcc(e.target.value)}
                    placeholder="bcc@example.com"
                    className="w-full"
                  />
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Subject</label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Email subject"
                  className="w-full"
                />
              </div>

              {/* <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Message</label>
                <Textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Type your message here..."
                  className="w-full min-h-[300px] resize-none"
                />
              </div> */}

              <div className="border border-border rounded-md">
                <div className="flex items-center gap-1 p-2 border-b border-border bg-muted/30">
                  <Button variant="ghost" size="sm" onClick={() => insertFormatting("bold")} className="h-8 w-8 p-0">
                    <Bold className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => insertFormatting("italic")} className="h-8 w-8 p-0">
                    <Italic className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => insertFormatting("underline")} className="h-8 w-8 p-0">
                    <Underline className="h-4 w-4" />
                  </Button>
                  <Separator orientation="vertical" className="h-6 mx-1" />
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <AlignLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <AlignCenter className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <AlignRight className="h-4 w-4" />
                  </Button>
                  <Separator orientation="vertical" className="h-6 mx-1" />
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <List className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <ListOrdered className="h-4 w-4" />
                  </Button>
                  <Separator orientation="vertical" className="h-6 mx-1" />
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <Link className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <Smile className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => document.getElementById("fileInput").click()}>
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <input type="file" id="fileInput" className="hidden" multiple onChange={(e) => setAttachments([...e.target.files])}/>
                </div>

                <div className="p-0">
                  <Textarea
                    name="body"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Type your message here..."
                    className="w-full min-h-[400px] resize-none border-0 focus:ring-0 rounded-none"
                  />
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <Button variant="outline" onClick={handleDiscard}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Discard
                </Button>

                <div className="flex items-center gap-2">
                  {/* <Button variant="outline" onClick={handleSaveDraft} disabled={saving}>
                    {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                    Save Draft
                  </Button> */}
                  <Button onClick={handleSend} disabled={sending || !to.trim() || !body?.trim()}>
                    {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                    Send
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
