import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { CLASS_LEVELS, getSubjectsForClass, SUBJECT_LABELS } from '../../config/constants.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useLanguage } from '../../hooks/useLanguage.js';
import { Button } from '../common/Button.jsx';
import { Modal } from '../common/Modal.jsx';

export function OAuthOnboardingModal() {
  const { t } = useTranslation();
  const { lang, localize } = useLanguage();
  const { pendingOnboardingUser, completeOnboarding, logout } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('student');
  const [fullName, setFullName] = useState(pendingOnboardingUser?.displayName || '');
  const [preferredLanguage, setPreferredLanguage] = useState(lang);
  const [classLevel, setClassLevel] = useState(10);
  const [classCode, setClassCode] = useState('WB-CLS10-A');
  const [subjects, setSubjects] = useState(['Mathematics', 'Physical Science', 'Life Science']);
  const [schoolName, setSchoolName] = useState('West Bengal Model High School');
  const [guardianConsentConfirmed, setGuardianConsentConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!pendingOnboardingUser) return null;

  const availableSubjects = getSubjectsForClass(classLevel);

  const toggleSubject = (subj) => {
    setSubjects((prev) =>
      prev.includes(subj) ? (prev.length > 1 ? prev.filter((s) => s !== subj) : prev) : [...prev, subj]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await completeOnboarding({
        fullName: fullName || pendingOnboardingUser.displayName || 'Google Learner',
        role,
        preferredLanguage,
        dpdpConsent: {
          isMinorDeclared: role === 'student',
          guardianConsentConfirmed: role === 'student' ? guardianConsentConfirmed : true
        },
        ...(role === 'student'
          ? { studentMeta: { classLevel: Number(classLevel), subjects, classCode } }
          : {
              teacherMeta: {
                schoolName,
                assignedClasses: [Number(classLevel)],
                subjects,
                classCode
              }
            })
      });
      navigate(res.user.role === 'teacher' ? '/teacher' : '/dashboard');
    } catch (err) {
      setError(err?.message || 'Unable to finish profile setup');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(pendingOnboardingUser)}
      onClose={logout}
      title={t('auth.oauthOnboardingTitle')}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2 rounded-xl bg-mint-50 border border-mint-200 p-3 text-xs text-forest-950">
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>{t('auth.oauthOnboardingDesc')}</span>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          {['student', 'teacher'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`rounded-xl border py-2 text-sm font-bold min-h-[42px] ${
                role === r
                  ? 'bg-forest-900 text-white border-forest-900'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {t(`common.${r}`)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('auth.fullName')}
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm min-h-[42px]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('auth.preferredLanguage')}
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm min-h-[42px]"
            >
              <option value="en">English</option>
              <option value="bn">বাংলা</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {role === 'student' ? t('auth.classLevel') : t('auth.assignedClasses')}
            </label>
            <select
              value={classLevel}
              onChange={(e) => {
                const lvl = Number(e.target.value);
                setClassLevel(lvl);
                setSubjects(getSubjectsForClass(lvl).slice(0, 3));
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm min-h-[42px]"
            >
              {CLASS_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {t('common.classLabel', { level: lvl })}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('auth.classCode')}
            </label>
            <input
              type="text"
              value={classCode}
              onChange={(e) => setClassCode(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm min-h-[42px]"
            />
          </div>
        </div>

        {role === 'teacher' && (
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('auth.schoolName')}
            </label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm min-h-[42px]"
            />
          </div>
        )}

        <div>
          <span className="block text-xs font-bold text-slate-700 mb-1.5">{t('auth.subjects')}</span>
          <div className="flex flex-wrap gap-1.5">
            {availableSubjects.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => toggleSubject(subj)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  subjects.includes(subj)
                    ? 'bg-mint-100 border-forest-800 text-forest-950'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {localize(SUBJECT_LABELS[subj] || subj)}
              </button>
            ))}
          </div>
        </div>

        {role === 'student' && (
          <label className="flex items-start gap-2.5 rounded-xl border border-mint-200 bg-mint-50 p-3 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              required
              checked={guardianConsentConfirmed}
              onChange={(e) => setGuardianConsentConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-forest-900 shrink-0"
            />
            <span className="flex items-start gap-1.5">
              <ShieldCheck className="h-4 w-4 text-forest-900 shrink-0 mt-0.5" />
              <span>{t('auth.dpdpLabel')}</span>
            </span>
          </label>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={logout}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? t('common.loading') : t('common.save')}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </Modal>
  );
}
