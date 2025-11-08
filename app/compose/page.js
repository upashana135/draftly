"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useGmail } from "@/hooks/use-gmail"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  ArrowLeft,
  Send,
  Save,
  Trash2,
  Sparkles,
  Loader2,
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
import { replyTypes } from "@/lib/ai-reply"
import { useSession } from "next-auth/react"

export default function ComposePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data:session } = useSession();
  const { sendEmailMessage, saveDraftMessage, getDraftById } = useGmail()

  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [saving, setSaving] = useState(false)
  const [generatingReply, setGeneratingReply] = useState(false)

  // Form state
  const [draft, setDraft] = useState("")
  const [to, setTo] = useState("")
  const [cc, setCc] = useState("")
  const [bcc, setBcc] = useState("")
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [attachments, setAttachments] = useState("")
  const [showCc, setShowCc] = useState(false)
  const [showBcc, setShowBcc] = useState(false)
  const [aiReplyType, setAiReplyType] = useState("professional")

  // Draft loading
  useEffect(() => {
     if (!session) {
      router.push("/")
    }

    const draftId = searchParams.get("draft")
    if (draftId) {
      const getData = async() => {
        setSending(true)
        try{
          if(!draft){
            const draftData = await getDraftById(draftId);
            setDraft(draftData)
          }
        }catch(err){
          console.error('Failed to fetch email:', err)
        }finally {
          setLoading(false)
        }
      }
      getData()

    }
  }, [searchParams, session, getDraftById, router])

  useEffect(()=>{
    if (draft) {
          setTo(draft.to || "")
          setCc(draft.cc || "")
          setBcc(draft.bcc || "")
          setSubject(draft.subject || "")
          setBody(draft.body || "")
          if (draft.cc) setShowCc(true)
          if (draft.bcc) setShowBcc(true)
        }
    console.log("draft data", draft)
  },[draft])

  const handleBack = () => {
    router.push("/dashboard")
  }

  const handleSend = async () => {
    if (!to.trim() || !body.trim()) return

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
        to: to.trim(),
        cc: cc.trim(),
        bcc: bcc.trim(),
        subject: subject.trim(),
        body: body.trim(),
      }
      await saveDraftMessage(draftData)
    } catch (error) {
      console.error("Failed to save draft:", error)
    } finally {
      setSaving(false)
    }
  }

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
      console.log(data)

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
    router.push("/dashboard")
  }

  const insertFormatting = (format) => {
    // Simple text formatting - in a real app, you'd use a rich text editor
    const textarea = document.querySelector('textarea[name="body"]')
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selectedText = body.substring(start, end)

    let formattedText = selectedText
    switch (format) {
      case "bold":
        formattedText = `**${selectedText}**`
        break
      case "italic":
        formattedText = `*${selectedText}*`
        break
      case "underline":
        formattedText = `_${selectedText}_`
        break
      default:
        return
    }

    const newBody = body.substring(0, start) + formattedText + body.substring(end)
    setBody(newBody)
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
              <Button variant="ghost" size="sm" onClick={handleBack}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-foreground">Compose Email</h1>
                <Badge variant="outline">New Message</Badge>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleSaveDraft} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Save Draft
              </Button>
              <Button onClick={handleSend} disabled={sending || !to.trim() || !body.trim()}>
                {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                Send
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <div className="max-w-4xl mx-auto">
          {/* Compose Form */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>New Message</CardTitle>
                <div className="flex items-center gap-3">
                  <Select value={aiReplyType} onValueChange={setAiReplyType}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {replyTypes.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          <div>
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
                    Generate Content
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Recipients */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">To</label>
                <div className="flex items-center gap-2">
                  <Input
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    placeholder="recipient@example.com"
                    className="flex-1"
                  />
                  <div className="flex items-center gap-1">
                    {!showCc && (
                      <Button variant="ghost" size="sm" onClick={() => setShowCc(true)} className="text-xs">
                        Cc
                      </Button>
                    )}
                    {!showBcc && (
                      <Button variant="ghost" size="sm" onClick={() => setShowBcc(true)} className="text-xs">
                        Bcc
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {showCc && (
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

              {showBcc && (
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

              {/* Formatting Toolbar */}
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
                  <Button variant="outline" onClick={handleSaveDraft} disabled={saving}>
                    {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                    Save Draft
                  </Button>
                  <Button onClick={handleSend} disabled={sending || !to.trim() || !body.trim()}>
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
