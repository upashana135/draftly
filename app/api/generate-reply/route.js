import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { NextResponse } from "next/server";
import axios from "axios";

export async function POST(request) {
  try {
    // Parse request body
    const { emailContent, replyType } = await request.json();
    const { from, body, subject } = emailContent;

    // Get current session
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { status: false, error: "Unauthorized. Please login." },
        { status: 401 }
      );
    }

    const email = session.user.email;

    // Fetch user writing style
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.replyPrompt) {
      return NextResponse.json(
        { status: false, error: "Your writing style prompt has not been generated yet. Please generate it first." },
        { status: 200 }
      );
    }

    // { id: "professional", label: "Professional", description: "Formal and business-appropriate" },
  // { id: "casual", label: "Casual", description: "Friendly and conversational" },
  // { id: "brief", label: "Brief", description: "Short and to the point" },
    let addPrompt = "";
    if(replyType === 'professional'){
      addPrompt = "Generated reply should be Formal and professional"
    }
    else if(replyType === 'casual'){
      addPrompt = "Generated reply should be Friendly and conversational"
    }
    else if(replyType === 'brief'){
      addPrompt = "Generated reply should be Short and to the point"
    }
    const replyPrompt = JSON.stringify(`${user.prompt}. ${addPrompt}`);

    // Prepare OpenAI API request
    const data = JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an email drafting assistant. Use the provided writing style prompt to compose replies in the same tone and structure."
        },
        {
          role: "user",
          content: `Writing Style Prompt: ${replyPrompt}\n\nIncoming Email:\nFrom: ${from}\nSubject: ${subject}\nBody: ${body}`
        }
      ]
    });

    const config = {
      method: "post",
      maxBodyLength: Infinity,
      url: "https://api.openai.com/v1/chat/completions",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
      },
      data
    };

    const res = await axios.request(config);
    const message = res.data.choices[0].message;

    return NextResponse.json({ status: true, reply: message });
    
  } catch (error) {
    console.error("Error generating reply:", error);

    // Return error in JSON so frontend can display it in alert
    return NextResponse.json(
      { status: false, error: "Failed to generate reply. Please try again later." },
      { status: 500 }
    );
  }
}















// // import { generateReply } from "@/lib/ai-reply"
// import { getServerSession } from "next-auth";
// import { authOptions } from "../auth/[...nextauth]/route";
// import prisma from "../../../lib/prisma";
// import { NextResponse } from "next/server";

// export async function POST(request) {
//   try {
//     const { emailContent, replyType } = await request.json()
//     const { from, body, subject } = emailContent;

//     const session = await getServerSession(authOptions);
//     console.log('session', session)
//     if (!session?.user?.email) {
//       return NextResponse.json({ status: false, error: "Unauthorized" }, { status: 401 });
//     }

//     const email = session.user.email;

//     const style = await prisma.user.findUnique({
//       where: { email },
//     });

//     if (style) {
//       return NextResponse.json({ status: false, error: 'Your prompt has not been generated yet. Once generated, you can use this service.' }, 
//           { status: 404, headers: { "Content-Type": "application/json" } }

//       );
//     }

//     const replyPrompt = JSON.stringify(style.prompt);

//     const axios = require('axios');
//       let data = JSON.stringify({
//         "model": "gpt-4o-mini",
//         "messages": [
//           {
//             "role": "system",
//             "content": "You are an email drafting assistant. Use the provided writing style prompt to compose replies in the same tone and structure."
//           },
//           {
//             "role": "user",
//             "content": `Writing Style Prompt:${replyPrompt}\n\nIncoming Email:\nFrom: ${from}\nSubject: ${subject}\nBody: ${body}`
//           }
//         ]
//       });

//       let config = {
//         method: 'post',
//         maxBodyLength: Infinity,
//         url: 'https://api.openai.com/v1/chat/completions',
//         headers: { 
//           'Content-Type': 'application/json', 
//           'Authorization': `Bearer ${env.process.OPENAI_API_KEY}`, 
//         },
//         data : data
//       };

//       const res = await axios.request(config)

//       const message = res.data.choices[0].message

//       // const reply = 'xx'
//       return NextResponse.json({ reply: message })
//   } catch (error) {
//     console.error("Error generating reply:", error)
//     return NextResponse.json({ status: false, error: "Failed to generate reply" }, { status: 500 })
//   }
// }
