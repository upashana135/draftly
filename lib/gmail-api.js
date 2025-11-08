import axios from "axios"

// Gmail API integration utilities
const GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1"

// Utility function to decode base64 email content
export function decodeEmailBody(encodedData) {
  try {
    return atob(encodedData.replace(/-/g, "+").replace(/_/g, "/"))
  } catch (error) {
    console.error("Failed to decode email body:", error)
    return "Unable to decode email content"
  }
}

export function getEmailBody(payload) {
  if (!payload) return '';

  // If the message has multiple parts (e.g., plain + HTML)
  if (payload.parts) {
    for (const part of payload.parts) {
      if (part.mimeType === 'text/html') {
        return decodeEmailBody(part.body.data);
      }
      if (part.mimeType === 'text/plain') {
        return decodeEmailBody(part.body.data);
      }
      // Handle nested parts recursively
      if (part.parts) {
        const nested = getEmailBody(part);
        if (nested) return nested;
      }
    }
  }

  // Single-part message
  if (payload.body?.data) {
    return decodeEmailBody(payload.body.data);
  }

  return '';
}

// Extract header value by name
export function getHeaderValue(headers, name) {
  const header = headers.find((h) => h.name.toLowerCase() === name.toLowerCase())
  return header ? header.value : ""
}

// Format email date
export function formatEmailDate(dateString) {
  try {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  } catch (error) {
    return dateString
  }
}

// Get sender name from email address
export function getSenderName(fromHeader) {
  const match = fromHeader.match(/^(.+?)\s*<(.+)>$/)
  if (match) {
    return match[1].replace(/"/g, "").trim()
  }
  return fromHeader.split("@")[0]
}

// fetch email API functions
export async function fetchEmails(accessToken, maxResults = 50) {
  try {
    const response = await axios.get(`${GMAIL_API_BASE}/users/me/messages`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      params: {
        // labelIds: "INBOX",
        q: "in:inbox -category:promotions -category:social -category:updates", 
        maxResults: maxResults,
      },
    });
    console.log('sdsdd', response.data.messages)
    return {
      messages: response.data.messages
    }
  } catch (error) {
    console.error("Failed to fetch emails:", error)
    throw new Error("Failed to fetch emails")
  }
}

export async function fetchEmailDetails(accessToken, messageId) {
  try {
    const response = await axios.get(`${GMAIL_API_BASE}/users/me/messages/${messageId}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    return response.data
  } catch (error) {
    console.error("Failed to fetch email details:", error)
    throw new Error("Failed to fetch email details")
  }
}

export async function fetchDraftEmailDetails(accessToken, draftId) {
  try {
    const response = await axios.get(`${GMAIL_API_BASE}/users/me/drafts/${draftId}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    return response.data
  } catch (error) {
    console.error("Failed to fetch email details:", error)
    throw new Error("Failed to fetch email details")
  }
}

export async function fetchSentEmails(accessToken, maxResults = 20) {
  try {
    const response = await axios.get(`${GMAIL_API_BASE}/users/me/messages?maxResults=${maxResults}&labelIds=SENT`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    return {
      messages: response.data.messages
    }
  } catch (error) {
    console.error("Failed to fetch emails:", error)
    throw new Error("Failed to fetch emails")
  }
}

async function makeEmail({ to, cc, bcc, subject, body, attachments }) {
  const boundary = "boundary123";
  let email = "";

  if (to) email += `To: ${to}\n`;
  if (cc) email += `Cc: ${cc}\n`;
  if (bcc) email += `Bcc: ${bcc}\n`;

  email += `From: me\n`;
  email += `Subject: ${subject}\n`;
  email += `MIME-Version: 1.0\n`;
  email += `Content-Type: multipart/mixed; boundary="${boundary}"\n\n`;

  // Body part
  email += `--${boundary}\n`;
  email += `Content-Type: text/plain; charset="UTF-8"\n\n`;
  email += `${body}\n\n`;

  // Attachments
  for (let file of attachments) {
    const content = await file.arrayBuffer();
    const base64Data = Buffer.from(content).toString("base64");

    email += `--${boundary}\n`;
    email += `Content-Type: ${file.type}; name="${file.name}"\n`;
    email += `Content-Disposition: attachment; filename="${file.name}"\n`;
    email += `Content-Transfer-Encoding: base64\n\n`;
    email += `${base64Data}\n\n`;
  }

  email += `--${boundary}--`;

  return Buffer.from(email)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}


export async function sendEmail(accessToken, emailData) {
  try {
    const rawMessage = await makeEmail(emailData);
    const response = await fetch(`${GMAIL_API_BASE}/users/me/messages/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        raw: rawMessage
      }),
    });

    console.log("Email sent (mock):", emailData)
    return { id: `sent-${Date.now()}` }
  } catch (error) {
    console.error("Failed to send email:", error)
    throw new Error("Failed to send email")
  }
}

export async function saveDraft(accessToken, draftData) {
  try {
    // TODO: Replace with actual Gmail API call
    // const response = await fetch(`${GMAIL_API_BASE}/users/me/drafts`, {
    //   method: 'POST',
    //   headers: {
    //     'Authorization': `Bearer ${accessToken}`,
    //     'Content-Type': 'application/json',
    //   },
    //   body: JSON.stringify({
    //     message: {
    //       raw: btoa(draftData).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
    //     },
    //   }),
    // });

    // For now, simulate saving draft
    await new Promise((resolve) => setTimeout(resolve, 500))
    console.log("Draft saved (mock):", draftData)
    return { id: `draft-${Date.now()}` }
  } catch (error) {
    console.error("Failed to save draft:", error)
    throw new Error("Failed to save draft")
  }
}

export async function fetchDrafts(accessToken) {
  try {
    const response = await axios.get(`${GMAIL_API_BASE}/users/me/drafts`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    
    return {
      drafts: response.data.drafts
    }
  } catch (error) {
    console.error("Failed to fetch drafts:", error)
    throw new Error("Failed to fetch drafts")
  }
}

export async function fetchDraftsById(draftId, accessToken) {
  try {
    const response = await axios.get(`${GMAIL_API_BASE}/users/me/drafts/${draftId}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    
    return {
      drafts: response.data.drafts
    }
  } catch (error) {
    console.error("Failed to fetch drafts:", error)
    throw new Error("Failed to fetch drafts")
  }
}
