import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  Compass,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  XCircle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { Footer } from '../components/layout/Footer.jsx';
import { PublicNavbar } from '../components/layout/PublicNavbar.jsx';
import { useAuth } from '../hooks/useAuth.js';

export function LandingPage() {
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuth();
  const ctaLink = isAuthenticated ? (user?.role === 'teacher' ? '/teacher' : '/dashboard') : '/register';

  const features = [
    {
      icon: BrainCircuit,
      title: t('landing.features.memoryTitle'),
      desc: t('landing.features.memoryDesc'),
      tag: 'Core Differentiator #1'
    },
    {
      icon: Compass,
      title: t('landing.features.adaptiveTitle'),
      desc: t('landing.features.adaptiveDesc'),
      tag: 'Core Differentiator #2'
    },
    {
      icon: MessageSquareHeart,
      title: t('landing.features.tutorTitle'),
      desc: t('landing.features.tutorDesc'),
      tag: 'EN & বাংলা'
    },
    {
      icon: BarChart3,
      title: t('landing.features.teacherTitle'),
      desc: t('landing.features.teacherDesc'),
      tag: 'Classes 5–12'
    }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="mint-grid-bg border-b border-emerald-900/10 py-12 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <StatusBadge tone="mint">
                <Sparkles className="h-3.5 w-3.5" />
                {t('landing.heroEyebrow')}
              </StatusBadge>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-forest-950 tracking-tight leading-tight">
                {t('landing.heroTitle')}
              </h1>

              <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-2xl">
                {t('landing.heroSubtitle')}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link to={ctaLink}>
                  <Button size="lg" className="w-full sm:w-auto">
                    {t('landing.ctaStart')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                {!isAuthenticated && (
                  <Link to="/login">
                    <Button variant="outline" size="lg" className="w-full sm:w-auto">
                      {t('landing.ctaLogin')}
                    </Button>
                  </Link>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-semibold text-forest-900">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-forest-700" /> WBBSE & WBCHSE Aligned
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-forest-700" /> English & বাংলা UI + Tutor
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-forest-700" /> DPDP Minor Privacy Ready
                </span>
              </div>
            </div>

            {/* Product Preview Card */}
            <div className="lg:col-span-5" id="preview">
              <Card className="bg-white border-emerald-900/15 shadow-elevated space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-forest-700">
                      {t('landing.previewBadge')}
                    </p>
                    <h2 className="text-base font-bold text-slate-900 mt-0.5">
                      {t('landing.previewTitle')}
                    </h2>
                  </div>
                  <StatusBadge tone="amber">Repeated ×2</StatusBadge>
                </div>

                <div className="rounded-xl bg-red-50/70 border border-red-200 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-red-900">Class 10 · Mathematics</span>
                    <StatusBadge tone="red">Formula Confusion</StatusBadge>
                  </div>
                  <p className="text-xs text-slate-800 font-medium">
                    Q: Discriminant of 2x² - 4x + 3 = 0?
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-white px-2.5 py-1.5 border border-red-200 text-red-900">
                      <XCircle className="inline h-3.5 w-3.5 mr-1" /> Student: <strong>b² + 4ac = 40</strong>
                    </div>
                    <div className="rounded-lg bg-mint-50 px-2.5 py-1.5 border border-mint-200 text-forest-900">
                      <CheckCircle2 className="inline h-3.5 w-3.5 mr-1" /> Correct: <strong>b² - 4ac = -8</strong>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-mint-50 border border-mint-200 p-3.5 space-y-2">
                  <p className="text-xs font-bold text-forest-900 flex items-center gap-1.5">
                    <MessageSquareHeart className="h-4 w-4" /> Socratic Tutor Hint (EN / বাংলা)
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    “Notice you added 4ac instead of subtracting! In ax² + bx + c = 0, what happens to the sign inside b² - 4ac when c is positive?”
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-600 font-medium">Concept Mastery Gate</span>
                  <span className="font-bold text-forest-900">85%+ across ≥ 2 days</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-mint-100 overflow-hidden">
                  <div className="h-full w-3/4 rounded-full bg-forest-800 transition-all" />
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Problem vs Solution */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-red-200/80 bg-red-50/30">
              <StatusBadge tone="red">The Problem</StatusBadge>
              <h2 className="text-xl font-bold text-slate-900 mt-3">{t('landing.problemTitle')}</h2>
              <p className="text-sm text-slate-700 mt-2 leading-relaxed">{t('landing.problemDesc')}</p>
            </Card>
            <Card className="border-mint-200 bg-mint-50/60">
              <StatusBadge tone="green">The ShikshaLoop Way</StatusBadge>
              <h2 className="text-xl font-bold text-forest-950 mt-3">{t('landing.solutionTitle')}</h2>
              <p className="text-sm text-slate-700 mt-2 leading-relaxed">{t('landing.solutionDesc')}</p>
            </Card>
          </div>
        </section>

        {/* Features Grid */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-12 sm:pb-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <Card key={feat.title} className="hover:shadow-elevated transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint-100 text-forest-900">
                      <Icon className="h-5 w-5" />
                    </div>
                    <StatusBadge tone="mint">{feat.tag}</StatusBadge>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{feat.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{feat.desc}</p>
                </Card>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
