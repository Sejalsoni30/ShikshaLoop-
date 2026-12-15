import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where
} from 'firebase/firestore';
import { SUBJECT_LABELS } from '../config/constants.js';
import { getBoardForClass, getCurriculumForClass } from '../config/curriculumData.js';
import { mapDocs, requireAuthContext, toIstDayKey } from './firestoreUtils.js';

export async function fetchStudentCurriculum() {
  const { uid, db } = requireAuthContext();
  const profSnap = await getDoc(doc(db, 'studentProfiles', uid));
  const classLevel = profSnap.exists() ? profSnap.data().classLevel : 10;
  return { data: getCurriculumForClass(classLevel, SUBJECT_LABELS) };
}

export async function updateStudentProfile(updates) {
  const { uid, db } = requireAuthContext();
  const now = new Date().toISOString();
  const profUpdates = { updatedAt: now };

  if (updates.classLevel !== undefined) {
    profUpdates.classLevel = Number(updates.classLevel);
    profUpdates.board = getBoardForClass(Number(updates.classLevel));
  }
  if (updates.subjects !== undefined) profUpdates.subjects = updates.subjects;
  if (updates.classCode !== undefined) profUpdates.classCode = updates.classCode;
  if (updates.preferredLanguage !== undefined) {
    profUpdates.preferredLanguage = updates.preferredLanguage;
    await updateDoc(doc(db, 'users', uid), {
      preferredLanguage: updates.preferredLanguage,
      updatedAt: now
    });
  }

  await updateDoc(doc(db, 'studentProfiles', uid), profUpdates);
  const updatedSnap = await getDoc(doc(db, 'studentProfiles', uid));
  return { data: { id: uid, ...updatedSnap.data() } };
}

function buildWeeklyProgressSeries(attempts = []) {
  const days = [];
  const today = new Date();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(today.getTime() - offset * 24 * 60 * 60 * 1000);
    const dayKey = toIstDayKey(d);
    const shortLabel = d.toLocaleDateString('en-IN', {
      weekday: 'short',
      timeZone: 'Asia/Kolkata'
    });
    days.push({ date: dayKey, label: shortLabel, attempted: 0, correct: 0, accuracy: 0 });
  }

  const byDay = new Map(days.map((d) => [d.date, d]));
  for (const att of attempts) {
    const key = toIstDayKey(att.completedAt || att.createdAt);
    const bucket = byDay.get(key);
    if (!bucket) continue;
    bucket.attempted += att.summary?.totalQuestions || att.questions?.length || 0;
    bucket.correct += att.summary?.correctCount || 0;
  }

  return days.map((d) => ({
    ...d,
    accuracy: d.attempted > 0 ? Math.round((d.correct / d.attempted) * 100) : 0
  }));
}

export async function fetchStudentDashboard() {
  const { uid, db } = requireAuthContext();
  const profSnap = await getDoc(doc(db, 'studentProfiles', uid));
  if (!profSnap.exists()) {
    throw new Error('Student profile not found');
  }
  const profile = { id: uid, ...profSnap.data() };

  const [attemptsSnap, mistakesSnap, progressSnap, recsSnap, lessonsSnap, assignmentsSnap] =
    await Promise.all([
      getDocs(query(collection(db, 'quizAttempts'), where('studentId', '==', uid))),
      getDocs(query(collection(db, 'mistakeRecords'), where('studentId', '==', uid))),
      getDocs(query(collection(db, 'learningProgress'), where('studentId', '==', uid))),
      getDocs(query(collection(db, 'recommendations'), where('studentId', '==', uid))),
      getDocs(query(collection(db, 'lessons'), where('classLevel', '==', profile.classLevel))),
      getDocs(
        query(collection(db, 'assignedAssessments'), where('classCode', '==', profile.classCode))
      )
    ]);

  const completedAttempts = mapDocs(attemptsSnap)
    .filter((a) => a.status === 'completed')
    .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0));

  const allMistakes = mapDocs(mistakesSnap).sort(
    (a, b) => new Date(b.occurredAt || 0) - new Date(a.occurredAt || 0)
  );
  const progressDocs = mapDocs(progressSnap);
  const activeRecs = mapDocs(recsSnap)
    .filter((r) => r.status === 'active')
    .sort((a, b) => (b.priorityScore || 0) - (a.priorityScore || 0));
  const lessons = mapDocs(lessonsSnap).sort((a, b) => (a.orderIndex || 1) - (b.orderIndex || 1));

  let totalQuestionsAttempted = 0;
  let totalCorrect = 0;
  for (const att of completedAttempts) {
    totalQuestionsAttempted += att.summary?.totalQuestions || 0;
    totalCorrect += att.summary?.correctCount || 0;
  }

  const subjectAcc = new Map();
  for (const prog of progressDocs) {
    if (!prog.totalAttempts) continue;
    const current = subjectAcc.get(prog.subject) || {
      subject: prog.subject,
      weightedSum: 0,
      attemptsSum: 0,
      topicsMastered: 0,
      unresolvedMistakes: 0
    };
    current.weightedSum += (prog.weightedMasteryScore || 0) * prog.totalAttempts;
    current.attemptsSum += prog.totalAttempts;
    if (prog.status === 'mastered') current.topicsMastered += 1;
    current.unresolvedMistakes += prog.unresolvedMistakeCount || 0;
    subjectAcc.set(prog.subject, current);
  }

  const subjectSummaries = Array.from(subjectAcc.values())
    .map((item) => ({
      subject: item.subject,
      masteryScore: Math.round(item.weightedSum / Math.max(item.attemptsSum, 1)),
      totalAttempts: item.attemptsSum,
      topicsMastered: item.topicsMastered,
      unresolvedMistakes: item.unresolvedMistakes
    }))
    .sort((a, b) => b.masteryScore - a.masteryScore);

  const activeMistakesCount = allMistakes.filter(
    (m) => m.improvementStatus !== 'mastered'
  ).length;
  const masteredMistakesCount = allMistakes.filter(
    (m) => m.improvementStatus === 'mastered'
  ).length;

  const topRec = activeRecs[0];
  let recommendedNextLesson = null;
  if (topRec) {
    recommendedNextLesson = {
      recommendationId: topRec.id,
      type: topRec.type,
      priority: topRec.priority,
      subject: topRec.subject,
      topic: topRec.topic,
      conceptTag: topRec.conceptTag,
      suggestedDifficulty: topRec.suggestedDifficulty,
      reason: topRec.reason
    };
  } else {
    const starter =
      lessons.find((l) => (profile.subjects || []).includes(l.subject)) || lessons[0];
    if (starter) {
      recommendedNextLesson = {
        recommendationId: null,
        type: 'review_lesson',
        priority: 'medium',
        subject: starter.subject,
        topic: starter.topic,
        conceptTag: starter.conceptTag,
        suggestedDifficulty: starter.difficulty,
        reason: {
          en: `Start your Class ${profile.classLevel} path with ${starter.topic}.`,
          bn: `তোমার শ্রেণি ${profile.classLevel}-এর জন্য ${starter.topic} অধ্যায় দিয়ে শুরু করো।`
        },
        lesson: starter
      };
    }
  }

  const completedAssignmentIds = new Set(
    completedAttempts.filter((a) => a.assignedAssessmentId).map((a) => a.assignedAssessmentId)
  );
  const pendingAssessments = mapDocs(assignmentsSnap)
    .filter(
      (a) =>
        a.status === 'active' &&
        a.classLevel === profile.classLevel &&
        !completedAssignmentIds.has(a.id) &&
        (!a.targetStudentIds?.length || a.targetStudentIds.includes(uid))
    )
    .map((a) => ({
      id: a.id,
      title: a.title,
      subject: a.subject,
      topic: a.topic,
      difficulty: a.difficulty,
      questionCount: a.questionIds?.length || 0,
      dueDate: a.dueDate || null
    }));

  return {
    data: {
      profile,
      summary: {
        totalQuestionsAttempted,
        overallAccuracy:
          totalQuestionsAttempted > 0
            ? Math.round((totalCorrect / totalQuestionsAttempted) * 100)
            : 0,
        learningStreak: profile.learningStreak?.current || 0,
        longestStreak: profile.learningStreak?.longest || 0,
        activeMistakesCount,
        masteredMistakesCount,
        completedQuizzesCount: completedAttempts.length
      },
      strongSubjects: subjectSummaries.filter((s) => s.masteryScore >= 70).slice(0, 3),
      weakSubjects: [...subjectSummaries]
        .reverse()
        .filter((s) => s.masteryScore < 70 || s.unresolvedMistakes > 0)
        .slice(0, 3),
      subjectSummaries,
      recentMistakes: allMistakes.slice(0, 5),
      recommendedNextLesson,
      weeklyProgress: buildWeeklyProgressSeries(completedAttempts),
      pendingAssessments
    }
  };
}
