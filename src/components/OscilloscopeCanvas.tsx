import { useEffect, useRef } from 'react';
import type { BodePoint } from '../engine/circuitPhysics';

export interface ScopeChannel {
  label: string;
  color: string;
  dashed?: boolean;
  sample: (xNorm: number, elapsedSec: number) => number;
}

export interface ScopeReferenceLine {
  yValue: number;
  color: string;
  label: string;
}

interface WaveformScopeProps {
  mode: 'waveform';
  title: string;
  yMin: number;
  yMax: number;
  yUnit: string;
  xLabel?: string;
  channels: ScopeChannel[];
  referenceLines?: ScopeReferenceLine[];
  cursorXNorm?: number;
  animate?: boolean;
}

interface BodeScopeProps {
  mode: 'bode';
  title: string;
  cutoffHz: number;
  curve: BodePoint[];
  signalFreqHz?: number;
  noiseFreqHz?: number;
}

export type OscilloscopeProps = WaveformScopeProps | BodeScopeProps;

export function OscilloscopeCanvas(props: OscilloscopeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let rafId = 0;
    let disposed = false;
    const startTime = performance.now();

    const drawGrid = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      padL: number,
      padR: number,
      padT: number,
      padB: number
    ) => {
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;

      ctx.fillStyle = '#040812';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 8; i++) {
        const x = padL + (plotW * i) / 8;
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + plotH);
        ctx.stroke();
      }
      for (let j = 0; j <= 4; j++) {
        const y = padT + (plotH * j) / 4;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.strokeRect(padL, padT, plotW, plotH);
      return { plotW, plotH };
    };

    const drawFrame = (now: number) => {
      if (disposed) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      if (w < 40 || h < 40) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      const padL = 52;
      const padR = 14;
      const padT = 26;
      const padB = 22;
      const { plotW, plotH } = drawGrid(ctx, w, h, padL, padR, padT, padB);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(props.title, padL, 16);

      if (props.mode === 'waveform') {
        const elapsed = (now - startTime) / 1000;
        const { yMin, yMax, yUnit, channels, referenceLines = [], cursorXNorm, xLabel } = props;
        const yToPx = (val: number) => {
          const norm = (val - yMin) / Math.max(1e-6, yMax - yMin);
          return padT + plotH * (1 - Math.max(-0.08, Math.min(1.08, norm)));
        };

        if (yMin < 0 && yMax > 0) {
          const y0 = yToPx(0);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(padL, y0);
          ctx.lineTo(padL + plotW, y0);
          ctx.stroke();
        }

        ctx.fillStyle = '#64748b';
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        [yMax, (yMax + yMin) / 2, yMin].forEach((val) => {
          const y = yToPx(val);
          const formatted = Math.abs(val) >= 100 ? val.toFixed(0) : val.toFixed(1);
          ctx.fillText(`${formatted}${yUnit}`, padL - 6, y + 3);
        });
        ctx.textAlign = 'left';

        referenceLines.forEach((ref) => {
          const y = yToPx(ref.yValue);
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = ref.color;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(padL, y);
          ctx.lineTo(padL + plotW, y);
          ctx.stroke();
          ctx.fillStyle = ref.color;
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.fillText(ref.label, padL + 6, Math.max(padT + 11, y - 4));
          ctx.restore();
        });

        const samples = Math.max(140, Math.floor(plotW / 2));
        channels.forEach((ch) => {
          ctx.save();
          ctx.strokeStyle = ch.color;
          ctx.lineWidth = ch.dashed ? 1.5 : 2.2;
          ctx.shadowColor = ch.color;
          ctx.shadowBlur = ch.dashed ? 0 : 7;
          if (ch.dashed) ctx.setLineDash([5, 4]);

          ctx.beginPath();
          for (let i = 0; i <= samples; i++) {
            const xn = i / samples;
            const yVal = ch.sample(xn, elapsed);
            const px = padL + xn * plotW;
            const py = yToPx(yVal);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        });

        if (typeof cursorXNorm === 'number') {
          const cx = padL + Math.max(0, Math.min(1, cursorXNorm)) * plotW;
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.5)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx, padT);
          ctx.lineTo(cx, padT + plotH);
          ctx.stroke();
        }

        let legendX = w - padR;
        ctx.font = '600 10px "JetBrains Mono", monospace';
        for (let i = channels.length - 1; i >= 0; i--) {
          const ch = channels[i];
          const textW = ctx.measureText(ch.label).width;
          legendX -= textW;
          ctx.fillStyle = ch.color;
          ctx.fillText(ch.label, legendX, 16);
          legendX -= 16;
          ctx.fillRect(legendX + 4, 10, 8, 3);
          legendX -= 8;
        }

        if (xLabel) {
          ctx.fillStyle = '#64748b';
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.textAlign = 'right';
          ctx.fillText(xLabel, padL + plotW, h - 6);
          ctx.textAlign = 'left';
        }
      } else {
        const { curve, cutoffHz, signalFreqHz, noiseFreqHz } = props;
        const fMin = curve[0]?.freqHz ?? 1;
        const fMax = curve[curve.length - 1]?.freqHz ?? 1e4;
        const logMin = Math.log10(fMin);
        const logMax = Math.log10(fMax);
        const fToPx = (f: number) => {
          const norm = (Math.log10(Math.max(fMin, f)) - logMin) / (logMax - logMin);
          return padL + Math.max(0, Math.min(1, norm)) * plotW;
        };
        const dbToPx = (db: number) => {
          const norm = (db - -40) / (5 - -40);
          return padT + plotH * (1 - Math.max(0, Math.min(1, norm)));
        };
        const degToPx = (deg: number) => {
          const norm = (deg - -95) / (95 - -95);
          return padT + plotH * (1 - Math.max(0, Math.min(1, norm)));
        };

        const y3db = dbToPx(-3.01);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
        ctx.beginPath();
        ctx.moveTo(padL, y3db);
        ctx.lineTo(padL + plotW, y3db);
        ctx.stroke();

        const xFc = fToPx(cutoffHz);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(xFc, padT);
        ctx.lineTo(xFc, padT + plotH);
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        const fcLabel =
          cutoffHz >= 1000 ? `fc=${(cutoffHz / 1000).toFixed(2)}kHz` : `fc=${cutoffHz.toFixed(1)}Hz`;
        ctx.fillText(fcLabel, Math.min(padL + plotW - 92, xFc + 5), padT + 14);
        ctx.restore();

        if (signalFreqHz) {
          const xs = fToPx(signalFreqHz);
          ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
          ctx.fillRect(xs - 2, padT, 4, plotH);
          ctx.fillStyle = '#6ee7b7';
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.fillText('5Hz信号', xs + 4, padT + plotH - 8);
        }
        if (noiseFreqHz) {
          const xn = fToPx(noiseFreqHz);
          ctx.fillStyle = 'rgba(251, 113, 133, 0.25)';
          ctx.fillRect(xn - 2, padT, 4, plotH);
          ctx.fillStyle = '#fda4af';
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.fillText('600Hz噪声', Math.min(padL + plotW - 65, xn + 4), padT + plotH - 8);
        }

        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 7;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        curve.forEach((pt, i) => {
          const x = fToPx(pt.freqHz);
          const y = dbToPx(pt.magDb);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = '#a78bfa';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        curve.forEach((pt, i) => {
          const x = fToPx(pt.freqHz);
          const y = degToPx(pt.phaseDeg);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#64748b';
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText('0dB', padL - 6, dbToPx(0) + 3);
        ctx.fillText('-20dB', padL - 6, dbToPx(-20) + 3);
        ctx.fillText('-40dB', padL - 6, dbToPx(-40) + 3);
        ctx.textAlign = 'left';

        [10, 100, 1000, 10000].forEach((dec) => {
          if (dec >= fMin && dec <= fMax) {
            const x = fToPx(dec);
            ctx.fillText(dec >= 1000 ? `${dec / 1000}k` : `${dec}Hz`, x - 10, h - 6);
          }
        });

        ctx.fillStyle = '#22d3ee';
        ctx.fillText('— |H(jω)| dB', w - 185, 16);
        ctx.fillStyle = '#a78bfa';
        ctx.fillText('-- ∠H(jω) °', w - 92, 16);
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
      // Crucial: immediately redraw after canvas resize clears the buffer!
      drawFrame(performance.now());
    };

    const loop = (now: number) => {
      drawFrame(now);
      if (!disposed && props.mode === 'waveform' && props.animate !== false) {
        rafId = requestAnimationFrame(loop);
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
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
