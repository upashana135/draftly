# 📧 Draftly

**Draftly** is a web-based Gmail companion app built with **Next.js**, **PostgreSQL**, and the **Gmail API**.
It allows users to authenticate with their Google accounts, fetch, view, and manage their **drafts, sent emails, and inbox messages** directly through a clean and modern web interface.

---

## 🚀 Features

* 🔐 **Google Authentication** – Secure login via OAuth2 to connect your Gmail account.
* 📤 **Sent Emails Dashboard** – View and read sent emails (excluding promotions and social).
* 📨 **Inbox Overview** – Fetch primary inbox emails with clean filtering.
* 🧩 **Detailed Email View** – Render formatted email content (HTML or plain text).
* 💾 **Backend Storage** – Store token metadata or user session info in PostgreSQL.
* ⚡ **Next.js App Router** – Modern routing, server actions, and optimized API handling

## 🏗️ Tech Stack

| Layer            | Technology                             |
| ---------------- | -------------------------------------- |
| Frontend         | Next.js 14 (App Router) + Tailwind CSS |
| Backend          | Node.js / Next.js API Routes           |
| Database         | PostgreSQL                             |
| APIs             | Gmail REST API                         |
| Auth             | Google OAuth2                          |
| State Management | React Hooks & Context                  |
| HTTP Client      | Axios / Fetch                          |

---

## ⚙️ Setup Instructions

### 1. Clone the repository

```bash
git clone https://github.com/your-username/draftly.git
cd draftly
```

### 2. Install dependencies

```bash
npm install

### 3. Configure Environment Variables

Create a `.env.local` file in the project root:

```bash
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/callback
NEXTAUTH_SECRET=your_random_secret
DATABASE_URL=postgresql://user:password@localhost:5432/draftly
GMAIL_API_BASE=https://www.googleapis.com/gmail/v1
```

> ⚠️ Make sure your Google Cloud Console project has Gmail API enabled and OAuth credentials configured.

---

## 🔑 Gmail API Setup

1. Go to **Google Cloud Console** → **APIs & Services** → **Credentials**.
2. Create an **OAuth 2.0 Client ID** (type: Web application).
3. Add authorized redirect URIs:

   ```
   http://localhost:3000/api/auth/callback
   ```
4. Enable **Gmail API** in the **Library** section.
5. Copy your **Client ID** and **Client Secret** into `.env.local`.

# DOCKER Setup
Build and start the services:
docker-compose build
docker-compose up -d

# Check logs if needed:
docker-compose logs -f nextjs

---

## 🧠 Core Functionality

### `use-gmail.js`

Handles Gmail-related operations:

* `fetchTokens()` – Fetches OAuth access token from backend.
* `getDrafts()` – Retrieves all draft messages and parses details.
* `loadSentEmails()` – Fetches sent emails excluding promotions and social labels.
* `fetchEmailDetails()` – Retrieves full message content by ID.

### `api/` Routes

* `/api/get-gmail-tokens` → Handles token exchange and refresh.
* `/api/generate-reply` → Genearte the reply of the email.

---

## 🧩 Example Workflow

1. User logs in with Google.
2. Access token is stored securely in DB.
3. User dashboard loads Gmail data:
   * Inbox → `/users/me/messages?labelIds=INBOX`
   * Sent emails → `/users/me/messages?labelIds=SENT`
4. Each message detail is fetched via `/users/me/messages/{id}`.
5. Generate reply for the email: `/api/generate-reply`

## 🧰 Scripts

| Command         | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Start development server |
| `npm run build` | Build for production     |
| `npm run start` | Start production server  |
| `npm run lint`  | Run ESLint checks        |

---

Pull requests and suggestions are welcome!

## 💬 Contact

**Developer:** [Upashana Baruah](mailto:baruah.upashana135@gmail.com)

> Built with ❤️ using Next.js, PostgreSQL, and the Gmail API.


