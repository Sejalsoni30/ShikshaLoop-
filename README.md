# ShikshaLoop — Learn From Every Mistake
### শিক্ষালুপ — প্রতিটি ভুল থেকে শেখো

**ShikshaLoop** is an AI-powered adaptive tutoring web application built for school students (**Classes 5–12**, West Bengal WBBSE & WBCHSE aligned) and their teachers, with full **English** and **Bengali** bilingual support.

> **Core Principle:** *"Don't just track what students score. Understand why they get answers wrong."*

---

## Architecture Overview

- **Database & Auth:** **Firebase Authentication** (Email/Password + **Continue with Google**) & **Cloud Firestore** (`firestore.rules` enforcing student data isolation and teacher cohort scoping).
- **Frontend (`client/`):** React (Vite), Tailwind CSS, Recharts, Lucide React, `react-i18next` (`en` / `bn`), Firebase Web SDK (`firebase/auth`, `firebase/firestore`).
- **Backend (`server/`):** Node.js + Express.js — verifies Google RS256 Firebase ID tokens, executes the **Mistake Memory Engine**, **Adaptive Learning Engine**, and **Google Gemini AI** calls (server-side only, with explicit **Demo Mode** when `GEMINI_API_KEY` is omitted).
- **GitHub Security & CI:** All real credentials live in gitignored `.env` files (`client/.env`, `server/.env`); `.github/workflows/ci.yml` verifies zero secrets are committed and runs automated tests + production build on every push.

---

## Core Differentiators

1. **Mistake Memory Engine**
   - Persists every wrong answer across sessions in Firestore (`mistakeRecords`) with root-cause classification (`conceptual_misunderstanding`, `calculation_error`, `formula_confusion`, `misread_question`, `repeated_mistake`).
   - Uses Google Gemini server-side with a deterministic rule-based fallback and stored confidence score (`0.0–1.0`).
   - Links and counts repeated mistakes on the same canonical `conceptTag` and tracks lifecycle progression (`unresolved → improving → mastered`).
2. **Adaptive Learning Engine**
   - Computes recency-weighted topic mastery ($\lambda = 0.80$) in `learningProgress`.
   - Detects recurring misconceptions and sudden accuracy drops ($\Delta \le -0.15$) to generate revision recommendations.
   - Dynamically scales difficulty (`easy ↔ medium ↔ hard`) and builds 50/30/20 personalized practice sets.
   - Configurable thresholds live in `server/src/config/adaptiveConfig.js` (e.g., `mastered` requires `>= 85%` accuracy across at least `2` distinct calendar days).

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables (Never Commit `.env`)
- Copy `client/.env.example` → `client/.env` and populate your Firebase project (`VITE_FIREBASE_*`) keys.
- Copy `server/.env.example` → `server/.env` and set `FIREBASE_PROJECT_ID` (and optionally `GEMINI_API_KEY`; leave blank for Demo Mode).

### 3. Firebase Console Setup (One-Time)
1. In **Firebase Console → Authentication → Sign-in method**, enable **Email/Password** and **Google** (select your support email and save). Also add your production Vercel domain under **Authentication → Settings → Authorized domains**.
2. Deploy [firestore.rules](firestore.rules) and [firestore.indexes.json](firestore.indexes.json) using Firebase CLI (`firebase deploy --only firestore`) or paste `firestore.rules` into the Firestore Rules editor.
3. Curated WBBSE/WBCHSE sample questions and lessons automatically bootstrap into Firestore on your first sign-in.

### 4. Run Locally
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Express AI/Auth API:** `http://localhost:5000/api/v1`

---

## Testing & Production Build

```bash
npm test            # Express AI, Mistake Memory, Adaptive Engine & Firebase Token tests
npm run test:client # Client unit tests
npm run build       # Production Vite bundle
```
