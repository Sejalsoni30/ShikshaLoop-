import {
  AlertTriangle,
  Award,
  BarChart3,
  ClipboardPlus,
  Eye,
  Users
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TeacherCohortChart } from '../components/charts/TeacherCohortChart.jsx';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ErrorBanner } from '../components/common/ErrorBanner.jsx';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton.jsx';
import { Modal } from '../components/common/Modal.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { AppShell } from '../components/layout/AppShell.jsx';
import {
  CLASS_LEVELS,
  getSubjectsForClass,
  MISTAKE_CATEGORY_META,
  SUBJECT_LABELS
} from '../config/constants.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useLanguage } from '../hooks/useLanguage.js';
import {
  createTeacherAssessment,
  fetchCohortStudents,
  fetchStudentProgress,
  fetchTeacherAssessments,
  fetchTeacherOverview,
  fetchTeacherQuestions
} from '../services/teacherService.js';

export function TeacherDashboardPage() {
  const { t } = useTranslation();
  const { localize } = useLanguage();

  const {
    data: overview,
    loading: ovLoading,
    error: ovError,
    refetch: refetchOverview
  } = useAsyncData(fetchTeacherOverview, []);

  const { data: studentsList, refetch: refetchStudents } = useAsyncData(fetchCohortStudents, []);
  const { data: assessments, refetch: refetchAssessments } = useAsyncData(
    fetchTeacherAssessments,
    []
  );

  const [studentModalData, setStudentModalData] = useState(null);
  const [studentModalLoading, setStudentModalLoading] = useState(false);

  const [assignOpen, setAssignOpen] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formClass, setFormClass] = useState(10);
  const [formSubject, setFormSubject] = useState('Mathematics');
  const [formTopic, setFormTopic] = useState('Quadratic Equations');
  const [formDifficulty, setFormDifficulty] = useState('medium');
  const [formDueDate, setFormDueDate] = useState('');
  const [availableQuestions, setAvailableQuestions] = useState([]);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState([]);
  const [assignBusy, setAssignBusy] = useState(false);
  const [assignError, setAssignError] = useState('');

  const openStudentDetail = async (studentId) => {
    setStudentModalLoading(true);
    try {
      const res = await fetchStudentProgress(studentId);
      setStudentModalData(res.data);
    } finally {
      setStudentModalLoading(false);
    }
  };

  const openAssignModal = async () => {
    setAssignOpen(true);
    setAssignError('');
    try {
      const res = await fetchTeacherQuestions({
        classLevel: formClass,
        subject: formSubject
      });
      setAvailableQuestions(res.data || []);
    } catch {
      setAvailableQuestions([]);
    }
  };

  const handleFilterQuestions = async (cls, subj) => {
    try {
      const res = await fetchTeacherQuestions({ classLevel: cls, subject: subj });
      setAvailableQuestions(res.data || []);
      setSelectedQuestionIds([]);
    } catch {
      setAvailableQuestions([]);
    }
  };

  const toggleQuestionId = (id) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    setAssignBusy(true);
    setAssignError('');
    try {
      await createTeacherAssessment({
        title: formTitle,
        classLevel: Number(formClass),
        subject: formSubject,
        topic: formTopic,
        difficulty: formDifficulty,
        questionIds: selectedQuestionIds,
        ...(formDueDate ? { dueDate: formDueDate } : {})
      });
      setAssignOpen(false);
      setFormTitle('');
      setSelectedQuestionIds([]);
      refetchAssessments();
      refetchOverview();
    } catch (err) {
      setAssignError(err?.message || 'Failed to assign assessment');
    } finally {
      setAssignBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-950">
              {t('teacher.title')}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {t('teacher.subtitle')} {overview?.classCode ? `(${overview.classCode})` : ''}
            </p>
          </div>
          <Button onClick={openAssignModal}>
            <ClipboardPlus className="h-4 w-4" />
            {t('teacher.assignBtn')}
          </Button>
        </div>

        {ovLoading && <LoadingSkeleton rows={4} />}
        {!ovLoading && ovError && (
          <ErrorBanner
            message={ovError}
            onRetry={() => {
              refetchOverview();
              refetchStudents();
              refetchAssessments();
            }}
          />
        )}

        {!ovLoading && !ovError && overview && (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <Card>
                <div className="flex justify-between text-xs font-semibold text-slate-500">
                  <span>{t('teacher.studentsCount')}</span>
                  <Users className="h-4 w-4 text-forest-800" />
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                  {overview.kpis.studentsCount}
                </p>
              </Card>

              <Card>
                <div className="flex justify-between text-xs font-semibold text-slate-500">
                  <span>{t('teacher.avgAccuracy')}</span>
                  <Award className="h-4 w-4 text-forest-800" />
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-forest-900 mt-2">
                  {overview.kpis.avgAccuracy}%
                </p>
              </Card>

              <Card>
                <div className="flex justify-between text-xs font-semibold text-slate-500">
                  <span>{t('teacher.activeMistakes')}</span>
                  <AlertTriangle className="h-4 w-4 text-amber-700" />
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-amber-900 mt-2">
                  {overview.kpis.activeMistakesCount}
                </p>
              </Card>

              <Card>
                <div className="flex justify-between text-xs font-semibold text-slate-500">
                  <span>{t('teacher.assignmentsCount')}</span>
                  <BarChart3 className="h-4 w-4 text-forest-800" />
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                  {overview.kpis.activeAssessmentsCount}
                </p>
              </Card>
            </div>

            {/* Cohort Trend + Common Misconceptions */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-7">
                <h2 className="text-base font-bold text-slate-900 mb-3">
                  {t('teacher.cohortTrend')}
                </h2>
                <TeacherCohortChart data={overview.cohortTrend} />
              </Card>

              <Card className="lg:col-span-5">
                <h2 className="text-base font-bold text-slate-900 mb-3">
                  {t('teacher.commonMistakes')}
                </h2>
                {overview.commonMisconceptions?.length > 0 ? (
                  <div className="space-y-2.5 max-h-64 overflow-y-auto">
                    {overview.commonMisconceptions.map((cm, idx) => {
                      const catMeta = MISTAKE_CATEGORY_META[cm.mistakeCategory];
                      return (
                        <div
                          key={`${cm.conceptTag}-${idx}`}
                          className="rounded-xl border border-slate-200 p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">
                              {cm.topic} ({cm.subject})
                            </span>
                            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${catMeta?.color || ''}`}>
                              {localize(catMeta)}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600">
                            #{cm.conceptTag} · <strong>{cm.occurrences}</strong> occurrences across{' '}
                            <strong>{cm.affectedStudentsCount}</strong> student(s)
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState title={t('common.noData')} />
                )}
              </Card>
            </div>

            {/* Weak Topics & Assigned Assessments */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-6">
                <h2 className="text-base font-bold text-slate-900 mb-3">
                  {t('teacher.weakTopics')}
                </h2>
                {overview.weakTopics?.length > 0 ? (
                  <div className="space-y-2.5">
                    {overview.weakTopics.map((wt) => (
                      <div
                        key={`${wt.subject}-${wt.topic}`}
                        className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {localize(SUBJECT_LABELS[wt.subject] || wt.subject)} · {wt.topic}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {wt.studentsTracked} students · {wt.unresolvedMistakes} unresolved errors
                          </p>
                        </div>
                        <StatusBadge tone={wt.avgMastery >= 70 ? 'green' : 'amber'}>
                          {wt.avgMastery}% avg
                        </StatusBadge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState title={t('common.noData')} />
                )}
              </Card>

              <Card className="lg:col-span-6">
                <h2 className="text-base font-bold text-slate-900 mb-3">
                  Assigned Assessments
                </h2>
                {assessments?.length > 0 ? (
                  <div className="space-y-2.5">
                    {assessments.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{a.title}</p>
                          <p className="text-[11px] text-slate-500">
                            Class {a.classLevel} · {a.subject} · {a.questionCount} Qs ·{' '}
                            {a.completionsCount} submission(s)
                          </p>
                        </div>
                        <StatusBadge tone="mint">
                          {a.avgScore !== null ? `${a.avgScore}% avg` : 'Active'}
                        </StatusBadge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState title={t('common.noData')} />
                )}
              </Card>
            </div>

            {/* Student Roster */}
            <Card>
              <h2 className="text-base font-bold text-slate-900 mb-4">
                {t('teacher.studentRoster')}
              </h2>
              {studentsList?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase">
                        <th className="py-2.5 pr-3">Student</th>
                        <th className="py-2.5 px-3">Attempted</th>
                        <th className="py-2.5 px-3">Accuracy</th>
                        <th className="py-2.5 px-3">Active Mistakes</th>
                        <th className="py-2.5 px-3">Mastered</th>
                        <th className="py-2.5 pl-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {studentsList.map((stu) => (
                        <tr key={stu.studentId}>
                          <td className="py-3 pr-3 font-bold text-slate-900">
                            {stu.fullName}
                            <span className="block text-[11px] font-normal text-slate-500">
                              Class {stu.classLevel} · {stu.board}
                            </span>
                          </td>
                          <td className="py-3 px-3">{stu.stats?.totalAttempted || 0}</td>
                          <td className="py-3 px-3 font-bold text-forest-900">
                            {stu.stats?.overallAccuracy || 0}%
                          </td>
                          <td className="py-3 px-3">{stu.stats?.activeMistakesCount || 0}</td>
                          <td className="py-3 px-3">{stu.stats?.masteredConceptsCount || 0}</td>
                          <td className="py-3 pl-3 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openStudentDetail(stu.studentId)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              {t('teacher.viewProgress')}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title={t('common.noData')} />
              )}
            </Card>
          </>
        )}

        {/* Student Drilldown Modal */}
        <Modal
          open={Boolean(studentModalData) || studentModalLoading}
          onClose={() => setStudentModalData(null)}
          title={studentModalData ? `${studentModalData.student.fullName} — Progress` : 'Loading...'}
        >
          {studentModalLoading && <LoadingSkeleton rows={2} />}
          {studentModalData && (
            <div className="space-y-4 text-xs">
              <div className="space-y-2">
                <h3 className="font-bold text-slate-900 text-sm">Topic Mastery</h3>
                {studentModalData.progress.map((p) => (
                  <div
                    key={p._id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5"
                  >
                    <span>
                      <strong>{p.subject}</strong> · {p.topic} ({p.status})
                    </span>
                    <StatusBadge tone={p.weightedMasteryScore >= 75 ? 'green' : 'amber'}>
                      {p.weightedMasteryScore}%
                    </StatusBadge>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <h3 className="font-bold text-slate-900 text-sm">Recent Misconceptions</h3>
                {studentModalData.recentMistakes.map((m) => (
                  <div key={m._id} className="rounded-xl bg-red-50/50 border border-red-200 p-2.5">
                    <p className="font-bold text-slate-900">
                      {m.topic} ({m.mistakeCategory}) — {m.improvementStatus}
                    </p>
                    <p className="text-slate-700 mt-0.5">{localize(m.misconceptionExplanation)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Modal>

        {/* Assign Assessment Modal */}
        <Modal
          open={assignOpen}
          onClose={() => setAssignOpen(false)}
          title={t('teacher.assignBtn')}
        >
          <form onSubmit={handleAssignSubmit} className="space-y-4">
            {assignError && <ErrorBanner message={assignError} />}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Assessment Title
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g., Quadratic Equations Weekly Check"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm min-h-[42px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Class</label>
                <select
                  value={formClass}
                  onChange={(e) => {
                    const cls = Number(e.target.value);
                    setFormClass(cls);
                    const subjs = getSubjectsForClass(cls);
                    setFormSubject(subjs[0]);
                    handleFilterQuestions(cls, subjs[0]);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm min-h-[42px]"
                >
                  {CLASS_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Class {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subject</label>
                <select
                  value={formSubject}
                  onChange={(e) => {
                    const nextSubj = e.target.value;
                    setFormSubject(nextSubj);
                    handleFilterQuestions(formClass, nextSubj);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm min-h-[42px]"
                >
                  {getSubjectsForClass(formClass).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Difficulty</label>
                <select
                  value={formDifficulty}
                  onChange={(e) => setFormDifficulty(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm min-h-[42px]"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Topic</label>
                <input
                  type="text"
                  required
                  value={formTopic}
                  onChange={(e) => setFormTopic(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm min-h-[42px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={formDueDate}
                  onChange={(e) => setFormDueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm min-h-[42px]"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-700 mb-1.5">
                Select Questions (leave unchecked to auto-pick matching curated items)
              </p>
              <div className="max-h-40 overflow-y-auto space-y-1.5 rounded-xl border border-slate-200 p-2.5">
                {availableQuestions.length > 0 ? (
                  availableQuestions.map((q) => (
                    <label
                      key={q._id}
                      className="flex items-start gap-2 text-xs p-1.5 rounded-lg hover:bg-mint-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedQuestionIds.includes(q._id)}
                        onChange={() => toggleQuestionId(q._id)}
                        className="mt-0.5 accent-forest-900"
                      />
                      <span>
                        <strong>[{q.difficulty}]</strong> {localize(q.prompt)}
                      </span>
                    </label>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">No curated questions found for this filter.</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAssignOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={assignBusy}>
                {assignBusy ? t('common.loading') : t('teacher.assignBtn')}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
