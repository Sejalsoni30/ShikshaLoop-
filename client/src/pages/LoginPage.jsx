import { ArrowRight, Github, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { PublicNavbar } from '../components/layout/PublicNavbar.jsx';
import { useAuth } from '../hooks/useAuth.js';

export function LoginPage() {
  const { t } = useTranslation();
  const { login, loginWithGithub } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await login({ email, password });
      if (!data.needsOnboarding && data.user) {
        navigate(data.user.role === 'teacher' ? '/teacher' : '/dashboard');
      }
    } catch (err) {
      setError(err?.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGithubLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      const data = await loginWithGithub();
      if (!data.needsOnboarding && data.user) {
        navigate(data.user.role === 'teacher' ? '/teacher' : '/dashboard');
      }
    } catch (err) {
      setError(err?.message || 'GitHub login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-5">
          <Card className="shadow-elevated">
            <h1 className="text-2xl font-extrabold text-forest-950">{t('auth.loginTitle')}</h1>
            <p className="text-sm text-slate-600 mt-1">{t('auth.loginSubtitle')}</p>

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
                onClick={handleGithubLogin}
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
                <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="login-email">
                  {t('auth.email')}
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-forest-800 focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="login-password">
                  {t('auth.password')}
                </label>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-forest-800 focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? t('common.loading') : t('common.login')}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-600">
              {t('auth.needAccount')}{' '}
              <Link to="/register" className="font-bold text-forest-900 underline">
                {t('common.register')}
              </Link>
            </p>
          </Card>

          <Card className="bg-mint-50/70 border-mint-200" padding="p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-forest-950">
              <ShieldCheck className="h-4 w-4 text-forest-800 shrink-0" />
              <span>{t('auth.demoAccountsTitle')} · Cloud Firestore + GitHub OAuth</span>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
