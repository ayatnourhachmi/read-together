# Read Together

A collaborative reading platform that enables synchronized PDF reading sessions with real-time chat, voice communication, presenter controls, and progress tracking.

## Quick Start (5 minutes)

```bash
# 1. Clone and install
git clone https://github.com/ayatnourhachmi/read-together.git
cd read-together
npm install

# 2. Set up environment variables (see below)
cp .env.example .env

# 3. Start development
npm run dev
```

Open [http://localhost:8080](http://localhost:8080) in your browser.

---

## Table of Contents

- [Live Demo](#live-demo)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Environment Setup](#environment-setup)
- [Database Setup](#database-setup)
- [Project Structure](#project-structure)
- [Contributing Guide](#contributing-guide)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

---

## Live Demo

🔗 **Production**: [read-together.vercel.app](https://read-together.vercel.app)

---

## Features

| Feature | Description |
|---------|-------------|
| 📄 **PDF Reading** | Upload and view PDFs with zoom controls |
| 🔄 **Real-time Sync** | Presenter controls page navigation for all users |
| 💬 **Live Chat** | Real-time messaging within rooms |
| 🎤 **Voice Chat** | WebRTC-based audio communication |
| 📝 **Annotations** | Add notes to specific pages |
| 📊 **Progress Bar** | Visual reading progress indicator |
| ⌨️ **Keyboard Shortcuts** | Arrow keys for navigation, +/- for zoom |
| 📥 **Export Notes** | Download annotations as text file |
| 📴 **Offline Support** | Cached PDFs for offline viewing |
| 👥 **Member Management** | View participants, transfer presenter |

---

## Tech Stack

| Category | Technology | Why We Use It |
|----------|------------|---------------|
| **Frontend** | React 18 + TypeScript | Type-safe, component-based UI |
| **Build Tool** | Vite | Fast HMR, optimized builds |
| **Styling** | Tailwind CSS + shadcn/ui | Rapid UI development |
| **Backend** | Supabase | Auth, Database, Realtime, Storage |
| **PDF Rendering** | react-pdf | Full PDF.js integration |
| **Voice Chat** | WebRTC | Peer-to-peer audio |
| **State** | TanStack Query | Server state management |
| **Routing** | React Router v6 | Client-side routing |

---

## Environment Setup

### Step 1: Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) → Sign in → **New Project**
2. Wait for project to be ready (~2 minutes)

### Step 2: Get Your API Keys

1. Go to **Settings** → **API**
2. Copy:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public key**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

### Step 3: Create `.env` File

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

> ⚠️ **Never commit `.env`** - it's already in `.gitignore`

### Step 4: Configure Authentication

1. **Supabase Dashboard** → **Authentication** → **Providers**
2. Ensure **Email** is enabled
3. For local testing: **Settings** → Disable "Confirm email" (optional)

### Step 5: Create Storage Bucket

1. **Storage** → **New bucket** → Name: `pdfs`
2. Enable **Public bucket**
3. Add policies (see [Storage Policies](#storage-policies) below)

---

## Database Setup

### Option A: Automatic (Recommended)

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link your project
supabase link --project-ref YOUR_PROJECT_ID

# Push migrations
supabase db push
```

### Option B: Manual SQL

Go to **Supabase Dashboard** → **SQL Editor** → Run this:

<details>
<summary>📋 Click to expand full SQL schema</summary>

```sql
-- =============================================
-- READ TOGETHER - DATABASE SCHEMA
-- =============================================

-- Profiles: User display names
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Rooms: Reading room metadata
CREATE TABLE IF NOT EXISTS rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  creator_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  invite_code TEXT UNIQUE DEFAULT substr(md5(random()::text), 1, 8),
  pdf_url TEXT,
  pdf_name TEXT,
  current_page INTEGER DEFAULT 1,
  total_pages INTEGER,
  current_presenter_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Room Members: Who's in each room
CREATE TABLE IF NOT EXISTS room_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member', 'viewer')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(room_id, user_id)
);

-- Messages: Chat messages
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reading Progress: User's last page per room
CREATE TABLE IF NOT EXISTS reading_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  last_page INTEGER DEFAULT 1,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(room_id, user_id)
);

-- Page Annotations: Notes on specific pages
CREATE TABLE IF NOT EXISTS page_annotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  page_number INTEGER NOT NULL,
  content TEXT NOT NULL,
  annotation_type TEXT DEFAULT 'comment',
  color TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ROW LEVEL SECURITY POLICIES
-- =============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE page_annotations ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Rooms policies
CREATE POLICY "Anyone can view rooms" ON rooms FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can create rooms" ON rooms FOR INSERT TO authenticated WITH CHECK (auth.uid() = creator_id);
CREATE POLICY "Room creators can update rooms" ON rooms FOR UPDATE TO authenticated USING (auth.uid() = creator_id);

-- Room members policies
CREATE POLICY "View room members" ON room_members FOR SELECT TO authenticated USING (true);
CREATE POLICY "Join rooms" ON room_members FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Leave rooms" ON room_members FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Messages policies
CREATE POLICY "View messages in joined rooms" ON messages FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM room_members WHERE room_members.room_id = messages.room_id AND room_members.user_id = auth.uid())
);
CREATE POLICY "Send messages to joined rooms" ON messages FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM room_members WHERE room_members.room_id = messages.room_id AND room_members.user_id = auth.uid())
);

-- Reading progress policies
CREATE POLICY "View own progress" ON reading_progress FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Update own progress" ON reading_progress FOR ALL TO authenticated USING (auth.uid() = user_id);

-- Annotations policies
CREATE POLICY "View annotations in rooms" ON page_annotations FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM room_members WHERE room_members.room_id = page_annotations.room_id AND room_members.user_id = auth.uid())
);
CREATE POLICY "Create annotations" ON page_annotations FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Delete own annotations" ON page_annotations FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_room_members_room_id ON room_members(room_id);
CREATE INDEX IF NOT EXISTS idx_room_members_user_id ON room_members(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_room_id ON messages(room_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
CREATE INDEX IF NOT EXISTS idx_annotations_room_page ON page_annotations(room_id, page_number);

-- =============================================
-- ENABLE REALTIME
-- =============================================

ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE room_members;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE page_annotations;
```

</details>

### Storage Policies

Run in SQL Editor:

```sql
-- Allow authenticated users to upload PDFs
CREATE POLICY "Upload PDFs" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'pdfs');

-- Allow anyone to read PDFs
CREATE POLICY "Read PDFs" ON storage.objects FOR SELECT TO public
USING (bucket_id = 'pdfs');

-- Allow users to delete own PDFs
CREATE POLICY "Delete own PDFs" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'pdfs');
```

---

## Project Structure

```
read-together/
├── src/
│   ├── components/
│   │   ├── ui/              # shadcn/ui components (40+ components)
│   │   ├── landing/         # Landing page sections
│   │   │   ├── Hero.tsx
│   │   │   ├── Features.tsx
│   │   │   ├── HowItWorks.tsx
│   │   │   └── CTA.tsx
│   │   └── layout/
│   │       ├── Header.tsx
│   │       └── Footer.tsx
│   │
│   ├── pages/
│   │   ├── Index.tsx        # Landing page
│   │   ├── Auth.tsx         # Login/Signup (400 lines)
│   │   ├── Dashboard.tsx    # Room list, join rooms (500 lines)
│   │   ├── CreateRoom.tsx   # Create new room (300 lines)
│   │   ├── ReadingRoom.tsx  # Main app - PDF + chat (1500+ lines)
│   │   └── NotFound.tsx     # 404 page
│   │
│   ├── hooks/
│   │   ├── useAuth.tsx      # Auth context & methods
│   │   ├── useMobile.tsx    # Responsive detection
│   │   └── useToast.ts      # Toast notifications
│   │
│   ├── integrations/
│   │   └── supabase/
│   │       ├── client.ts    # Supabase client init
│   │       └── types.ts     # TypeScript types
│   │
│   └── lib/
│       └── utils.ts         # Utility functions
│
├── supabase/
│   ├── config.toml          # Supabase local config
│   └── migrations/          # Database migrations
│
├── public/                  # Static assets
├── .env.example             # Environment template
└── package.json
```

---

## Contributing Guide

### Prerequisites

- Node.js 18+ ([download](https://nodejs.org))
- Git
- Supabase account (free tier works)
- Code editor (VS Code recommended)

### Development Workflow

```bash
# 1. Fork the repo on GitHub

# 2. Clone your fork
git clone https://github.com/ayatnourhachmi/read-together.git
cd read-together

# 3. Install dependencies
npm install

# 4. Set up environment (see above)
cp .env.example .env
# Edit .env with your Supabase credentials

# 5. Start development server
npm run dev

# 6. Create a feature branch
git checkout -b feature/your-feature-name

# 7. Make your changes...

# 8. Test your changes
npm run lint
npm test

# 9. Commit and push
git add .
git commit -m "feat: add your feature description"
git push origin feature/your-feature-name

# 10. Open a Pull Request on GitHub
```

### Code Style

- **TypeScript**: All new code must be typed
- **Components**: Functional components with hooks
- **Styling**: Tailwind CSS classes (no inline styles)
- **Naming**: PascalCase for components, camelCase for functions/variables

### Where to Add Features

| What You Want to Do | Where to Look |
|---------------------|---------------|
| Add new UI component | `src/components/ui/` |
| Modify authentication | `src/hooks/useAuth.tsx` |
| Change PDF viewer | `src/pages/ReadingRoom.tsx` (lines 700-850) |
| Update chat | `src/pages/ReadingRoom.tsx` (lines 1480-1550) |
| Add voice features | `src/pages/ReadingRoom.tsx` (lines 700-900) |
| Modify room creation | `src/pages/CreateRoom.tsx` |
| Update dashboard | `src/pages/Dashboard.tsx` |
| Change landing page | `src/components/landing/` |
| Add new database table | `supabase/migrations/` |
| Update global styles | `src/index.css` |

### Keyboard Shortcuts Reference

| Shortcut | Action | Code Location |
|----------|--------|---------------|
| `←` / `↑` | Previous page | ReadingRoom.tsx:520-540 |
| `→` / `↓` | Next page | ReadingRoom.tsx:520-540 |
| `+` / `=` | Zoom in | ReadingRoom.tsx:520-540 |
| `-` | Zoom out | ReadingRoom.tsx:520-540 |
| `0` | Reset zoom | ReadingRoom.tsx:520-540 |

---

## Deployment

### Option 1: Vercel (Recommended - Free)

1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com) → Import project
3. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
4. Deploy!

**Or use CLI:**
```bash
npm i -g vercel
vercel
```

### Option 2: Netlify (Free)

1. Go to [netlify.com](https://netlify.com)
2. Connect GitHub repo
3. Build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Add environment variables
5. Deploy

### Option 3: Cloudflare Pages (Free - Unlimited bandwidth)

1. Go to [pages.cloudflare.com](https://pages.cloudflare.com)
2. Connect GitHub
3. Framework preset: Vite
4. Add environment variables
5. Deploy

### Environment Variables for Production

Set these in your hosting platform:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIs...
```

---

## Troubleshooting

### Common Issues

<details>
<summary><strong>❌ "Supabase not connecting"</strong></summary>

1. Check `.env` file exists and has correct values
2. Verify no spaces around `=` in `.env`
3. Restart dev server after changing `.env`
4. Check Supabase Dashboard → Settings → API for correct URL/key

</details>

<details>
<summary><strong>❌ "PDF not loading"</strong></summary>

1. Check browser console for CORS errors
2. Verify `pdfs` bucket exists and is public
3. Check storage policies are set up
4. Try a different PDF file

</details>

<details>
<summary><strong>❌ "Realtime not working"</strong></summary>

1. Check tables are added to realtime publication:
   ```sql
   ALTER PUBLICATION supabase_realtime ADD TABLE your_table;
   ```
2. Verify RLS policies allow SELECT
3. Check browser console for WebSocket errors

</details>

<details>
<summary><strong>❌ "Voice chat not connecting"</strong></summary>

1. Allow microphone permission in browser
2. Check for firewall blocking WebRTC
3. Try on localhost (WebRTC requires HTTPS in production)
4. Check browser console for ICE connection errors

</details>

<details>
<summary><strong>❌ "Build failing on deployment"</strong></summary>

1. Run `npm run build` locally first
2. Check for TypeScript errors: `npx tsc --noEmit`
3. Verify all environment variables are set in hosting platform
4. Check that Node.js version is 18+

</details>

### Getting Help

- 📝 [Open an Issue](https://github.com/ayatnourhachmi/read-together/issues)
- 💬 [Discussions](https://github.com/ayatnourhachmi/read-together/discussions)
- 📚 [Supabase Docs](https://supabase.com/docs)
- 📚 [React PDF Docs](https://github.com/wojtekmaj/react-pdf)

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server at localhost:8080 |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run tests with Vitest |

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     CLIENT (Browser)                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   ┌──────────────┐  ┌───────────────┐  ┌──────────────────┐    │
│   │   React UI   │  │  React Query  │  │   WebRTC Audio   │    │
│   │  (Tailwind)  │  │   (Cache)     │  │  (Peer-to-Peer)  │    │
│   └──────┬───────┘  └───────┬───────┘  └────────┬─────────┘    │
│          │                  │                    │              │
│          └──────────────────┼────────────────────┘              │
│                             │                                   │
│                    ┌────────▼────────┐                          │
│                    │ Supabase Client │                          │
│                    └────────┬────────┘                          │
│                             │                                   │
└─────────────────────────────┼───────────────────────────────────┘
                              │ HTTPS / WSS
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    SUPABASE BACKEND                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌──────────┐ │
│   │    Auth    │  │ PostgreSQL │  │  Realtime  │  │ Storage  │ │
│   │            │  │            │  │            │  │  (PDFs)  │ │
│   │ • Sign up  │  │ • profiles │  │ • Broadcast│  │          │ │
│   │ • Sign in  │  │ • rooms    │  │ • DB sync  │  │ • Upload │ │
│   │ • Sessions │  │ • members  │  │ • Presence │  │ • Public │ │
│   │            │  │ • messages │  │            │  │          │ │
│   └────────────┘  └────────────┘  └────────────┘  └──────────┘ │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## License

MIT License - See [LICENSE](LICENSE) for details.

---

<p align="center">
  Made with ❤️ by contributors like you
</p>
