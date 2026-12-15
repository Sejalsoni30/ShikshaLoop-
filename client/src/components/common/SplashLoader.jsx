import { BrainCircuit, CheckCircle2, Lightbulb, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from './BrandLogo.jsx';

const LOOP_STEPS = [
  {
    key: 'spot',
    icon: BrainCircuit,
    ringColor: 'border-amber-400',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-200'
  },
  {
    key: 'understand',
    icon: Lightbulb,
    ringColor: 'border-mint-500',
    badgeClass: 'bg-mint-50 text-forest-900 border-mint-200'
  },
  {
    key: 'master',
    icon: CheckCircle2,
    ringColor: 'border-forest-900',
    badgeClass: 'bg-emerald-100 text-forest-950 border-emerald-300'
  }
];

export function SplashLoader({
  fading = false,
  onSkip,
  compact = false
}) {
  const { t } = useTranslation();
  const [stepIdx, setStepIdx] = useState(0);
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    const stepTimer = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % LOOP_STEPS.length);
    }, 450);

    const progressTimer = setInterval(() => {
      setProgress((prev) => (prev >= 96 ? 96 : prev + 7));
    }, 85);

    return () => {
      clearInterval(stepTimer);
      clearInterval(progressTimer);
    };
  }, []);

  const currentStep = LOOP_STEPS[stepIdx];
  const StepIcon = currentStep.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t('splash.loadingAria')}
      className={`${
        compact
          ? 'min-h-[60vh] flex items-center justify-center p-6'
          : 'fixed inset-0 z-50 flex items-center justify-center mint-grid-bg px-4 transition-all duration-300'
      } ${fading ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'}`}
    >
      <div className="w-full max-w-sm rounded-3xl border border-emerald-900/15 bg-white/95 p-6 sm:p-8 shadow-elevated backdrop-blur-md text-center space-y-6">
        {/* Orbital Learning Loop Emblem */}
        <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
          {/* Outer rotating dashed orbit */}
          <div className="absolute inset-0 rounded-full border-2 border-dashed border-mint-200 animate-orbit-reverse" />
          {/* Inner active arc with orbiting dot */}
          <div className="absolute inset-2 rounded-full border-2 border-mint-100 border-t-forest-900 border-r-mint-500 animate-orbit-slow">
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rounded-full bg-forest-900 shadow-sm ring-2 ring-white" />
          </div>

          {/* Center Brand Logo */}
          <BrandLogo size="lg" className="relative shadow-md animate-float-gentle" />
        </div>

        {/* Brand + Tagline */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-mint-50 border border-mint-200 px-3 py-0.5 text-[11px] font-bold text-forest-900">
            <Sparkles className="h-3 w-3" />
            <span>{t('brand.wbBadge')}</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-forest-950 pt-1">
            {t('brand.name')}
          </h1>
          <p className="text-xs font-semibold text-forest-700">{t('brand.tagline')}</p>
        </div>

        {/* 3-Step Mistake-to-Mastery Pill Cycle */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-center gap-1.5">
            {LOOP_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const active = idx === stepIdx;
              return (
                <div
                  key={step.key}
                  className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all duration-200 ${
                    active
                      ? `${step.badgeClass} scale-105 shadow-xs`
                      : 'bg-slate-50 text-slate-400 border-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{t(`splash.steps.${step.key}.short`)}</span>
                </div>
              );
            })}
          </div>

          <p className="text-xs font-semibold text-slate-700 min-h-[20px] flex items-center justify-center gap-1.5">
            <StepIcon className="h-3.5 w-3.5 text-forest-800 shrink-0" />
            <span>{t(`splash.steps.${currentStep.key}.message`)}</span>
          </p>

          {/* Smooth Progress Track */}
          <div className="h-2 w-full rounded-full bg-mint-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-mint-500 to-forest-900 transition-all duration-150"
              style={{ width: `${fading ? 100 : progress}%` }}
            />
          </div>
        </div>

        {onSkip && !compact && (
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-semibold text-slate-500 hover:text-forest-900 underline underline-offset-2 transition"
          >
            {t('splash.enterNow')}
          </button>
        )}
      </div>
    </div>
  );
}
