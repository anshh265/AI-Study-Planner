# StudyAI — AI-Powered Study Planner

A full-stack study planner with Google authentication, cloud-synced tasks, and real AI-generated study plans.

## ✨ Features

- 🔐 **Google Sign-In** via Supabase Auth — persistent login across sessions
- 💾 **Cloud Tasks** — add, complete, and delete tasks stored in Supabase Postgres
- 🤖 **Real AI Plans** — GROQ AI generates structured, subject-specific study plans
- 🔄 **Cross-Device Sync** — same account, same data everywhere
- ⏱️ **Pomodoro Timer** — Focus / Short Break / Long Break modes with progress ring
- 📊 **Analytics** — weekly study hours and task completion charts
- 🌙 **Dark Mode** — full theme toggle

## 🛠 Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | React 18, Vite, Recharts, Lucide    |
| Auth + DB | Supabase (Auth + Postgres)          |
| Backend   | Node.js, Express                    |
| AI        | GROQ AI                  |
| Styling   | Plain CSS with CSS variables        |

## 📁 Project Structure

```
studyai/
├── src/
│   ├── services/
│   │   ├── supabaseClient.js   # Supabase singleton
│   │   └── api.js              # Backend API calls
│   ├── hooks/
│   │   └── useTasks.js         # Task CRUD hook
│   ├── App.jsx                 # Main app + all components
│   └── main.jsx
├── server/
│   ├── routes/
│   │   └── ai.js               # POST /api/ai-plan
│   ├── server.js
│   └── package.json
├── index.html
├── vite.config.js
├── package.json
└── .env.example
```

## ⚙️ Setup

### 1. Supabase Project

1. Go to [supabase.com](https://supabase.com) → New Project
2. Go to **Authentication → Providers → Google** → enable it  
   (You'll need a Google Cloud OAuth Client ID + Secret)
3. Add your site URL to **Authentication → URL Configuration → Redirect URLs**:  
   `http://localhost:5173`
4. Run this SQL in **SQL Editor**:

```sql
create table tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  title       text not null,
  subject     text default '',
  priority    text default 'Medium',
  done        boolean default false,
  created_at  timestamptz default now()
);

-- Row Level Security: users only see their own tasks
alter table tasks enable row level security;

create policy "Users manage own tasks" on tasks
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

5. Copy your **Project URL** and **anon public key** from **Settings → API**

### 2. Frontend

```bash
# Clone and install
npm install

# Create env file
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

# Run dev server
npm run dev
```

### 3. Backend

```bash
cd server
npm install

# Create env file
cp .env.example .env
# Fill in GROQ_API_KEY

# Run server
npm run dev
```

### 4. Open the App

- Frontend: http://localhost:5173  
- Backend:  http://localhost:4000/health

## 🚀 Deployment

### Frontend → Vercel
```bash
npm run build
# Deploy dist/ to Vercel
# Set env vars in Vercel dashboard
```

### Backend → Railway / Render
```bash
# Point to /server directory
# Set GROQ_API_KEY and CLIENT_URL env vars
```

Update `VITE_API_URL` in your frontend env to point to the deployed backend URL.

## 🔑 Environment Variables

**Frontend (`.env`)**
```
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=http://localhost:4000
```

**Backend (`server/.env`)**
```
GROQ_API_KEY=g-...
CLIENT_URL=http://localhost:5173
PORT=4000
```

> ⚠️ Never commit `.env` files. They are in `.gitignore`.

## 📜 License

MIT
