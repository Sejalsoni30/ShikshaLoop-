import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { mapDocs, requireAuthContext } from './firestoreUtils.js';

export async function fetchMistakes(filters = {}) {
  const { uid, db } = requireAuthContext();
  const snap = await getDocs(
    query(collection(db, 'mistakeRecords'), where('studentId', '==', uid))
  );

  let items = mapDocs(snap).sort(
    (a, b) => new Date(b.occurredAt || 0) - new Date(a.occurredAt || 0)
  );

  if (filters.subject) items = items.filter((m) => m.subject === filters.subject);
  if (filters.topic) items = items.filter((m) => m.topic === filters.topic);
  if (filters.category) items = items.filter((m) => m.mistakeCategory === filters.category);
  if (filters.status) items = items.filter((m) => m.improvementStatus === filters.status);
  if (filters.search) {
    const term = String(filters.search).toLowerCase();
    items = items.filter(
      (m) =>
        (m.questionText || '').toLowerCase().includes(term) ||
        (m.topic || '').toLowerCase().includes(term) ||
        (m.conceptTag || '').toLowerCase().includes(term)
    );
  }

  const page = Number(filters.page || 1);
  const limit = Number(filters.limit || 20);
  const start = (page - 1) * limit;

  return {
    data: {
      items: items.slice(start, start + limit),
      pagination: {
        page,
        limit,
        total: items.length,
        totalPages: Math.max(1, Math.ceil(items.length / limit))
      }
    }
  };
}

export async function fetchMistakeAnalytics() {
  const { uid, db } = requireAuthContext();
  const snap = await getDocs(
    query(collection(db, 'mistakeRecords'), where('studentId', '==', uid))
  );
  const allMistakes = mapDocs(snap);

  const categoryCounts = {
    conceptual_misunderstanding: 0,
    calculation_error: 0,
    formula_confusion: 0,
    misread_question: 0,
    repeated_mistake: 0
  };
  const statusCounts = { unresolved: 0, improving: 0, mastered: 0 };
  const conceptMap = new Map();
  const subjectsSet = new Set();

  for (const m of allMistakes) {
    subjectsSet.add(m.subject);
    if (categoryCounts[m.mistakeCategory] !== undefined) categoryCounts[m.mistakeCategory] += 1;
    if (statusCounts[m.improvementStatus] !== undefined) statusCounts[m.improvementStatus] += 1;

    const cKey = `${m.subject}::${m.conceptTag}`;
    const existing = conceptMap.get(cKey) || {
      subject: m.subject,
      topic: m.topic,
      conceptTag: m.conceptTag,
      count: 0,
      unresolvedCount: 0,
      latestCategory: m.mistakeCategory
    };
    existing.count += 1;
    if (m.improvementStatus !== 'mastered') existing.unresolvedCount += 1;
    existing.latestCategory = m.mistakeCategory;
    conceptMap.set(cKey, existing);
  }

  const days = [];
  const today = new Date();
  for (let offset = 13; offset >= 0; offset -= 1) {
    const d = new Date(today.getTime() - offset * 86400000);
    days.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      logged: 0,
      mastered: 0
    });
  }
  const dayLookup = new Map(days.map((d) => [d.date, d]));
  for (const m of allMistakes) {
    const occ = String(m.occurredAt || '').slice(0, 10);
    if (dayLookup.has(occ)) dayLookup.get(occ).logged += 1;
    if (m.resolvedAt) {
      const res = String(m.resolvedAt).slice(0, 10);
      if (dayLookup.has(res)) dayLookup.get(res).mastered += 1;
    }
  }

  return {
    data: {
      totalMistakes: allMistakes.length,
      categoryCounts,
      statusCounts,
      subjects: Array.from(subjectsSet),
      recurringConcepts: Array.from(conceptMap.values())
        .sort((a, b) => b.unresolvedCount - a.unresolvedCount || b.count - a.count)
        .slice(0, 6),
      trendSeries: days
    }
  };
}

export async function fetchMistakeDetail(mistakeId) {
  const { uid, db } = requireAuthContext();
  const snap = await getDoc(doc(db, 'mistakeRecords', mistakeId));
  if (!snap.exists() || snap.data().studentId !== uid) {
    throw new Error('Mistake record not found');
  }
  const data = snap.data();

  const linkedDocs = await Promise.all(
    (data.linkedMistakeIds || []).map((id) => getDoc(doc(db, 'mistakeRecords', id)))
  );
  const linked = linkedDocs
    .filter((d) => d.exists() && d.data().studentId === uid)
    .map((d) => ({ id: d.id, _id: d.id, ...d.data() }));

  return {
    data: {
      id: snap.id,
      _id: snap.id,
      ...data,
      linkedMistakeIds: linked
    }
  };
}
