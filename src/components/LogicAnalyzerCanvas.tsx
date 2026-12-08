import { useEffect, useRef } from 'react';
import type {
  CanArbitrationResult,
  LtlVerificationResult,
} from '../engine/cpsEngine';

export interface GanttLane {
  id: string;
  label: string;
  color: string;
}

export interface GanttCell {
  t: number;
  runningId: string | null;
  blockedId?: string | null;
  boostedId?: string | null;
  mutexHolderId?: string | null;
  missIds?: string[];
}

interface GanttAnalyzerProps {
  mode: 'gantt';
  title: string;
  totalTicks: number;
  unitLabel: string;
  lanes: GanttLane[];
  cells: GanttCell[];
  deadlineMarkers?: Array<{ tick: number; label: string; color: string }>;
}

interface CanBitsAnalyzerProps {
  mode: 'can-bits';
  title: string;
  result: CanArbitrationResult;
}

interface HistogramAnalyzerProps {
  mode: 'bar-histogram';
  title: string;
  buckets: number[];
  capacityLine: number;
  capacityLabel: string;
  xLabel?: string;
  xTickFormatter?: (idx: number) => string;
  dangerFromBucketIndex?: number;
  verticalThreshold?: { bucketIndex: number; label: string; color: string };
}

interface LtlTraceAnalyzerProps {
  mode: 'ltl-trace';
  title: string;
  result: LtlVerificationResult;
}

export type LogicAnalyzerProps =
  | GanttAnalyzerProps
  | CanBitsAnalyzerProps
  | HistogramAnalyzerProps
  | LtlTraceAnalyzerProps;

/**
 * Retina HTML5 Canvas 2D digital logic / RTOS Gantt / CAN arbitration / LTL trace analyzer.
 * Synchronously redraws inside ResizeObserver so static/non-animated plots never turn blank.
 */
export function LogicAnalyzerCanvas(props: LogicAnalyzerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let disposed = false;

    const drawFrame = () => {
      if (disposed) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      if (w < 60 || h < 50) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Background
      ctx.fillStyle = '#040812';
      ctx.fillRect(0, 0, w, h);

      const padT = 28;
      const padB = 22;
      const padR = 16;

      // Header title
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(props.title, 14, 17);

      if (props.mode === 'gantt') {
        const padL = 104;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const { lanes, cells, totalTicks, unitLabel, deadlineMarkers = [] } = props;
        const laneH = plotH / Math.max(1, lanes.length);
        const cellW = plotW / Math.max(1, totalTicks);

        // Plot frame & vertical grid
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
        ctx.lineWidth = 1;
        for (let t = 0; t <= totalTicks; t++) {
          const x = padL + t * cellW;
          ctx.beginPath();
          ctx.moveTo(x, padT);
          ctx.lineTo(x, padT + plotH);
          ctx.stroke();

          if (t % Math.max(1, Math.floor(totalTicks / 12)) === 0 || t === totalTicks) {
            ctx.fillStyle = '#64748b';
            ctx.font = '10px "JetBrains Mono", monospace';
            if (t === totalTicks) {
              ctx.textAlign = 'right';
              ctx.fillText(`${t}${unitLabel}`, x, h - 6);
              ctx.textAlign = 'left';
            } else {
              ctx.fillText(`${t}${unitLabel}`, x - 6, h - 6);
            }
          }
        }

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.strokeRect(padL, padT, plotW, plotH);

        // Swimlanes
        lanes.forEach((lane, idx) => {
          const yTop = padT + idx * laneH;
          if (idx > 0) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
            ctx.beginPath();
            ctx.moveTo(padL, yTop);
            ctx.lineTo(padL + plotW, yTop);
            ctx.stroke();
          }

          ctx.fillStyle = lane.color;
          ctx.font = '600 11px "JetBrains Mono", "Noto Sans SC", sans-serif';
          ctx.fillText(lane.label, 12, yTop + laneH / 2 + 4);

          cells.forEach((cell) => {
            const x = padL + cell.t * cellW;
            const barY = yTop + laneH * 0.2;
            const barH = laneH * 0.6;

            if (cell.blockedId === lane.id) {
              ctx.fillStyle = 'rgba(251, 113, 133, 0.22)';
              ctx.fillRect(x + 1, barY, Math.max(2, cellW - 2), barH);
              ctx.strokeStyle = 'rgba(251, 113, 133, 0.75)';
              ctx.setLineDash([3, 2]);
              ctx.strokeRect(x + 1, barY, Math.max(2, cellW - 2), barH);
              ctx.setLineDash([]);
            }

            if (cell.runningId === lane.id) {
              ctx.save();
              ctx.fillStyle = lane.color;
              ctx.shadowColor = lane.color;
              ctx.shadowBlur = 6;
              ctx.fillRect(x + 1, barY, Math.max(2, cellW - 2), barH);
              ctx.restore();

              if (cell.boostedId === lane.id) {
                // Golden crown bar indicating Priority Inheritance boost
                ctx.fillStyle = '#fef08a';
                ctx.fillRect(x + 1, barY - 3, Math.max(2, cellW - 2), 3);
              }
            }

            if (cell.mutexHolderId === lane.id) {
              ctx.fillStyle = 'rgba(245, 158, 11, 0.9)';
              ctx.fillRect(x + 2, yTop + laneH * 0.84, Math.max(2, cellW - 4), 3);
            }

            if (cell.missIds && cell.missIds.includes(lane.id)) {
              ctx.strokeStyle = '#fb7185';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(x + cellW, yTop + 2);
              ctx.lineTo(x + cellW, yTop + laneH - 2);
              ctx.stroke();
              ctx.fillStyle = '#fda4af';
              ctx.font = '700 10px "JetBrains Mono", monospace';
              ctx.fillText('MISS!', Math.max(padL + 2, x + cellW - 34), yTop + 12);
            }
          });
        });

        // Deadline markers (label anchored cleanly at bottom inside plot to avoid colliding with top-lane MISS!)
        deadlineMarkers.forEach((m) => {
          const x = padL + m.tick * cellW;
          ctx.save();
          ctx.strokeStyle = m.color;
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x, padT);
          ctx.lineTo(x, padT + plotH);
          ctx.stroke();
          ctx.fillStyle = m.color;
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillText(m.label, Math.min(w - 86, x + 4), padT + plotH - 5);
          ctx.restore();
        });
      } else if (props.mode === 'can-bits') {
        const padL = 112;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const { result } = props;
        const totalRows = result.nodeTraces.length + 1; // nodes + physical bus
        const rowH = plotH / totalRows;
        const bitW = plotW / 11;

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
        for (let b = 0; b <= 11; b++) {
          const x = padL + b * bitW;
          ctx.beginPath();
          ctx.moveTo(x, padT);
          ctx.lineTo(x, padT + plotH);
          ctx.stroke();
          if (b < 11) {
            ctx.fillStyle = '#64748b';
            ctx.font = '10px "JetBrains Mono", monospace';
            ctx.fillText(`B${10 - b}`, x + bitW * 0.3, h - 6);
          }
        }
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.strokeRect(padL, padT, plotW, plotH);

        // Node traces
        result.nodeTraces.forEach((nt, rIdx) => {
          const yTop = padT + rIdx * rowH;
          const yHigh = yTop + rowH * 0.24; // Recessive 1
          const yLow = yTop + rowH * 0.76; // Dominant 0

          ctx.fillStyle = nt.won ? nt.node.color : '#94a3b8';
          ctx.font = '600 10px "JetBrains Mono", monospace';
          const hex = `0x${nt.node.id11Bit.toString(16).toUpperCase().padStart(3, '0')}`;
          ctx.fillText(`${nt.node.name} ${hex}`, 10, yTop + rowH * 0.56);

          ctx.save();
          ctx.lineWidth = nt.won ? 2.2 : 1.7;
          nt.bits.forEach((bitState, bIdx) => {
            const x0 = padL + bIdx * bitW;
            const x1 = x0 + bitW;

            if (bitState === 'passive') {
              ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
              ctx.setLineDash([3, 3]);
              ctx.beginPath();
              ctx.moveTo(x0, (yHigh + yLow) / 2);
              ctx.lineTo(x1, (yHigh + yLow) / 2);
              ctx.stroke();
              ctx.setLineDash([]);
              return;
            }

            if (bitState === 'lost') {
              ctx.fillStyle = 'rgba(251, 113, 133, 0.22)';
              ctx.fillRect(x0 + 1, yTop + 2, bitW - 2, rowH - 4);
              ctx.strokeStyle = '#fb7185';
              ctx.beginPath();
              ctx.moveTo(x0, yHigh);
              ctx.lineTo(x1, yHigh);
              ctx.stroke();
              ctx.fillStyle = '#fda4af';
              ctx.font = '700 9px "JetBrains Mono", monospace';
              ctx.fillText('LOST', x0 + 4, yLow - 2);
              return;
            }

            const yVal = bitState === '0-dom' ? yLow : yHigh;
            ctx.strokeStyle = nt.node.color;
            ctx.shadowColor = nt.won ? nt.node.color : 'transparent';
            ctx.shadowBlur = nt.won ? 6 : 0;
            ctx.beginPath();
            ctx.moveTo(x0, yVal);
            ctx.lineTo(x1, yVal);
            ctx.stroke();

            ctx.shadowBlur = 0;
            ctx.fillStyle = bitState === '0-dom' ? '#cbd5e1' : '#94a3b8';
            ctx.font = '600 9px "JetBrains Mono", monospace';
            ctx.fillText(bitState === '0-dom' ? '0' : '1', x0 + bitW * 0.42, yVal - 3);
          });
          ctx.restore();
        });

        // Bottom physical Wired-AND CAN Bus row
        const busIdx = result.nodeTraces.length;
        const yTop = padT + busIdx * rowH;
        const yHigh = yTop + rowH * 0.24;
        const yLow = yTop + rowH * 0.76;

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
        ctx.beginPath();
        ctx.moveTo(padL, yTop);
        ctx.lineTo(padL + plotW, yTop);
        ctx.stroke();

        ctx.fillStyle = '#22d3ee';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText('CAN BUS (AND)', 10, yTop + rowH * 0.56);

        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 7;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        result.busBits.forEach((bit, bIdx) => {
          const x0 = padL + bIdx * bitW;
          const x1 = x0 + bitW;
          const y = bit === 0 ? yLow : yHigh;
          if (bIdx === 0) ctx.moveTo(x0, y);
          else ctx.lineTo(x0, y);
          ctx.lineTo(x1, y);
        });
        ctx.stroke();
        ctx.restore();
      } else if (props.mode === 'bar-histogram') {
        const padL = 50;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const {
          buckets,
          capacityLine,
          capacityLabel,
          xLabel,
          xTickFormatter,
          dangerFromBucketIndex,
          verticalThreshold,
        } = props;
        const maxVal = Math.max(
          capacityLine > 0 ? capacityLine * 1.4 : 10,
          ...buckets,
          10
        );
        const barW = plotW / Math.max(1, buckets.length);

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
        for (let j = 0; j <= 4; j++) {
          const y = padT + (plotH * j) / 4;
          ctx.beginPath();
          ctx.moveTo(padL, y);
          ctx.lineTo(padL + plotW, y);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.strokeRect(padL, padT, plotW, plotH);

        // Y ticks
        ctx.fillStyle = '#64748b';
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(maxVal)}`, padL - 6, padT + 8);
        ctx.fillText(`${Math.round(maxVal / 2)}`, padL - 6, padT + plotH / 2 + 3);
        ctx.fillText('0', padL - 6, padT + plotH);
        ctx.textAlign = 'left';

        // Bars
        buckets.forEach((val, idx) => {
          const norm = val / maxVal;
          const bh = norm * plotH;
          const x = padL + idx * barW + 2;
          const y = padT + plotH - bh;
          const overloaded =
            (capacityLine > 0 && val > capacityLine) ||
            (typeof dangerFromBucketIndex === 'number' && idx >= dangerFromBucketIndex);
          ctx.save();
          ctx.fillStyle = overloaded ? '#fb7185' : '#10b981';
          ctx.shadowColor = overloaded ? '#fb7185' : '#10b981';
          ctx.shadowBlur = overloaded ? 8 : 4;
          ctx.fillRect(x, y, Math.max(3, barW - 4), bh);
          ctx.restore();

          if (idx % 2 === 0) {
            ctx.fillStyle = '#64748b';
            ctx.font = '10px "JetBrains Mono", monospace';
            const tickText = xTickFormatter ? xTickFormatter(idx) : `${idx}s`;
            ctx.fillText(tickText, x, h - 6);
          }
        });

        // Horizontal capacity threshold line
        if (capacityLine > 0) {
          const yCap = padT + plotH * (1 - capacityLine / maxVal);
          ctx.save();
          ctx.strokeStyle = '#f59e0b';
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(padL, yCap);
          ctx.lineTo(padL + plotW, yCap);
          ctx.stroke();
          ctx.fillStyle = '#fbbf24';
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillText(capacityLabel, padL + 6, Math.max(padT + 12, yCap - 5));
          ctx.restore();
        }

        // Optional vertical threshold line (e.g. 1000us Real-Time Deadline)
        if (verticalThreshold) {
          const xv = padL + verticalThreshold.bucketIndex * barW;
          ctx.save();
          ctx.strokeStyle = verticalThreshold.color;
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(xv, padT);
          ctx.lineTo(xv, padT + plotH);
          ctx.stroke();
          ctx.fillStyle = verticalThreshold.color;
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillText(verticalThreshold.label, Math.min(w - 130, xv + 5), padT + 14);
          ctx.restore();
        }

        if (xLabel) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '600 10px "JetBrains Mono", "Noto Sans SC", sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText(xLabel, w - padR, 17);
          ctx.textAlign = 'left';
        }
      } else {
        // LTL TRACE MODE
        const padL = 112;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const { result } = props;
        const steps = result.trace;
        const colW = plotW / Math.max(1, steps.length);
        const tracks = [
          { label: 'DoorOpen (D)', color: '#f59e0b', get: (s: typeof steps[number]) => s.doorOpen },
          { label: 'DriveMoving (M)', color: '#22d3ee', get: (s: typeof steps[number]) => s.driveMoving },
          { label: 'CallPending', color: '#a78bfa', get: (s: typeof steps[number]) => s.callPending },
          { label: 'G !(M ∧ D)', color: '#10b981', get: (s: typeof steps[number]) => s.safetyHolds },
        ];
        const rowH = plotH / tracks.length;

        // Column highlights & step labels
        steps.forEach((st, idx) => {
          const x = padL + idx * colW;
          if (!st.safetyHolds) {
            ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
            ctx.fillRect(x, padT, colW, plotH);
          }
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
          ctx.beginPath();
          ctx.moveTo(x, padT);
          ctx.lineTo(x, padT + plotH);
          ctx.stroke();

          ctx.fillStyle = st.safetyHolds ? '#94a3b8' : '#fda4af';
          ctx.font = '600 9px "JetBrains Mono", monospace';
          ctx.fillText(`t${st.step}:${st.label}`, x + 4, h - 6);
        });

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.strokeRect(padL, padT, plotW, plotH);

        tracks.forEach((tr, rIdx) => {
          const yTop = padT + rIdx * rowH;
          const yHigh = yTop + rowH * 0.24;
          const yLow = yTop + rowH * 0.76;

          ctx.fillStyle = tr.color;
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillText(tr.label, 10, yTop + rowH * 0.56);

          ctx.save();
          ctx.lineWidth = 2.2;
          steps.forEach((st, idx) => {
            const val = tr.get(st);
            const x0 = padL + idx * colW;
            const x1 = x0 + colW;
            const y = val ? yHigh : yLow;
            const isSafetyTrack = rIdx === 3;
            const col = isSafetyTrack && !val ? '#fb7185' : tr.color;

            ctx.strokeStyle = col;
            ctx.shadowColor = col;
            ctx.shadowBlur = 6;
            ctx.beginPath();
            ctx.moveTo(x0 + 2, y);
            ctx.lineTo(x1 - 2, y);
            ctx.stroke();

            ctx.shadowBlur = 0;
            ctx.fillStyle = isSafetyTrack && !val ? '#ffe4e6' : '#cbd5e1';
            ctx.font = '700 9px "JetBrains Mono", monospace';
            const tag = isSafetyTrack ? (val ? 'OK' : 'VIOLATION!') : val ? '1' : '0';
            ctx.fillText(tag, x0 + 6, y - 3);
          });
          ctx.restore();
        });
      }

      ctx.restore();
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(200, Math.floor(rect.width * dpr));
      const nextH = Math.max(120, Math.floor(rect.height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      drawFrame();
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    return () => {
      disposed = true;
      observer.disconnect();
    };
  }, [props]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full rounded-xl overflow-hidden border border-cyan-500/25 bg-[#040812] shadow-inner"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
