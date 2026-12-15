import {
  BrainCircuit,
  MessageSquareHeart,
  Plus,
  Send,
  Sparkles
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { DemoModeBadge } from '../components/common/DemoModeBadge.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { AppShell } from '../components/layout/AppShell.jsx';
import { MISTAKE_CATEGORY_META, SUBJECT_LABELS } from '../config/constants.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useAuth } from '../hooks/useAuth.js';
import { useLanguage } from '../hooks/useLanguage.js';
import {
  fetchTutorSession,
  fetchTutorSessions,
  sendTutorMessage
} from '../services/tutorService.js';

export function AiTutorPage() {
  const { t } = useTranslation();
  const { aiStatus, studentProfile } = useAuth();
  const { lang, localize } = useLanguage();
  const [searchParams] = useSearchParams();
  const mistakeIdParam = searchParams.get('mistakeId');

  const {
    data: sessionsList,
    loading: listLoading,
    error: listError,
    refetch: refetchSessions
  } = useAsyncData(fetchTutorSessions, []);

  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [injectedMistakes, setInjectedMistakes] = useState([]);
  const [focusMistakeId, setFocusMistakeId] = useState(mistakeIdParam || null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [latestAiMeta, setLatestAiMeta] = useState(null);

  useEffect(() => {
    if (mistakeIdParam) {
      setFocusMistakeId(mistakeIdParam);
      setActiveSessionId(null);
      setMessages([]);
    }
  }, [mistakeIdParam]);

  const loadSession = async (sessionId) => {
    setSendError('');
    try {
      const res = await fetchTutorSession(sessionId);
      const s = res.data;
      setActiveSessionId(String(s._id));
      setMessages(s.messages || []);
      setInjectedMistakes(
        (s.injectedMistakeIds || []).map((m) => ({
          id: String(m._id),
          subject: m.subject,
          topic: m.topic,
          conceptTag: m.conceptTag,
          mistakeCategory: m.mistakeCategory,
          improvementStatus: m.improvementStatus,
          previousMistakesOnConcept: m.previousMistakesOnConcept
        }))
      );
      setFocusMistakeId(s.focusMistakeId ? String(s.focusMistakeId) : null);
    } catch (err) {
      setSendError(err?.message || 'Failed to load conversation');
    }
  };

  const handleStartNewSession = () => {
    setActiveSessionId(null);
    setMessages([]);
    setInjectedMistakes([]);
    setFocusMistakeId(null);
    setSendError('');
  };

  const submitMessage = async (text, intent = 'ask') => {
    const trimmed = String(text || '').trim();
    if (!trimmed || sending) return;
    setSending(true);
    setSendError('');

    try {
      const res = await sendTutorMessage({
        ...(activeSessionId ? { sessionId: activeSessionId } : {}),
        ...(focusMistakeId ? { focusMistakeId } : {}),
        message: trimmed,
        language: lang,
        intent
      });

      const d = res.data;
      setActiveSessionId(d.sessionId);
      setMessages(d.messages || []);
      setInjectedMistakes(d.injectedMistakes || []);
      setLatestAiMeta(d.aiMetadata || res.aiMetadata);
      setInput('');
      refetchSessions();
    } catch (err) {
      setSendError(err?.message || 'Tutor could not respond');
    } finally {
      setSending(false);
    }
  };

  const quickActions = [
    {
      label: t('tutor.quickActions.explainWrong'),
      intent: 'explain_wrong',
      prompt:
        lang === 'bn'
          ? 'আমার উত্তরটি কেন ভুল হলো? আমাকে সরাসরি উত্তর না বলে ইঙ্গিত দিয়ে বোঝাও।'
          : 'Why was my answer wrong? Guide me with a hint first before telling me the final answer.'
    },
    {
      label: t('tutor.quickActions.stepByStep'),
      intent: 'step_by_step',
      prompt:
        lang === 'bn'
          ? 'আমাকে ধাপে ধাপে সমাধান করতে সাহায্য করো।'
          : 'Can you walk me through solving this step by step?'
    },
    {
      label: t('tutor.quickActions.simplerExample'),
      intent: 'simpler_example',
      prompt:
        lang === 'bn'
          ? 'আরও সহজ একটি উদাহরণ দিয়ে ধারণাটি বোঝাও।'
          : 'Can you explain this concept with a simpler example?'
    },
    {
      label: t('tutor.quickActions.practiceQuestion'),
      intent: 'practice_question',
      prompt:
        lang === 'bn'
          ? 'এই ধারণার ওপর আমাকে একটি ছোট অনুশীলন প্রশ্ন দাও।'
          : 'Give me a short practice question to check my understanding.'
    }
  ];

  const isDemo = Boolean(latestAiMeta?.isDemoMode ?? aiStatus?.isDemoMode);

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-950">
              {t('tutor.title')}
            </h1>
            <p className="text-sm text-slate-600 mt-1">{t('tutor.subtitle')}</p>
          </div>
          <DemoModeBadge isDemoMode={isDemo} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Sessions Sidebar */}
          <Card className="lg:col-span-4 space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">{t('tutor.recentSessions')}</h2>
              <Button size="sm" variant="secondary" onClick={handleStartNewSession}>
                <Plus className="h-3.5 w-3.5" />
                {t('tutor.newSession')}
              </Button>
            </div>

            {listLoading && <LoadingSkeleton rows={2} />}
            {!listLoading && listError && <ErrorBanner message={listError} onRetry={refetchSessions} />}

            {!listLoading && !listError && (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {sessionsList?.length > 0 ? (
                  sessionsList.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => loadSession(s.id)}
                      className={`w-full text-left rounded-xl border p-3 transition ${
                        activeSessionId === s.id
                          ? 'bg-mint-100 border-forest-800'
                          : 'bg-white border-slate-200 hover:bg-mint-50/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-forest-950">
                        <span className="truncate">
                          {s.topic || localize(SUBJECT_LABELS[s.subject] || s.subject) || 'General Tutoring'}
                        </span>
                        <span className="text-[10px] uppercase text-slate-500">{s.language}</span>
                      </div>
                      <p className="text-xs text-slate-600 truncate mt-1">{s.preview}</p>
                    </button>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 py-2">{t('common.noData')}</p>
                )}
              </div>
            )}
          </Card>

          {/* Chat Workspace */}
          <Card className="lg:col-span-8 flex flex-col min-h-[520px] space-y-4">
            {/* Injected Mistake Context Bar */}
            <div className="rounded-xl bg-mint-50 border border-mint-200 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-forest-950">
                <span className="flex items-center gap-1.5">
                  <BrainCircuit className="h-4 w-4" />
                  {t('tutor.injectedContextTitle')}
                </span>
                {focusMistakeId && <StatusBadge tone="amber">Focused Mistake Attached</StatusBadge>}
              </div>

              {injectedMistakes.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {injectedMistakes.map((m) => (
                    <span
                      key={m.id}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        MISTAKE_CATEGORY_META[m.mistakeCategory]?.color || 'bg-white'
                      }`}
                    >
                      {m.topic} ({localize(MISTAKE_CATEGORY_META[m.mistakeCategory])})
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  {t('tutor.noInjectedContext', { level: studentProfile?.classLevel || 10 })}
                </p>
              )}
            </div>

            {sendError && <ErrorBanner message={sendError} onRetry={() => setSendError('')} />}

            {/* Messages Thread */}
            <div className="flex-1 space-y-3 overflow-y-auto max-h-[380px] pr-1">
              {messages.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-mint-200 bg-canvas p-6 text-center space-y-2">
                  <MessageSquareHeart className="h-8 w-8 text-forest-800 mx-auto" />
                  <p className="text-sm font-bold text-slate-900">
                    {lang === 'bn'
                      ? 'শুরু করতে নিচের একটি কুইক অ্যাকশন চাপো বা তোমার প্রশ্ন লেখো!'
                      : 'Choose a quick prompt below or ask your question to start!'}
                  </p>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isStudent = msg.role === 'student';
                  return (
                    <div
                      key={idx}
                      className={`flex ${isStudent ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                          isStudent
                            ? 'bg-forest-900 text-white rounded-br-xs'
                            : 'bg-mint-50 border border-mint-200 text-slate-900 rounded-bl-xs'
                        }`}
                      >
                        <p>{msg.content}</p>
                        {!isStudent && (
                          <div className="mt-2 flex items-center gap-2 text-[10px] font-semibold text-forest-800">
                            <Sparkles className="h-3 w-3" />
                            <span>
                              {msg.source === 'gemini'
                                ? 'Gemini Socratic Tutor'
                                : msg.source === 'demo_mode'
                                ? 'Demo Mode Socratic Guide'
                                : 'Rule Fallback Guide'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Prompt Chips */}
            <div className="flex flex-wrap gap-2 pt-1">
              {quickActions.map((qa) => (
                <button
                  key={qa.intent}
                  type="button"
                  disabled={sending}
                  onClick={() => submitMessage(qa.prompt, qa.intent)}
                  className="rounded-full border border-mint-200 bg-white hover:bg-mint-50 px-3 py-1.5 text-xs font-semibold text-forest-900 transition disabled:opacity-50"
                >
                  {qa.label}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitMessage(input, 'ask');
              }}
              className="flex gap-2 pt-2 border-t border-slate-100"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('tutor.placeholder')}
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
              <Button type="submit" disabled={sending || !input.trim()}>
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">{t('tutor.send')}</span>
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
