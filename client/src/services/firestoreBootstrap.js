import { collection, doc, getDocs, limit, query, writeBatch } from 'firebase/firestore';
import { CURATED_LESSONS, CURATED_QUESTIONS } from '../config/curriculumData.js';
import { db } from '../config/firebase.js';

let seededInSession = false;

/**
 * Ensures initial WBBSE/WBCHSE curated bilingual questions & lessons exist in Firestore
 * on first sign-in so users can immediately take quizzes and view lessons.
 */
export async function ensureCuratedCurriculumSeeded() {
  if (!db || seededInSession) return;
  seededInSession = true;

  try {
    const [qSnap, lSnap] = await Promise.all([
      getDocs(query(collection(db, 'questions'), limit(1))),
      getDocs(query(collection(db, 'lessons'), limit(1)))
    ]);

    if (qSnap.empty || lSnap.empty) {
      const batch = writeBatch(db);
      const now = new Date().toISOString();

      if (qSnap.empty) {
        for (const q of CURATED_QUESTIONS) {
          const { id, ...rest } = q;
          batch.set(doc(db, 'questions', id), {
            ...rest,
            createdAt: now,
            updatedAt: now
          });
        }
      }

      if (lSnap.empty) {
        for (const l of CURATED_LESSONS) {
          const { id, ...rest } = l;
          batch.set(doc(db, 'lessons', id), {
            ...rest,
            createdAt: now,
            updatedAt: now
          });
        }
      }

      await batch.commit();
    }
  } catch {
    seededInSession = false;
  }
}
