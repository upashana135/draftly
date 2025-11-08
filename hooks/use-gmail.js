"use client"

import { useState, useEffect } from "react"
import { fetchEmails, fetchEmailDetails, sendEmail, saveDraft, fetchDrafts, fetchSentEmails, fetchDraftEmailDetails } from "@/lib/gmail-api"
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";

export function useGmail() {
  const pathname = usePathname();
  const { data:session } = useSession();
  const [emails, setEmails] = useState([])
  const [sentEmails, setSentEmails] = useState([])
  const [drafts, setDrafts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [mockAccessToken, setMockAccessToken] = useState(null);

  // FETCH TOKEN
  const fetchTokens = async () => {
      const res = await fetch("/api/get-gmail-tokens");
      const data = await res.json();
      setMockAccessToken(data.accessToken)
      return data.accessToken
  };

  function parseSentEmails(sentEmailDetails) {
    return sentEmailDetails.map(email => {
      const headers = email.payload?.headers || [];
      const toHeader = headers.find(h => h.name.toLowerCase() === 'to');
      const subjectHeader = headers.find(h => h.name.toLowerCase() === 'subject');
      const bodyPart = email.payload?.parts?.find(p => p.mimeType === 'text/plain');
      const date = headers.find(h => h.name.toLowerCase() === 'date');

      // Decode Base64 email body (Gmail API uses URL-safe Base64)
      let body = '';
      if (bodyPart?.body?.data) {
        const decoded = Buffer.from(bodyPart.body.data, 'base64').toString('utf-8');
        body = decoded.trim();
      }

      return {
        to_mail: toHeader?.value || '',
        subject: subjectHeader?.value || '',
        body: body || '',
        date: date?.value || ''
      };
    });
  }

  function parseDraftEmails(draftEmailDetails) {
    return draftEmailDetails.map(email => {
      const id = email.id
      const headers = email.message.payload?.headers || [];
      const getHeader = (name) => headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || "";
      const to = getHeader("To");
      const subject = getHeader("Subject") || "(No Subject)";
      const date = getHeader("Date");
 
      // Decode Base64 email body (Gmail API uses URL-safe Base64)
      const getBodyData = (payload) => {
        if (!payload) return "";
        if (payload.body?.data) return payload.body.data;
        if (payload.parts) {
          for (const part of payload.parts) {
            if (part.body?.data) return part.body.data;
          }
        }
        return "";
      };

      const decodeBase64 = (str) => {
        if (!str) return "";
        try {
          return Buffer.from(str.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf-8");
        } catch (e) {
          console.error("Error decoding Base64:", e);
          return "";
        }
      };

      let rawBody = getBodyData(email.message.payload);
      let decodedBody = decodeBase64(rawBody);

      return {
        id: id,
        to: to,
        subject: subject,
        body: decodedBody || '',
        date: date?.value || ''
      };
    });
  }

  // Fetch emails from Gmail API
  const loadEmails = async () => {
    if (!session) return
    try {
      setLoading(true)
      setError(null)
      const response = await fetchEmails(mockAccessToken)
      // Fetch details for each email
      const emailDetails = await Promise.all(
        response.messages.map(async (msg) => {
          try {
            const fullMsg = await fetchEmailDetails(mockAccessToken, msg.id)
            const labels = fullMsg.labelIds || [];
            // if (!labels.includes("CATEGORY_PROMOTIONS") && !labels.includes("CATEGORY_SOCIAL") && !labels.includes("CATEGORY_UPDATES")) {
            //   return fullMsg;
            // }
            // return null;
            return fullMsg
            // return await fetchEmailDetails(mockAccessToken, msg.id)
          } catch (err) {
            console.error(`Failed to fetch email ${msg.id}:`, err)
            return null
          }
        }),
      )

      setEmails(emailDetails.filter(Boolean))
    } catch (err) {
      setError(err.message)
      console.error("Failed to load emails:", err)
    } finally {
      setLoading(false)
    }
  }

   // Send an email
  const sendEmailMessage = async (emailData) => {
    if (!session) throw new Error("Not authenticated")
    try {
      const result = await sendEmail(mockAccessToken, emailData)
      // Refresh emails after sending
      await loadEmails()
      return result
    } catch (err) {
      console.error("Failed to send email:", err)
      throw err
    }
  }

  //fetch sent emails from GMAIL Api
  const loadSentEmails = async(token) =>{
    if (!session) return
    try {
      setLoading(true)
      setError(null)
      const sentMessage = await fetchSentEmails(token)
      if (!sentMessage?.messages?.length) {
        setSentEmails([]);
        return;
      }
      // Fetch details for each email
      const sentEmailDetails = await Promise.all(
        sentMessage.messages.map(async (sm) => {
          try {
            return await fetchEmailDetails(token, sm.id)
          } catch (err) {
            console.error(`Failed to fetch email ${sm.id}:`, err)
            return null
          }
        }),
      )
      const formattedEmails = parseSentEmails(sentEmailDetails);
      const validEmails = formattedEmails.filter(Boolean)
      setSentEmails(validEmails)
      return validEmails
    } catch (err) {
      setError(err.message)
      console.error("Failed to load emails:", err)
    } finally {
      setLoading(false)
    }
  }

  const getSentEmails = async(token) => {
    if (!session) throw new Error("Not authenticated")
    try {
      const response = await fetchSentEmails(token)
      return response.messages || []
    } catch (err) {
      console.error("Failed to get drafts:", err)
      throw err
    }
  }

  // Fetch drafts from Gmail API
  const loadDrafts = async () => {
    if (!session) return
    try {
      setLoading(true)
      setError(null)
      const response = await fetchDrafts(mockAccessToken)
      setDrafts(response.drafts)
    } catch (err) {
      setError(err.message)
      console.error("Failed to load drafts:", err)
    } finally {
      // setLoading(false)
    }
  }

  // Save a draft
  const saveDraftMessage = async (draftData) => {
    if (!session) throw new Error("Not authenticated")

    try {
      const result = await saveDraft(mockAccessToken, draftData)
      // Refresh drafts after saving
      await loadDrafts()
      return result
    } catch (err) {
      console.error("Failed to save draft:", err)
      throw err
    }
  }

  const getDrafts = async (token) => {
    if (!session) throw new Error("Not authenticated")
    try {
      const response = await fetchDrafts(token)
      const draftDetails = await Promise.all(
        response.drafts.map(async (d) => {
          try {
            return await fetchDraftEmailDetails(token, d.id)
          } catch (err) {
            console.error(`Failed to fetch email ${d.id}:`, err)
            return null
          }
        }),
      )
      
      const parsedEmails = parseDraftEmails(draftDetails)
      const validEmails = parsedEmails.filter(Boolean)
      
      setDrafts(validEmails)
      return validEmails
    } catch (err) {
      console.error("Failed to get drafts:", err)
      throw err
    }
  }

  const deleteDraft = async (draftId) => {
    if (!session) throw new Error("Not authenticated")

    try {
      // Mock delete draft API call
      await new Promise((resolve) => setTimeout(resolve, 500))

      // Remove from local state
      setDrafts((prevDrafts) => prevDrafts.filter((draft) => draft.id !== draftId))

      return { success: true }
    } catch (err) {
      console.error("Failed to delete draft:", err)
      throw err
    }
  }

  // Get email by ID
  const getEmailById = async (emailId) => {
    // return emails.find((email) => email.id === emailId)
    const fullMsg = await fetchEmailDetails(mockAccessToken, emailId)
    return fullMsg
  }

  // Get draft by ID
  const getDraftById = async(draftId) => {
    const fullMsg = await fetchDraftEmailDetails(mockAccessToken, draftId)
    
    const parsedEmails = parseDraftEmails(fullMsg)
    
    const validEmails = parsedEmails.filter(Boolean)
    
    return validEmails
  }

  // Auto-load emails when authenticated
  useEffect(() => {
    if (session) {
      fetchTokens()
    }
  }, [session])

  useEffect(()=>{
    if(mockAccessToken){
      if(pathname==='/drafts'){
        loadDrafts()
      }
      else if(pathname==='/dashboard'){
        loadEmails()
        loadDrafts()
      }
    }
  },[mockAccessToken, pathname])

  return {
    fetchTokens,
    emails,
    drafts,
    loading,
    error,
    loadEmails,
    loadDrafts,
    sendEmailMessage,
    saveDraftMessage,
    getDrafts,
    deleteDraft,
    getEmailById,
    getDraftById,
    loadSentEmails,
    getSentEmails,
    parseSentEmails
  }
}