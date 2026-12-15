import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { getBoardForClass } from '../config/curriculumData.js';
import { auth, db, githubProvider } from '../config/firebase.js';
import { apiRequest } from './apiClient.js';
import { ensureCuratedCurriculumSeeded } from './firestoreBootstrap.js';
import { mapDocs, requireAuthContext } from './firestoreUtils.js';

export function fetchHealth() {
  return apiRequest('/health', { requireAuth: false });
}

export async function loadUserRecords(uid) {
  if (!db || !uid) return { user: null, studentProfile: null };
  const userSnap = await getDoc(doc(db, 'users', uid));
  if (!userSnap.exists()) {
    return { user: null, studentProfile: null };
  }

  const userData = { id: uid, ...userSnap.data() };
  let studentProfile = null;
  if (userData.role === 'student') {
    const profSnap = await getDoc(doc(db, 'studentProfiles', uid));
    if (profSnap.exists()) {
      studentProfile = { id: uid, ...profSnap.data() };
    }
  }

  return { user: userData, studentProfile };
}

async function createAccountDocuments({
  uid,
  email,
  fullName,
  role,
  preferredLanguage,
  authProvider,
  dpdpConsent,
  studentMeta,
  teacherMeta
}) {
  const now = new Date().toISOString();
  const userDoc = {
    fullName: fullName.trim(),
    email: (email || '').toLowerCase(),
    role,
    preferredLanguage: preferredLanguage || 'en',
    authProvider,
    dpdpConsent: {
      isMinorDeclared: role === 'student',
      guardianConsentConfirmed: role === 'student' ? Boolean(dpdpConsent?.guardianConsentConfirmed) : true,
      consentTimestamp: now,
      policyVersion: '2026-v1'
    },
    ...(role === 'teacher'
      ? {
          teacherProfile: {
            schoolName: teacherMeta?.schoolName || 'West Bengal Model High School',
            assignedClasses: teacherMeta?.assignedClasses || [10],
            subjects: teacherMeta?.subjects || ['Mathematics', 'Physical Science'],
            classCode: teacherMeta?.classCode || 'WB-CLS10-A'
          }
        }
      : {}),
    createdAt: now,
    updatedAt: now
  };

  await setDoc(doc(db, 'users', uid), userDoc);

  let studentProfile = null;
  if (role === 'student') {
    const classLevel = Number(studentMeta?.classLevel || 10);
    studentProfile = {
      userId: uid,
      displayName: fullName.trim(),
      classLevel,
      board: getBoardForClass(classLevel),
      preferredLanguage: preferredLanguage || 'en',
      subjects: studentMeta?.subjects || ['Mathematics', 'Physical Science'],
      classCode: studentMeta?.classCode || 'WB-CLS10-A',
      learningStreak: { current: 0, longest: 0, lastActiveDate: null },
      stats: {
        totalAttempted: 0,
        totalCorrect: 0,
        overallAccuracy: 0,
        activeMistakesCount: 0,
        masteredConceptsCount: 0
      },
      createdAt: now,
      updatedAt: now
    };
    await setDoc(doc(db, 'studentProfiles', uid), studentProfile);
  }

  await ensureCuratedCurriculumSeeded();
  return {
    user: { id: uid, ...userDoc },
    studentProfile: studentProfile ? { id: uid, ...studentProfile } : null
  };
}

export async function registerWithEmail(payload) {
  if (!auth || !db) throw new Error('Firebase is not configured in client/.env');
  if (payload.role === 'student' && !payload.dpdpConsent?.guardianConsentConfirmed) {
    throw new Error('Parent/guardian consent confirmation is required for student accounts under DPDP Act');
  }

  const cred = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
  await updateProfile(cred.user, { displayName: payload.fullName });

  return createAccountDocuments({
    uid: cred.user.uid,
    email: cred.user.email,
    fullName: payload.fullName,
    role: payload.role,
    preferredLanguage: payload.preferredLanguage,
    authProvider: 'password',
    dpdpConsent: payload.dpdpConsent,
    studentMeta: payload.studentMeta,
    teacherMeta: payload.teacherMeta
  });
}

export async function loginWithEmail({ email, password }) {
  if (!auth || !db) throw new Error('Firebase is not configured in client/.env');
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await ensureCuratedCurriculumSeeded();
  const records = await loadUserRecords(cred.user.uid);
  if (!records.user) {
    return {
      needsOnboarding: true,
      firebaseUser: {
        uid: cred.user.uid,
        email: cred.user.email,
        displayName: cred.user.displayName || email.split('@')[0]
      }
    };
  }
  return { needsOnboarding: false, ...records };
}

export async function loginWithGithub() {
  if (!auth || !db || !githubProvider) {
    throw new Error('Firebase GitHub authentication is not configured');
  }
  const cred = await signInWithPopup(auth, githubProvider);
  await ensureCuratedCurriculumSeeded();
  const records = await loadUserRecords(cred.user.uid);

  if (!records.user) {
    return {
      needsOnboarding: true,
      firebaseUser: {
        uid: cred.user.uid,
        email: cred.user.email || '',
        displayName: cred.user.displayName || 'GitHub Learner'
      }
    };
  }
  return { needsOnboarding: false, ...records };
}

export async function completeOAuthOnboarding(payload) {
  const { uid, fbUser } = requireAuthContext();
  if (payload.role === 'student' && !payload.dpdpConsent?.guardianConsentConfirmed) {
    throw new Error('Parent/guardian consent confirmation is required for student accounts under DPDP Act');
  }

  if (payload.fullName && fbUser.displayName !== payload.fullName) {
    await updateProfile(fbUser, { displayName: payload.fullName }).catch(() => {});
  }

  return createAccountDocuments({
    uid,
    email: fbUser.email || payload.email || '',
    fullName: payload.fullName || fbUser.displayName || 'ShikshaLoop User',
    role: payload.role,
    preferredLanguage: payload.preferredLanguage,
    authProvider: 'github',
    dpdpConsent: payload.dpdpConsent,
    studentMeta: payload.studentMeta,
    teacherMeta: payload.teacherMeta
  });
}

export async function logout() {
  if (auth) {
    await signOut(auth);
  }
}

export async function exportMyData() {
  const { uid, db: firestore } = requireAuthContext();
  const [userSnap, profileSnap, attemptsSnap, mistakesSnap, progressSnap, recsSnap, tutorSnap] =
    await Promise.all([
      getDoc(doc(firestore, 'users', uid)),
      getDoc(doc(firestore, 'studentProfiles', uid)),
      getDocs(query(collection(firestore, 'quizAttempts'), where('studentId', '==', uid))),
      getDocs(query(collection(firestore, 'mistakeRecords'), where('studentId', '==', uid))),
      getDocs(query(collection(firestore, 'learningProgress'), where('studentId', '==', uid))),
      getDocs(query(collection(firestore, 'recommendations'), where('studentId', '==', uid))),
      getDocs(query(collection(firestore, 'tutorSessions'), where('studentId', '==', uid)))
    ]);

  return {
    data: {
      exportedAt: new Date().toISOString(),
      dpdpNotice: 'Exported from Cloud Firestore under India DPDP Act Data Access safeguards.',
      user: userSnap.exists() ? { id: uid, ...userSnap.data() } : null,
      studentProfile: profileSnap.exists() ? { id: uid, ...profileSnap.data() } : null,
      quizAttempts: mapDocs(attemptsSnap),
      mistakes: mapDocs(mistakesSnap),
      learningProgress: mapDocs(progressSnap),
      recommendations: mapDocs(recsSnap),
      tutorSessions: mapDocs(tutorSnap)
    }
  };
}

export async function deleteMyAccount(confirmPassword) {
  const { uid, fbUser, db: firestore } = requireAuthContext();
  const providerIds = (fbUser.providerData || []).map((p) => p.providerId);

  if (providerIds.includes('password') && fbUser.email) {
    if (!confirmPassword) {
      throw new Error('Password confirmation is required to delete your account');
    }
    const credential = EmailAuthProvider.credential(fbUser.email, confirmPassword);
    await reauthenticateWithCredential(fbUser, credential);
  } else if (providerIds.includes('github.com') && githubProvider) {
    await reauthenticateWithPopup(fbUser, githubProvider);
  }

  const collectionsToPurge = [
    ['quizAttempts', 'studentId'],
    ['mistakeRecords', 'studentId'],
    ['learningProgress', 'studentId'],
    ['recommendations', 'studentId'],
    ['tutorSessions', 'studentId'],
    ['assignedAssessments', 'teacherId']
  ];

  const batch = writeBatch(firestore);
  for (const [colName, field] of collectionsToPurge) {
    const snap = await getDocs(query(collection(firestore, colName), where(field, '==', uid)));
    snap.docs.forEach((d) => batch.delete(d.ref));
  }
  await batch.commit();

  await Promise.all([
    deleteDoc(doc(firestore, 'studentProfiles', uid)).catch(() => {}),
    deleteDoc(doc(firestore, 'users', uid)).catch(() => {})
  ]);

  await deleteUser(fbUser);
  return { deleted: true };
}
