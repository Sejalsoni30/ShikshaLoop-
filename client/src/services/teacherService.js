import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where
} from 'firebase/firestore';
import { mapDocs, requireAuthContext, toIstDayKey } from './firestoreUtils.js';

async function getTeacherCohortContext() {
  const { uid, db } = requireAuthContext();
  const userSnap = await getDoc(doc(db, 'users', uid));
  if (!userSnap.exists()) throw new Error('Teacher profile not found');
  const teacher = userSnap.data();
  const classCode = teacher.teacherProfile?.classCode || 'WB-CLS10-A';

  const profilesSnap = await getDocs(
    query(collection(db, 'studentProfiles'), where('classCode', '==', classCode))
  );
  const profiles = mapDocs(profilesSnap);
  return { uid, db, teacher, classCode, profiles };
}

export async function fetchTeacherOverview() {
  const { uid, db, classCode, profiles } = await getTeacherCohortContext();

  const [attemptsSnap, mistakesSnap, progressSnap, assessmentsSnap] = await Promise.all([
    getDocs(query(collection(db, 'quizAttempts'), where('classCode', '==', classCode))),
    getDocs(query(collection(db, 'mistakeRecords'), where('classCode', '==', classCode))),
    getDocs(query(collection(db, 'learningProgress'), where('classCode', '==', classCode))),
    getDocs(query(collection(db, 'assignedAssessments'), where('teacherId', '==', uid)))
  ]);

  const completedAttempts = mapDocs(attemptsSnap).filter((a) => a.status === 'completed');
  const allMistakes = mapDocs(mistakesSnap);
  const progressDocs = mapDocs(progressSnap);
  const assessments = mapDocs(assessmentsSnap);

  const avgAccuracy =
    profiles.length > 0
      ? Math.round(
          profiles.reduce((acc, p) => acc + (p.stats?.overallAccuracy || 0), 0) / profiles.length
        )
      : 0;

  const activeMistakesCount = allMistakes.filter((m) => m.improvementStatus !== 'mastered').length;

  const trendDays = [];
  const today = new Date();
  for (let offset = 13; offset >= 0; offset -= 1) {
    const d = new Date(today.getTime() - offset * 86400000);
    trendDays.push({
      date: toIstDayKey(d),
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      attempted: 0,
      correct: 0,
      accuracy: 0,
      mistakes: 0
    });
  }
  const trendLookup = new Map(trendDays.map((d) => [d.date, d]));
  for (const att of completedAttempts) {
    const k = toIstDayKey(att.completedAt);
    const bucket = trendLookup.get(k);
    if (!bucket) continue;
    bucket.attempted += att.summary?.totalQuestions || 0;
    bucket.correct += att.summary?.correctCount || 0;
  }
  for (const m of allMistakes) {
    const k = toIstDayKey(m.occurredAt);
    const bucket = trendLookup.get(k);
    if (bucket) bucket.mistakes += 1;
  }

  const cohortTrend = trendDays.map((d) => ({
    ...d,
    accuracy: d.attempted > 0 ? Math.round((d.correct / d.attempted) * 100) : 0
  }));

  const misconceptionMap = new Map();
  for (const m of allMistakes) {
    const key = `${m.subject}::${m.topic}::${m.conceptTag}::${m.mistakeCategory}`;
    const entry = misconceptionMap.get(key) || {
      subject: m.subject,
      topic: m.topic,
      conceptTag: m.conceptTag,
      mistakeCategory: m.mistakeCategory,
      occurrences: 0,
      affectedStudents: new Set(),
      unresolvedCount: 0
    };
    entry.occurrences += 1;
    entry.affectedStudents.add(m.studentId);
    if (m.improvementStatus !== 'mastered') entry.unresolvedCount += 1;
    misconceptionMap.set(key, entry);
  }

  const commonMisconceptions = Array.from(misconceptionMap.values())
    .map((item) => ({
      ...item,
      affectedStudentsCount: item.affectedStudents.size,
      affectedStudents: undefined
    }))
    .sort((a, b) => b.occurrences - a.occurrences)
    .slice(0, 8);

  const topicAggMap = new Map();
  for (const p of progressDocs) {
    const key = `${p.subject}::${p.topic}`;
    const entry = topicAggMap.get(key) || {
      subject: p.subject,
      topic: p.topic,
      masterySum: 0,
      studentCount: 0,
      unresolvedMistakes: 0
    };
    entry.masterySum += p.weightedMasteryScore || 0;
    entry.studentCount += 1;
    entry.unresolvedMistakes += p.unresolvedMistakeCount || 0;
    topicAggMap.set(key, entry);
  }

  const weakTopics = Array.from(topicAggMap.values())
    .map((t) => ({
      subject: t.subject,
      topic: t.topic,
      avgMastery: Math.round(t.masterySum / Math.max(t.studentCount, 1)),
      studentsTracked: t.studentCount,
      unresolvedMistakes: t.unresolvedMistakes
    }))
    .sort((a, b) => a.avgMastery - b.avgMastery || b.unresolvedMistakes - a.unresolvedMistakes)
    .slice(0, 8);

  return {
    data: {
      classCode,
      kpis: {
        studentsCount: profiles.length,
        avgAccuracy,
        activeMistakesCount,
        activeAssessmentsCount: assessments.filter((a) => a.status === 'active').length
      },
      cohortTrend,
      commonMisconceptions,
      weakTopics
    }
  };
}

export async function fetchCohortStudents() {
  const { profiles } = await getTeacherCohortContext();
  return {
    data: profiles.map((p) => ({
      studentId: p.userId || p.id,
      fullName: p.displayName || 'Student',
      classLevel: p.classLevel,
      board: p.board,
      classCode: p.classCode,
      subjects: p.subjects,
      learningStreak: p.learningStreak?.current || 0,
      stats: p.stats
    }))
  };
}

export async function fetchStudentProgress(studentId) {
  const { db, profiles } = await getTeacherCohortContext();
  const member = profiles.find((p) => (p.userId || p.id) === studentId);
  if (!member) {
    throw new Error('Student does not belong to your assigned class cohort');
  }

  const [progSnap, mistakesSnap] = await Promise.all([
    getDocs(query(collection(db, 'learningProgress'), where('studentId', '==', studentId))),
    getDocs(query(collection(db, 'mistakeRecords'), where('studentId', '==', studentId)))
  ]);

  return {
    data: {
      student: {
        studentId,
        fullName: member.displayName || 'Student',
        classLevel: member.classLevel,
        board: member.board,
        stats: member.stats
      },
      progress: mapDocs(progSnap).sort(
        (a, b) => (a.weightedMasteryScore || 0) - (b.weightedMasteryScore || 0)
      ),
      recentMistakes: mapDocs(mistakesSnap)
        .sort((a, b) => new Date(b.occurredAt || 0) - new Date(a.occurredAt || 0))
        .slice(0, 10)
    }
  };
}

export async function fetchTeacherQuestions(filters = {}) {
  const { db } = requireAuthContext();
  const snap = await getDocs(query(collection(db, 'questions'), where('isActive', '==', true)));
  let items = mapDocs(snap);
  if (filters.classLevel) items = items.filter((q) => q.classLevel === Number(filters.classLevel));
  if (filters.subject) items = items.filter((q) => q.subject === filters.subject);
  if (filters.topic) items = items.filter((q) => q.topic === filters.topic);
  if (filters.difficulty) items = items.filter((q) => q.difficulty === filters.difficulty);
  return { data: items.slice(0, 40) };
}

export async function createTeacherAssessment(payload) {
  const { uid, db, classCode } = await getTeacherCohortContext();
  let questionIds = payload.questionIds || [];
  if (questionIds.length === 0) {
    const qRes = await fetchTeacherQuestions({
      classLevel: payload.classLevel,
      subject: payload.subject,
      difficulty: payload.difficulty
    });
    questionIds = qRes.data.slice(0, 5).map((q) => q.id);
  }
  if (questionIds.length === 0) {
    throw new Error('No matching questions found for this class and subject');
  }

  const now = new Date().toISOString();
  const docBody = {
    teacherId: uid,
    title: payload.title,
    classCode,
    classLevel: Number(payload.classLevel),
    subject: payload.subject,
    topic: payload.topic,
    difficulty: payload.difficulty,
    questionIds,
    dueDate: payload.dueDate || null,
    targetStudentIds: payload.targetStudentIds || [],
    status: 'active',
    createdAt: now
  };
  const ref = await addDoc(collection(db, 'assignedAssessments'), docBody);
  return { data: { id: ref.id, ...docBody } };
}

export async function fetchTeacherAssessments() {
  const { uid, db, classCode } = await getTeacherCohortContext();
  const [assSnap, attSnap] = await Promise.all([
    getDocs(query(collection(db, 'assignedAssessments'), where('teacherId', '==', uid))),
    getDocs(query(collection(db, 'quizAttempts'), where('classCode', '==', classCode)))
  ]);

  const assessments = mapDocs(assSnap).sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );
  const completedAttempts = mapDocs(attSnap).filter((a) => a.status === 'completed');

  return {
    data: assessments.map((a) => {
      const matches = completedAttempts.filter((att) => att.assignedAssessmentId === a.id);
      const avgScore =
        matches.length > 0
          ? Math.round(
              matches.reduce((acc, m) => acc + (m.summary?.scorePercent || 0), 0) / matches.length
            )
          : null;

      return {
        ...a,
        questionCount: a.questionIds?.length || 0,
        completionsCount: matches.length,
        avgScore
      };
    })
  };
}
