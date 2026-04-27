# ⚓ Anchor — Memory Assistant

A compassionate memory assistant for Alzheimer's patients and their caregivers.

## Features

- **Patient Dashboard** — personalized greetings, reminders, QR-based face recognition, cognitive games
- **Caregiver Dashboard** — manage relatives, set tasks/reminders, submit reports, SOS alerts
- **Adaptive Cognitive Therapy** — 6 mind games with difficulty that adapts to performance
- **QR Code System** — generate QR codes for family members; patients scan to recognize people
- **Emergency SOS** — patients can send instant alerts to their caregivers

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Node.js 18+, Express.js |
| **Database** | sql.js (SQLite), PostgreSQL-ready |
| **Auth** | JWT + bcrypt |
| **Security** | Helmet, CORS, Rate Limiting, Joi Validation |
| **Frontend** | Vanilla JS, HTML5, CSS3 |
| **DevOps** | Docker, GitHub Actions |

## Quick Start

### Local Development

```bash
# 1. Clone and install
git clone <repo-url>
cd Anchor
npm install

# 2. Create .env (copy from example)
cp .env.example .env

# 3. Start the server
npm run dev

# 4. Open http://localhost:3000
```

### Docker (with PostgreSQL & Redis)

```bash
docker-compose up --build
```

This starts:
- **App** → `http://localhost:3000`
- **Adminer** (DB UI) → `http://localhost:8080`
- **PostgreSQL** → `localhost:5432`
- **Redis** → `localhost:6379`

## Project Structure

```
Anchor/
├── server.js              # Entry point (thin)
├── server/
│   ├── app.js             # Express app assembly
│   ├── config/            # Centralized configuration
│   ├── controllers/       # Request handlers (7 controllers)
│   ├── middleware/         # Auth, validation, rate limiting, error handling
│   ├── models/            # Database layer & Joi schemas
│   ├── routes/            # API route definitions
│   └── utils/             # Helpers & cognitive engine
├── index.html             # SPA frontend
├── app.js                 # Frontend logic (vanilla JS)
├── style.css              # Styles
├── Dockerfile             # Production Docker image
├── docker-compose.yml     # Full dev stack
├── init-db.sql            # PostgreSQL schema
└── docs/                  # API documentation
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST`   | `/api/auth/signup` | Register a new user |
| `POST`   | `/api/auth/login` | Login |
| `GET`    | `/api/auth/me` | Get current user |
| `PUT`    | `/api/users/link-patient` | Link caregiver to patient |
| `GET`    | `/api/relatives/:patientId` | List relatives |
| `POST`   | `/api/relatives` | Add relative |
| `GET`    | `/api/tasks/:patientId` | List tasks |
| `POST`   | `/api/tasks` | Add task |
| `PUT`    | `/api/tasks/:id/toggle` | Toggle task status |
| `GET`    | `/api/reports/:patientId` | List reports |
| `POST`   | `/api/reports` | Add report (with file) |
| `POST`   | `/api/sos` | Trigger SOS |
| `GET`    | `/api/cognitive/:patientId/:type` | Get exercise performance |
| `POST`   | `/api/cognitive/record` | Record exercise session |
| `GET`    | `/api/challenges/:patientId/today` | Get daily challenges |
| `GET`    | `/health` | Health check |

See [docs/API.md](docs/API.md) for full API documentation.

## Security

- 🔒 JWT authentication with configurable expiration
- 🛡️ Helmet security headers
- ⏱️ Rate limiting (100/15min general, 10/15min auth)
- ✅ Joi input validation on all endpoints
- 🔐 bcrypt password hashing (10 rounds)
- 🚫 CORS with configurable origins
- 📝 Request logging (Morgan)

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `development` | Environment |
| `PORT` | `3000` | Server port |
| `JWT_SECRET` | (fallback) | **Required in production** |
| `JWT_EXPIRES_IN` | `7d` | Token expiration |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated origins |
| `LOG_LEVEL` | `info` | Logging level |

## License

MIT
