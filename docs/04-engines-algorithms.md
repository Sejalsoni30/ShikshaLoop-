# 04 — Mistake Memory & Adaptive Learning Engine Algorithms

All algorithm parameters are centralized in `server/src/config/adaptiveConfig.js` and documented below so every threshold can be tuned via environment variables and verified with deterministic unit tests.

---

## 1. Configurable Thresholds (`adaptiveConfig.js`)

| Parameter | Default | Env Override | Purpose |
|---|---|---|---|
| `recencyDecayFactor` ($\lambda$) | `0.80` | `ADAPTIVE_RECENCY_DECAY` | Exponential weight decay per older attempt |
| `topicSlidingWindowN` | `20` | — | Max historical topic attempts retained in rolling buffer |
| `masteryWindowN` | `5` | `ADAPTIVE_MASTERY_WINDOW_N` | Recent attempt count checked for mastery accuracy |
| `masteryAccuracyThreshold` | `0.85` | `ADAPTIVE_MASTERY_ACCURACY` | Minimum accuracy (`85%`) required for `mastered` |
| `minDistinctDaysForMastery` | `2` | `ADAPTIVE_MIN_DISTINCT_DAYS` | Minimum distinct IST calendar days to prevent cramming |
| `minTopicAttemptsForMastery` | `5` | — | Minimum total topic attempts before topic `mastered` |
| `minConceptAttemptsForMastery` | `4` | — | Minimum concept attempts before mistake transitions to `mastered` |
| `shortAnswerPassScore` | `0.60` | — | Score (`0..1`) below which a short answer counts as a mistake |
| `accuracyDropDelta` | `-0.15` | — | Drop (`<= -15%`) between recent 3 and prior 5 attempts triggers revision |
| `promoteStreak` | `3` | `ADAPTIVE_PROMOTE_STREAK` | Consecutive correct answers to raise difficulty (`easy→medium→hard`) |
| `demoteStreak` | `2` | `ADAPTIVE_DEMOTE_STREAK` | Consecutive incorrect answers to lower difficulty (`hard→medium→easy`) |
| `repeatedIfUnresolvedCount` | `1` | `MISTAKE_REPEATED_MIN_UNRESOLVED` | Prior unresolved mistakes on same `conceptTag` to flag `repeated_mistake` |
| `repeatedTotalWindowDays` | `30` | `MISTAKE_REPEATED_TOTAL_WINDOW_DAYS` | Rolling window for total prior mistakes on same `conceptTag` |
| `repeatedTotalCount` | `2` | `MISTAKE_REPEATED_TOTAL_COUNT` | Prior mistakes in window that flag `repeated_mistake` regardless of status |
| `spacedRepetitionDays` | `14` | — | Days after mastery before scheduling a retention check |

---

## 2. Mistake Memory Engine

Triggered automatically during `POST /api/v1/quizzes/:attemptId/submit` for every question where `isCorrect === false` (or short-answer `score < shortAnswerPassScore`).

### Step A — Concept Normalization & Prior Mistake Linking
1. Resolve canonical `conceptTag` from `Question.conceptTag` (normalized lowercase slug).
2. Query `MistakeRecord` strictly scoped to `{ studentId, subject, conceptTag }` ordered by `occurredAt DESC`.
3. Compute:
   - `previousMistakesOnConcept = priorMistakes.length`
   - `unresolvedPriorCount = priorMistakes.filter(m => m.improvementStatus === 'unresolved').length`
   - `recentPriorCount = priorMistakes.filter(m => daysBetween(m.occurredAt, now) <= repeatedTotalWindowDays).length`
   - `linkedMistakeIds = priorMistakes.slice(0, 10).map(m => m._id)`

### Step B — Two-Tier Classification (`AI + Rule Fallback + Confidence`)
1. **Tier 1 (Gemini Structured Output — Live Mode Only):**
   - Sends anonymized question metadata, options, correct answer, student answer, and class level to Gemini (`gemini-2.5-flash` with `responseMimeType: application/json`, timeout `8000ms`).
   - Zod validates `{ rootCategory, confidence, explanationEn, explanationBn }`, where `rootCategory` ∈ `{conceptual_misunderstanding, calculation_error, formula_confusion, misread_question}` and `confidence` ∈ `[0, 1]`.
   - If Gemini fails, times out, or returns `confidence < 0.35`, fall back to Tier 2.
2. **Tier 2 (Deterministic Rule-Based Fallback / Demo Mode):**
   - **Rule 0 — Known Distractor Match (`confidence = 0.85`):** Check `Question.commonMisconceptions` for an exact or normalized match on `submittedAnswer`.
   - **Rule 1 — Misread Question (`confidence = 0.78`):**
     - Prompt contains negation/exclusion cues (`not`, `except`, `incorrect`, `false`, `সত্য নয়`, `ব্যতীত`, `ভুল`) and student chose a positive-statement distractor, OR
     - Numeric magnitude matches `correctAnswer` while unit/sign/requested metric mismatches (e.g., answered perimeter value instead of area pattern).
   - **Rule 2 — Calculation Error (`confidence = 0.76`):**
     - Both `submittedAnswer` and `correctAnswer` parse numerically (`n_sub`, `n_cor`):
       - Sign inversion: `n_sub === -n_cor`
       - Base-10 slip: `abs(n_sub / n_cor) ∈ {10, 0.1, 100, 0.01}`
       - Digit transposition (same sorted digits for 2+ digit integers)
       - Arithmetic proximity: `abs(n_sub - n_cor) / max(abs(n_cor), 1) <= 0.25`
   - **Rule 3 — Formula Confusion (`confidence = 0.72`):**
     - Student response matches algebraic/formula-inversion tokens (e.g. missing `2ab`, inverted fraction, wrong exponent, `2πr` vs `πr²` pattern).
   - **Rule 4 — Conceptual Misunderstanding (`confidence = 0.62`):**
     - Short-answer keyword overlap with `rubric.keyConcepts` is `< 0.35`, or default fallback for unrecognized MCQ distractor.

### Step C — Repeated Mistake Escalation (Preserving Root Cause)
```text
primaryRootCategory = tierResult.rootCategory
isRepeated = (unresolvedPriorCount >= repeatedIfUnresolvedCount)
          OR (recentPriorCount >= repeatedTotalCount)

mistakeCategory = isRepeated ? 'repeated_mistake' : primaryRootCategory
```
If `isRepeated === true` and `tierResult` did not already highlight recurrence, prepend a bilingual recurrence notice referencing `previousMistakesOnConcept` to `misconceptionExplanation`.

### Step D — Improvement Status Lifecycle (`unresolved → improving → mastered`)
Whenever a student submits an answer (correct OR incorrect) on `conceptTag`, update `LearningProgress.conceptStats` and synchronize prior `MistakeRecord` documents for `(studentId, subject, conceptTag)`:

```text
State Machine per (studentId, subject, conceptTag):
  - On NEW mistake:
      new MistakeRecord.improvementStatus = 'unresolved'
      any prior 'improving' mistakes stay 'improving' (or remain active)
      conceptStat.consecutiveCorrect = 0

  - On CORRECT answer:
      conceptStat.consecutiveCorrect += 1
      record current IST dayKey in conceptStat.distinctSuccessDays

      lastM = last M (M = 4) concept attempts
      recentAccuracy = correct(lastM) / len(lastM)

      IF (conceptStat.totalAttempts >= minConceptAttemptsForMastery
          AND recentAccuracy >= masteryAccuracyThreshold   // 0.85
          AND conceptStat.consecutiveCorrect >= 2
          AND len(conceptStat.distinctSuccessDays) >= minDistinctDaysForMastery): // >= 2 days
          → Transition all 'unresolved' | 'improving' MistakeRecords on this conceptTag to 'mastered'
            with resolvedAt = now
      ELSE IF (conceptStat.consecutiveCorrect >= 1):
          → Transition 'unresolved' MistakeRecords on this conceptTag to 'improving'
```

---

## 3. Adaptive Learning Engine

Executed synchronously after quiz submission (`adaptiveLearningService.updateAfterAttempt`) and on-demand for roadmap & personalized practice generation.

### 3.1 Recency-Weighted Topic Mastery
Given topic attempts $a_0, a_1, \dots, a_{k-1}$ ordered chronologically (latest $W = 20$ attempts), where $s_i \in [0, 1]$ is the question score:

$$w_i = \lambda^{(k - 1 - i)}, \quad \lambda = 0.80$$

$$\text{weightedMasteryScore} = 100 \times \frac{\sum_{i=0}^{k-1} w_i \cdot s_i}{\sum_{i=0}^{k-1} w_i}$$

### 3.2 Accuracy Drop Detection
If $k \ge 5$:
- $\bar{s}_{\text{recent}} = \text{mean}(s_{k-3 \dots k-1})$ (last 3 attempts)
- $\bar{s}_{\text{baseline}} = \text{mean}(s_{\max(0, k-8) \dots k-4})$ (up to 5 preceding attempts)
- $\Delta = \bar{s}_{\text{recent}} - \bar{s}_{\text{baseline}}$
- **Drop Triggered** when $\Delta \le \text{accuracyDropDelta}$ (`-0.15`, i.e., a $\ge 15\%$ drop).

### 3.3 Dynamic Difficulty Adjustment (`easy ↔ medium ↔ hard`)
```text
Levels = ['easy', 'medium', 'hard']
idx = Levels.indexOf(progress.currentDifficulty)

recent3Acc = mean(last 3 attempts on topic)

IF (progress.consecutiveCorrect >= promoteStreak OR (len >= 3 AND recent3Acc >= 0.85)):
    nextDifficulty = Levels[min(idx + 1, 2)]
    // Reset consecutiveCorrect after promotion to require stability at new tier
ELSE IF (progress.consecutiveIncorrect >= demoteStreak OR (len >= 3 AND recent3Acc < 0.45)):
    nextDifficulty = Levels[max(idx - 1, 0)]
ELSE:
    nextDifficulty = progress.currentDifficulty
```

### 3.4 Topic Roadmap Status Classification (`LearningProgress.status`)
Evaluated deterministically in this precedence order:
1. **`not_started`:** `totalAttempts === 0`
2. **`needs_revision`:**
   - `(totalAttempts >= 2 AND weightedMasteryScore < 55)` OR
   - `unresolvedMistakeCount >= 2` OR
   - `accuracyDropTriggered === true`
3. **`mastered`:**
   - `totalAttempts >= minTopicAttemptsForMastery` (`5`) AND
   - `accuracy(last masteryWindowN attempts) >= masteryAccuracyThreshold` (`0.85`) AND
   - `weightedMasteryScore >= 80` AND
   - `distinctPracticeDays.length >= minDistinctDaysForMastery` (`2` distinct IST days) AND
   - `unresolvedMistakeCount === 0`
4. **`in_progress`:** All other started topics.

### 3.5 Recommendation Priority Scoring (`0..100`)
For each topic and active misconception concept, compute:

$$\text{priorityScore} = \min\Big(100,\; \text{round}\big((1 - \tfrac{\text{weightedMasteryScore}}{100}) \times 50 + \min(\text{unresolvedMistakes} \times 15, 30) + \mathbb{I}[\text{drop}] \times 20 + \mathbb{I}[\text{stale} \ge 7\text{d}] \times 10\big)\Big)$$

- `priority`: `'high'` if `priorityScore >= 65`, `'medium'` if `35..64`, `'low'` if `< 35`.
- Generates up to top `5` active `Recommendation` documents per student, linking matching `Lesson` records whenever available.

### 3.6 Personalized Practice Session Builder (`POST /api/v1/roadmap/practice`)
Given target `questionCount = Q` (default `6` or `10`):
1. **50% Remediation Slot (`round(0.5 * Q)`):** Questions matching top unresolved/repeated `conceptTag`s for the target subject/topic at `max('easy', currentDifficulty - 1 step)` to repair root misconceptions.
2. **30% Zone-of-Proximal-Development Slot (`round(0.3 * Q)`):** Questions in the target topic at `currentDifficulty` (preferring unseen questions in last 7 days).
3. **20% Spaced-Repetition Retention Slot (remaining):** Questions from `improving` concepts or `mastered` topics older than `spacedRepetitionDays` (or fallback to current topic transfer questions if no mastered topics exist yet).

---

## 4. West Bengal Curriculum Taxonomy (Classes 5–12)

Canonical subjects and starter topics in `server/src/constants/curriculum.js` will reflect WBBSE (Classes 5–10) and WBCHSE (Classes 11–12) curricula in both English and Bengali:
- **Classes 5–8 (WBBSE):** Mathematics (*গণিত*), Science / Environment (*পরিবেশ ও বিজ্ঞান*), English (*ইংরেজি*), Bengali (*বাংলা*), History (*ইতিহাস*), Geography (*ভূগোল*)
- **Classes 9–10 (WBBSE Madhyamik):** Mathematics (*গণিত*), Physical Science (*ভৌত বিজ্ঞান*), Life Science (*জীবন বিজ্ঞান*), English, History, Geography
- **Classes 11–12 (WBCHSE Uchcha Madhyamik):** Mathematics (*গণিত*), Physics (*পদার্থবিদ্যা*), Chemistry (*রসায়ন*), Biology (*জীববিদ্যা*), Computer Science (*কম্পিউটার সায়েন্স*), English
