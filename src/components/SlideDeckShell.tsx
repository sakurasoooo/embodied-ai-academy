import { useEffect, useState, type ReactNode } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Grid2X2,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
} from 'lucide-react';
import type { CourseMetadata, SlideDefinition } from '../types/course';
import { CourseTagBadge } from './LabControls';

interface SlideDeckShellProps {
  courses: CourseMetadata[];
  activeCourse: CourseMetadata;
  slides: SlideDefinition[];
  currentIndex: number;
  onSelectSlide: (idx: number) => void;
  onSelectCourse: (courseId: string) => void;
  onResetLab: () => void;
  children: ReactNode;
}

export function SlideDeckShell({
  courses,
  activeCourse,
  slides,
  currentIndex,
  onSelectSlide,
  onSelectCourse,
  onResetLab,
  children,
}: SlideDeckShellProps) {
  const [showOverview, setShowOverview] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showCoursesMenu, setShowCoursesMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const currentSlide = slides[currentIndex];
  const canPrev = currentIndex > 0;
  const canNext = currentIndex < slides.length - 1;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    setShowOverview(false);
  }, [currentIndex]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        if (currentIndex < slides.length - 1) onSelectSlide(currentIndex + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        if (currentIndex > 0) onSelectSlide(currentIndex - 1);
      } else if (e.key === 'o' || e.key === 'O') {
        setShowOverview((v) => !v);
      } else if (e.key === 'n' || e.key === 'N') {
        setShowNotes((v) => !v);
      } else if (e.key === 'r' || e.key === 'R') {
        onResetLab();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 'Escape') {
        setShowOverview(false);
        setShowNotes(false);
        setShowCoursesMenu(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentIndex, slides.length, onSelectSlide, onResetLab]);

  const segmentColor = (tag: SlideDefinition['courseTag'], active: boolean) => {
    if (!active) return 'bg-slate-800 hover:bg-slate-700';
    switch (tag) {
      case 'ENGR 201':
      case 'RTOS / Sched':
      case 'DDS Core':
        return 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]';
      case 'ENGR 202':
      case 'EECS 149':
      case 'ROS 2 Arch':
        return 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.7)]';
      case 'ENGR 203':
      case 'CMU 18-649':
      case 'Real-Time':
        return 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]';
      case 'Capstone':
        return 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.7)]';
      default:
        return 'bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.7)]';
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#060913] text-slate-100 lab-grid-bg overflow-hidden">
      {/* Top Presentation Header */}
      <header className="h-13 shrink-0 px-4 border-b border-cyan-500/15 bg-slate-950/85 backdrop-blur-md flex items-center justify-between gap-3 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-[0_0_14px_rgba(34,211,238,0.35)]">
              <Cpu className="w-4 h-4 text-slate-950" />
            </div>
            <span className="font-bold text-sm tracking-tight text-slate-100 hidden sm:inline">
              Embodied AI Academy
            </span>
          </div>

          <span className="text-slate-700 hidden sm:inline">/</span>

          {/* Course Switcher Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowCoursesMenu((v) => !v)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-700/80 hover:border-cyan-500/50 text-xs font-mono text-cyan-200 transition cursor-pointer"
            >
              <span>{activeCourse.code}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
            {showCoursesMenu && (
              <div className="absolute left-0 top-10 w-80 rounded-xl bg-slate-950/95 border border-cyan-500/25 shadow-2xl p-2 z-50 backdrop-blur-xl">
                <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  具身智能自学课程体系 (Course Registry)
                </div>
                <div className="space-y-1 mt-1">
                  {courses.map((c) => {
                    const isReady = c.status === 'ready';
                    const isActive = c.id === activeCourse.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={!isReady}
                        onClick={() => {
                          if (isReady) {
                            onSelectCourse(c.id);
                            setShowCoursesMenu(false);
                          }
                        }}
                        className={`w-full text-left p-2 rounded-lg border text-xs transition ${
                          isActive
                            ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-100 cursor-pointer'
                            : isReady
                            ? 'bg-slate-900/80 border-slate-700/80 text-slate-200 hover:border-cyan-400/60 hover:bg-slate-800/80 cursor-pointer'
                            : 'bg-slate-900/45 border-slate-800/70 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold">{c.code}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-mono shrink-0 ${
                              isReady
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-800 text-slate-500'
                            }`}
                          >
                            {isReady ? `${c.slideCount} 页已上线` : '规划中'}
                          </span>
                        </div>
                        <div className="text-[11px] mt-0.5 text-slate-300">{c.title}</div>
                        <div className="text-[10px] text-slate-500">{c.school}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="hidden md:flex items-center gap-2 min-w-0 ml-1">
            <CourseTagBadge tag={currentSlide.courseTag} />
            <h1 className="text-sm font-semibold text-slate-200 truncate">
              {currentSlide.index.toString().padStart(2, '0')}. {currentSlide.title}
            </h1>
          </div>
        </div>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onResetLab}
            title="重置视角与实验参数 (R)"
            className="px-2.5 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 hover:border-cyan-500/45 text-xs text-slate-300 hover:text-cyan-200 flex items-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">重置 (R)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            title="自学精读笔记与避坑 (N)"
            className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 transition cursor-pointer ${
              showNotes
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                : 'bg-slate-900/80 border-slate-800 hover:border-amber-500/45 text-slate-300 hover:text-amber-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">笔记 (N)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowOverview((v) => !v)}
            title="12页目录概览 (O)"
            className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 transition cursor-pointer ${
              showOverview
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                : 'bg-slate-900/80 border-slate-800 hover:border-cyan-500/45 text-slate-300 hover:text-cyan-200'
            }`}
          >
            <Grid2X2 className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">目录 (O)</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title="全屏演示 (F)"
            className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-800 hover:border-cyan-500/45 text-slate-300 hover:text-cyan-200 transition cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Slide Canvas Area */}
      <main className="flex-1 min-h-0 relative overflow-hidden">{children}</main>

      {/* Bottom PPT Navigation & Progress Bar */}
      <footer className="h-12 shrink-0 px-4 border-t border-cyan-500/15 bg-slate-950/90 backdrop-blur-md flex items-center justify-between gap-4 z-30">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => canPrev && onSelectSlide(currentIndex - 1)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-700/80 bg-slate-900/90 hover:border-cyan-400/50 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-medium text-slate-200 flex items-center gap-1 transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">上一页</span>
          </button>

          <span className="font-mono text-xs text-slate-400 px-1.5">
            <span className="text-cyan-300 font-bold">{currentIndex + 1}</span> / {slides.length}
          </span>

          <button
            type="button"
            disabled={!canNext}
            onClick={() => canNext && onSelectSlide(currentIndex + 1)}
            className="px-2.5 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-semibold text-cyan-200 flex items-center gap-1 transition cursor-pointer"
          >
            <span className="hidden sm:inline">下一页</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Clickable Segmented Timeline */}
        <div className="flex-1 max-w-2xl flex items-center gap-1.5">
          {slides.map((s, idx) => {
            const active = idx === currentIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSlide(idx)}
                title={`${s.index}. [${s.courseTag}] ${s.title}`}
                className={`h-2 flex-1 rounded-full transition-all cursor-pointer ${segmentColor(
                  s.courseTag,
                  active
                )} ${idx < currentIndex ? 'opacity-70 bg-slate-600' : ''}`}
              />
            );
          })}
        </div>

        <div className="hidden xl:flex items-center gap-2 text-[11px] font-mono text-slate-500">
          <span>← / → 翻页</span>
          <span>·</span>
          <span>拖拽旋转 3D</span>
          <span>·</span>
          <span>O 目录</span>
        </div>
      </footer>

      {/* Self-Study Notes Drawer (N) */}
      {showNotes && (
        <aside className="fixed right-4 top-16 bottom-16 w-96 max-w-[92vw] rounded-2xl border border-amber-500/35 bg-slate-950/95 backdrop-blur-xl shadow-2xl z-50 flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span className="text-sm font-semibold text-amber-200">
                自学精读笔记 · Slide {currentSlide.index}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowNotes(false)}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 space-y-4 overflow-y-auto text-xs leading-relaxed">
            <div className="p-3 rounded-xl bg-cyan-950/35 border border-cyan-500/30">
              <div className="font-mono text-[11px] text-cyan-300 font-semibold mb-1">
                软件思维直觉类比
              </div>
              <p className="text-slate-200">{currentSlide.studyNotes.softwareAnalogy}</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-700/70">
              <div className="font-mono text-[11px] text-slate-300 font-semibold mb-1">
                官方课程大纲对应章节
              </div>
              <p className="text-slate-300">{currentSlide.studyNotes.osuReference}</p>
            </div>

            <div className="p-3 rounded-xl bg-rose-950/35 border border-rose-500/35">
              <div className="font-mono text-[11px] text-rose-300 font-semibold mb-1">
                硬件调试常见要点
              </div>
              <p className="text-rose-100/90">{currentSlide.studyNotes.pitfallWarning}</p>
            </div>
          </div>
        </aside>
      )}

      {/* Slide Overview Grid Modal (O) */}
      {showOverview && (
        <div
          className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-6"
          onClick={() => setShowOverview(false)}
        >
          <div
            className="w-full max-w-5xl max-h-[85vh] rounded-2xl border border-cyan-500/30 bg-[#080d1a] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-100">
                  {activeCourse.code} · {activeCourse.title}（全部 {slides.length} 页）
                </h2>
                <p className="text-xs text-slate-400">点击任意卡片立即跳转对应 3D 交互实验</p>
              </div>
              <button
                type="button"
                onClick={() => setShowOverview(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-y-auto">
              {slides.map((s, idx) => {
                const active = idx === currentIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onSelectSlide(idx);
                      setShowOverview(false);
                    }}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-cyan-500/15 border-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.18)]'
                        : 'bg-slate-900/75 border-slate-800 hover:border-cyan-500/45 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono text-xs text-slate-400">
                        SLIDE {s.index.toString().padStart(2, '0')}
                      </span>
                      <CourseTagBadge tag={s.courseTag} />
                    </div>
                    <div className="text-sm font-semibold text-slate-100 line-clamp-1">{s.title}</div>
                    <div className="text-xs text-slate-400 mt-1 line-clamp-2">{s.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
