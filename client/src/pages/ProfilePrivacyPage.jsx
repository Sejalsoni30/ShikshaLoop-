import { Download, Save, ShieldAlert, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { AppShell } from '../components/layout/AppShell.jsx';
import { CLASS_LEVELS, getSubjectsForClass, SUBJECT_LABELS } from '../config/constants.js';
import { useAuth } from '../hooks/useAuth.js';
import { useLanguage } from '../hooks/useLanguage.js';
import { deleteMyAccount, exportMyData } from '../services/authService.js';
import { updateStudentProfile } from '../services/dashboardService.js';

export function ProfilePrivacyPage() {
  const { t } = useTranslation();
  const { localize, setLanguage } = useLanguage();
  const { user, studentProfile, refreshProfile, clearSession } = useAuth();
  const navigate = useNavigate();

  const [classLevel, setClassLevel] = useState(studentProfile?.classLevel || 10);
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'en');
  const [subjects, setSubjects] = useState(
    studentProfile?.subjects || getSubjectsForClass(studentProfile?.classLevel || 10).slice(0, 3)
  );
  const [classCode, setClassCode] = useState(studentProfile?.classCode || 'WB-CLS10-A');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const [confirmPassword, setConfirmPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const availableSubjects = getSubjectsForClass(classLevel);

  const toggleSubject = (subj) => {
    setSubjects((prev) =>
      prev.includes(subj) ? (prev.length > 1 ? prev.filter((s) => s !== subj) : prev) : [...prev, subj]
    );
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaveMessage('');
    try {
      await updateStudentProfile({
        classLevel: Number(classLevel),
        preferredLanguage,
        subjects,
        classCode
      });
      setLanguage(preferredLanguage);
      await refreshProfile();
      setSaveMessage('Profile updated successfully.');
    } catch (err) {
      setError(err?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    setError('');
    try {
      const res = await exportMyData();
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shikshaloop-data-${user?.id || 'export'}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err?.message || 'Export failed');
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleting(true);
    setError('');
    try {
      await deleteMyAccount(confirmPassword);
      clearSession();
      navigate('/');
    } catch (err) {
      setError(err?.message || 'Account deletion failed');
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-extrabold text-forest-950">{t('privacy.title')}</h1>
          <p className="text-sm text-slate-600 mt-1">{t('privacy.subtitle')}</p>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-900">
            {error}
          </div>
        )}
        {saveMessage && (
          <div className="rounded-xl border border-mint-200 bg-mint-50 p-3.5 text-sm text-forest-950">
            {saveMessage}
          </div>
        )}

        {user?.role === 'student' && (
          <Card>
            <h2 className="text-base font-bold text-slate-900 mb-4">{t('privacy.profileSection')}</h2>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {t('auth.classLevel')}
                  </label>
                  <select
                    value={classLevel}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setClassLevel(next);
                      setSubjects(getSubjectsForClass(next).slice(0, 3));
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm min-h-[44px]"
                  >
                    {CLASS_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {t('common.classLabel', { level: lvl })}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {t('auth.preferredLanguage')}
                  </label>
                  <select
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm min-h-[44px]"
                  >
                    <option value="en">English</option>
                    <option value="bn">বাংলা</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {t('auth.classCode')}
                  </label>
                  <input
                    type="text"
                    value={classCode}
                    onChange={(e) => setClassCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm min-h-[44px]"
                  />
                </div>
              </div>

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
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold min-h-[36px] ${
                          selected
                            ? 'bg-mint-100 border-forest-800 text-forest-950'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        {localize(SUBJECT_LABELS[subj] || subj)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? t('common.loading') : t('common.save')}
              </Button>
            </form>
          </Card>
        )}

        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">{t('privacy.exportBtn')}</h2>
            <p className="text-xs text-slate-600 mt-1">{t('landing.dpdpStrip')}</p>
          </div>
          <Button variant="secondary" onClick={handleExport}>
            <Download className="h-4 w-4" />
            {t('privacy.exportBtn')}
          </Button>
        </Card>

        <Card className="border-red-200 bg-red-50/40">
          <div className="flex items-start gap-2.5 text-red-900">
            <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold">{t('privacy.deleteSection')}</h2>
              <p className="text-xs text-red-800 mt-1">{t('privacy.deleteWarning')}</p>
            </div>
          </div>

          <form onSubmit={handleDeleteAccount} className="mt-4 flex flex-col sm:flex-row gap-3">
            {user?.authProvider === 'password' && (
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('privacy.confirmPassword')}
                className="flex-1 rounded-xl border border-red-200 bg-white px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            )}
            <Button type="submit" variant="danger" disabled={deleting}>
              <Trash2 className="h-4 w-4" />
              {t('privacy.deleteBtn')}
            </Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
