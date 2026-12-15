import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Play,
  Sparkles
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton.jsx';
import { Modal } from '../components/common/Modal.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { AppShell } from '../components/layout/AppShell.jsx';
import { SUBJECT_LABELS } from '../config/constants.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useLanguage } from '../hooks/useLanguage.js';
import {
  fetchLesson,
  fetchRoadmap,
  startPersonalizedPractice
} from '../services/roadmapService.js';

export function LearningRoadmapPage() {
  const { t } = useTranslation();
  const { localize } = useLanguage();
  const navigate = useNavigate();

  const { data, loading, error, refetch } = useAsyncData(fetchRoadmap, []);
  const [startingPractice, setStartingPractice] = useState(false);
  const [practiceError, setPracticeError] = useState('');
  const [activeLesson, setActiveLesson] = useState(null);

  const launchPersonalizedPractice = async (subject, topic) => {
    setStartingPractice(true);
    setPracticeError('');
    try {
      const res = await startPersonalizedPractice({
        ...(subject ? { subject } : {}),
        ...(topic ? { topic } : {}),
        questionCount: 6
      });
      navigate('/quiz', { state: { preloadedQuiz: res.data } });
    } catch (err) {
      setPracticeError(err?.message || 'Unable to generate personalized practice');
    } finally {
      setStartingPractice(false);
    }
  };

  const openLessonModal = async (lessonObj) => {
    if (!lessonObj?._id) return;
    try {
      const res = await fetchLesson(lessonObj._id);
      setActiveLesson(res.data);
    } catch {
      setActiveLesson(lessonObj);
    }
  };

  const TopicGrid = ({ title, tone, icon: Icon, items }) => (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Icon className="h-5 w-5 text-forest-900" />
        <h2 className="text-lg font-extrabold text-slate-900">
          {title} ({items.length})
        </h2>
      </div>
      {items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <Card key={`${item.subject}-${item.topic}`} className="flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-forest-800">
                    {localize(SUBJECT_LABELS[item.subject] || item.subject)}
                  </span>
                  <StatusBadge tone={tone}>
                    {t(`common.difficulty.${item.currentDifficulty}`)}
                  </StatusBadge>
                </div>

                <h3 className="text-base font-bold text-slate-900">
                  {item.topicLabel ? localize(item.topicLabel) : item.topic}
                </h3>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Mastery</span>
                    <span className="font-bold text-forest-950">{item.weightedMasteryScore}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-mint-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-forest-800"
                      style={{ width: `${Math.max(4, item.weightedMasteryScore)}%` }}
                    />
                  </div>
                </div>

                <p className="text-[11px] text-slate-500">
                  {item.totalAttempts} attempts · {item.distinctPracticeDaysCount} day(s) ·{' '}
                  {item.unresolvedMistakeCount} active mistake(s)
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={startingPractice}
                  onClick={() => launchPersonalizedPractice(item.subject, item.topic)}
                >
                  <Play className="h-3.5 w-3.5" />
                  {t('roadmap.practiceTopic')}
                </Button>
                {item.lesson && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openLessonModal(item.lesson)}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {t('roadmap.openLesson')}
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="bg-slate-50/70 text-xs text-slate-500">{t('common.noData')}</Card>
      )}
    </section>
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-950">
              {t('roadmap.title')}
            </h1>
            <p className="text-sm text-slate-600 mt-1">{t('roadmap.subtitle')}</p>
          </div>
          <Button
            disabled={startingPractice}
            onClick={() => launchPersonalizedPractice()}
          >
            <Sparkles className="h-4 w-4" />
            {startingPractice ? t('common.loading') : t('roadmap.dailyPracticeBtn')}
          </Button>
        </div>

        {practiceError && <ErrorBanner message={practiceError} onRetry={() => setPracticeError('')} />}
        {loading && <LoadingSkeleton rows={4} />}
        {!loading && error && <ErrorBanner message={error} onRetry={refetch} />}

        {!loading && !error && data && (
          <>
            {/* Recommended Daily Practice Banner */}
            {data.dailyPractice && (
              <Card className="bg-mint-50 border-mint-200 shadow-elevated flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <StatusBadge tone={data.dailyPractice.priority === 'high' ? 'amber' : 'mint'}>
                    Recommended Daily Practice · {data.dailyPractice.priority}
                  </StatusBadge>
                  <h2 className="text-lg font-extrabold text-forest-950">
                    {localize(SUBJECT_LABELS[data.dailyPractice.subject] || data.dailyPractice.subject)} —{' '}
                    {data.dailyPractice.topic}
                  </h2>
                  <p className="text-sm text-slate-700">{localize(data.dailyPractice.reason)}</p>
                </div>
                <Button
                  disabled={startingPractice}
                  onClick={() =>
                    launchPersonalizedPractice(data.dailyPractice.subject, data.dailyPractice.topic)
                  }
                >
                  {t('roadmap.dailyPracticeBtn')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Card>
            )}

            <TopicGrid
              title={t('roadmap.needsRevision')}
              tone="amber"
              icon={AlertTriangle}
              items={data.needsRevision || []}
            />
            <TopicGrid
              title={t('roadmap.inProgress')}
              tone="sky"
              icon={Compass}
              items={data.inProgress || []}
            />
            <TopicGrid
              title={t('roadmap.mastered')}
              tone="green"
              icon={CheckCircle2}
              items={data.mastered || []}
            />
            <TopicGrid
              title={t('roadmap.notStarted')}
              tone="slate"
              icon={BookOpen}
              items={data.notStarted || []}
            />

            {/* Recent Learning Activity */}
            <Card>
              <h2 className="text-base font-bold text-slate-900 mb-3">
                {t('roadmap.recentActivity')}
              </h2>
              {data.recentActivity?.length > 0 ? (
                <div className="space-y-2">
                  {data.recentActivity.map((act) => (
                    <div
                      key={act._id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-900">
                          {localize(SUBJECT_LABELS[act.subject] || act.subject)} · {act.topic}
                        </span>
                        <span className="text-slate-500 ml-2">
                          ({new Date(act.completedAt).toLocaleDateString()})
                        </span>
                      </div>
                      <StatusBadge tone={act.summary.scorePercent >= 70 ? 'green' : 'amber'}>
                        {act.summary.scorePercent}%
                      </StatusBadge>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title={t('common.noData')}
                  description={t('dashboard.emptyDesc')}
                  action={
                    <Link to="/quiz">
                      <Button size="sm">{t('dashboard.startQuiz')}</Button>
                    </Link>
                  }
                />
              )}
            </Card>
          </>
        )}

        {/* Lesson Viewer Modal */}
        <Modal
          open={Boolean(activeLesson)}
          onClose={() => setActiveLesson(null)}
          title={activeLesson ? localize(activeLesson.title) : ''}
        >
          {activeLesson && (
            <div className="space-y-4">
              <p className="text-sm text-slate-700 leading-relaxed">
                {localize(activeLesson.summary)}
              </p>

              {(activeLesson.contentBlocks || []).map((blk, i) => (
                <div key={i} className="rounded-xl border border-mint-200 bg-mint-50/40 p-4 space-y-2">
                  <h3 className="text-sm font-bold text-forest-950">{localize(blk.heading)}</h3>
                  <p className="text-xs text-slate-700 leading-relaxed">{localize(blk.body)}</p>
                  <div className="rounded-lg bg-white border border-slate-200 p-2.5 text-xs">
                    <strong>Example: </strong>
                    {localize(blk.example)}
                  </div>
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-950">
                    <strong>Common Pitfall: </strong>
                    {localize(blk.commonPitfall)}
                  </div>
                </div>
              ))}

              {activeLesson.keyFormulas?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase text-slate-600">Key Formulas</h4>
                  {activeLesson.keyFormulas.map((f, i) => (
                    <div key={i} className="rounded-xl bg-slate-900 text-mint-100 p-3 text-xs">
                      <p className="font-bold">{f.label}: {f.expression}</p>
                      <p className="text-slate-300 mt-1">{localize(f.note)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Modal>
      </div>
    </AppShell>
  );
}
