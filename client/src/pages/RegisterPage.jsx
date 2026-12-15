import { ArrowRight, Github, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { PublicNavbar } from '../components/layout/PublicNavbar.jsx';
import {
  CLASS_LEVELS,
  getSubjectsForClass,
  SUBJECT_LABELS
} from '../config/constants.js';
import { useAuth } from '../hooks/useAuth.js';
import { useLanguage } from '../hooks/useLanguage.js';

export function RegisterPage() {
  const { t } = useTranslation();
  const { lang, localize } = useLanguage();
  const { register, loginWithGithub } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState(lang);
  const [classLevel, setClassLevel] = useState(10);
  const [classCode, setClassCode] = useState('WB-CLS10-A');
  const [subjects, setSubjects] = useState(['Mathematics', 'Physical Science', 'Life Science']);
  const [schoolName, setSchoolName] = useState('West Bengal Model High School');
  const [guardianConsentConfirmed, setGuardianConsentConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const availableSubjects = getSubjectsForClass(classLevel);

  const handleClassChange = (nextClass) => {
    const level = Number(nextClass);
    setClassLevel(level);
    const validForBand = getSubjectsForClass(level);
    setSubjects(validForBand.slice(0, 3));
  };

  const toggleSubject = (subj) => {
    setSubjects((prev) =>
      prev.includes(subj) ? (prev.length > 1 ? prev.filter((s) => s !== subj) : prev) : [...prev, subj]
    );
  };

  const handleGithubSignup = async () => {
    setError('');
    setSubmitting(true);
    try {
      const data = await loginWithGithub();
      if (!data.needsOnboarding && data.user) {
        navigate(data.user.role === 'teacher' ? '/teacher' : '/dashboard');
      }
    } catch (err) {
      setError(err?.message || 'GitHub sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        fullName,
        email,
        password,
        role,
        preferredLanguage,
        dpdpConsent: {
          isMinorDeclared: role === 'student',
          guardianConsentConfirmed: role === 'student' ? guardianConsentConfirmed : true
        },
        ...(role === 'student'
          ? {
              studentMeta: {
                classLevel: Number(classLevel),
                subjects,
                classCode
              }
            }
          : {
              teacherMeta: {
                schoolName,
                assignedClasses: [Number(classLevel)],
                subjects,
                classCode
              }
            })
      };

      const data = await register(payload);
      navigate(data.user.role === 'teacher' ? '/teacher' : '/dashboard');
    } catch (err) {
      setError(err?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <Card className="w-full max-w-xl shadow-elevated">
          <h1 className="text-2xl font-extrabold text-forest-950">{t('auth.registerTitle')}</h1>
          <p className="text-sm text-slate-600 mt-1">{t('auth.registerSubtitle')}</p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
            >
              {error}
            </div>
          )}

          <div className="mt-5">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={handleGithubSignup}
              className="w-full border-slate-300 bg-slate-900 text-white hover:bg-slate-800 hover:text-white"
            >
              <Github className="h-4 w-4" />
              {t('auth.continueWithGithub')}
            </Button>
          </div>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2.5 text-slate-500 font-medium">
                {t('auth.orDivider')}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <span className="block text-xs font-bold text-slate-700 mb-1.5">{t('auth.roleLabel')}</span>
              <div className="grid grid-cols-2 gap-2">
                {['student', 'teacher'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-xl border py-2.5 text-sm font-bold min-h-[44px] transition ${
                      role === r
                        ? 'bg-forest-900 text-white border-forest-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-mint-50'
                    }`}
                  >
                    {t(`common.${r}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="reg-name">
                  {t('auth.fullName')}
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="reg-lang">
                  {t('auth.preferredLanguage')}
                </label>
                <select
                  id="reg-lang"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm min-h-[44px]"
                >
                  <option value="en">English</option>
                  <option value="bn">বাংলা (Bengali)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="reg-email">
                  {t('auth.email')}
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="reg-password">
                  {t('auth.password')}
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="reg-class">
                  {role === 'student' ? t('auth.classLevel') : t('auth.assignedClasses')}
                </label>
                <select
                  id="reg-class"
                  value={classLevel}
                  onChange={(e) => handleClassChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm min-h-[44px]"
                >
                  {CLASS_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {t('common.classLabel', { level: lvl })} ({lvl <= 10 ? 'WBBSE' : 'WBCHSE'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="reg-code">
                  {t('auth.classCode')}
                </label>
                <input
                  id="reg-code"
                  type="text"
                  value={classCode}
                  onChange={(e) => setClassCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
            </div>

            {role === 'teacher' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="reg-school">
                  {t('auth.schoolName')}
                </label>
                <input
                  id="reg-school"
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
            )}

            <div>
              <span className="block text-xs font-bold text-slate-700 mb-2">{t('auth.subjects')}</span>
              <div className="flex flex-wrap gap-2">
                {availableSubjects.map((subj) => {
                  const selected = subjects.includes(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleSubject(subj)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition min-h-[36px] ${
                        selected
                          ? 'bg-mint-100 border-forest-800 text-forest-950'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {localize(SUBJECT_LABELS[subj] || subj)}
                    </button>
                  );
                })}
              </div>
            </div>

            {role === 'student' && (
              <label className="flex items-start gap-3 rounded-xl border border-mint-200 bg-mint-50/70 p-3.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={guardianConsentConfirmed}
                  onChange={(e) => setGuardianConsentConfirmed(e.target.checked)}
                  required
                  className="mt-0.5 h-4 w-4 accent-forest-900 shrink-0"
                />
                <span className="leading-relaxed flex items-start gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-forest-900 shrink-0 mt-0.5" />
                  <span>{t('auth.dpdpLabel')}</span>
                </span>
              </label>
            )}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? t('common.loading') : t('common.register')}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600">
            {t('auth.alreadyHaveAccount')}{' '}
            <Link to="/login" className="font-bold text-forest-900 underline">
              {t('common.login')}
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
}
