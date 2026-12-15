import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { OAuthOnboardingModal } from './components/auth/OAuthOnboardingModal.jsx';
import { SplashLoader } from './components/common/SplashLoader.jsx';
import { useAuth } from './hooks/useAuth.js';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

const StudentDashboardPage = lazy(() =>
  import('./pages/StudentDashboardPage.jsx').then((m) => ({ default: m.StudentDashboardPage }))
);
const QuizPage = lazy(() =>
  import('./pages/QuizPage.jsx').then((m) => ({ default: m.QuizPage }))
);
const MistakeAnalysisPage = lazy(() =>
  import('./pages/MistakeAnalysisPage.jsx').then((m) => ({ default: m.MistakeAnalysisPage }))
);
const AiTutorPage = lazy(() =>
  import('./pages/AiTutorPage.jsx').then((m) => ({ default: m.AiTutorPage }))
);
const LearningRoadmapPage = lazy(() =>
  import('./pages/LearningRoadmapPage.jsx').then((m) => ({ default: m.LearningRoadmapPage }))
);
const TeacherDashboardPage = lazy(() =>
  import('./pages/TeacherDashboardPage.jsx').then((m) => ({ default: m.TeacherDashboardPage }))
);
const ProfilePrivacyPage = lazy(() =>
  import('./pages/ProfilePrivacyPage.jsx').then((m) => ({ default: m.ProfilePrivacyPage }))
);

function PageLoader() {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <SplashLoader compact />
    </div>
  );
}

function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user, initializing } = useAuth();

  if (initializing) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={user?.role === 'teacher' ? '/teacher' : '/dashboard'} replace />;
  }

  return children;
}

export default function App() {
  const { initializing } = useAuth();
  const [introActive, setIntroActive] = useState(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem('sl_intro_seen') !== '1';
  });
  const [minTimeDone, setMinTimeDone] = useState(!introActive);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    if (!introActive) return;
    const timer = setTimeout(() => {
      setMinTimeDone(true);
    }, 1350);
    return () => clearTimeout(timer);
  }, [introActive]);

  useEffect(() => {
    if (!introActive || !minTimeDone || initializing) return;
    setFadingOut(true);
    const fadeTimer = setTimeout(() => {
      sessionStorage.setItem('sl_intro_seen', '1');
      setIntroActive(false);
    }, 280);
    return () => clearTimeout(fadeTimer);
  }, [introActive, minTimeDone, initializing]);

  const handleSkipIntro = () => {
    setFadingOut(true);
    setTimeout(() => {
      sessionStorage.setItem('sl_intro_seen', '1');
      setIntroActive(false);
    }, 200);
  };

  return (
    <Suspense fallback={<PageLoader />}>
      {introActive && (
        <SplashLoader fading={fadingOut} onSkip={!initializing ? handleSkipIntro : undefined} />
      )}
      <OAuthOnboardingModal />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/quiz"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <QuizPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/mistakes"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <MistakeAnalysisPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tutor"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <AiTutorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/roadmap"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <LearningRoadmapPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher"
          element={
            <ProtectedRoute allowedRoles={['teacher']}>
              <TeacherDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={['student', 'teacher']}>
              <ProfilePrivacyPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
