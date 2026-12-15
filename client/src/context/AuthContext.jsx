import { onAuthStateChanged } from 'firebase/auth';
import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { auth } from '../config/firebase.js';
import * as authService from '../services/authService.js';
import { ensureCuratedCurriculumSeeded } from '../services/firestoreBootstrap.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { i18n } = useTranslation();
  const [user, setUser] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [pendingOnboardingUser, setPendingOnboardingUser] = useState(null);
  const [aiStatus, setAiStatus] = useState({ mode: 'demo', isDemoMode: true, provider: 'gemini' });
  const [initializing, setInitializing] = useState(true);

  const syncLanguage = useCallback(
    (preferredLanguage) => {
      if (preferredLanguage && i18n.language !== preferredLanguage) {
        i18n.changeLanguage(preferredLanguage);
      }
    },
    [i18n]
  );

  useEffect(() => {
    authService
      .fetchHealth()
      .then((res) => {
        if (res?.data?.aiStatus) setAiStatus(res.data.aiStatus);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!auth) {
      setInitializing(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setStudentProfile(null);
        setPendingOnboardingUser(null);
        setInitializing(false);
        return;
      }

      try {
        await ensureCuratedCurriculumSeeded();
        const records = await authService.loadUserRecords(fbUser.uid);
        if (records.user) {
          setUser(records.user);
          setStudentProfile(records.studentProfile);
          setPendingOnboardingUser(null);
          syncLanguage(records.user.preferredLanguage);
        } else {
          setUser(null);
          setStudentProfile(null);
          setPendingOnboardingUser({
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: fbUser.displayName || ''
          });
        }
      } catch {
        setUser(null);
        setStudentProfile(null);
      } finally {
        setInitializing(false);
      }
    });

    return () => unsubscribe();
  }, [syncLanguage]);

  const login = useCallback(
    async (credentials) => {
      const res = await authService.loginWithEmail(credentials);
      if (res.needsOnboarding) {
        setPendingOnboardingUser(res.firebaseUser);
      } else {
        setUser(res.user);
        setStudentProfile(res.studentProfile);
        setPendingOnboardingUser(null);
        syncLanguage(res.user?.preferredLanguage);
      }
      return res;
    },
    [syncLanguage]
  );

  const register = useCallback(
    async (payload) => {
      const res = await authService.registerWithEmail(payload);
      setUser(res.user);
      setStudentProfile(res.studentProfile);
      setPendingOnboardingUser(null);
      syncLanguage(res.user?.preferredLanguage);
      return res;
    },
    [syncLanguage]
  );

  const loginWithGithub = useCallback(async () => {
    const res = await authService.loginWithGithub();
    if (res.needsOnboarding) {
      setPendingOnboardingUser(res.firebaseUser);
    } else {
      setUser(res.user);
      setStudentProfile(res.studentProfile);
      setPendingOnboardingUser(null);
      syncLanguage(res.user?.preferredLanguage);
    }
    return res;
  }, [syncLanguage]);

  const completeOnboarding = useCallback(
    async (payload) => {
      const res = await authService.completeOAuthOnboarding(payload);
      setUser(res.user);
      setStudentProfile(res.studentProfile);
      setPendingOnboardingUser(null);
      syncLanguage(res.user?.preferredLanguage);
      return res;
    },
    [syncLanguage]
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    setStudentProfile(null);
    setPendingOnboardingUser(null);
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
    setStudentProfile(null);
    setPendingOnboardingUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth?.currentUser) return null;
    const records = await authService.loadUserRecords(auth.currentUser.uid);
    if (records.user) {
      setUser(records.user);
      setStudentProfile(records.studentProfile);
      syncLanguage(records.user.preferredLanguage);
    }
    return records;
  }, [syncLanguage]);

  const value = useMemo(
    () => ({
      user,
      studentProfile,
      pendingOnboardingUser,
      aiStatus,
      initializing,
      isAuthenticated: Boolean(user),
      login,
      register,
      loginWithGithub,
      completeOnboarding,
      logout,
      clearSession,
      setStudentProfile,
      refreshProfile
    }),
    [
      user,
      studentProfile,
      pendingOnboardingUser,
      aiStatus,
      initializing,
      login,
      register,
      loginWithGithub,
      completeOnboarding,
      logout,
      clearSession,
      refreshProfile
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
