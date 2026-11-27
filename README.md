# SmartHire — AI-Powered Job Portal

A full-stack job portal with AI-powered resume matching, built with React + Node.js + MongoDB.

---

## 🚀 How to Run

### Step 1: Setup MongoDB
1. Go to [MongoDB Atlas](https://www.mongodb.com/atlas) → create a free cluster
2. Get your connection string
3. Open `server/.env` and replace `MONGO_URI=...` with your connection string

### Step 2: Start the Backend Server

```bash
cd server
npm install        # (already done)
npm run dev
```

Server starts at → **http://localhost:5000**

### Step 3: Start the Frontend

```bash
cd client
npm install        # (already done)
npm run dev
```

Frontend starts at → **http://localhost:5173**

---

## 👥 User Roles

| Role | Access |
|------|--------|
| **Job Seeker** | Browse jobs, apply, upload resume, track applications |
| **Recruiter** | Post jobs, manage applications, company profile |
| **Admin** | Full platform control, user management, moderation |

---

## 📋 Features

### Public Pages
- 🏠 **Home Page** — Featured jobs, categories, search
- 🔍 **Jobs Page** — Advanced filtering (type, mode, level, salary, location)
- 🏢 **Companies Page** — Browse companies, reviews
- 📄 **Job Detail** — Full description, one-click apply

### Job Seeker Dashboard
- 📊 Application stats & status chart
- 📝 Apply with cover letter + resume
- 💾 Save/bookmark jobs
- 📁 Upload PDF resume (auto skill extraction)
- 👤 Full profile with skills, education, experience
- 🗓️ View upcoming interviews

### Recruiter Dashboard
- 📈 Analytics — pipeline, monthly trends, job performance charts
- ✏️ Post/edit/delete jobs with rich form
- 👥 Manage applications — update status, view AI match score
- 🏢 Company profile + logo upload

### Admin Panel
- 📊 Platform analytics with charts
- 👤 User management (suspend/activate)
- 💼 Job moderation (approve/remove flagged jobs)
- 🏢 Company verification
- 🚩 Report management

---

## 🔧 Tech Stack

**Frontend:** React 18, Vite, Tailwind CSS v4, React Router v7, Recharts, Lucide Icons

**Backend:** Node.js, Express, MongoDB (Mongoose), Socket.io, JWT Auth, Multer, PDF-Parse

**AI:** Gemini / OpenAI integration for resume-to-job matching (heuristic fallback if no key)

---

## 📁 Project Structure

```
ADVANCE JOB PORTAL/
├── client/              # React Frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── public/      # Home, Jobs, Companies
│   │   │   ├── auth/        # Login, Register, Reset
│   │   │   ├── jobseeker/   # Dashboard, Profile, Applications
│   │   │   ├── recruiter/   # Dashboard, Post Job, Applications
│   │   │   └── admin/       # Dashboard, Users, Jobs, Companies
│   │   ├── layouts/         # PublicLayout, JobSeekerLayout, etc.
│   │   ├── contexts/        # AuthContext
│   │   └── lib/             # API client (axios)
│   └── .env
└── server/              # Express Backend
    ├── controllers/     # Business logic
    ├── models/          # MongoDB schemas
    ├── routes/          # API routes
    ├── middleware/      # Auth, rate limit, upload
    ├── services/        # AI, storage, notifications
    └── .env             # ← Add your MONGO_URI here!
```
