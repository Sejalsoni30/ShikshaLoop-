import { auth, db } from '../config/firebase.js';

export function requireAuthContext() {
  if (!auth?.currentUser || !db) {
    throw new Error('Authentication required');
  }
  return {
    uid: auth.currentUser.uid,
    fbUser: auth.currentUser,
    db
  };
}

export function mapDocs(snap) {
  return snap.docs.map((d) => ({
    id: d.id,
    _id: d.id,
    ...d.data()
  }));
}

export function toIstDayKey(date = new Date()) {
  const d = new Date(date);
  const istMs = d.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

export function slugifyKey(text) {
  return (
    String(text || 'general')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'general'
  );
}
