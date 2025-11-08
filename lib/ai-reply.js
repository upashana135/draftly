// Mock AI reply generation service
// This can be easily replaced with actual AI integration later

const replyTemplates = {
  professional: [
    "Thank you for your email. I appreciate you reaching out regarding this matter.",
    "I acknowledge receipt of your message and will review the details carefully.",
    "Thank you for bringing this to my attention. I will look into this promptly.",
  ],
  casual: [
    "Thanks for your email! I'll get back to you soon.",
    "Got your message, thanks for reaching out!",
    "Thanks for the email. I'll take a look and respond shortly.",
  ],
  brief: ["Received, thank you.", "Acknowledged.", "Thanks, will review."],
}

export async function generateReply(emailContent, replyType = "professional") {
  emailContent = JSON.stringify(emailContent);
  // Simulate AI processing delay
  await new Promise((resolve) => setTimeout(resolve, 1500))

  const templates = replyTemplates[replyType] || replyTemplates.professional
  const randomTemplate = templates[Math.floor(Math.random() * templates.length)]

  // Simple context-aware reply generation
  let contextualReply = randomTemplate

  if (emailContent.toLowerCase().includes("meeting")) {
    contextualReply += " I'll check my calendar and get back to you with available times."
  } else if (emailContent.toLowerCase().includes("question")) {
    contextualReply += " I'll review your questions and provide detailed answers."
  } else if (emailContent.toLowerCase().includes("urgent")) {
    contextualReply += " I understand this is urgent and will prioritize accordingly."
  }

  return {
    subject: `Re: ${emailContent.subject || "Your Email"}`,
    body: contextualReply,
    tone: replyType,
  }
}

export const replyTypes = [
  { id: "professional", label: "Professional", description: "Formal and business-appropriate" },
  { id: "casual", label: "Casual", description: "Friendly and conversational" },
  { id: "brief", label: "Brief", description: "Short and to the point" },
]
