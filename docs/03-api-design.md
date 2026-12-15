# 03 — REST API Design & RBAC Matrix

**Base URL:** `/api/v1`  
**Content-Type:** `application/json`  
**Auth Header:** `Authorization: Bearer <accessToken>` (refresh token sent automatically via `HttpOnly` cookie `sl_refresh`)

---

## 1. Standard Response & Error Envelope

### Success Response
```json
{
  "success": true,
  "data": {},
  "meta": {},
  "aiMetadata": {
    "isDemoMode": false,
    "source": "gemini",
    "modelUsed": "gemini-2.5-flash"
  }
}
```
*(The `aiMetadata` block is included on AI-assisted endpoints so the client always knows whether responses came from live Gemini, `rule_fallback`, or `demo_mode`.)*

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message",
    "details": []
  }
}
```

| HTTP Status | Error Code | Trigger |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Zod schema validation failure or malformed ObjectId |
| `401` | `UNAUTHORIZED` | Missing, expired, or invalid JWT access/refresh token |
| `403` | `FORBIDDEN` | Role mismatch or attempt to access another student's data |
| `404` | `NOT_FOUND` | Resource not found within the user's authorized scope |
| `409` | `CONFLICT` | Duplicate email registration |
| `429` | `RATE_LIMITED` | Rate limiter triggered (Auth or AI Tutor limits) |
| `500` | `INTERNAL_ERROR` | Unhandled server error (stack trace hidden in production) |

---

## 2. Role-Based Access Control (RBAC) Matrix

| Route Group | Public | `student` | `teacher` | Scoping Rule |
|---|---|---|---|---|
| `/health` | Allow | Allow | Allow | Exposes DB status + `aiStatus.mode` (`live` \| `demo`) |
| `/auth/register`, `/login`, `/refresh`, `/logout` | Allow | Allow | Allow | Auth limiter (`20/15m`) |
| `/auth/me`, `/auth/my-data`, `/auth/account` | Deny | Own only | Own only | `req.user.userId` only |
| `/student/*` | Deny | Own only | Deny (`403`) | `scopeByStudent(req.user.userId)` |
| `/quizzes/*` | Deny | Own only | Deny (`403`) | `scopeByStudent(req.user.userId)` |
| `/mistakes/*` | Deny | Own only | Deny (`403`) | `scopeByStudent(req.user.userId)` |
| `/tutor/*` | Deny | Own only | Deny (`403`) | `scopeByStudent(req.user.userId)` + AI limiter (`15/min`) |
| `/roadmap/*` | Deny | Own only | Deny (`403`) | `scopeByStudent(req.user.userId)` |
| `/teacher/*` | Deny | Deny (`403`) | Cohort only | Scoped to teacher's `classCode` & `assignedClasses` |

---

## 3. Endpoint Reference

### 3.1 Health & System Status
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Returns service uptime, MongoDB connection state, and `aiStatus: { mode: 'live' | 'demo', provider: 'gemini' }`. |

### 3.2 Authentication & DPDP Privacy (`/auth`)
| Method | Endpoint | Auth | Request Payload / Notes |
|---|---|---|---|
| `POST` | `/auth/register` | Public | `{ fullName, email, password, role, preferredLanguage, dpdpConsent: { guardianConsentConfirmed }, studentMeta?: { classLevel, subjects, classCode }, teacherMeta?: { schoolName, assignedClasses, subjects, classCode } }`. Validates guardian consent for students. Issues access token + `HttpOnly` refresh cookie. |
| `POST` | `/auth/login` | Public | `{ email, password }`. Verifies bcrypt hash, rotates refresh token family, returns access token + user + profile. |
| `POST` | `/auth/refresh` | Cookie | Validates `sl_refresh` cookie against hashed token in DB, rotates refresh token, detects reuse, returns fresh access token. |
| `POST` | `/auth/logout` | Cookie / Bearer | Revokes current refresh token hash and clears `sl_refresh` cookie. |
| `GET` | `/auth/me` | Bearer | Returns authenticated `User` and `StudentProfile` (without secrets) + `aiStatus`. |
| `GET` | `/auth/my-data` | Bearer | DPDP Data Portability: exports authenticated user's stored profile, quiz summaries, mistakes, and progress. |
| `DELETE` | `/auth/account` | Bearer | DPDP Right to Erasure: requires `{ confirmPassword }` and permanently cascade-deletes user and all student records. |

### 3.3 Student Profile & Dashboard (`/student`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/student/curriculum` | `student` | Returns WBBSE/WBCHSE subjects & topics mapped to student's `classLevel` in EN & BN. |
| `PATCH` | `/student/profile` | `student` | Updates `{ classLevel, preferredLanguage, subjects, classCode }`; syncs `User.preferredLanguage`. |
| `GET` | `/student/dashboard` | `student` | Aggregates `totalAttempted`, `overallAccuracy`, `learningStreak`, `strongSubjects`, `weakSubjects`, `recentMistakes` (top 5), `recommendedNextLesson`, `weeklyProgress` (7-day series for Recharts), and active `assignedAssessments`. |

### 3.4 Smart Assessment System (`/quizzes`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/quizzes/generate` | `student` | Body: `{ subject, topic, difficulty ('easy'|'medium'|'hard'|'adaptive'), questionCount (3..15), includeAiQuestions (boolean), mode? }`. Pulls curated questions (and optionally generates Gemini / Demo questions), creates `QuizAttempt` (`in_progress`), returns sanitized questions **without** `correctAnswer`. |
| `GET` | `/quizzes/history` | `student` | Paginated list of student's past `QuizAttempt` summaries. |
| `GET` | `/quizzes/:attemptId` | `student` | Fetches single attempt scoped to `studentId`; masks answers if still `in_progress`. |
| `POST` | `/quizzes/:attemptId/submit` | `student` | Body: `{ answers: [{ questionId, studentAnswer, timeSpentSec? }] }`. Evaluates MCQs (exact match) and short answers (Gemini + deterministic rubric fallback). Persists `QuizAttempt` (`completed`), invokes **Mistake Memory Engine** for every wrong answer, and runs **Adaptive Learning Engine** to update `LearningProgress`, streak, and `Recommendation`s. |

### 3.5 Mistake Memory Engine (`/mistakes`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/mistakes` | `student` | Query filters: `subject`, `topic`, `category`, `status` (`unresolved|improving|mastered`), `search`, `page`, `limit`. Returns paginated `MistakeRecord` items with `previousMistakesOnConcept` and `linkedMistakeIds` count. |
| `GET` | `/mistakes/analytics` | `student` | Returns category distribution (`conceptual_misunderstanding`, `calculation_error`, `formula_confusion`, `misread_question`, `repeated_mistake`), improvement status counts, top recurring concepts, and 14-day/30-day mistake trend time-series for Recharts. |
| `GET` | `/mistakes/:mistakeId` | `student` | Full mistake detail including linked historical mistake chain (`linkedMistakeIds`) on the same concept. |

### 3.6 AI Personal Tutor (`/tutor`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/tutor/sessions` | `student` | Lists student's recent `TutorSession` summaries. |
| `GET` | `/tutor/sessions/:sessionId` | `student` | Returns full conversation history + injected mistake summaries for a session. |
| `POST` | `/tutor/message` | `student` | Rate-limited (`15/min`). Body: `{ sessionId?, message, subject?, topic?, focusMistakeId?, intent?: 'ask'|'explain_wrong'|'step_by_step'|'simpler_example'|'practice_question' }`. Injects student's relevant `MistakeRecord` history into system prompt, enforces Socratic hint-first guardrails, responds in student's `preferredLanguage` (`en` or `bn`), and falls back cleanly to **Demo Mode** if no API key. |

### 3.7 Adaptive Learning & Personalized Roadmap (`/roadmap`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/roadmap` | `student` | Returns topics grouped into `needsRevision`, `inProgress`, `mastered`, and `notStarted`; `dailyPractice` recommendations; active `Recommendation` cards; and recent learning activity timeline. |
| `POST` | `/roadmap/practice` | `student` | Generates a personalized adaptive practice `QuizAttempt` (50% recurring misconceptions, 30% current-level transfer, 20% spaced repetition) for a chosen `subject` or auto-selected highest-priority topic. |
| `GET` | `/roadmap/lessons/:lessonId` | `student` | Fetches full bilingual `Lesson` content (key formulas, pitfalls, examples) for student's class. |
| `PATCH` | `/roadmap/recommendations/:recId` | `student` | Marks recommendation as `completed` or `dismissed` (student-scoped). |

### 3.8 Teacher Dashboard & Assessments (`/teacher`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/teacher/overview` | `teacher` | Cohort KPIs: student count, average cohort accuracy, active mistakes, 14-day cohort improvement series, weak subjects/topics heatmap, and top common classroom mistakes grouped by `(subject, topic, conceptTag, mistakeCategory)`. |
| `GET` | `/teacher/students` | `teacher` | Lists students in teacher's `classCode` / `assignedClasses` with accuracy, streak, unresolved mistakes, and mastery counts (excludes sensitive auth data). |
| `GET` | `/teacher/students/:studentId/progress` | `teacher` | Detailed topic mastery & recent misconception summary for a student **only if** that student belongs to the teacher's cohort (`403` otherwise). |
| `GET` | `/teacher/questions` | `teacher` | Browse curated/teacher questions by class, subject, topic, and difficulty when composing an assessment. |
| `POST` | `/teacher/assessments` | `teacher` | Body: `{ title, classLevel, subject, topic, difficulty, questionIds, dueDate, targetStudentIds? }`. Assigns assessment to cohort or specific cohort students. |
| `GET` | `/teacher/assessments` | `teacher` | Lists assessments created by the authenticated teacher with completion rates. |
