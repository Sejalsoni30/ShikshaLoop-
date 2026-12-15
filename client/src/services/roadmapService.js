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
import { getCurriculumForClass } from '../config/curriculumData.js';
import { mapDocs, requireAuthContext } from './firestoreUtils.js';
import { createFirestoreAttemptFromQuestions } from './quizService.js';

export async function fetchRoadmap() {
  const { uid, db } = requireAuthContext();
  const profSnap = await getDoc(doc(db, 'studentProfiles', uid));
  if (!profSnap.exists()) throw new Error('Student profile not found');
  const profile = profSnap.data();

  const curriculum = getCurriculumForClass(profile.classLevel, SUBJECT_LABELS);
  const [progressSnap, lessonsSnap, recsSnap, attemptsSnap] = await Promise.all([
    getDocs(query(collection(db, 'learningProgress'), where('studentId', '==', uid))),
    getDocs(query(collection(db, 'lessons'), where('classLevel', '==', profile.classLevel))),
    getDocs(query(collection(db, 'recommendations'), where('studentId', '==', uid))),
    getDocs(query(collection(db, 'quizAttempts'), where('studentId', '==', uid)))
  ]);

  const progressDocs = mapDocs(progressSnap);
  const lessons = mapDocs(lessonsSnap).sort((a, b) => (a.orderIndex || 1) - (b.orderIndex || 1));
  const activeRecommendations = mapDocs(recsSnap)
    .filter((r) => r.status === 'active')
    .sort((a, b) => (b.priorityScore || 0) - (a.priorityScore || 0));
  const recentActivity = mapDocs(attemptsSnap)
    .filter((a) => a.status === 'completed')
    .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0))
    .slice(0, 8);

  const progressMap = new Map(progressDocs.map((p) => [`${p.subject}::${p.topic}`, p]));
  const lessonByTopic = new Map();
  for (const l of lessons) {
    const key = `${l.subject}::${l.topic}`;
    if (!lessonByTopic.has(key)) lessonByTopic.set(key, l);
  }

  const needsRevision = [];
  const inProgress = [];
  const mastered = [];
  const notStarted = [];

  for (const prog of progressDocs) {
    const key = `${prog.subject}::${prog.topic}`;
    const item = {
      subject: prog.subject,
      topic: prog.topic,
      status: prog.status,
      weightedMasteryScore: prog.weightedMasteryScore || 0,
      rawAccuracy: prog.rawAccuracy || 0,
      totalAttempts: prog.totalAttempts || 0,
      currentDifficulty: prog.currentDifficulty || 'easy',
      unresolvedMistakeCount: prog.unresolvedMistakeCount || 0,
      distinctPracticeDaysCount: prog.distinctPracticeDays?.length || 0,
      lastAttemptAt: prog.lastAttemptAt,
      lesson: lessonByTopic.get(key) || null
    };

    if (prog.status === 'needs_revision') needsRevision.push(item);
    else if (prog.status === 'mastered') mastered.push(item);
    else if (prog.status === 'in_progress') inProgress.push(item);
    else notStarted.push(item);
  }

  for (const subj of curriculum.subjects) {
    if (!(profile.subjects || []).includes(subj.key)) continue;
    for (const t of subj.topics) {
      const key = `${subj.key}::${t.topic}`;
      if (!progressMap.has(key)) {
        notStarted.push({
          subject: subj.key,
          topic: t.topic,
          topicLabel: t.label,
          status: 'not_started',
          weightedMasteryScore: 0,
          rawAccuracy: 0,
          totalAttempts: 0,
          currentDifficulty: 'easy',
          unresolvedMistakeCount: 0,
          distinctPracticeDaysCount: 0,
          lastAttemptAt: null,
          lesson: lessonByTopic.get(key) || null
        });
      }
    }
  }

  const dailyPractice =
    activeRecommendations[0] ||
    (needsRevision[0]
      ? {
          type: 'revise_concept',
          priority: 'high',
          subject: needsRevision[0].subject,
          topic: needsRevision[0].topic,
          suggestedDifficulty: 'easy',
          reason: {
            en: `Revise ${needsRevision[0].topic} to clear ${needsRevision[0].unresolvedMistakeCount} active mistake(s).`,
            bn: `${needsRevision[0].topic} অধ্যায় পুনরাবৃত্তি করে সক্রিয় ভুলগুলো সমাধান করো।`
          }
        }
      : inProgress[0]
      ? {
          type: 'daily_practice',
          priority: 'medium',
          subject: inProgress[0].subject,
          topic: inProgress[0].topic,
          suggestedDifficulty: inProgress[0].currentDifficulty,
          reason: {
            en: `Complete today's personalized practice in ${inProgress[0].topic}.`,
            bn: `আজকের ব্যক্তিগত অনুশীলন হিসেবে ${inProgress[0].topic} অধ্যায় সম্পন্ন করো।`
          }
        }
      : notStarted[0]
      ? {
          type: 'daily_practice',
          priority: 'medium',
          subject: notStarted[0].subject,
          topic: notStarted[0].topic,
          suggestedDifficulty: 'easy',
          reason: {
            en: `Start a new topic today: ${notStarted[0].topic}.`,
            bn: `আজ একটি নতুন অধ্যায় শুরু করো: ${notStarted[0].topic}।`
          }
        }
      : null);

  return {
    data: {
      needsRevision,
      inProgress,
      mastered,
      notStarted,
      recommendations: activeRecommendations,
      dailyPractice,
      recentActivity
    }
  };
}

export async function startPersonalizedPractice(payload = {}) {
  const { uid, db } = requireAuthContext();
  const profSnap = await getDoc(doc(db, 'studentProfiles', uid));
  const profile = profSnap.data() || { classLevel: 10, subjects: ['Mathematics'] };
  const questionCount = Number(payload.questionCount || 6);

  const [progressSnap, mistakesSnap, qSnap] = await Promise.all([
    getDocs(query(collection(db, 'learningProgress'), where('studentId', '==', uid))),
    getDocs(query(collection(db, 'mistakeRecords'), where('studentId', '==', uid))),
    getDocs(query(collection(db, 'questions'), where('isActive', '==', true)))
  ]);

  const progressDocs = mapDocs(progressSnap);
  const unresolvedMistakes = mapDocs(mistakesSnap).filter((m) => m.improvementStatus !== 'mastered');
  const allQuestions = mapDocs(qSnap);

  const targetProgress =
    progressDocs.find(
      (p) =>
        (!payload.subject || p.subject === payload.subject) &&
        (!payload.topic || p.topic === payload.topic)
    ) || [...progressDocs].sort((a, b) => (a.weightedMasteryScore || 0) - (b.weightedMasteryScore || 0))[0];

  const chosenSubject =
    payload.subject || targetProgress?.subject || profile.subjects?.[0] || 'Mathematics';
  const chosenTopic = payload.topic || targetProgress?.topic || 'Personalized Mixed Practice';
  const currentDiff = targetProgress?.currentDifficulty || 'easy';

  const weakTags = new Set(
    unresolvedMistakes.filter((m) => m.subject === chosenSubject).map((m) => m.conceptTag)
  );
  const masteredTopics = new Set(
    progressDocs.filter((p) => p.status === 'mastered').map((p) => p.topic)
  );

  const remediationCap = Math.max(1, Math.round(questionCount * 0.5));
  const transferCap = Math.max(1, Math.round(questionCount * 0.3));
  const selected = [];
  const seen = new Set();

  const pushUnique = (list, cap) => {
    for (const q of list) {
      if (selected.length >= questionCount || cap <= 0) break;
      if (!seen.has(q.id)) {
        seen.add(q.id);
        selected.push(q);
        cap -= 1;
      }
    }
  };

  pushUnique(
    allQuestions.filter((q) => q.subject === chosenSubject && weakTags.has(q.conceptTag)),
    remediationCap
  );
  pushUnique(
    allQuestions.filter(
      (q) => q.subject === chosenSubject && (!payload.topic || q.topic === chosenTopic) && q.difficulty === currentDiff
    ),
    transferCap
  );
  pushUnique(
    allQuestions.filter((q) => q.subject === chosenSubject && masteredTopics.has(q.topic)),
    questionCount - selected.length
  );
  pushUnique(
    allQuestions.filter((q) => q.subject === chosenSubject),
    questionCount - selected.length
  );
  pushUnique(allQuestions, questionCount - selected.length);

  return createFirestoreAttemptFromQuestions({
    subject: chosenSubject,
    topic: chosenTopic,
    classLevel: profile.classLevel || 10,
    mode: 'adaptive_practice',
    requestedDifficulty: currentDiff,
    questions: selected
  });
}

export async function fetchLesson(lessonId) {
  const { db } = requireAuthContext();
  const snap = await getDoc(doc(db, 'lessons', lessonId));
  if (!snap.exists()) throw new Error('Lesson not found');
  return { data: { id: snap.id, _id: snap.id, ...snap.data() } };
}

export async function updateRecommendationStatus(recId, status) {
  const { db } = requireAuthContext();
  await updateDoc(doc(db, 'recommendations', recId), { status });
  const updated = await getDoc(doc(db, 'recommendations', recId));
  return { data: { id: updated.id, ...updated.data() } };
}
