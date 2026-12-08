import { Code2 } from 'lucide-react';
import type { SourceCodeSnippet } from '../types/course';

interface SourceCodeCardProps {
  snippet: SourceCodeSnippet;
}

/**
 * Upstream C/C++ Source Code X-Ray panel with line numbers and architectural notes.
 */
export function SourceCodeCard({ snippet }: SourceCodeCardProps) {
  const lines = snippet.code.trimEnd().split('\n');

  return (
    <div className="space-y-2.5">
      <div className="rounded-xl border border-cyan-500/30 bg-[#050914] overflow-hidden">
        {/* Repo path header */}
        <div className="px-3 py-1.5 border-b border-slate-800/90 bg-slate-900/90 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Code2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="font-mono text-[10px] text-cyan-200 truncate" title={snippet.repoPath}>
              {snippet.repoPath}
            </span>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 font-mono text-[9px] text-cyan-300 shrink-0">
            {snippet.language}
          </span>
        </div>

        {/* Line-numbered code viewport */}
        <pre className="p-2.5 text-[10.5px] leading-[1.55] font-mono text-slate-200 m-0 whitespace-pre-wrap break-words">
          {lines.map((line, idx) => {
            const isComment = line.trimStart().startsWith('//');
            return (
              <div key={idx} className="flex items-start">
                <span className="select-none w-5 shrink-0 text-right pr-2 text-slate-600 text-[10px]">
                  {idx + 1}
                </span>
                <span
                  className={`min-w-0 flex-1 whitespace-pre-wrap break-words ${
                    isComment ? 'text-emerald-400/85' : 'text-slate-100'
                  }`}
                >
                  {line || ' '}
                </span>
              </div>
            );
          })}
        </pre>
      </div>

      {/* Line-level source takeaways */}
      <div className="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800 space-y-1.5">
        <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-semibold">
          源码级关键机制剖析
        </div>
        <ul className="space-y-1 text-[11px] text-slate-300 leading-relaxed">
          {snippet.highlights.map((item, idx) => (
            <li key={idx} className="flex items-start gap-1.5">
              <span className="text-cyan-400 font-mono shrink-0">›</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
