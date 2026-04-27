# ⚓ Anchor — API Documentation

## Base URL

```
http://localhost:3000/api
```

## Authentication

All endpoints (except signup/login) require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <jwt-token>
```

---

## Auth

### POST `/api/auth/signup`
Register a new user. Supports multipart/form-data for photo uploads.

**Body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| name | string | ✅ | Full name |
| email | string | ✅ | Unique email |
| password | string | ✅ | Min 6 characters |
| role | string | ✅ | `patient` or `caregiver` |
| place | string | No | Patient's location |
| relation | string | No | Caregiver's relation |
| phone | string | No | Phone number |
| age | string | No | Age |
| photo | file | No | Profile photo |

**Response:** `201`
```json
{
  "token": "eyJ...",
  "user": { "id": "ANC-X3K7D2", "name": "...", "role": "patient", ... }
}
```

### POST `/api/auth/login`
**Body:** `{ "email", "password", "role" }`
**Response:** `200` — `{ "token", "user" }`

### GET `/api/auth/me`
**Response:** `200` — `{ "user" }`

---

## Users

### PUT `/api/users/link-patient`
Link a caregiver account to a patient.

**Body:** `{ "patientId": "ANC-X3K7D2" }`
**Response:** `200` — `{ "user", "patient" }`

---

## Relatives

### GET `/api/relatives/:patientId`
List all relatives of a patient (with their memories).
**Response:** `200` — `{ "relatives": [...] }`

### POST `/api/relatives`
**Body:** `{ "patientId", "name", "relation", "age?", "phone?" }`
**Response:** `201` — `{ "relative" }`

### DELETE `/api/relatives/:id`
**Response:** `200` — `{ "success": true }`

---

## Memories

### GET `/api/memories/:relativeId`
**Response:** `200` — `{ "memories": [...] }`

### POST `/api/memories`
**Body:** `{ "relativeId", "text" }`
**Response:** `201` — `{ "memory" }`

### DELETE `/api/memories/:id`
**Response:** `200` — `{ "success": true }`

---

## Tasks

### GET `/api/tasks/:patientId`
**Response:** `200` — `{ "tasks": [...] }`

### POST `/api/tasks`
**Body:** `{ "patientId", "title", "description?", "date", "time" }`
**Response:** `201` — `{ "task" }`

### PUT `/api/tasks/:id/toggle`
Toggle task between `pending` and `done`.
**Response:** `200` — `{ "task" }`

### DELETE `/api/tasks/:id`
**Response:** `200` — `{ "success": true }`

### PUT `/api/tasks/:id/notify`
Mark task as notified.
**Response:** `200` — `{ "success": true }`

---

## Reports

### GET `/api/reports/:patientId`
**Response:** `200` — `{ "reports": [...] }`

### POST `/api/reports`
Supports multipart/form-data for file attachments (max 10 MB).

**Body:** `{ "patientId", "date", "category", "notes?" }` + optional `file`
**Response:** `201` — `{ "report" }`

### DELETE `/api/reports/:id`
Deletes the report and cleans up any attached file.
**Response:** `200` — `{ "success": true }`

---

## SOS

### POST `/api/sos`
Trigger an emergency alert (patient only).
**Response:** `201` — `{ "alert" }`

### GET `/api/sos/:patientId`
List all SOS alerts for a patient.
**Response:** `200` — `{ "alerts": [...] }`

### PUT `/api/sos/:patientId/dismiss`
Mark all alerts as seen.
**Response:** `200` — `{ "success": true }`

---

## Cognitive Performance

### GET `/api/cognitive/:patientId/:type`
Get performance data for a specific exercise type.
**Response:** `200` — `{ "performance": { "sessions", "currentDifficulty", "trend" } }`

### POST `/api/cognitive/record`
Record a completed exercise session. Triggers adaptive difficulty adjustment.

**Body:**
```json
{
  "patientId": "ANC-X3K7D2",
  "exerciseType": "word-recall",
  "sessionData": { "score": 6, "total": 8, "responseTimeMs": 12000 }
}
```
**Response:** `200` — `{ "performance" }`

### GET `/api/cognitive/summary/:patientId`
Get a summary of all exercise types.
**Response:** `200` — `{ "summary": [...] }`

---

## Daily Challenges

### GET `/api/challenges/:patientId/today`
Get (or generate) today's challenges.
**Response:** `200` — `{ "challenge": { "challenges", "completed", "total", "streak" } }`

### POST `/api/challenges/:patientId/complete`
Mark a challenge as completed.
**Body:** `{ "challengeIndex": 0, "score": 85 }`
**Response:** `200` — `{ "challenge" }`

### GET `/api/challenges/:patientId/streak`
Get current streak count.
**Response:** `200` — `{ "streak": 5 }`

---

## Health Check

### GET `/health`
No authentication required.
**Response:** `200`
```json
{
  "status": "ok",
  "timestamp": "2026-04-16T06:30:00.000Z",
  "uptime": 3600,
  "environment": "development"
}
```

---

## Error Responses

All errors return JSON:
```json
{
  "error": "Human-readable error message"
}
```

| Status | Meaning |
|--------|---------|
| `400` | Bad request / validation failed |
| `401` | Unauthorized / invalid token |
| `403` | Forbidden |
| `404` | Not found |
| `409` | Conflict (e.g., duplicate email) |
| `429` | Rate limited |
| `500` | Internal server error |

## Rate Limits

| Scope | Limit |
|-------|-------|
| General API | 100 requests / 15 min |
| Auth endpoints | 10 requests / 15 min |
