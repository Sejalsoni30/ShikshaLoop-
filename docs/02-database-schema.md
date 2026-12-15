# 02 — Database Schema, Indexes & Data Isolation

ShikshaLoop uses **MongoDB with Mongoose**. Below are all **8 core domain models** specified for the platform plus **2 supporting operational models** (`TutorSession` and `AssignedAssessment`) needed for persistent Socratic AI Tutor threads and Teacher-assigned assessments.

---

## 1. Entity–Relationship Diagram

```mermaid
erDiagram
    User ||--o| StudentProfile : "1:1 (when role=student)"
    User ||--o{ QuizAttempt : "studentId"
    User ||--o{ MistakeRecord : "studentId"
    User ||--o{ LearningProgress : "studentId"
    User ||--o{ Recommendation : "studentId"
    User ||--o{ TutorSession : "studentId"
    User ||--o{ AssignedAssessment : "teacherId"

    Question ||--o{ QuizAttempt : "embedded in questions[]"
    QuizAttempt ||--o{ MistakeRecord : "quizAttemptId"
    MistakeRecord ||--o{ MistakeRecord : "linkedMistakeIds"
    MistakeRecord }o--o| Question : "questionId"
    MistakeRecord ||--o{ TutorSession : "focusMistakeId / injectedMistakeIds"

    Lesson ||--o{ Recommendation : "lessonId"
    AssignedAssessment ||--o{ QuizAttempt : "assignedAssessmentId"
    AssignedAssessment }o--o{ Question : "questionIds[]"
```

---

## 2. Core Model Specifications

### 2.1 `User`
Stores authentication credentials, role metadata, refresh token hashes, and DPDP consent state.

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | Auto-generated |
| `fullName` | `String` | required, trim, `2..100` chars | Display name |
| `email` | `String` | required, unique, lowercase, trim | Login identifier |
| `passwordHash` | `String` | required, `select: false` | `bcrypt` hash (cost `12`) |
| `role` | `String` | enum `['student', 'teacher']`, required | RBAC role |
| `preferredLanguage` | `String` | enum `['en', 'bn']`, default `'en'` | UI & AI response language |
| `teacherProfile` | `Object` | optional (for `role === 'teacher'`) | `{ schoolName: String, assignedClasses: [Number], subjects: [String], classCode: String }` |
| `dpdpConsent` | `Object` | required for students | `{ isMinorDeclared: Boolean, guardianConsentConfirmed: Boolean, consentTimestamp: Date, policyVersion: String }` |
| `refreshTokens` | `[Object]` | `select: false`, default `[]` | `[{ tokenHash: String, familyId: String, expiresAt: Date, createdAt: Date }]` |
| `isActive` | `Boolean` | default `true` | Account activation flag |
| `createdAt`, `updatedAt` | `Date` | Mongoose `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ email: 1 }` (`unique: true`)
- `{ role: 1, 'teacherProfile.classCode': 1 }`

---

### 2.2 `StudentProfile`
Stores class-level curriculum preferences, cohort link, learning streak, and denormalized dashboard counters.

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | Auto-generated |
| `userId` | `ObjectId` | ref `'User'`, required, unique | Strict 1:1 relation with student `User` |
| `classLevel` | `Number` | required, min `5`, max `12` | West Bengal school class |
| `board` | `String` | enum `['WBBSE', 'WBCHSE', 'OTHER']` | Auto-default: `5–10 → WBBSE`, `11–12 → WBCHSE` |
| `preferredLanguage` | `String` | enum `['en', 'bn']`, default `'en'` | Synced with `User.preferredLanguage` |
| `subjects` | `[String]` | required, min `1` subject | Selected subjects for student's class |
| `classCode` | `String` | trim, default `'WB-DEFAULT'` | Cohort identifier linking to Teacher dashboard |
| `learningStreak` | `Object` | default `{ current: 0, longest: 0, lastActiveDate: null }` | `lastActiveDate` stored as `YYYY-MM-DD` (Asia/Kolkata) |
| `stats` | `Object` | default zeros | `{ totalAttempted, totalCorrect, overallAccuracy, activeMistakesCount, masteredConceptsCount }` |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ userId: 1 }` (`unique: true`)
- `{ classCode: 1, classLevel: 1 }` (teacher cohort lookups)

---

### 2.3 `Question`
Curated WBBSE/WBCHSE question bank plus persisted AI-generated or teacher-created questions.

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | Auto-generated |
| `subject` | `String` | required, trim | e.g., `'Mathematics'`, `'Physical Science'` |
| `topic` | `String` | required, trim | Canonical topic key/name |
| `conceptTag` | `String` | required, lowercase, trim | Canonical concept key (e.g. `'linear-eq-transposition'`) |
| `classLevel` | `Number` | required, `5..12` | Grade level |
| `difficulty` | `String` | enum `['easy', 'medium', 'hard']`, required | Difficulty tier |
| `type` | `String` | enum `['mcq', 'short_answer']`, required | Assessment format |
| `prompt` | `Object` | `{ en: String, bn: String }`, required | Bilingual question prompt |
| `options` | `[Object]` | `[{ id: String, text: { en: String, bn: String } }]` | Required for `mcq` (`A`, `B`, `C`, `D`) |
| `correctAnswer` | `Object` | `{ en: String, bn: String }`, required | Option `id` for MCQ or canonical short answer |
| `rubric` | `Object` | `{ keywords: [String], keyConcepts: [String], numericTolerance: Number }` | Deterministic short-answer fallback rubric |
| `explanation` | `Object` | `{ en: String, bn: String }`, required | Step-by-step solution |
| `commonMisconceptions` | `[Object]` | default `[]` | `[{ wrongAnswerPattern: String, category: String, explanation: { en: String, bn: String } }]` |
| `source` | `String` | enum `['curated', 'ai_generated', 'teacher_created']`, default `'curated'` | Provenance |
| `createdBy` | `ObjectId` | ref `'User'`, default `null` | Teacher/system reference |
| `isActive` | `Boolean` | default `true` | Soft archival |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ classLevel: 1, subject: 1, topic: 1, difficulty: 1, isActive: 1 }`
- `{ conceptTag: 1, difficulty: 1 }`

---

### 2.4 `QuizAttempt`
Records every quiz session, individual question evaluations, and links to generated `MistakeRecord` documents.

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | Auto-generated |
| `studentId` | `ObjectId` | ref `'User'`, required | **Isolation anchor** |
| `assignedAssessmentId` | `ObjectId` | ref `'AssignedAssessment'`, default `null` | Present if teacher-assigned |
| `subject` | `String` | required | Subject attempted |
| `topic` | `String` | required | Primary topic (`'Mixed Revision'` allowed for adaptive sets) |
| `classLevel` | `Number` | required, `5..12` | Class at time of attempt |
| `mode` | `String` | enum `['standard', 'adaptive_practice', 'revision', 'teacher_assigned']` | Quiz origin |
| `requestedDifficulty` | `String` | enum `['easy', 'medium', 'hard', 'adaptive']` | Initial difficulty target |
| `questions` | `[Object]` | required | Array of embedded question attempt items (see below) |
| `summary` | `Object` | `{ totalQuestions, correctCount, scorePercent, earnedPoints, maxPoints }` | Computed on submission |
| `status` | `String` | enum `['in_progress', 'completed']`, default `'in_progress'` | Lifecycle state |
| `startedAt` | `Date` | default `Date.now` | Quiz start timestamp |
| `completedAt` | `Date` | default `null` | Submission timestamp |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Embedded `questions[]` item shape:**
`{ questionId (ref Question), topic, conceptTag, difficulty, type, promptSnapshot, optionsSnapshot, studentAnswer, correctAnswer, isCorrect, score (0..1), evaluationSource ('exact_match' | 'ai' | 'rubric_fallback' | 'demo_mode'), evaluationFeedback, mistakeRecordId (ref MistakeRecord | null), timeSpentSec }`

**Indexes:**
- `{ studentId: 1, completedAt: -1 }`
- `{ studentId: 1, subject: 1, topic: 1, completedAt: -1 }`
- `{ assignedAssessmentId: 1, studentId: 1 }`

---

### 2.5 `MistakeRecord` *(Core Mistake Memory Engine Model)*
Persists every incorrect answer across sessions with AI/rule-based classification, confidence, concept linking, and improvement status.

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | Auto-generated |
| `studentId` | `ObjectId` | ref `'User'`, required | **Isolation anchor** |
| `quizAttemptId` | `ObjectId` | ref `'QuizAttempt'`, required | Source quiz attempt |
| `questionId` | `ObjectId` | ref `'Question'`, default `null` | Source question reference |
| `subject` | `String` | required | Subject name |
| `topic` | `String` | required | Topic name |
| `conceptTag` | `String` | required, lowercase, trim | Canonical concept identifier for linking |
| `conceptLabel` | `Object` | `{ en: String, bn: String }` | Human-readable concept title |
| `questionText` | `String` | required | Question prompt snapshot |
| `submittedAnswer` | `String` | required | Student's incorrect response |
| `correctAnswer` | `String` | required | Expected correct response |
| `mistakeCategory` | `String` | enum `['conceptual_misunderstanding', 'calculation_error', 'formula_confusion', 'misread_question', 'repeated_mistake']`, required | Final assigned category |
| `primaryRootCategory` | `String` | enum `['conceptual_misunderstanding', 'calculation_error', 'formula_confusion', 'misread_question']`, required | Root error preserved even when `mistakeCategory === 'repeated_mistake'` |
| `classificationSource` | `String` | enum `['ai', 'rule_fallback', 'demo_mode']`, required | Transparency flag |
| `classificationConfidence` | `Number` | required, min `0`, max `1` | Stored confidence value |
| `misconceptionExplanation` | `Object` | `{ en: String, bn: String }`, required | Why the answer was wrong |
| `previousMistakesOnConcept` | `Number` | required, min `0`, default `0` | Count of prior mistakes on same `studentId + subject + conceptTag` |
| `linkedMistakeIds` | `[ObjectId]` | ref `'MistakeRecord'`, default `[]` | Prior mistakes on same concept (most recent up to 10) |
| `improvementStatus` | `String` | enum `['unresolved', 'improving', 'mastered']`, default `'unresolved'` | Dynamic mastery lifecycle |
| `statusUpdatedAt` | `Date` | default `Date.now` | Last status transition time |
| `resolvedAt` | `Date` | default `null` | Timestamp when transitioned to `mastered` |
| `occurredAt` | `Date` | required, default `Date.now` | Mistake timestamp |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ studentId: 1, occurredAt: -1 }`
- `{ studentId: 1, subject: 1, topic: 1, improvementStatus: 1 }`
- `{ studentId: 1, subject: 1, conceptTag: 1, occurredAt: -1 }`
- `{ studentId: 1, mistakeCategory: 1, occurredAt: -1 }`
- `{ subject: 1, topic: 1, mistakeCategory: 1 }` (teacher misconception analytics aggregation)

---

### 2.6 `LearningProgress`
Tracks per-student, per-topic, and per-concept performance history, recency-weighted mastery, dynamic difficulty, and spaced-repetition days.

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | Auto-generated |
| `studentId` | `ObjectId` | ref `'User'`, required | **Isolation anchor** |
| `subject` | `String` | required | Subject name |
| `topic` | `String` | required | Topic name |
| `classLevel` | `Number` | required, `5..12` | Grade level |
| `status` | `String` | enum `['not_started', 'needs_revision', 'in_progress', 'mastered']`, default `'not_started'` | Roadmap bucket |
| `weightedMasteryScore` | `Number` | `0..100`, default `0` | Exponential recency-weighted accuracy % |
| `rawAccuracy` | `Number` | `0..100`, default `0` | Unweighted historical accuracy % |
| `totalAttempts` | `Number` | default `0` | Total questions attempted in topic |
| `correctAttempts` | `Number` | default `0` | Total correct answers in topic |
| `currentDifficulty` | `String` | enum `['easy', 'medium', 'hard']`, default `'easy'` | Adaptive difficulty level |
| `consecutiveCorrect` | `Number` | default `0` | Current correct streak in topic |
| `consecutiveIncorrect` | `Number` | default `0` | Current error streak in topic |
| `unresolvedMistakeCount` | `Number` | default `0` | Active unresolved/improving mistakes in topic |
| `distinctPracticeDays` | `[String]` | default `[]` | Unique `YYYY-MM-DD` (IST) days practiced |
| `recentAttemptHistory` | `[Object]` | bounded to last `20` entries | `[{ isCorrect, score, difficulty, conceptTag, attemptedAt, dayKey }]` |
| `conceptStats` | `[Object]` | default `[]` | `[{ conceptTag, totalAttempts, correctAttempts, consecutiveCorrect, weightedAccuracy, distinctSuccessDays: [String], activeMistakeCount, status: 'unresolved'|'improving'|'mastered', lastAttemptAt }]` |
| `lastAttemptAt` | `Date` | default `null` | Latest activity timestamp |
| `masteredAt` | `Date` | default `null` | Timestamp when topic achieved `mastered` |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ studentId: 1, subject: 1, topic: 1 }` (`unique: true`)
- `{ studentId: 1, status: 1, weightedMasteryScore: 1 }`

---

### 2.7 `Recommendation`
Stores adaptive next-step recommendations (revision triggers, difficulty upgrades, daily practice items) with transparent rationale.

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | Auto-generated |
| `studentId` | `ObjectId` | ref `'User'`, required | **Isolation anchor** |
| `type` | `String` | enum `['revise_concept', 'practice_weak_topic', 'advance_difficulty', 'daily_practice', 'review_lesson']` | Action category |
| `priority` | `String` | enum `['high', 'medium', 'low']`, required | Priority tier |
| `priorityScore` | `Number` | `0..100`, required | Deterministic sort weight |
| `subject` | `String` | required | Target subject |
| `topic` | `String` | required | Target topic |
| `conceptTag` | `String` | default `null` | Specific misconception concept if applicable |
| `lessonId` | `ObjectId` | ref `'Lesson'`, default `null` | Recommended revision lesson |
| `suggestedDifficulty` | `String` | enum `['easy', 'medium', 'hard']`, default `'easy'` | Recommended practice difficulty |
| `triggerSignal` | `String` | enum `['accuracy_drop', 'recurring_mistake', 'spaced_repetition_decay', 'mastery_progression', 'daily_goal']` | Explainability tag |
| `reason` | `Object` | `{ en: String, bn: String }`, required | Student-facing rationale |
| `status` | `String` | enum `['active', 'completed', 'dismissed', 'expired']`, default `'active'` | Lifecycle state |
| `generatedAt` | `Date` | default `Date.now` | Generation time |
| `expiresAt` | `Date` | default `null` | Optional staleness horizon |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ studentId: 1, status: 1, priorityScore: -1 }`
- `{ studentId: 1, subject: 1, topic: 1, status: 1 }`

---

### 2.8 `Lesson`
Curriculum-aligned bilingual micro-lessons linked to roadmap topics and revision recommendations.

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | PK | Auto-generated |
| `subject` | `String` | required | Subject name |
| `topic` | `String` | required | Topic name |
| `conceptTag` | `String` | required, lowercase, trim | Matches `Question` & `MistakeRecord` |
| `classLevel` | `Number` | required, `5..12` | Class level |
| `title` | `Object` | `{ en: String, bn: String }`, required | Lesson title |
| `summary` | `Object` | `{ en: String, bn: String }`, required | Concise takeaway |
| `contentBlocks` | `[Object]` | `[{ heading: { en, bn }, body: { en, bn }, example: { en, bn }, commonPitfall: { en, bn } }]` | Structured pedagogy |
| `keyFormulas` | `[Object]` | `[{ label: String, expression: String, note: { en, bn } }]` | Quick formula reference |
| `estimatedMinutes` | `Number` | default `8` | Reading duration |
| `difficulty` | `String` | enum `['easy', 'medium', 'hard']`, default `'easy'` | Target level |
| `prerequisites` | `[String]` | default `[]` | Prerequisite `conceptTag`s |
| `orderIndex` | `Number` | default `1` | Roadmap ordering |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ classLevel: 1, subject: 1, topic: 1, orderIndex: 1 }`
- `{ conceptTag: 1 }`

---

## 3. Supporting Operational Models

### 3.1 `TutorSession`
Persists multi-turn Socratic AI Tutor conversations and logs which `MistakeRecord` entries were injected into the prompt context.
- Fields: `studentId` (`ObjectId -> User`, indexed), `subject`, `topic`, `focusMistakeId` (`ObjectId -> MistakeRecord | null`), `injectedMistakeIds` (`[ObjectId -> MistakeRecord]`), `language` (`'en' | 'bn'`), `messages` (`[{ role: 'student' | 'tutor', content, mode, source, createdAt }]`), `lastInteractionAt`.
- Index: `{ studentId: 1, lastInteractionAt: -1 }`.

### 3.2 `AssignedAssessment`
Supports teachers creating and assigning targeted assessments to a class cohort (`classCode` + `classLevel`) or specific students within their cohort.
- Fields: `teacherId` (`ObjectId -> User`, indexed), `title`, `classCode`, `classLevel`, `subject`, `topic`, `difficulty`, `questionIds` (`[ObjectId -> Question]`), `dueDate`, `targetStudentIds` (`[ObjectId -> User]`), `status` (`'active' | 'archived'`).
- Indexes: `{ teacherId: 1, createdAt: -1 }`, `{ classCode: 1, classLevel: 1, status: 1 }`.

---

## 4. Query-Level Student Data Isolation Pattern

To guarantee **a student can never read, modify, or infer another student's data**:

1. **Identity Binding:** `authMiddleware` decodes the verified JWT and sets `req.user = { userId, role }`.
2. **Parameter Ignorance & Rejection:** Student endpoints (`/api/v1/student/*`, `/api/v1/quizzes/*`, `/api/v1/mistakes/*`, `/api/v1/tutor/*`, `/api/v1/roadmap/*`) **never** read `studentId` from URL params, query strings, or request bodies. If a client sends `?studentId=<otherId>` or `{ studentId: "<otherId>" }` where `<otherId> !== req.user.userId`, `enforceStudentOwnership` immediately rejects with **`403 Forbidden`**.
3. **Mandatory Scope Helper (`utils/ownershipScope.js`):**
   ```js
   export function scopeByStudent(authenticatedUserId, filter = {}) {
     if (!authenticatedUserId) {
       throw new ForbiddenError('Authenticated student context required');
     }
     return {
       ...filter,
       studentId: authenticatedUserId
     };
   }
   ```
   Every `find`, `findOne`, `findOneAndUpdate`, `countDocuments`, and `aggregate` `$match` on student-owned collections (`QuizAttempt`, `MistakeRecord`, `LearningProgress`, `Recommendation`, `TutorSession`) **must** pass through `scopeByStudent(req.user.userId, ...)` (and `StudentProfile` through `{ userId: req.user.userId }`).
4. **Teacher Cohort Scoping:** Teacher routes require `requireRole('teacher')` and restrict analytics and student lookups to students whose `StudentProfile.classCode` matches the teacher's `teacherProfile.classCode` (and `classLevel` within `teacherProfile.assignedClasses`), returning `403` if a teacher requests a student outside their assigned cohort.
