import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpenCheck,
  BrainCircuit,
  ClipboardList,
  Flame,
  MessageSquareHeart,
  Target
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { WeeklyProgressChart } from '../components/charts/WeeklyProgressChart.jsx';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { AppShell } from '../components/layout/AppShell.jsx';
import {
  IMPROVEMENT_STATUS_META,
  MISTAKE_CATEGORY_META,
  SUBJECT_LABELS
} from '../config/constants.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useAuth } from '../hooks/useAuth.js';
import { useLanguage } from '../hooks/useLanguage.js';
import { fetchStudentDashboard } from '../services/dashboardService.js';

export function StudentDashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { localize } = useLanguage();
  const { data, loading, error, refetch } = useAsyncData(fetchStudentDashboard, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-950">
              {t('dashboard.welcome', { name: user?.fullName || '' })}
            </h1>
            <p className="text-sm text-slate-600 mt-1">{t('dashboard.subtitle')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/quiz">
              <Button size="sm">
                <BookOpenCheck className="h-4 w-4" />
                {t('dashboard.startQuiz')}
              </Button>
            </Link>
            <Link to="/tutor">
              <Button variant="secondary" size="sm">
                <MessageSquareHeart className="h-4 w-4" />
                {t('dashboard.openTutor')}
              </Button>
            </Link>
          </div>
        </div>

        {loading && <LoadingSkeleton rows={4} />}
        {!loading && error && <ErrorBanner message={error} onRetry={refetch} />}

        {!loading && !error && data && (
          <>
            {/* KPI Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <Card>
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                  <span>{t('dashboard.totalAttempted')}</span>
                  <Target className="h-4 w-4 text-forest-700" />
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                  {data.summary.totalQuestionsAttempted}
                </p>
              </Card>

              <Card>
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                  <span>{t('dashboard.overallAccuracy')}</span>
                  <Award className="h-4 w-4 text-forest-700" />
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-forest-900 mt-2">
                  {data.summary.overallAccuracy}%
                </p>
              </Card>

              <Card>
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                  <span>{t('dashboard.learningStreak')}</span>
                  <Flame className="h-4 w-4 text-amber-600" />
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                  {t('dashboard.streakDays', { count: data.summary.learningStreak })}
                </p>
              </Card>

              <Card>
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                  <span>{t('dashboard.activeMistakes')}</span>
                  <BrainCircuit className="h-4 w-4 text-rose-700" />
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-rose-800 mt-2">
                  {data.summary.activeMistakesCount}
                </p>
              </Card>
            </div>

            {/* Assigned Assessments from Teacher */}
            {data.pendingAssessments?.length > 0 && (
              <Card className="bg-mint-50 border-mint-200">
                <div className="flex items-center gap-2 text-forest-950 font-bold text-sm mb-3">
                  <ClipboardList className="h-4 w-4" />
                  <span>{t('dashboard.assignedByTeacher')}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {data.pendingAssessments.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-white border border-mint-200 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-slate-900 truncate">{item.title}</p>
                        <p className="text-xs text-slate-600">
                          {localize(SUBJECT_LABELS[item.subject] || item.subject)} · {item.topic} ·{' '}
                          {item.questionCount} Qs
                        </p>
                      </div>
                      <Link to={`/quiz?assignmentId=${item.id}`}>
                        <Button size="sm">Start</Button>
                      </Link>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Chart + Recommended Next Step */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-7">
                <h2 className="text-base font-bold text-slate-900 mb-4">
                  {t('dashboard.weeklyProgress')}
                </h2>
                {data.summary.totalQuestionsAttempted === 0 ? (
                  <EmptyState
                    title={t('dashboard.emptyTitle')}
                    description={t('dashboard.emptyDesc')}
                    action={
                      <Link to="/quiz">
                        <Button size="sm">{t('dashboard.startQuiz')}</Button>
                      </Link>
                    }
                  />
                ) : (
                  <WeeklyProgressChart data={data.weeklyProgress} />
                )}
              </Card>

              <Card className="lg:col-span-5 flex flex-col justify-between bg-mint-50/40 border-mint-200">
                <div>
                  <StatusBadge tone="mint">{t('dashboard.recommendedNext')}</StatusBadge>
                  {data.recommendedNextLesson ? (
                    <div className="mt-3 space-y-2">
                      <h2 className="text-lg font-extrabold text-forest-950">
                        {localize(SUBJECT_LABELS[data.recommendedNextLesson.subject] || data.recommendedNextLesson.subject)} —{' '}
                        {data.recommendedNextLesson.topic}
                      </h2>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {localize(data.recommendedNextLesson.reason)}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600 mt-3">{t('common.noData')}</p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <Link to="/roadmap">
                    <Button size="sm">
                      {t('nav.roadmap')}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/quiz">
                    <Button variant="outline" size="sm">
                      {t('dashboard.startQuiz')}
                    </Button>
                  </Link>
                </div>
              </Card>
            </div>

            {/* Strong & Weak Subjects + Recent Mistakes */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-5 space-y-5">
                <div>
                  <h2 className="text-sm font-bold text-forest-950 mb-2">
                    {t('dashboard.strongSubjects')}
                  </h2>
                  {data.strongSubjects?.length > 0 ? (
                    <div className="space-y-2">
                      {data.strongSubjects.map((s) => (
                        <div
                          key={s.subject}
                          className="flex items-center justify-between rounded-xl bg-mint-50 border border-mint-200 px-3 py-2 text-sm"
                        >
                          <span className="font-semibold text-slate-900">
                            {localize(SUBJECT_LABELS[s.subject] || s.subject)}
                          </span>
                          <span className="font-bold text-forest-900">{s.masteryScore}%</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">{t('common.noData')}</p>
                  )}
                </div>

                <div>
                  <h2 className="text-sm font-bold text-amber-900 mb-2">
                    {t('dashboard.weakSubjects')}
                  </h2>
                  {data.weakSubjects?.length > 0 ? (
                    <div className="space-y-2">
                      {data.weakSubjects.map((s) => (
                        <div
                          key={s.subject}
                          className="flex items-center justify-between rounded-xl bg-amber-50/70 border border-amber-200 px-3 py-2 text-sm"
                        >
                          <span className="font-semibold text-slate-900">
                            {localize(SUBJECT_LABELS[s.subject] || s.subject)}
                          </span>
                          <span className="font-bold text-amber-900">
                            {s.masteryScore}% · {s.unresolvedMistakes} mistakes
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">{t('common.noData')}</p>
                  )}
                </div>
              </Card>

              <Card className="lg:col-span-7">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="text-base font-bold text-slate-900">
                    {t('dashboard.recentMistakes')}
                  </h2>
                  <Link to="/mistakes" className="text-xs font-bold text-forest-900 underline">
                    {t('dashboard.viewAllMistakes')}
                  </Link>
                </div>

                {data.recentMistakes?.length > 0 ? (
                  <div className="space-y-3">
                    {data.recentMistakes.map((m) => {
                      const catMeta = MISTAKE_CATEGORY_META[m.mistakeCategory];
                      const statusMeta = IMPROVEMENT_STATUS_META[m.improvementStatus];
                      return (
                        <div
                          key={m._id}
                          className="rounded-xl border border-slate-200 p-3.5 space-y-2 hover:border-mint-200 transition"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-700">
                              {localize(SUBJECT_LABELS[m.subject] || m.subject)} · {m.topic}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${catMeta?.color || ''}`}>
                                {localize(catMeta)}
                              </span>
                              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusMeta?.badgeClass || ''}`}>
                                {localize(statusMeta)}
                              </span>
                            </div>
                          </div>
                          <p className="text-sm font-medium text-slate-900 line-clamp-2">
                            {m.questionText}
                          </p>
                          <p className="text-xs text-slate-600">{localize(m.misconceptionExplanation)}</p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    icon={AlertCircle}
                    title={t('mistakes.emptyTitle')}
                    description={t('dashboard.emptyDesc')}
                  />
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
