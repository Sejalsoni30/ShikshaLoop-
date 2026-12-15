import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { SUBJECT_LABELS } from '../config/constants.js';
import { getCurriculumForClass } from '../config/curriculumData.js';
import { apiRequest } from './apiClient.js';
import { mapDocs, requireAuthContext, slugifyKey, toIstDayKey } from './firestoreUtils.js';

function sanitizeQuestionForClient(q) {
  return {
    questionId: q.id,
    topic: q.topic,
    conceptTag: q.conceptTag,
    difficulty: q.difficulty,
    type: q.type,
    prompt: q.prompt,
    options: q.options || []
  };
}

export async function createFirestoreAttemptFromQuestions({
  subject,
  topic,
  classLevel,
  mode = 'standard',
  requestedDifficulty = 'medium',
  questions = [],
  assignedAssessmentId = null,
  aiMetadata = { isDemoMode: true, source: 'demo_mode', modelUsed: null }
}) {
  const { uid, db } = requireAuthContext();
  if (!questions.length) {
    throw new Error('No questions available for the selected subject and topic yet');
  }

  const profSnap = await getDoc(doc(db, 'studentProfiles', uid));
  const classCode = profSnap.exists() ? profSnap.data().classCode : 'WB-CLS10-A';

  const now = new Date().toISOString();
  const attemptDoc = {
    studentId: uid,
    classCode,
    assignedAssessmentId,
    subject,
    topic,
    classLevel,
    mode,
    requestedDifficulty,
    questionIds: questions.map((q) => q.id),
    questions: questions.map((q) => ({
      questionId: q.id,
      topic: q.topic,
      conceptTag: q.conceptTag,
      difficulty: q.difficulty,
      type: q.type,
      promptSnapshot: q.prompt,
      optionsSnapshot: q.options || []
    })),
    summary: {
      totalQuestions: questions.length,
      correctCount: 0,
      scorePercent: 0,
      earnedPoints: 0,
      maxPoints: questions.length
    },
    status: 'in_progress',
    startedAt: now,
    completedAt: null,
    createdAt: now
  };

  const ref = await addDoc(collection(db, 'quizAttempts'), attemptDoc);

  return {
    data: {
      attemptId: ref.id,
      subject,
      topic,
      classLevel,
      mode,
      requestedDifficulty,
      status: 'in_progress',
      questions: questions.map(sanitizeQuestionForClient),
      aiMetadata
    },
    aiMetadata
  };
}

export async function generateQuiz(payload) {
  const { uid, db } = requireAuthContext();
  const profSnap = await getDoc(doc(db, 'studentProfiles', uid));
  if (!profSnap.exists()) throw new Error('Student profile not found');
  const profile = profSnap.data();

  if (payload.assignmentId) {
    const assignSnap = await getDoc(doc(db, 'assignedAssessments', payload.assignmentId));
    if (!assignSnap.exists()) throw new Error('Assigned assessment not found');
    const assignment = assignSnap.data();

    const qDocs = await Promise.all(
      (assignment.questionIds || []).map((id) => getDoc(doc(db, 'questions', id)))
    );
    const questions = qDocs.filter((d) => d.exists()).map((d) => ({ id: d.id, ...d.data() }));

    return createFirestoreAttemptFromQuestions({
      subject: assignment.subject,
      topic: assignment.topic,
      classLevel: assignment.classLevel,
      mode: 'teacher_assigned',
      requestedDifficulty: assignment.difficulty,
      questions,
      assignedAssessmentId: payload.assignmentId
    });
  }

  const curriculum = getCurriculumForClass(profile.classLevel, SUBJECT_LABELS);
  const subject = payload.subject || profile.subjects?.[0] || curriculum.subjects[0]?.key;
  const subjObj = curriculum.subjects.find((s) => s.key === subject);
  const topic = payload.topic || subjObj?.topics?.[0]?.topic || 'General Practice';

  let resolvedDifficulty = payload.difficulty || 'medium';
  if (resolvedDifficulty === 'adaptive') {
    const progId = `${uid}_${slugifyKey(subject)}_${slugifyKey(topic)}`;
    const progSnap = await getDoc(doc(db, 'learningProgress', progId));
    resolvedDifficulty = progSnap.exists() ? progSnap.data().currentDifficulty || 'easy' : 'easy';
  }

  const count = Number(payload.questionCount || 5);
  const qSnap = await getDocs(
    query(collection(db, 'questions'), where('isActive', '==', true))
  );
  const allQuestions = mapDocs(qSnap);

  const pool = [];
  const seen = new Set();
  const addFrom = (list) => {
    for (const q of list) {
      if (pool.length >= count) break;
      if (!seen.has(q.id)) {
        seen.add(q.id);
        pool.push(q);
      }
    }
  };

  addFrom(
    allQuestions.filter(
      (q) =>
        q.classLevel === profile.classLevel &&
        q.subject === subject &&
        q.topic === topic &&
        q.difficulty === resolvedDifficulty
    )
  );
  addFrom(
    allQuestions.filter(
      (q) => q.classLevel === profile.classLevel && q.subject === subject && q.topic === topic
    )
  );
  addFrom(
    allQuestions.filter(
      (q) =>
        q.subject === subject &&
        Math.abs((q.classLevel || 10) - profile.classLevel) <= 2
    )
  );

  let aiMetadata = { isDemoMode: true, source: 'curated', modelUsed: null };
  if (payload.includeAiQuestions || pool.length < count) {
    const needed = Math.max(payload.includeAiQuestions ? 1 : 0, count - pool.length);
    if (needed > 0) {
      const genRes = await apiRequest('/ai/generate-questions', {
        method: 'POST',
        body: {
          classLevel: profile.classLevel,
          subject,
          topic,
          difficulty: resolvedDifficulty,
          count: needed
        }
      });
      aiMetadata = genRes.aiMetadata || genRes.data.aiMetadata;

      const now = new Date().toISOString();
      for (const genQ of genRes.data.questions || []) {
        const ref = await addDoc(collection(db, 'questions'), {
          ...genQ,
          isActive: true,
          createdBy: uid,
          createdAt: now,
          updatedAt: now
        });
        pool.push({ id: ref.id, ...genQ });
      }
    }
  }

  return createFirestoreAttemptFromQuestions({
    subject,
    topic,
    classLevel: profile.classLevel,
    mode: payload.mode || 'standard',
    requestedDifficulty: payload.difficulty || resolvedDifficulty,
    questions: pool.slice(0, count),
    aiMetadata
  });
}

export async function submitQuiz(attemptId, answers) {
  const { uid, db } = requireAuthContext();
  const attemptRef = doc(db, 'quizAttempts', attemptId);
  const attemptSnap = await getDoc(attemptRef);
  if (!attemptSnap.exists()) throw new Error('Quiz attempt not found');

  const attempt = attemptSnap.data();
  if (attempt.studentId !== uid) throw new Error('Forbidden');
  if (attempt.status === 'completed') throw new Error('Quiz attempt already submitted');

  const profRef = doc(db, 'studentProfiles', uid);
  const profSnap = await getDoc(profRef);
  const profile = profSnap.data() || {};

  const questionIds = attempt.questionIds || attempt.questions.map((q) => q.questionId);
  const qDocs = await Promise.all(questionIds.map((id) => getDoc(doc(db, 'questions', id))));
  const questionMap = new Map(
    qDocs.filter((d) => d.exists()).map((d) => [d.id, { id: d.id, ...d.data() }])
  );

  const answerMap = new Map(answers.map((a) => [a.questionId, a]));

  // Load existing prior mistakes for concepts in this quiz & existing topic progress
  const existingMistakesSnap = await getDocs(
    query(collection(db, 'mistakeRecords'), where('studentId', '==', uid))
  );
  const existingMistakes = mapDocs(existingMistakesSnap).sort(
    (a, b) => new Date(b.occurredAt || 0) - new Date(a.occurredAt || 0)
  );

  const priorMistakesByConcept = {};
  for (const m of existingMistakes) {
    if (!priorMistakesByConcept[m.conceptTag]) priorMistakesByConcept[m.conceptTag] = [];
    priorMistakesByConcept[m.conceptTag].push(m);
  }

  const progSnap = await getDocs(
    query(collection(db, 'learningProgress'), where('studentId', '==', uid))
  );
  const existingProgressByTopic = {};
  for (const p of mapDocs(progSnap)) {
    if (p.subject === attempt.subject) {
      existingProgressByTopic[p.topic] = p;
    }
  }

  const evalItemsPayload = attempt.questions.map((item) => {
    const fullQ = questionMap.get(item.questionId) || {};
    const ans = answerMap.get(item.questionId) || {};
    return {
      questionId: item.questionId,
      subject: fullQ.subject || attempt.subject,
      topic: item.topic || fullQ.topic || attempt.topic,
      conceptTag: item.conceptTag || fullQ.conceptTag,
      classLevel: attempt.classLevel,
      difficulty: item.difficulty || fullQ.difficulty || 'medium',
      type: item.type || fullQ.type || 'mcq',
      prompt: fullQ.prompt || item.promptSnapshot,
      options: fullQ.options || item.optionsSnapshot || [],
      correctAnswer: fullQ.correctAnswer || { en: '', bn: '' },
      rubric: fullQ.rubric || {},
      explanation: fullQ.explanation || { en: '', bn: '' },
      commonMisconceptions: fullQ.commonMisconceptions || [],
      studentAnswer: String(ans.studentAnswer || ''),
      timeSpentSec: Number(ans.timeSpentSec || 0)
    };
  });

  // Delegate evaluation, mistake classification & adaptive calculations to Express AI Engine
  const aiResult = await apiRequest('/ai/evaluate-attempt', {
    method: 'POST',
    body: {
      classLevel: attempt.classLevel,
      subject: attempt.subject,
      topic: attempt.topic,
      items: evalItemsPayload,
      priorMistakesByConcept,
      existingTopicProgress: existingProgressByTopic
    }
  });

  const { summary, evaluatedItems, newMistakes, topicUpdates } = aiResult.data;
  const nowIso = new Date().toISOString();
  const mistakesRecorded = [];

  // Persist new MistakeRecords to Firestore
  const mistakeIdByQuestionId = new Map();
  for (const m of newMistakes) {
    const docPayload = {
      ...m,
      studentId: uid,
      classCode: profile.classCode || 'WB-CLS10-A',
      quizAttemptId: attemptId,
      createdAt: nowIso
    };
    const mRef = await addDoc(collection(db, 'mistakeRecords'), docPayload);
    const saved = { id: mRef.id, _id: mRef.id, ...docPayload };
    mistakesRecorded.push(saved);
    mistakeIdByQuestionId.set(m.questionId, mRef.id);
  }

  const finalQuestions = evaluatedItems.map((ev) => ({
    ...ev,
    mistakeRecordId: mistakeIdByQuestionId.get(ev.questionId) || null
  }));

  await updateDoc(attemptRef, {
    questions: finalQuestions,
    summary,
    status: 'completed',
    completedAt: nowIso,
    updatedAt: nowIso
  });

  // Persist adaptive LearningProgress updates, mistake status transitions & recommendations
  const batch = writeBatch(db);
  for (const upd of topicUpdates) {
    const progId = `${uid}_${slugifyKey(attempt.subject)}_${slugifyKey(upd.updatedProgress.topic)}`;
    batch.set(doc(db, 'learningProgress', progId), {
      ...upd.updatedProgress,
      studentId: uid,
      classCode: profile.classCode || 'WB-CLS10-A',
      updatedAt: nowIso
    });

    for (const transition of upd.conceptStatusTransitions || []) {
      if (transition.nextStatus === 'improving' || transition.nextStatus === 'mastered') {
        const matchingMistakes = existingMistakes.filter(
          (m) =>
            m.subject === attempt.subject &&
            m.conceptTag === transition.conceptTag &&
            m.improvementStatus !== 'mastered'
        );
        for (const oldM of matchingMistakes) {
          if (
            oldM.improvementStatus === 'unresolved' ||
            transition.nextStatus === 'mastered'
          ) {
            batch.update(doc(db, 'mistakeRecords', oldM.id), {
              improvementStatus: transition.nextStatus,
              statusUpdatedAt: nowIso,
              ...(transition.nextStatus === 'mastered' ? { resolvedAt: nowIso } : {})
            });
          }
        }
      }
    }

    if (upd.recommendation) {
      const recRef = doc(collection(db, 'recommendations'));
      batch.set(recRef, {
        ...upd.recommendation,
        studentId: uid,
        status: 'active',
        generatedAt: nowIso
      });
    }
  }
  await batch.commit();

  // Update StudentProfile aggregate stats & IST streak
  const totalAttempted = (profile.stats?.totalAttempted || 0) + summary.totalQuestions;
  const totalCorrect = (profile.stats?.totalCorrect || 0) + summary.correctCount;
  const dayKey = toIstDayKey(nowIso);
  const lastDay = profile.learningStreak?.lastActiveDate;
  const yesterday = toIstDayKey(new Date(Date.now() - 86400000));
  const nextCurrentStreak =
    lastDay === dayKey
      ? profile.learningStreak?.current || 1
      : lastDay === yesterday
      ? (profile.learningStreak?.current || 0) + 1
      : 1;

  const refreshedMistakesSnap = await getDocs(
    query(collection(db, 'mistakeRecords'), where('studentId', '==', uid))
  );
  const refreshedMistakes = mapDocs(refreshedMistakesSnap);

  await updateDoc(profRef, {
    stats: {
      totalAttempted,
      totalCorrect,
      overallAccuracy: totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0,
      activeMistakesCount: refreshedMistakes.filter((m) => m.improvementStatus !== 'mastered')
        .length,
      masteredConceptsCount: refreshedMistakes.filter((m) => m.improvementStatus === 'mastered')
        .length
    },
    learningStreak: {
      current: nextCurrentStreak,
      longest: Math.max(profile.learningStreak?.longest || 0, nextCurrentStreak),
      lastActiveDate: dayKey
    },
    updatedAt: nowIso
  });

  return {
    data: {
      attempt: {
        id: attemptId,
        ...attempt,
        questions: finalQuestions,
        summary,
        status: 'completed',
        completedAt: nowIso
      },
      mistakesRecorded,
      aiMetadata: aiResult.aiMetadata
    }
  };
}

export async function fetchQuizHistory(page = 1, limit = 10) {
  const { uid, db } = requireAuthContext();
  const snap = await getDocs(
    query(collection(db, 'quizAttempts'), where('studentId', '==', uid))
  );
  const completed = mapDocs(snap)
    .filter((a) => a.status === 'completed')
    .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0));

  const start = (page - 1) * limit;
  return {
    data: {
      items: completed.slice(start, start + limit),
      pagination: {
        page,
        limit,
        total: completed.length,
        totalPages: Math.max(1, Math.ceil(completed.length / limit))
      }
    }
  };
}

export async function fetchQuizAttempt(attemptId) {
  const { uid, db } = requireAuthContext();
  const snap = await getDoc(doc(db, 'quizAttempts', attemptId));
  if (!snap.exists() || snap.data().studentId !== uid) {
    throw new Error('Quiz attempt not found');
  }
  return { data: { id: snap.id, _id: snap.id, ...snap.data() } };
}
