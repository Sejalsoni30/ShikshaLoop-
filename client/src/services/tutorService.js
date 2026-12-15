import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where
} from 'firebase/firestore';
import { apiRequest } from './apiClient.js';
import { mapDocs, requireAuthContext } from './firestoreUtils.js';

export async function fetchTutorSessions() {
  const { uid, db } = requireAuthContext();
  const snap = await getDocs(
    query(collection(db, 'tutorSessions'), where('studentId', '==', uid))
  );
  const items = mapDocs(snap)
    .sort((a, b) => new Date(b.lastInteractionAt || 0) - new Date(a.lastInteractionAt || 0))
    .slice(0, 15)
    .map((s) => ({
      id: s.id,
      subject: s.subject,
      topic: s.topic,
      focusMistakeId: s.focusMistakeId || null,
      language: s.language || 'en',
      lastInteractionAt: s.lastInteractionAt,
      preview: s.messages?.[s.messages.length - 1]?.content?.slice(0, 90) || '',
      messageCount: s.messages?.length || 0
    }));

  return { data: items };
}

export async function fetchTutorSession(sessionId) {
  const { uid, db } = requireAuthContext();
  const snap = await getDoc(doc(db, 'tutorSessions', sessionId));
  if (!snap.exists() || snap.data().studentId !== uid) {
    throw new Error('Tutor session not found');
  }
  const s = snap.data();

  const mistakeDocs = await Promise.all(
    (s.injectedMistakeIds || []).map((id) => getDoc(doc(db, 'mistakeRecords', id)))
  );
  const hydratedMistakes = mistakeDocs
    .filter((d) => d.exists() && d.data().studentId === uid)
    .map((d) => ({ id: d.id, _id: d.id, ...d.data() }));

  return {
    data: {
      id: snap.id,
      _id: snap.id,
      ...s,
      injectedMistakeIds: hydratedMistakes
    }
  };
}

export async function sendTutorMessage(payload) {
  const { uid, db } = requireAuthContext();
  const profSnap = await getDoc(doc(db, 'studentProfiles', uid));
  const profile = profSnap.exists() ? profSnap.data() : { classLevel: 10, board: 'WBBSE' };

  let existingSession = null;
  if (payload.sessionId) {
    const sSnap = await getDoc(doc(db, 'tutorSessions', payload.sessionId));
    if (sSnap.exists() && sSnap.data().studentId === uid) {
      existingSession = { id: sSnap.id, ...sSnap.data() };
    }
  }

  // Load mistake records owned by this student from Firestore
  const mSnap = await getDocs(
    query(collection(db, 'mistakeRecords'), where('studentId', '==', uid))
  );
  const allMistakes = mapDocs(mSnap).sort(
    (a, b) =>
      (b.previousMistakesOnConcept || 0) - (a.previousMistakesOnConcept || 0) ||
      new Date(b.occurredAt || 0) - new Date(a.occurredAt || 0)
  );

  const effectiveFocusId = payload.focusMistakeId || existingSession?.focusMistakeId || null;
  const focusMistake = effectiveFocusId
    ? allMistakes.find((m) => m.id === effectiveFocusId) || null
    : null;

  const subjectFilter = payload.subject || focusMistake?.subject || existingSession?.subject;
  const activePool = allMistakes.filter(
    (m) =>
      m.improvementStatus !== 'mastered' &&
      (!subjectFilter || m.subject === subjectFilter)
  );

  const injectedMistakes = [];
  const seen = new Set();
  if (focusMistake) {
    injectedMistakes.push(focusMistake);
    seen.add(focusMistake.id);
  }
  for (const m of activePool) {
    if (!seen.has(m.id) && injectedMistakes.length < 5) {
      seen.add(m.id);
      injectedMistakes.push(m);
    }
  }

  const language = payload.language || profile.preferredLanguage || 'en';
  const previousMessages = existingSession?.messages || [];

  // Call stateless Express AI Tutor endpoint (no PII sent!)
  const aiRes = await apiRequest('/ai/tutor/reply', {
    method: 'POST',
    body: {
      classLevel: profile.classLevel || 10,
      board: profile.board || 'WBBSE',
      language,
      intent: payload.intent || 'ask',
      message: payload.message,
      history: previousMessages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
      focusMistake,
      injectedMistakes
    }
  });

  const nowIso = new Date().toISOString();
  const studentMsg = {
    role: 'student',
    content: payload.message.trim(),
    mode: 'user_query',
    source: 'user',
    createdAt: nowIso
  };
  const updatedMessages = [...previousMessages, studentMsg, aiRes.data.reply];
  const mergedInjectedIds = Array.from(
    new Set([...(existingSession?.injectedMistakeIds || []), ...injectedMistakes.map((m) => m.id)])
  );

  let sessionId = existingSession?.id;
  if (sessionId) {
    await updateDoc(doc(db, 'tutorSessions', sessionId), {
      language,
      injectedMistakeIds: mergedInjectedIds,
      messages: updatedMessages,
      lastInteractionAt: nowIso
    });
  } else {
    const newRef = await addDoc(collection(db, 'tutorSessions'), {
      studentId: uid,
      subject: subjectFilter || null,
      topic: payload.topic || focusMistake?.topic || null,
      focusMistakeId: focusMistake?.id || null,
      injectedMistakeIds: mergedInjectedIds,
      language,
      messages: updatedMessages,
      lastInteractionAt: nowIso,
      createdAt: nowIso
    });
    sessionId = newRef.id;
  }

  return {
    data: {
      sessionId,
      language,
      injectedMistakes: injectedMistakes.map((m) => ({
        id: m.id,
        subject: m.subject,
        topic: m.topic,
        conceptTag: m.conceptTag,
        mistakeCategory: m.mistakeCategory,
        improvementStatus: m.improvementStatus,
        previousMistakesOnConcept: m.previousMistakesOnConcept
      })),
      reply: aiRes.data.reply,
      messages: updatedMessages,
      aiMetadata: aiRes.aiMetadata
    },
    aiMetadata: aiRes.aiMetadata
  };
}
