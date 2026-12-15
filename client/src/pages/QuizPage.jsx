import {
  ArrowRight,
  BookOpenCheck,
  BrainCircuit,
  CheckCircle2,
  Clock,
  MessageSquareHeart,
  Sparkles,
  XCircle
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { DemoModeBadge } from '../components/common/DemoModeBadge.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { AppShell } from '../components/layout/AppShell.jsx';
import { MISTAKE_CATEGORY_META, SUBJECT_LABELS } from '../config/constants.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useAuth } from '../hooks/useAuth.js';
import { useLanguage } from '../hooks/useLanguage.js';
import { fetchStudentCurriculum } from '../services/dashboardService.js';
import { fetchQuizHistory, generateQuiz, submitQuiz } from '../services/quizService.js';

export function QuizPage() {
  const { t } = useTranslation();
  const { aiStatus } = useAuth();
  const { localize } = useLanguage();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const assignmentIdParam = searchParams.get('assignmentId');
  const subjectParam = searchParams.get('subject');
  const topicParam = searchParams.get('topic');

  const { data: curriculum, loading: currLoading, error: currError, refetch: refetchCurr } =
    useAsyncData(fetchStudentCurriculum, []);
  const { data: historyData, refetch: refetchHistory } = useAsyncData(
    () => fetchQuizHistory(1, 8),
    []
  );

  const [subject, setSubject] = useState(subjectParam || '');
  const [topic, setTopic] = useState(topicParam || '');
  const [difficulty, setDifficulty] = useState('medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [includeAiQuestions, setIncludeAiQuestions] = useState(false);

  const [activeQuiz, setActiveQuiz] = useState(location.state?.preloadedQuiz || null);
  const [answers, setAnswers] = useState({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [resultData, setResultData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const questionEnteredAt = useRef(Date.now());
  const timeSpentMap = useRef({});
  const autoLaunchedAssignment = useRef(false);

  useEffect(() => {
    if (!curriculum?.subjects?.length) return;
    const chosenSubj =
      subject ||
      (subjectParam && curriculum.subjects.some((s) => s.key === subjectParam) ? subjectParam : curriculum.subjects[0].key);
    setSubject(chosenSubj);
    const subjObj = curriculum.subjects.find((s) => s.key === chosenSubj);
    if (subjObj?.topics?.length) {
      const validTopic = subjObj.topics.some((tp) => tp.topic === topic);
      if (!validTopic) {
        setTopic(
          topicParam && subjObj.topics.some((tp) => tp.topic === topicParam)
            ? topicParam
            : subjObj.topics[0].topic
        );
      }
    }
  }, [curriculum, subject, subjectParam, topic, topicParam]);

  useEffect(() => {
    if (assignmentIdParam && !autoLaunchedAssignment.current && !activeQuiz) {
      autoLaunchedAssignment.current = true;
      (async () => {
        setBusy(true);
        setActionError('');
        try {
          const res = await generateQuiz({ assignmentId: assignmentIdParam });
          setActiveQuiz(res.data);
          setAnswers({});
          setCurrentIdx(0);
          setResultData(null);
          questionEnteredAt.current = Date.now();
          timeSpentMap.current = {};
        } catch (err) {
          setActionError(err?.message || 'Unable to launch assigned assessment');
        } finally {
          setBusy(false);
        }
      })();
    }
  }, [assignmentIdParam, activeQuiz]);

  const recordTimeForCurrent = () => {
    if (!activeQuiz?.questions?.[currentIdx]) return;
    const qId = activeQuiz.questions[currentIdx].questionId;
    const elapsedSec = Math.round((Date.now() - questionEnteredAt.current) / 1000);
    timeSpentMap.current[qId] = (timeSpentMap.current[qId] || 0) + Math.max(0, elapsedSec);
    questionEnteredAt.current = Date.now();
  };

  const handleSelectQuestionIndex = (nextIdx) => {
    recordTimeForCurrent();
    setCurrentIdx(nextIdx);
  };

  const handleStartQuiz = async (e) => {
    e.preventDefault();
    setBusy(true);
    setActionError('');
    setResultData(null);
    try {
      const res = await generateQuiz({
        subject,
        topic,
        difficulty,
        questionCount: Number(questionCount),
        includeAiQuestions
      });
      setActiveQuiz(res.data);
      setAnswers({});
      setCurrentIdx(0);
      questionEnteredAt.current = Date.now();
      timeSpentMap.current = {};
    } catch (err) {
      setActionError(err?.message || 'Failed to generate quiz');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    recordTimeForCurrent();
    setBusy(true);
    setActionError('');
    try {
      const payloadAnswers = activeQuiz.questions.map((q) => ({
        questionId: q.questionId,
        studentAnswer: answers[q.questionId] || '',
        timeSpentSec: timeSpentMap.current[q.questionId] || 0
      }));
      const res = await submitQuiz(activeQuiz.attemptId, payloadAnswers);
      setResultData(res.data);
      setActiveQuiz(null);
      refetchHistory();
    } catch (err) {
      setActionError(err?.message || 'Failed to submit assessment');
    } finally {
      setBusy(false);
    }
  };

  const selectedSubjectObj = curriculum?.subjects?.find((s) => s.key === subject);
  const currentQuestion = activeQuiz?.questions?.[currentIdx];
  const isDemo = Boolean(
    resultData?.aiMetadata?.isDemoMode ?? activeQuiz?.aiMetadata?.isDemoMode ?? aiStatus?.isDemoMode
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-950">{t('quiz.title')}</h1>
            <p className="text-sm text-slate-600 mt-1">{t('quiz.subtitle')}</p>
          </div>
          <DemoModeBadge isDemoMode={isDemo} />
        </div>

        {actionError && <ErrorBanner message={actionError} onRetry={() => setActionError('')} />}

        {/* Active Quiz Runner */}
        {activeQuiz && currentQuestion && (
          <Card className="shadow-elevated space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-bold text-forest-800 uppercase tracking-wide">
                  {localize(SUBJECT_LABELS[activeQuiz.subject] || activeQuiz.subject)} · {activeQuiz.topic}
                </p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  Question {currentIdx + 1} of {activeQuiz.questions.length}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge tone="mint">
                  {t(`common.difficulty.${currentQuestion.difficulty}`)}
                </StatusBadge>
                <StatusBadge tone="slate">
                  {currentQuestion.type === 'mcq' ? 'MCQ' : 'Short Answer'}
                </StatusBadge>
              </div>
            </div>

            {/* Question Stepper Pills */}
            <div className="flex flex-wrap gap-1.5">
              {activeQuiz.questions.map((q, idx) => {
                const answered = Boolean(String(answers[q.questionId] || '').trim());
                return (
                  <button
                    key={q.questionId}
                    type="button"
                    onClick={() => handleSelectQuestionIndex(idx)}
                    className={`h-8 w-8 rounded-lg text-xs font-bold border transition ${
                      idx === currentIdx
                        ? 'bg-forest-900 text-white border-forest-900'
                        : answered
                        ? 'bg-mint-100 text-forest-950 border-mint-200'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Prompt */}
            <div className="rounded-2xl bg-mint-50/50 border border-mint-200 p-4 sm:p-5">
              <p className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">
                {localize(currentQuestion.prompt)}
              </p>
            </div>

            {/* Answer Input */}
            {currentQuestion.type === 'mcq' ? (
              <div className="grid grid-cols-1 gap-2.5">
                {currentQuestion.options.map((opt) => {
                  const selected = answers[currentQuestion.questionId] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [currentQuestion.questionId]: opt.id }))
                      }
                      className={`text-left rounded-xl border p-3.5 transition min-h-[48px] flex items-center gap-3 ${
                        selected
                          ? 'bg-mint-100 border-forest-900 text-forest-950 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-800 hover:bg-mint-50/50'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          selected ? 'bg-forest-900 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {opt.id}
                      </span>
                      <span className="text-sm font-medium">{localize(opt.text)}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  {t('quiz.yourAnswer')}
                </label>
                <textarea
                  rows={4}
                  value={answers[currentQuestion.questionId] || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQuestion.questionId]: e.target.value
                    }))
                  }
                  placeholder={t('quiz.shortAnswerPlaceholder')}
                  className="w-full rounded-xl border border-slate-200 p-3.5 text-sm focus:border-forest-800 focus:outline-none"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                disabled={currentIdx === 0}
                onClick={() => handleSelectQuestionIndex(currentIdx - 1)}
              >
                {t('common.previous')}
              </Button>

              <div className="flex gap-2">
                {currentIdx < activeQuiz.questions.length - 1 ? (
                  <Button onClick={() => handleSelectQuestionIndex(currentIdx + 1)}>
                    {t('common.next')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button onClick={handleSubmitQuiz} disabled={busy}>
                    {busy ? t('common.loading') : t('quiz.submitBtn')}
                  </Button>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* Result Summary View */}
        {!activeQuiz && resultData && (
          <Card className="shadow-elevated space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <StatusBadge tone={resultData.attempt.summary.scorePercent >= 70 ? 'green' : 'amber'}>
                  {t('quiz.resultTitle')}
                </StatusBadge>
                <h2 className="text-xl font-extrabold text-forest-950 mt-2">
                  {t('quiz.scoreSummary', {
                    correct: resultData.attempt.summary.correctCount,
                    total: resultData.attempt.summary.totalQuestions,
                    percent: resultData.attempt.summary.scorePercent
                  })}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to="/mistakes">
                  <Button variant="secondary" size="sm">
                    <BrainCircuit className="h-4 w-4" />
                    {t('quiz.viewInMistakes')}
                  </Button>
                </Link>
                <Button size="sm" onClick={() => setResultData(null)}>
                  {t('quiz.takeAnother')}
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              {resultData.attempt.questions.map((item, idx) => {
                const mistake = resultData.mistakesRecorded?.find(
                  (m) => String(m._id) === String(item.mistakeRecordId)
                );
                const catMeta = mistake ? MISTAKE_CATEGORY_META[mistake.mistakeCategory] : null;

                return (
                  <div
                    key={`${item.questionId}-${idx}`}
                    className={`rounded-xl border p-4 space-y-2.5 ${
                      item.isCorrect
                        ? 'bg-mint-50/50 border-mint-200'
                        : 'bg-red-50/40 border-red-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                        {item.isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 text-forest-700" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-700" />
                        )}
                        Question {idx + 1} · {item.topic}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge tone="slate">{item.evaluationSource}</StatusBadge>
                        {catMeta && (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${catMeta.color}`}
                          >
                            {localize(catMeta)}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-sm font-semibold text-slate-900">
                      {localize(item.promptSnapshot)}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-white border border-slate-200 px-3 py-2">
                        <span className="text-slate-500 font-semibold">{t('mistakes.submitted')}: </span>
                        <span className="font-bold text-slate-900">
                          {item.studentAnswer || '(blank)'}
                        </span>
                      </div>
                      <div className="rounded-lg bg-white border border-mint-200 px-3 py-2">
                        <span className="text-forest-800 font-semibold">{t('mistakes.correct')}: </span>
                        <span className="font-bold text-forest-950">{item.correctAnswer}</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed">
                      {mistake
                        ? localize(mistake.misconceptionExplanation)
                        : localize(item.evaluationFeedback)}
                    </p>

                    {mistake && (
                      <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-slate-600">
                          {t('mistakes.confidence', {
                            percent: Math.round(mistake.classificationConfidence * 100)
                          })}{' '}
                          · {t('mistakes.previousCount', { count: mistake.previousMistakesOnConcept })}
                        </span>
                        <Link to={`/tutor?mistakeId=${mistake._id}`}>
                          <Button variant="secondary" size="sm">
                            <MessageSquareHeart className="h-3.5 w-3.5" />
                            {t('quiz.explainWithTutor')}
                          </Button>
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Quiz Setup & History View */}
        {!activeQuiz && !resultData && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-7">
              {currLoading && <LoadingSkeleton rows={2} />}
              {!currLoading && currError && <ErrorBanner message={currError} onRetry={refetchCurr} />}
              {!currLoading && !currError && curriculum && (
                <form onSubmit={handleStartQuiz} className="space-y-4">
                  <div className="flex items-center gap-2 text-forest-950 font-bold">
                    <BookOpenCheck className="h-5 w-5" />
                    <h2>Configure Assessment ({curriculum.board} · Class {curriculum.classLevel})</h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {t('quiz.subject')}
                      </label>
                      <select
                        value={subject}
                        onChange={(e) => {
                          const nextSub = e.target.value;
                          setSubject(nextSub);
                          const nextObj = curriculum.subjects.find((s) => s.key === nextSub);
                          setTopic(nextObj?.topics?.[0]?.topic || '');
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm min-h-[44px]"
                      >
                        {curriculum.subjects.map((s) => (
                          <option key={s.key} value={s.key}>
                            {localize(s.label)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {t('quiz.topic')}
                      </label>
                      <select
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm min-h-[44px]"
                      >
                        {(selectedSubjectObj?.topics || []).map((tp) => (
                          <option key={tp.topic} value={tp.topic}>
                            {localize(tp.label)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {t('quiz.difficulty')}
                      </label>
                      <select
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm min-h-[44px]"
                      >
                        <option value="easy">{t('common.difficulty.easy')}</option>
                        <option value="medium">{t('common.difficulty.medium')}</option>
                        <option value="hard">{t('common.difficulty.hard')}</option>
                        <option value="adaptive">{t('common.difficulty.adaptive')}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {t('quiz.questionCount')}
                      </label>
                      <select
                        value={questionCount}
                        onChange={(e) => setQuestionCount(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm min-h-[44px]"
                      >
                        {[3, 5, 6, 8, 10].map((n) => (
                          <option key={n} value={n}>
                            {n} Questions
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 rounded-xl bg-mint-50/70 border border-mint-200 p-3 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeAiQuestions}
                      onChange={(e) => setIncludeAiQuestions(e.target.checked)}
                      className="h-4 w-4 accent-forest-900"
                    />
                    <Sparkles className="h-4 w-4 text-forest-800 shrink-0" />
                    <span>{t('quiz.includeAi')}</span>
                  </label>

                  <Button type="submit" disabled={busy} className="w-full sm:w-auto">
                    {busy ? t('common.loading') : t('quiz.startBtn')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </form>
              )}
            </Card>

            <Card className="lg:col-span-5">
              <div className="flex items-center gap-2 font-bold text-slate-900 mb-3">
                <Clock className="h-4 w-4 text-forest-800" />
                <h2>{t('quiz.historyTitle')}</h2>
              </div>

              {historyData?.items?.length > 0 ? (
                <div className="space-y-2.5">
                  {historyData.items.map((item) => (
                    <div
                      key={item._id}
                      className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {localize(SUBJECT_LABELS[item.subject] || item.subject)} · {item.topic}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {new Date(item.completedAt).toLocaleDateString()} · {item.mode}
                        </p>
                      </div>
                      <StatusBadge tone={item.summary.scorePercent >= 70 ? 'green' : 'amber'}>
                        {item.summary.scorePercent}%
                      </StatusBadge>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title={t('common.noData')}
                  description={t('dashboard.emptyDesc')}
                />
              )}
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
