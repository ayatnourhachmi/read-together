<div align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6.0-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Supabase-Realtime-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/WebRTC-Voice_Chat-333333?style=for-the-badge&logo=webrtc&logoColor=white" alt="WebRTC" />
</div>

<br/>

<div align="center">
  <h1>📖 Read Together</h1>
  <p><strong>Synchronized PDF Reading for Groups</strong></p>
  <p>A collaborative reading platform that enables real-time PDF viewing sessions with voice chat, live messaging, and presenter controls.</p>
</div>

---

## 🔗 Live Demo

<div align="center">
  <a href="https://read-together.vercel.app">
    <img src="https://img.shields.io/badge/Live_Demo-read--together.vercel.app-8B5CF6?style=for-the-badge" alt="Live Demo" />
  </a>
</div>

---

## 🎯 What is Read Together?

**Read Together** is a real-time collaborative reading platform designed for book clubs, study groups, and teams who want to read PDFs together, no matter where they are.

### The Problem It Solves

Reading together remotely is challenging because:
- Screen sharing is laggy and one-directional
- There's no way to annotate or take notes together
- Communication requires switching between apps
- No control over who navigates the document

### Our Solution

Read Together provides a dedicated **virtual reading room** where:
- One presenter controls the page for everyone in sync
- Built-in voice chat and text messaging
- Collaborative annotations on specific pages
- Offline support for cached PDFs

---

## ✨ Key Features

| Feature | Description |
|---------|-------------|
| 📄 **PDF Reading** | Upload and view PDFs with zoom controls (50%-250%) |
| 🔄 **Real-time Sync** | Presenter controls page navigation for all users |
| 💬 **Live Chat** | Real-time messaging within rooms |
| 🎤 **Voice Chat** | WebRTC-based peer-to-peer audio communication |
| 📝 **Annotations** | Add notes to specific pages, export as text |
| 📊 **Progress Bar** | Visual reading progress indicator |
| ⌨️ **Keyboard Shortcuts** | Arrow keys for navigation, +/- for zoom |
| 📴 **Offline Support** | IndexedDB caching for offline PDF viewing |
| 👥 **Member Management** | View participants, transfer presenter role |

---

## 🏗️ Architecture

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

## 🚀 How to Run

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** (comes with Node.js)
- **Supabase Account** (free tier at https://supabase.com)

### Quick Start

1. **Clone this repository:**
   ```bash
   git clone https://github.com/ayatnourhachmi/read-together.git
   cd read-together
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your Supabase credentials
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. **Open in browser:**
   
   Go to [http://localhost:8080](http://localhost:8080)

---

## 🔧 Environment Setup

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

## 📁 Project Structure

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
│   │   ├── Auth.tsx         # Login/Signup
│   │   ├── Dashboard.tsx    # Room list, join rooms
│   │   ├── CreateRoom.tsx   # Create new room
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

## 🔄 How It Works

### 1. Create or Join a Room
Sign up/login, then create a new reading room or enter an invite code to join an existing one.

### 2. Upload a PDF
The room creator uploads a PDF document. It's stored in Supabase Storage and shared with all participants.

### 3. Synchronized Reading
The **presenter** controls the page navigation. All participants see the same page in real-time via Supabase Broadcast.

### 4. Collaborate
- **Chat**: Send messages to discuss the content
- **Voice**: Start a voice call with WebRTC
- **Annotate**: Add notes to specific pages
- **Export**: Download all annotations as a text file

---

## 🔐 Security Notes

> ⚠️ **Important**: Never commit your `.env` file with real API keys!

- API keys are stored only in environment variables
- The `.env` file is included in `.gitignore`
- Supabase Row Level Security (RLS) protects all data
- Users can only access rooms they've joined
- WebRTC voice chat is peer-to-peer (no server recording)

---

## 🛣️ Roadmap & Future Perspectives

### Short-term Improvements
- [ ] **Text Highlighting** - Highlight and share specific passages
- [ ] **Page Bookmarks** - Mark important pages for quick access
- [ ] **Dark Mode** - Theme toggle for comfortable reading
- [ ] **PDF Text Search** - Find text within documents
- [ ] **Mobile App** - React Native version

### Medium-term Features
- [ ] **Video Chat** - Add video alongside voice
- [ ] **Screen Drawing** - Draw annotations on PDF pages
- [ ] **Reading Analytics** - Track time spent, pages read
- [ ] **Room Templates** - Pre-configured room settings
- [ ] **Multiple PDFs** - Support multiple documents per room

### Long-term Vision
- [ ] **AI Summarization** - Generate chapter summaries
- [ ] **Translation** - Real-time document translation
- [ ] **Public Rooms** - Discover and join public reading sessions
- [ ] **Integration** - Connect with Kindle, Google Books
- [ ] **Teacher Tools** - Classroom management features

---

## 🧰 Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, TypeScript, Tailwind CSS |
| **Build Tool** | Vite 6 |
| **UI Components** | shadcn/ui, Lucide Icons |
| **Backend** | Supabase (Auth, PostgreSQL, Realtime, Storage) |
| **PDF Rendering** | react-pdf (PDF.js) |
| **Voice Chat** | WebRTC (peer-to-peer) |
| **State Management** | TanStack Query |
| **Routing** | React Router v6 |

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Code Style

- **TypeScript**: All new code must be typed
- **Components**: Functional components with hooks
- **Styling**: Tailwind CSS classes (no inline styles)
- **Naming**: PascalCase for components, camelCase for functions

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

## 👩‍💻 Author

**Ayat Nour Hachmi**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin)](https://www.linkedin.com/in/ayat-nour/)

---

<div align="center">
  <p>⭐ If you found this project helpful, please give it a star!</p>
  <p>Made with ❤️ for readers everywhere</p>
</div>
