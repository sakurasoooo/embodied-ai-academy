import { useState } from 'react';
import { ArrowUpRight, CheckCircle2, RotateCcw, Trophy, XCircle } from 'lucide-react';
import type { QuizQuestion } from '../types/course';
import { COURSE_REGISTRY } from '../courses/registry';
import { CourseTagBadge } from './LabControls';

interface CourseQuizPanelProps {
  courseTitle: string;
  subtitle?: string;
  questions: QuizQuestion[];
  activeCourseId: string;
  onJumpToSlide: (slideIndex: number) => void;
  onSelectCourse?: (courseId: string) => void;
}

export function CourseQuizPanel({
  courseTitle,
  subtitle = '每道题都对应机器人与嵌入式硬件调试的真实场景；提交后可一键跳回对应 3D 实验复盘',
  questions,
  activeCourseId,
  onJumpToSlide,
  onSelectCourse,
}: CourseQuizPanelProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const totalCount = questions.length;
  const score = questions.reduce(
    (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
    0
  );

  const resetQuiz = () => {
    setAnswers({});
    setSubmitted(false);
  };

  const otherCourses = COURSE_REGISTRY.filter((c) => c.id !== activeCourseId);

  return (
    <div className="h-full flex flex-col bg-slate-950/75 backdrop-blur-md rounded-2xl border border-cyan-500/20 overflow-hidden">
      {/* Header bar */}
      <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-900/60">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold text-slate-100">
              {courseTitle}（{answeredCount}/{totalCount} 已作答）
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          {submitted && (
            <div
              className={`px-3 py-1 rounded-lg border text-xs font-mono font-bold ${
                score >= Math.max(1, totalCount - 1)
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                  : 'bg-amber-500/20 border-amber-400/60 text-amber-200'
              }`}
            >
              得分：{score} / {totalCount}{' '}
              {score >= Math.max(1, totalCount - 1) ? '✓ 已通关' : '· 建议复盘错题'}
            </div>
          )}

          {!submitted ? (
            <button
              type="button"
              disabled={answeredCount < totalCount}
              onClick={() => setSubmitted(true)}
              className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs transition cursor-pointer"
            >
              提交判分
            </button>
          ) : (
            <button
              type="button"
              onClick={resetQuiz}
              className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-500/50 text-slate-200 text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              重测
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Quiz List + Course Roadmap */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {questions.map((q, qIdx) => {
            const picked = answers[q.id];
            const isCorrect = submitted && picked === q.correctIndex;
            const isWrong = submitted && picked !== q.correctIndex;

            return (
              <div
                key={q.id}
                className={`p-4 rounded-xl border transition ${
                  isCorrect
                    ? 'bg-emerald-950/25 border-emerald-500/45'
                    : isWrong
                    ? 'bg-rose-950/25 border-rose-500/50'
                    : 'bg-slate-900/75 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-cyan-300">Q{qIdx + 1}</span>
                    <CourseTagBadge tag={q.courseTag} />
                  </div>
                  <button
                    type="button"
                    onClick={() => onJumpToSlide(q.relatedSlideIndex)}
                    className="text-[11px] font-mono text-slate-400 hover:text-cyan-300 flex items-center gap-0.5 cursor-pointer"
                  >
                    Slide {q.relatedSlideIndex + 1} 实验
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed mb-1.5">{q.scenario}</p>
                <p className="text-xs font-semibold text-slate-100 mb-3">{q.question}</p>

                <div className="space-y-1.5">
                  {q.options.map((opt, optIdx) => {
                    const selected = picked === optIdx;
                    const showRight = submitted && optIdx === q.correctIndex;
                    const showWrong = submitted && selected && optIdx !== q.correctIndex;

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={submitted}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition flex items-start gap-2 cursor-pointer ${
                          showRight
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                            : showWrong
                            ? 'bg-rose-500/20 border-rose-400 text-rose-100'
                            : selected
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                            : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <span className="font-mono text-[11px] opacity-70 mt-0.5">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span className="flex-1">{opt}</span>
                        {showRight && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                        {showWrong && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {submitted && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 text-[11px] text-slate-300 leading-relaxed">
                    <span className="font-semibold text-cyan-300">解析：</span>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Next-Stage Embodied AI Curriculum Roadmap */}
        <div className="p-4 rounded-xl border border-cyan-500/25 bg-slate-900/60">
          <div className="text-xs font-mono font-semibold text-cyan-300 mb-3">
            具身智能课程路线图（点击已上线课程即可直接切换）
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {otherCourses.map((course) => {
              const isReady = course.status === 'ready';
              return (
                <button
                  key={course.id}
                  type="button"
                  disabled={!isReady}
                  onClick={() => isReady && onSelectCourse?.(course.id)}
                  className={`text-left p-3 rounded-lg border flex flex-col justify-between transition ${
                    isReady
                      ? 'bg-cyan-950/30 border-cyan-500/45 hover:border-cyan-300 cursor-pointer'
                      : 'bg-slate-950/75 border-slate-800 opacity-80 cursor-default'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-amber-300 leading-tight">
                        {course.code}
                      </span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-mono shrink-0 whitespace-nowrap ${
                          isReady
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {isReady ? '进入课程 →' : '规划中'}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-100 mt-1">{course.title}</div>
                    <div className="text-[11px] text-slate-400 mt-1">{course.subtitle}</div>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2.5">
                    {course.tags.map((t) => (
                      <span
                        key={t}
                        className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono text-slate-400"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
