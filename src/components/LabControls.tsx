import type { ReactNode } from 'react';
import type { CourseTag } from '../types/course';

export function CourseTagBadge({ tag }: { tag: CourseTag }) {
  const styles: Record<CourseTag, string> = {
    Overview: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    'ENGR 201': 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    'ENGR 202': 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    'ENGR 203': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    'EECS 149': 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    'RTOS / Sched': 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    'CMU 18-649': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    'ROS 2 Arch': 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    'DDS Core': 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    'Real-Time': 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    Capstone: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-mono font-semibold tracking-wide ${styles[tag]}`}
    >
      {tag}
    </span>
  );
}

interface LabSliderProps {
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
  accent?: 'cyan' | 'amber' | 'emerald' | 'rose';
}

export function LabSlider({
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  onChange,
  accent = 'cyan',
}: LabSliderProps) {
  const valueColors = {
    cyan: 'text-cyan-300',
    amber: 'text-amber-300',
    emerald: 'text-emerald-300',
    rose: 'text-rose-300',
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className={`font-mono font-semibold ${valueColors[accent]}`}>{valueDisplay}</span>
      </div>
      <input
        type="range"
        className="lab-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

interface LabSegmentedProps<T extends string> {
  label?: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (val: T) => void;
}

export function LabSegmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: LabSegmentedProps<T>) {
  return (
    <div className="space-y-1.5">
      {label && <div className="text-xs text-slate-400 font-medium">{label}</div>}
      <div className="grid gap-1 p-1 rounded-lg bg-slate-900/90 border border-slate-700/60" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`px-2 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                active
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/45 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70 border border-transparent'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface LabMetricTileProps {
  label: string;
  value: string;
  sub?: string;
  status?: 'normal' | 'good' | 'warn' | 'danger';
}

export function LabMetricTile({ label, value, sub, status = 'normal' }: LabMetricTileProps) {
  const borderClass = {
    normal: 'border-slate-700/70 bg-slate-900/65',
    good: 'border-emerald-500/40 bg-emerald-950/35',
    warn: 'border-amber-500/50 bg-amber-950/35',
    danger: 'border-rose-500/65 bg-rose-950/45',
  }[status];

  const valClass = {
    normal: 'text-cyan-200',
    good: 'text-emerald-300',
    warn: 'text-amber-300',
    danger: 'text-rose-300',
  }[status];

  return (
    <div className={`px-2.5 py-2 rounded-lg border ${borderClass}`}>
      <div className="text-[10px] uppercase tracking-wider text-slate-400 font-mono">{label}</div>
      <div className={`text-sm font-mono font-bold mt-0.5 ${valClass}`}>{value}</div>
      {sub && <div className="text-[10px] text-slate-400 mt-0.5">{sub}</div>}
    </div>
  );
}

interface FaultButtonProps {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  variant?: 'danger' | 'action';
}

export function FaultButton({
  active,
  onClick,
  children,
  variant = 'danger',
}: FaultButtonProps) {
  const cls =
    variant === 'danger'
      ? active
        ? 'bg-rose-500/25 border-rose-400 text-rose-100 shadow-[0_0_16px_rgba(244,63,94,0.3)]'
        : 'bg-slate-900/80 border-slate-700 text-slate-200 hover:border-rose-500/60 hover:text-rose-200'
      : active
      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100 shadow-[0_0_14px_rgba(16,185,129,0.28)]'
      : 'bg-slate-900/80 border-slate-700 text-slate-200 hover:border-cyan-400/60 hover:text-cyan-100';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${cls}`}
    >
      {children}
    </button>
  );
}
