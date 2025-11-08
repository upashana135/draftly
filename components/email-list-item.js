"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { getHeaderValue, formatEmailDate, getSenderName } from "@/lib/gmail-api"
import { Mail, MailOpen } from "lucide-react"

export function EmailListItem({ email, onClick, isSelected = false }) {
  const fromHeader = getHeaderValue(email.payload.headers, "From")
  const subject = getHeaderValue(email.payload.headers, "Subject")
  const date = getHeaderValue(email.payload.headers, "Date")
  const isUnread = email.labelIds?.includes("UNREAD")

  const senderName = getSenderName(fromHeader)
  const formattedDate = formatEmailDate(date)

  return (
    <Card
      className={`p-4 cursor-pointer transition-all hover:shadow-md border-l-4 ${
        isSelected
          ? "border-l-primary bg-accent/50"
          : isUnread
            ? "border-l-accent bg-card"
            : "border-l-transparent bg-card"
      }`}
      onClick={() => onClick(email)}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-1">
          {isUnread ? (
            <Mail className="h-4 w-4 text-primary" />
          ) : (
            <MailOpen className="h-4 w-4 text-muted-foreground" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <h3
              className={`text-sm truncate ${
                isUnread ? "font-semibold text-foreground" : "font-medium text-muted-foreground"
              }`}
            >
              {senderName}
            </h3>
            <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">{formattedDate}</span>
          </div>

          <h4 className={`text-sm mb-2 truncate ${isUnread ? "font-medium text-foreground" : "text-muted-foreground"}`}>
            {subject || "(No Subject)"}
          </h4>

          <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">{email.snippet}</p>

          {isUnread && (
            <div className="mt-2">
              <Badge variant="secondary" className="text-xs">
                New
              </Badge>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
