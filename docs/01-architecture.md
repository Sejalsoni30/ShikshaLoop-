# 01 — System Architecture, Security & Privacy Design

## 1. Architectural Philosophy

ShikshaLoop follows a **strictly separated client–server monorepo** with a modular, layered backend:

```text
HTTP Request
   │
   ▼
[ Security Middleware ]  (Helmet, CORS, Rate Limiter, NoSQL Key Sanitizer, Cookie Parser)
   │
   ▼
[ Auth & RBAC Layer ]    (JWT Access Verification → Role Check → Student Ownership Scope)
   │
   ▼
[ Zod Validators ]       (Strict body / params / query validation & coercion)
   │
   ▼
[ Routes ]               (Express Router mapping endpoints only)
   │
   ▼
[ Controllers ]          (Extract validated request context, call service, format HTTP response)
   │
   ▼
[ Services ]             (Domain logic: Assessment, Mistake Memory, Adaptive Engine, Tutor, AI Gateway)
   │
   ▼
[ Models / Mongoose ]    (Schemas, compound indexes, query-level isolation helpers)
   │
   ▼
[ MongoDB ]
```

### Separation of Concerns Rules
1. **Routes** contain zero business logic—only middleware composition and controller bindings.
2. **Controllers** never execute database queries or call Gemini directly.
3. **Services** own all domain rules, transactions/state transitions, and external API calls.
4. **AI calls live exclusively inside `aiProviderService.js`** on the backend; the React client has zero direct access to Gemini keys or endpoints.
5. **All student-scoped queries pass through `ownershipScope.js`** so `studentId` is always bound to `req.user.userId` (never trusted from request parameters or payloads).

---

## 2. Complete Monorepo Folder Structure

```text
ShikshaLoop/
├── package.json                        # Root workspace scripts (dev, test, seed, lint)
├── .env.example
├── .gitignore
├── README.md
├── docs/
│   ├── 01-architecture.md
│   ├── 02-database-schema.md
│   ├── 03-api-design.md
│   └── 04-engines-algorithms.md
├── client/
│   ├── .env.example
│   ├── package.json
│   ├── index.html
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css                   # Tailwind base + Bengali font metrics & accessible focus rings
│       ├── i18n/
│       │   ├── index.js                # react-i18next initialization & <html lang> sync
│       │   ├── en.json
│       │   └── bn.json
│       ├── config/
│       │   └── constants.js            # Curriculum subjects, classes 5–12, palette/chart tokens
│       ├── context/
│       │   └── AuthContext.jsx         # In-memory access token + silent cookie refresh + user state
│       ├── hooks/
│       │   ├── useAuth.js
│       │   ├── useAsyncData.js         # Unified loading / error / empty state machine
│       │   └── useLanguage.js
│       ├── services/
│       │   ├── apiClient.js            # Fetch wrapper with 401 refresh-and-retry queue
│       │   ├── authService.js
│       │   ├── dashboardService.js
│       │   ├── quizService.js
│       │   ├── mistakeService.js
│       │   ├── tutorService.js
│       │   ├── roadmapService.js
│       │   └── teacherService.js
│       ├── components/
│       │   ├── common/                 # Button, Card, StatusBadge, LoadingSkeleton, ErrorBanner, EmptyState, DemoModeBadge, Modal
│       │   ├── layout/                 # PublicNavbar, AppShell, Sidebar, MobileBottomNav, LanguageToggle, Footer
│       │   ├── charts/                 # WeeklyProgressChart, MistakeTrendChart, CategoryBreakdownChart, MasteryRadar/Bar
│       │   ├── quiz/                   # QuizConfigForm, QuestionCard, ShortAnswerBox, QuizResultSummary
│       │   ├── mistakes/               # MistakeCard, MistakeFilters, ConceptChainTimeline
│       │   ├── tutor/                  # SocraticChatBox, InjectedMistakesBar, TutorPromptChips
│       │   ├── roadmap/                # TopicStatusSection, DailyPracticeCard, LessonDrawer
│       │   └── teacher/                # ClassOverviewCards, MisconceptionBarChart, StudentRosterTable, AssignAssessmentModal
│       └── pages/
│           ├── LandingPage.jsx
│           ├── LoginPage.jsx
│           ├── RegisterPage.jsx
│           ├── StudentDashboardPage.jsx
│           ├── QuizPage.jsx
│           ├── MistakeAnalysisPage.jsx
│           ├── AiTutorPage.jsx
│           ├── LearningRoadmapPage.jsx
│           ├── TeacherDashboardPage.jsx
│           └── ProfilePrivacyPage.jsx
└── server/
    ├── .env.example
    ├── package.json
    └── src/
        ├── app.js                      # Express app assembly (security, routes, error handler)
        ├── server.js                   # DB bootstrap, HTTP listener, SIGINT/SIGTERM shutdown
        ├── config/
        │   ├── env.js                  # Zod-validated environment configuration
        │   ├── db.js                   # Mongoose connection manager
        │   ├── gemini.js               # Gemini SDK/REST configuration + Demo Mode detection
        │   └── adaptiveConfig.js       # Central documented thresholds for Mistake & Adaptive engines
        ├── constants/
        │   ├── roles.js                # STUDENT, TEACHER
        │   ├── mistakes.js             # Mistake categories & improvement statuses
        │   └── curriculum.js           # West Bengal Classes 5–12 (WBBSE / WBCHSE) subject-topic-concept map
        ├── middleware/
        │   ├── authMiddleware.js       # Bearer JWT validation → req.user
        │   ├── rbacMiddleware.js       # requireRole(...roles) & student isolation guards
        │   ├── validateMiddleware.js   # Zod validation for body, query, and params
        │   ├── rateLimiter.js          # Global, Auth, and AI endpoint rate limiters
        │   ├── sanitizeMiddleware.js   # Recursive Mongo operator ($ / .) stripping
        │   └── errorHandler.js         # Centralized AppError + Mongoose + Zod handler
        ├── models/
        │   ├── User.js
        │   ├── StudentProfile.js
        │   ├── Question.js
        │   ├── QuizAttempt.js
        │   ├── MistakeRecord.js
        │   ├── LearningProgress.js
        │   ├── Recommendation.js
        │   ├── Lesson.js
        │   ├── TutorSession.js
        │   └── AssignedAssessment.js
        ├── validators/
        │   ├── authValidators.js
        │   ├── studentValidators.js
        │   ├── quizValidators.js
        │   ├── mistakeValidators.js
        │   ├── tutorValidators.js
        │   └── teacherValidators.js
        ├── routes/
        │   ├── index.js
        │   ├── healthRoutes.js
        │   ├── authRoutes.js
        │   ├── studentRoutes.js
        │   ├── quizRoutes.js
        │   ├── mistakeRoutes.js
        │   ├── tutorRoutes.js
        │   ├── roadmapRoutes.js
        │   └── teacherRoutes.js
        ├── controllers/
        │   ├── authController.js
        │   ├── studentController.js
        │   ├── quizController.js
        │   ├── mistakeController.js
        │   ├── tutorController.js
        │   ├── roadmapController.js
        │   └── teacherController.js
        ├── services/
        │   ├── authService.js
        │   ├── studentService.js
        │   ├── quizService.js
        │   ├── evaluationService.js
        │   ├── mistakeMemoryService.js
        │   ├── adaptiveLearningService.js
        │   ├── tutorService.js
        │   ├── roadmapService.js
        │   ├── teacherService.js
        │   └── aiProviderService.js
        ├── utils/
        │   ├── logger.js               # Structured JSON logger with PII/secret redaction
        │   ├── appError.js             # Custom operational error hierarchy
        │   ├── tokenUtils.js           # Access/Refresh token signing & SHA-256 token hashing
        │   ├── textSimilarity.js       # Keyword overlap, numeric comparison & concept normalization
        │   └── ownershipScope.js       # Query-level student isolation helper
        ├── seeds/
        │   └── seed.js                 # WBBSE/WBCHSE sample curriculum, teacher, students & realistic mistakes
        └── tests/
            ├── unit/
            │   ├── mistakeMemoryEngine.test.js
            │   └── adaptiveLearningEngine.test.js
            └── integration/
                ├── dataIsolation.test.js
                └── authAndQuizFlow.test.js
```

---

## 3. UI/UX, Accessibility & Bilingual Design System

### Visual Palette (Clean White + Soft Mint + Dark Forest Green)
| Token | Hex | Usage | Contrast vs White (`#FFFFFF`) |
|---|---|---|---|
| `bg-canvas` | `#F8FBF9` | Primary page background | — |
| `bg-surface` | `#FFFFFF` | Cards, quiz container, modals | — |
| `bg-mint-soft` | `#ECFDF5` | Highlight cards, AI tutor bubble, mint strips | — |
| `bg-mint-muted` | `#D1FAE5` | Active nav pills, soft badges | — |
| `accent-primary` | `#14532D` | Primary buttons, active borders, headings | `9.47:1` (AAA) |
| `accent-hover` | `#064E3B` | Hover/pressed primary action states | `10.02:1` (AAA) |
| `accent-secondary` | `#15803D` | Positive trends, mastered status text | `5.12:1` (AA) |
| `text-primary` | `#0F172A` | Body copy & headings | `17.85:1` (AAA) |
| `text-muted` | `#475569` | Captions, metadata, secondary labels | `7.58:1` (AAA) |
| `status-warning-text` | `#92400E` | `improving` / revision alerts (on `#FEF3C7`) | `6.82:1` (AA+) |
| `status-danger-text` | `#991B1B` | `unresolved` / error states (on `#FEE2E2`) | `6.87:1` (AA+) |

### Bilingual Typography & Bengali Script Readability
- **English Font Stack:** `'Plus Jakarta Sans', 'Inter', system-ui, sans-serif`
- **Bengali Font Stack:** `'Hind Siliguri', 'Noto Sans Bengali', sans-serif`
- **Script Rendering Rules:**
  - `<html lang="en|bn">` dynamically updated by `i18n`.
  - When `lang === 'bn'`, root line-height increases (`1.65`) and headings avoid tight negative tracking (`letter-spacing: 0`) so Bengali *matras* and conjunct characters (*যুক্তাক্ষর*) never clip.
- **Responsive Layout (360px Mobile First):**
  - Desktop (`>= 1024px`): Collapsible left sidebar + top utility bar.
  - Tablet / Mobile (`360px–1023px`): Compact header (logo, EN/BN toggle, user menu) + fixed bottom tab bar (Dashboard, Quiz, Mistakes, Tutor, Roadmap) with `min-height: 44px` touch targets.
- **Universal State Discipline:**
  - Every asynchronous data panel renders via a standardized state pattern: `LoadingSkeleton` → `ErrorBanner` (with retry button) → `EmptyState` (with clear primary CTA) → Data View.

---

## 4. Security Architecture

| Layer | Mechanism | Details |
|---|---|---|
| **Password Storage** | `bcrypt` (cost `12`) | Password hashes are `select: false` on `User` and stripped from all DTOs. |
| **Session Tokens** | Dual-token JWT | Access token (`15m`, memory-only on client) + Refresh token (`7d`, `HttpOnly`, `SameSite=Lax`, `Secure` in prod). |
| **Refresh Token Rotation** | SHA-256 hash store | Every `/auth/refresh` rotates the refresh token and invalidates the old hash; token reuse revokes the entire `familyId` chain. |
| **Role-Based Access Control** | `requireRole('student' \| 'teacher')` | Enforced on every protected route; teacher endpoints verify cohort (`classCode` / `assignedClasses`) ownership. |
| **Student Data Isolation** | `ownershipScope.js` | Student queries ignore/reject arbitrary `studentId` inputs and inject `{ studentId: req.user.userId }` at query execution time. |
| **Input & Query Safety** | Zod + `sanitizeMiddleware` | Strips keys starting with `$` or containing `.` from `body`, `query`, and `params`, followed by strict Zod schema validation. |
| **HTTP Hardening** | `helmet`, `cors`, payload cap | Restricts origins to `CLIENT_ORIGIN`, sets security headers, limits JSON bodies to `100kb`. |
| **Abuse Protection** | `express-rate-limit` | Global (`200/15m`), Auth (`20/15m`), and AI Tutor/Generation (`15/min` per user/IP). |

---

## 5. AI Integration & Mandatory Demo Mode Architecture

Gemini is invoked **only on the backend** through `aiProviderService.js` for:
1. Optional dynamic quiz question generation (blended with curated WBBSE/WBCHSE question bank).
2. Short-answer rubric-assisted grading.
3. Mistake root-cause classification & bilingual misconception explanation.
4. Socratic AI Personal Tutor responses with injected mistake context.

### Explicit Demo Mode Contract
- If `GEMINI_API_KEY` is missing/blank **or** `AI_DEMO_MODE=true`:
  - `aiProviderService.isDemoMode()` returns `true`.
  - Every AI endpoint returns deterministic, high-quality **predefined/rule-based educational responses** and sets:
    ```json
    "aiMetadata": {
      "isDemoMode": true,
      "source": "demo_mode",
      "modelUsed": null
    }
    ```
  - If an API key *is* configured (`live` mode), transient Gemini outages or timeouts (`> 8000ms`) seamlessly fall back to `source: "rule_fallback"` without crashing the student's quiz or mistake analysis.
  - The frontend reads `aiStatus` / `aiMetadata` and displays a persistent, high-contrast **Demo Mode** badge whenever `isDemoMode === true`, ensuring mock/predefined output is **never** presented as real AI-generated output.

---

## 6. Privacy & India DPDP Act (2023) Compliance for Minors

Because ShikshaLoop serves school students in **Classes 5–12** (primarily minors under age 18, governed by **Section 9 of India's Digital Personal Data Protection Act, 2023**):
1. **Data Minimization:** Collects only `fullName`, `email`, `classLevel`, `preferredLanguage`, and `subjects`. Avoids collecting phone numbers, physical addresses, birthdates, Aadhaar, photos, or third-party ad analytics.
2. **Parental / Guardian Consent Declaration:** Student registration displays an explicit bilingual consent notice and requires `guardianConsentConfirmed: true` (stored with timestamp and `policyVersion` inside `User.dpdpConsent`).
3. **Purpose Limitation in AI Prompts:** Requests to Google Gemini never transmit `fullName`, `email`, or user IDs—only anonymized academic attributes (`classLevel`, `language`, `question`, `answer`, `mistakeSummary`).
4. **Right to Access & Erasure (`DELETE /api/v1/auth/account`):** Authenticated users can export their learning/mistake summary JSON (`GET /api/v1/auth/my-data`) or permanently delete their account (`DELETE /api/v1/auth/account`), which performs a cascading hard delete across `User`, `StudentProfile`, `QuizAttempt`, `MistakeRecord`, `LearningProgress`, `Recommendation`, and `TutorSession`.
5. **Log Redaction:** `logger.js` strips `password`, `token`, `authorization`, `cookie`, and `email` fields from application logs.
