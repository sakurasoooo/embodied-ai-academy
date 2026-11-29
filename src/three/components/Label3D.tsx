import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export type LabelTone = 'cyan' | 'amber' | 'emerald' | 'rose' | 'indigo' | 'slate';

interface Label3DProps {
  position: [number, number, number];
  text: string;
  subtext?: string;
  tone?: LabelTone;
  scale?: number;
}

const TONE_STYLES: Record<
  LabelTone,
  { bg: string; border: string; title: string; sub: string }
> = {
  cyan: {
    bg: 'rgba(8, 19, 36, 0.90)',
    border: 'rgba(34, 211, 238, 0.65)',
    title: '#cffafe',
    sub: '#7dd3fc',
  },
  amber: {
    bg: 'rgba(30, 18, 6, 0.92)',
    border: 'rgba(245, 158, 11, 0.72)',
    title: '#fef3c7',
    sub: '#fcd34d',
  },
  emerald: {
    bg: 'rgba(6, 28, 22, 0.92)',
    border: 'rgba(16, 185, 129, 0.72)',
    title: '#d1fae5',
    sub: '#6ee7b7',
  },
  rose: {
    bg: 'rgba(46, 8, 20, 0.94)',
    border: 'rgba(251, 113, 133, 0.85)',
    title: '#ffe4e6',
    sub: '#fda4af',
  },
  indigo: {
    bg: 'rgba(20, 18, 52, 0.92)',
    border: 'rgba(129, 140, 248, 0.75)',
    title: '#e0e7ff',
    sub: '#a5b4fc',
  },
  slate: {
    bg: 'rgba(15, 23, 42, 0.90)',
    border: 'rgba(100, 116, 139, 0.65)',
    title: '#e2e8f0',
    sub: '#94a3b8',
  },
};

/**
 * Pure WebGL CanvasTexture sprite label.
 * Avoids DOM portals entirely: zero React 19 removeChild cleanup errors,
 * zero z-index bleeding over modals, and crisp CJK + monospace rendering.
 */
export function Label3D({
  position,
  text,
  subtext,
  tone = 'cyan',
  scale = 1,
}: Label3DProps) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const palette = TONE_STYLES[tone];

    const titleFont = '600 28px "JetBrains Mono", "Noto Sans SC", sans-serif';
    const subFont = '500 22px "JetBrains Mono", "Noto Sans SC", sans-serif';

    ctx.font = titleFont;
    const titleW = ctx.measureText(text).width;
    let subW = 0;
    if (subtext) {
      ctx.font = subFont;
      subW = ctx.measureText(subtext).width;
    }

    const padX = 28;
    const padY = 18;
    const lineGap = subtext ? 10 : 0;
    const contentH = subtext ? 32 + lineGap + 24 : 32;
    const width = Math.max(160, Math.ceil(Math.max(titleW, subW) + padX * 2));
    const height = Math.ceil(contentH + padY * 2);

    canvas.width = width;
    canvas.height = height;

    // Rounded pill card
    const radius = 16;
    ctx.beginPath();
    ctx.moveTo(radius, 2);
    ctx.lineTo(width - radius, 2);
    ctx.quadraticCurveTo(width - 2, 2, width - 2, radius);
    ctx.lineTo(width - 2, height - radius);
    ctx.quadraticCurveTo(width - 2, height - 2, width - radius, height - 2);
    ctx.lineTo(radius, height - 2);
    ctx.quadraticCurveTo(2, height - 2, 2, height - radius);
    ctx.lineTo(2, radius);
    ctx.quadraticCurveTo(2, 2, radius, 2);
    ctx.closePath();

    ctx.fillStyle = palette.bg;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = palette.border;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = titleFont;
    ctx.fillStyle = palette.title;
    const titleY = subtext ? padY + 16 : height / 2;
    ctx.fillText(text, width / 2, titleY);

    if (subtext) {
      ctx.font = subFont;
      ctx.fillStyle = palette.sub;
      ctx.fillText(subtext, width / 2, padY + 32 + lineGap + 11);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    return { texture: tex, aspect: width / height };
  }, [text, subtext, tone]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const worldHeight = (subtext ? 0.56 : 0.36) * scale;
  const worldWidth = worldHeight * aspect;

  return (
    <sprite position={position} scale={[worldWidth, worldHeight, 1]} renderOrder={20}>
      <spriteMaterial map={texture} transparent depthTest={false} depthWrite={false} />
    </sprite>
  );
}
