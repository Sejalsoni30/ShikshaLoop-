# ShikshaLoop — Learn From Every Mistake
### শিক্ষালুপ — প্রতিটি ভুল থেকে শেখো

**ShikshaLoop** is an AI-powered adaptive tutoring web application built for school students (**Classes 5–12**, West Bengal WBBSE & WBCHSE aligned) and their teachers, with full **English** and **Bengali** bilingual support.

> **Core Principle:** *"Don't just track what students score. Understand why they get answers wrong."*

---

## Core Differentiators

1. **Mistake Memory Engine**
   - Persists every wrong answer across sessions with root-cause classification (`conceptual_misunderstanding`, `calculation_error`, `formula_confusion`, `misread_question`, `repeated_mistake`).
   - Uses Google Gemini server-side with a deterministic rule-based fallback and stored confidence score (`0.0–1.0`).
   - Links and counts repeated mistakes on the same canonical `conceptTag` and tracks lifecycle progression (`unresolved → improving → mastered`).
2. **Adaptive Learning Engine**
   - Computes recency-weighted topic mastery using exponential decay across historical attempts.
   - Detects recurring misconceptions and sudden accuracy drops to trigger targeted revision recommendations.
   - Dynamically scales question difficulty (`easy ↔ medium ↔ hard`) and constructs personalized practice sessions.
   - Uses transparent, configurable mastery thresholds (e.g., `>= 85%` accuracy across the last `N` attempts spanning at least `2` distinct calendar days).

---

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, Recharts, Lucide React, `react-i18next` (`en` / `bn`)
- **Backend:** Node.js (ESM), Express.js (`routes → controllers → services → models`), Zod validation
- **Database:** MongoDB with Mongoose
- **Authentication:** JWT (short-lived access token + rotating HttpOnly refresh token) & `bcrypt`
- **AI:** Google Gemini API (server-side only, with explicit **Demo Mode** when no API key is configured)
- **Testing:** Vitest, Supertest, `mongodb-memory-server`

---

## Planned Folder Structure

```text
ShikshaLoop/
├── README.md
├── .env.example
├── docs/
│   ├── 01-architecture.md
│   ├── 02-database-schema.md
│   ├── 03-api-design.md
│   └── 04-engines-algorithms.md
├── client/                     # React + Vite frontend (Phase 1+)
│   ├── .env.example
│   └── src/
│       ├── components/
│       ├── config/
│       ├── context/
│       ├── hooks/
│       ├── i18n/
│       ├── pages/
│       └── services/
└── server/                     # Express + Mongoose backend (Phase 1+)
    ├── .env.example
    └── src/
        ├── config/
        ├── constants/
        ├── controllers/
        ├── middleware/
        ├── models/
        ├── routes/
        ├── seeds/
        ├── services/
        ├── tests/
        ├── utils/
        └── validators/
```

---

## Architecture Documentation (Phase 0)

- [System Architecture, Security & DPDP Privacy](docs/01-architecture.md)
- [Database Schema, Indexes & ER Diagram](docs/02-database-schema.md)
- [REST API Specification & RBAC Matrix](docs/03-api-design.md)
- [Mistake Memory & Adaptive Learning Algorithms](docs/04-engines-algorithms.md)

---

## Development Roadmap (Phased Delivery)

- **Phase 0 (Current):** Architecture, folder structure, database schema, API design, and engine algorithms.
- **Phase 1:** Landing page, authentication (JWT + refresh + DPDP consent), and student dashboard.
- **Phase 2:** Smart assessment system (MCQ + short answer) and MongoDB persistence.
- **Phase 3:** Mistake Memory Engine (AI + rule fallback classifier, concept linking, Mistake Analysis UI).
- **Phase 4:** Socratic AI Personal Tutor with mistake-history context injection and Demo Mode guardrails.
- **Phase 5:** Adaptive Learning Engine, personalized practice generator, and Learning Roadmap UI.
- **Phase 6:** Teacher Dashboard, cohort analytics, assessment assignment, responsive & performance polish.
