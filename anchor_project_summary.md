# ⚓ Anchor — Project Summary

**Anchor** is a full-stack web application designed as a compassionate **memory assistant for Alzheimer's patients and their caregivers**. It combines task management, family recognition via QR codes, adaptive cognitive therapy games, voice journaling with NLP, and a unique **Cognitive Voice Index (CVI)** to track cognitive health over time.

---

## 🏗️ Architecture Overview

```mermaid
graph TD
    subgraph "Frontend (SPA)"
        HTML["index.html — 865 lines"]
        JS["app.js — 2,957 lines"]
        CSS["style.css — ~70KB"]
    end

    subgraph "Backend (Node.js + Express)"
        SERVER["server.js (entry)"]
        APP["server/app.js (Express assembly)"]
        ROUTES["9 Route Modules"]
        CONTROLLERS["9 Controllers"]
        MIDDLEWARE["4 Middleware"]
        MODELS["Database + Joi Schemas"]
        UTILS["Cognitive Engine + NLP + CVI Analyzer"]
    end

    subgraph "Data Layer"
        SQLITE["sql.js — In-Memory SQLite"]
        DISK["anchor.db — Persisted to Disk"]
        PG["PostgreSQL — Docker-ready"]
    end

    HTML --> JS
    JS -->|"REST API"| APP
    SERVER --> APP
    APP --> ROUTES
    ROUTES --> CONTROLLERS
    CONTROLLERS --> MODELS
    CONTROLLERS --> UTILS
    MODELS --> SQLITE
    SQLITE --> DISK
```

---

## 👥 Two User Roles

| Role | Dashboard | Key Capabilities |
|------|-----------|------------------|
| **Patient** | Personalized home with time-based greetings, quick-action cards | Scan QR codes to recognize people, play mind games, record voice journals, daily brain check-ins, view reminders, SOS emergency alerts |
| **Caregiver** | Analytics-focused dashboard with stats cards | Link to a patient, manage family members, set tasks/reminders, upload medical reports, generate QR codes, view CVI trends & cognitive warnings |

---

## 🔑 Core Features

### 1. Authentication & User Management
- JWT-based auth with bcrypt password hashing (10 rounds)
- Role-based routing (patient vs. caregiver)
- Patient IDs auto-generated as `ANC-XXXXXX`
- Caregivers link to patients via Patient ID

### 2. QR Code Recognition System
- Caregivers generate QR codes for themselves and family members
- Patients scan QR codes with their camera to **instantly identify** who someone is
- QR data includes name, relation, age, phone, and shared memories
- Rich popup modal displays the person's info with animation

### 3. Adaptive Cognitive Therapy — 6 Mind Games

| Game | Description | Adaptive Parameters |
|------|-------------|-------------------|
| 🔤 **Word Recall** | Memorize and recall a word list | Word count (4→10), view time, hints |
| 📖 **Story Recall** | Read a story, answer comprehension questions | Story length (short→long), read time |
| 🎭 **Name-Face Match** | Match names to colored avatar faces | Face count (3→6), view time |
| 🔲 **Pattern Recall** | Memorize highlighted grid patterns | Grid size (3→5), pattern count |
| 🔢 **Sequence Sort** | Arrange shuffled items in correct order | Item count (4→7) |
| ⚡ **Speed Match** | Quick same-or-different card matching | Rounds (6→12), time per round |

- **4 difficulty levels**: Easy → Normal → Challenging → Expert
- Difficulty auto-adjusts based on last 3 sessions (score threshold: ≥80% = level up, ≤40% = level down)
- Performance trends tracked as `improving`, `stable`, or `declining`
- **Daily Challenges** system prioritizes weaker/declining areas and tracks streaks

### 4. Voice Journal with NLP
- Patients **record voice entries** via browser Speech Recognition API
- **Lightweight NLP processor** (keyword-based, no ML dependencies) extracts:
  - **People** mentioned (capitalized names + contextual patterns)
  - **Emotions** (happy, sad, anxious, confused, angry, calm, tired, nostalgic)
  - **Activities** (walking, eating, visiting, exercising, reading, etc.)
  - **Name + Relation pairs** (e.g., "my sister Sarah" → auto-adds Sarah as a relative)
- Auto-detects family members from speech and adds them to the patient's relatives list
- Searchable by person, emotion, or keyword

### 5. Cognitive Voice Index (CVI) — Brain Check-in
A **daily voice-based cognitive assessment** that computes a 0–100 score from speech analysis:

| Feature (Weight) | What It Measures |
|-----------------|-----------------|
| Speech Rate (15%) | Words per minute — optimal 120-150 WPM |
| Filler Words (15%) | Hesitations like "um", "uh", "you know" |
| Vocabulary Richness (15%) | Unique words / total words ratio |
| Sentence Quality (15%) | Completeness and average length |
| Event Sequencing (15%) | Use of temporal markers ("then", "after", "before") |
| Entity Recall (10%) | References to people and places |
| Repetition (10%) | Detecting repeated words/phrases |
| Emotional Vocabulary (5%) | Use of emotion words |

- Daily prompts rotate (e.g., "Describe what you did today from morning till now")
- **Trend warnings** alert caregivers when scores decline across sessions
- Caregivers get a dedicated **CVI Trends** dashboard with charting

### 6. Task/Reminder Management
- Caregivers create tasks with title, description, date, and time
- Patients see today's tasks and upcoming tasks
- Tasks can be marked as done with checkmark toggle
- Background reminder checker alerts patients of upcoming tasks

### 7. Medical Reports
- Caregivers upload reports (with file attachments via Multer)
- Categorized as: Medical, Behavioral, Cognitive, or General
- Reports view with date and category filtering

### 8. Emergency SOS
- Floating SOS button always visible on patient dashboard
- Triggers instant alert to linked caregivers
- SOS alerts stored in database with seen/unseen status
- Alert banner on caregiver dashboard

---

## 🗄️ Database Schema (9 Tables)

| Table | Purpose |
|-------|---------|
| `users` | Patients & caregivers with role, linked_patient_id |
| `relatives` | Family members with source tracking (manual vs. voice-journal) |
| `memories` | Text memories associated with relatives |
| `tasks` | Reminders with date, time, status, notification flag |
| `reports` | Medical/behavioral observations with file attachments |
| `sos_alerts` | Emergency alerts with timestamps |
| `cognitive_perf` | Per-exercise performance tracking with JSON session history |
| `daily_challenges` | Personalized daily challenge sets with streak counting |
| `voice_memories` | Voice journal entries with extracted NLP data |
| `cvi_sessions` | Daily CVI scores with detailed feature breakdown |

---

## 🔒 Security Stack

- **Helmet** security headers
- **Rate limiting**: 100 req/15min general, 10 req/15min for auth
- **Joi validation** on all API inputs
- **JWT** with configurable expiration (default 7 days)
- **CORS** with configurable origins
- **Morgan** request logging + **Winston** structured logging

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vanilla JS + HTML5 + CSS3 (Nunito font) |
| Backend | Node.js 18+, Express 4 |
| Database | sql.js (in-memory SQLite, persisted to disk) |
| Auth | JWT + bcryptjs |
| File Uploads | Multer |
| Validation | Joi |
| DevOps | Docker + docker-compose (PostgreSQL 16, Redis 7, Adminer) |
| CI/CD | GitHub Actions |

---

## 📁 File Structure Summary

```
Anchor/
├── server.js                    # Thin entry point (starts server)
├── index.html                   # SPA frontend (865 lines)
├── app.js                       # All frontend logic (2,957 lines)
├── style.css                    # Complete styling (~70KB)
├── anchor.db                    # SQLite database file
│
├── server/
│   ├── app.js                   # Express app assembly
│   ├── config/index.js          # Centralized config
│   ├── controllers/             # 9 controllers
│   │   ├── authController.js
│   │   ├── cognitiveController.js
│   │   ├── cviController.js
│   │   ├── voiceMemoryController.js
│   │   ├── relativeController.js
│   │   ├── taskController.js
│   │   ├── reportController.js
│   │   ├── sosController.js
│   │   └── userController.js
│   ├── middleware/               # Auth, validation, rate limiting, errors
│   ├── models/
│   │   ├── database.js          # sql.js wrapper with auto-persist
│   │   └── schemas.js           # Joi validation schemas
│   ├── routes/                  # 9 route modules
│   └── utils/
│       ├── cognitive.js         # Adaptive difficulty engine
│       ├── cviAnalyzer.js       # CVI speech analysis (344 lines)
│       ├── nlpProcessor.js      # Keyword NLP extraction (215 lines)
│       └── helpers.js           # ID generation, utilities
│
├── docs/
│   ├── API.md                   # API documentation
│   ├── IMPLEMENTATION_GUIDE.md
│   ├── SECURITY_CHECKLIST.md
│   └── openapi-spec.yaml       # OpenAPI 3.0 spec
│
├── Dockerfile                   # Multi-stage production build
├── docker-compose.yml           # Full dev stack (app + PG + Redis + Adminer)
└── init-db.sql                  # PostgreSQL schema (for Docker deployment)
```

---

## 🚀 How to Run

```bash
# Local development
npm install
npm run dev          # → http://localhost:3000

# Docker (full stack)
docker-compose up --build
# App → :3000, Adminer → :8080, PostgreSQL → :5432, Redis → :6379
```

---

## 📊 API Surface — 16+ Endpoints

Grouped into 9 route modules covering auth, users, relatives, memories, tasks, reports, SOS, cognitive exercises, voice memories, and CVI sessions. Full API docs available in [docs/API.md](file:///c:/Users/krish/Anchor/docs/API.md) and [OpenAPI spec](file:///c:/Users/krish/Anchor/docs/openapi-spec.yaml).

---

## 💡 Key Design Decisions

1. **No ML dependencies** — NLP and CVI analysis are entirely rule/keyword-based for zero-dependency deployment
2. **sql.js for portability** — In-memory SQLite that auto-persists to disk; PostgreSQL-ready schema for production
3. **Monolithic SPA** — Single `index.html` + `app.js` with vanilla JS for simplicity (no framework overhead)
4. **Adaptive difficulty** — Games automatically adjust difficulty based on rolling performance averages
5. **Voice-to-relative auto-detection** — People mentioned in voice journals with relation context are automatically added as relatives
