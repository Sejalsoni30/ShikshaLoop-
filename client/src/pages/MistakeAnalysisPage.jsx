import {
  BrainCircuit,
  History,
  MessageSquareHeart,
  PlayCircle,
  Search
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CategoryBreakdownChart } from '../components/charts/CategoryBreakdownChart.jsx';
import { MistakeTrendChart } from '../components/charts/MistakeTrendChart.jsx';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { DemoModeBadge } from '../components/common/DemoModeBadge.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton.jsx';
import { Modal } from '../components/common/Modal.jsx';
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
import {
  fetchMistakeAnalytics,
  fetchMistakeDetail,
  fetchMistakes
} from '../services/mistakeService.js';

export function MistakeAnalysisPage() {
  const { t } = useTranslation();
  const { aiStatus } = useAuth();
  const { localize } = useLanguage();

  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');

  const {
    data: analytics,
    loading: analyticsLoading,
    error: analyticsError,
    refetch: refetchAnalytics
  } = useAsyncData(fetchMistakeAnalytics, []);

  const {
    data: mistakesData,
    loading: listLoading,
    error: listError,
    refetch: refetchList
  } = useAsyncData(
    () => fetchMistakes({ subject, category, status, search, limit: 30 }),
    [subject, category, status, search]
  );

  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const openMistakeChain = async (mistakeId) => {
    setDetailLoading(true);
    try {
      const res = await fetchMistakeDetail(mistakeId);
      setSelectedDetail(res.data);
    } finally {
      setDetailLoading(false);
    }
  };

  const loading = analyticsLoading || listLoading;
  const error = analyticsError || listError;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-950">
              {t('mistakes.title')}
            </h1>
            <p className="text-sm text-slate-600 mt-1">{t('mistakes.subtitle')}</p>
          </div>
          <DemoModeBadge isDemoMode={aiStatus?.isDemoMode} />
        </div>

        {/* Filter Bar */}
        <Card padding="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('mistakes.filters.searchPlaceholder')}
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm min-h-[42px]"
              />
            </div>

            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm min-h-[42px]"
            >
              <option value="">{t('mistakes.filters.allSubjects')}</option>
              {(analytics?.subjects || []).map((subj) => (
                <option key={subj} value={subj}>
                  {localize(SUBJECT_LABELS[subj] || subj)}
                </option>
              ))}
            </select>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm min-h-[42px]"
            >
              <option value="">{t('mistakes.filters.allCategories')}</option>
              {Object.entries(MISTAKE_CATEGORY_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {localize(meta)}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm min-h-[42px]"
            >
              <option value="">{t('mistakes.filters.allStatuses')}</option>
              {Object.entries(IMPROVEMENT_STATUS_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {localize(meta)}
                </option>
              ))}
            </select>
          </div>
        </Card>

        {loading && <LoadingSkeleton rows={4} />}
        {!loading && error && (
          <ErrorBanner
            message={error}
            onRetry={() => {
              refetchAnalytics();
              refetchList();
            }}
          />
        )}

        {!loading && !error && analytics && (
          <>
            {/* Charts Row */}
            {analytics.totalMistakes > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <Card className="lg:col-span-7">
                  <h2 className="text-base font-bold text-slate-900 mb-3">
                    {t('mistakes.trendChartTitle')}
                  </h2>
                  <MistakeTrendChart data={analytics.trendSeries} />
                </Card>

                <Card className="lg:col-span-5">
                  <h2 className="text-base font-bold text-slate-900 mb-3">
                    {t('mistakes.categoryChartTitle')}
                  </h2>
                  <CategoryBreakdownChart categoryCounts={analytics.categoryCounts} />
                </Card>
              </div>
            )}

            {/* Recurring Concepts Highlight */}
            {analytics.recurringConcepts?.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {analytics.recurringConcepts.slice(0, 3).map((rc) => (
                  <Card key={`${rc.subject}-${rc.conceptTag}`} className="bg-mint-50/50 border-mint-200" padding="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-forest-900">
                        {localize(SUBJECT_LABELS[rc.subject] || rc.subject)}
                      </span>
                      <StatusBadge tone={rc.unresolvedCount > 0 ? 'amber' : 'green'}>
                        {rc.count} errors
                      </StatusBadge>
                    </div>
                    <p className="text-sm font-bold text-slate-900 mt-1">{rc.topic}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{rc.conceptTag}</p>
                  </Card>
                ))}
              </div>
            )}

            {/* Mistake List */}
            {mistakesData?.items?.length > 0 ? (
              <div className="space-y-3">
                {mistakesData.items.map((m) => {
                  const catMeta = MISTAKE_CATEGORY_META[m.mistakeCategory];
                  const statusMeta = IMPROVEMENT_STATUS_META[m.improvementStatus];

                  return (
                    <Card key={m._id} className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-forest-950">
                            {localize(SUBJECT_LABELS[m.subject] || m.subject)} · {m.topic}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500">
                            #{m.conceptTag}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${catMeta?.color || ''}`}>
                            {localize(catMeta)}
                          </span>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta?.badgeClass || ''}`}>
                            {localize(statusMeta)}
                          </span>
                        </div>
                      </div>

                      <p className="text-sm sm:text-base font-bold text-slate-900">{m.questionText}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="rounded-xl bg-red-50/70 border border-red-200 px-3 py-2">
                          <span className="font-semibold text-red-900">{t('mistakes.submitted')}: </span>
                          <span className="font-bold text-slate-900">{m.submittedAnswer}</span>
                        </div>
                        <div className="rounded-xl bg-mint-50 border border-mint-200 px-3 py-2">
                          <span className="font-semibold text-forest-900">{t('mistakes.correct')}: </span>
                          <span className="font-bold text-forest-950">{m.correctAnswer}</span>
                        </div>
                      </div>

                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 leading-relaxed">
                        <span className="font-bold text-slate-900">{t('mistakes.whyWrong')}: </span>
                        {localize(m.misconceptionExplanation)}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 font-medium">
                          <span>
                            {t('mistakes.previousCount', { count: m.previousMistakesOnConcept })}
                          </span>
                          <span>·</span>
                          <span>
                            {t('mistakes.confidence', {
                              percent: Math.round((m.classificationConfidence || 0) * 100)
                            })}
                          </span>
                          <span>·</span>
                          <span>{m.classificationSource}</span>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {m.linkedMistakeIds?.length > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openMistakeChain(m._id)}
                            >
                              <History className="h-3.5 w-3.5" />
                              {t('mistakes.linkedHistory', { count: m.linkedMistakeIds.length })}
                            </Button>
                          )}
                          <Link to={`/quiz?subject=${encodeURIComponent(m.subject)}&topic=${encodeURIComponent(m.topic)}`}>
                            <Button variant="outline" size="sm">
                              <PlayCircle className="h-3.5 w-3.5" />
                              Practice
                            </Button>
                          </Link>
                          <Link to={`/tutor?mistakeId=${m._id}`}>
                            <Button size="sm">
                              <MessageSquareHeart className="h-3.5 w-3.5" />
                              {t('quiz.explainWithTutor')}
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={BrainCircuit}
                title={t('mistakes.emptyTitle')}
                description={t('mistakes.emptyDesc')}
                action={
                  <Link to="/quiz">
                    <Button size="sm">{t('dashboard.startQuiz')}</Button>
                  </Link>
                }
              />
            )}
          </>
        )}

        <Modal
          open={Boolean(selectedDetail) || detailLoading}
          onClose={() => setSelectedDetail(null)}
          title={selectedDetail ? `Concept Chain: ${selectedDetail.conceptTag}` : 'Loading...'}
        >
          {detailLoading && <LoadingSkeleton rows={2} />}
          {selectedDetail && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                Root Cause: <strong>{selectedDetail.primaryRootCategory}</strong> · Total Prior
                Errors: <strong>{selectedDetail.previousMistakesOnConcept}</strong>
              </p>
              {(selectedDetail.linkedMistakeIds || []).map((prev) => (
                <div
                  key={prev._id}
                  className="rounded-xl border border-slate-200 p-3 text-xs space-y-1"
                >
                  <div className="flex justify-between">
                    <span className="font-bold text-slate-900">
                      {new Date(prev.occurredAt).toLocaleString()}
                    </span>
                    <StatusBadge tone="amber">{prev.improvementStatus}</StatusBadge>
                  </div>
                  <p>
                    Submitted: <strong>{prev.submittedAnswer}</strong> (Correct:{' '}
                    <strong>{prev.correctAnswer}</strong>)
                  </p>
                </div>
              ))}
            </div>
          )}
        </Modal>
      </div>
    </AppShell>
  );
}
