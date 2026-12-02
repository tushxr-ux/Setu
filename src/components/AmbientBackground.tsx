import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

interface FloatingNode {
  xFrac: number;
  yFrac: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  hue: 'sky' | 'blue' | 'indigo';
}

const NODE_COLORS = {
  sky: '56, 189, 248',
  blue: '37, 99, 235',
  indigo: '99, 102, 241',
} as const;

export const AmbientBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shouldReduceMotion = Boolean(useReducedMotion());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let isMobile = false;
    let rafId: number | null = null;
    let paused = document.hidden;

    const pointer = { x: -9999, y: -9999, targetX: -9999, targetY: -9999, active: false };
    let scrollOffset = window.scrollY || 0;

    const nodes: FloatingNode[] = Array.from({ length: 34 }, (_, i) => {
      const tones: Array<'sky' | 'blue' | 'indigo'> = ['sky', 'blue', 'indigo'];
      return {
        xFrac: ((i * 73 + 19) % 100) / 100,
        yFrac: ((i * 41 + 11) % 100) / 100,
        vx: (((i % 2 === 0 ? 1 : -1) * (0.00018 + (i % 5) * 0.00005))),
        vy: (((i % 3 === 0 ? -1 : 1) * (0.00014 + (i % 4) * 0.00004))),
        radius: 1.4 + (i % 3) * 0.85,
        alpha: 0.16 + (i % 4) * 0.06,
        hue: tones[i % tones.length],
      };
    });

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      isMobile = width < 768;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (timeSec: number, animatePositions: boolean) => {
      ctx.clearRect(0, 0, width, height);

      // Soft ice-white base gradient
      const baseGrad = ctx.createLinearGradient(0, 0, width, height);
      baseGrad.addColorStop(0, '#f8fbff');
      baseGrad.addColorStop(0.5, '#f2f7ff');
      baseGrad.addColorStop(1, '#eef4ff');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, width, height);

      if (pointer.active) {
        pointer.x += (pointer.targetX - pointer.x) * 0.07;
        pointer.y += (pointer.targetY - pointer.y) * 0.07;
      }

      const scrollShift = (scrollOffset * 0.08) % (height * 0.45);

      // 1. Drifting translucent aurora gradient orbs
      const orbs = [
        {
          cx: width * (0.18 + Math.sin(timeSec * 0.28) * 0.14),
          cy: height * (0.28 + Math.cos(timeSec * 0.22) * 0.14) - scrollShift * 0.25,
          r: Math.max(width, height) * 0.40,
          rgba0: 'rgba(56, 189, 248, 0.24)',
          rgba1: 'rgba(56, 189, 248, 0)',
        },
        {
          cx: width * (0.82 + Math.cos(timeSec * 0.24) * 0.14),
          cy: height * (0.55 + Math.sin(timeSec * 0.20) * 0.15) - scrollShift * 0.18,
          r: Math.max(width, height) * 0.44,
          rgba0: 'rgba(59, 130, 246, 0.20)',
          rgba1: 'rgba(59, 130, 246, 0)',
        },
        {
          cx: width * (0.48 + Math.sin(timeSec * 0.18 + 1.4) * 0.16),
          cy: height * (0.82 + Math.cos(timeSec * 0.25 + 0.8) * 0.12),
          r: Math.max(width, height) * 0.38,
          rgba0: 'rgba(99, 102, 241, 0.16)',
          rgba1: 'rgba(99, 102, 241, 0)',
        },
      ];

      for (const orb of orbs) {
        const g = ctx.createRadialGradient(orb.cx, orb.cy, 0, orb.cx, orb.cy, orb.r);
        g.addColorStop(0, orb.rgba0);
        g.addColorStop(1, orb.rgba1);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(orb.cx, orb.cy, orb.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Subtle architectural dot grid pulsing softly
      const spacing = isMobile ? 52 : 56;
      ctx.fillStyle = 'rgba(30, 64, 175, 0.08)';
      const offsetY = (scrollOffset * 0.15) % spacing;
      for (let x = spacing * 0.5; x < width; x += spacing) {
        for (let y = spacing * 0.5 - offsetY; y < height; y += spacing) {
          if (y < 0) continue;
          const distMouse = pointer.active ? Math.hypot(pointer.x - x, pointer.y - y) : 9999;
          const r = distMouse < 140 ? 1.0 + (1 - distMouse / 140) * 1.4 : 1.0;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Flowing Setu bridge silk ribbon waves across canvas
      const ribbonCount = isMobile ? 2 : 3;
      for (let w = 0; w < ribbonCount; w++) {
        const baseY = height * (0.34 + w * 0.24);
        const amp = 24 + w * 10;
        const freq = 0.0042 - w * 0.0006;
        const speed = 0.48 + w * 0.18;

        ctx.beginPath();
        const step = isMobile ? 28 : 20;
        for (let x = 0; x <= width + step; x += step) {
          const pointerLift = pointer.active
            ? Math.exp(-Math.pow((x - pointer.x) / 180, 2)) * (pointer.y - baseY) * 0.08
            : 0;
          const y =
            baseY +
            Math.sin(x * freq + timeSec * speed + w * 1.3) * amp +
            Math.cos(x * freq * 0.55 - timeSec * speed * 0.7) * (amp * 0.45) +
            pointerLift;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        const strokeGrad = ctx.createLinearGradient(0, baseY - amp, width, baseY + amp);
        strokeGrad.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
        strokeGrad.addColorStop(0.5, w === 1 ? 'rgba(37, 99, 235, 0.24)' : 'rgba(56, 189, 248, 0.22)');
        strokeGrad.addColorStop(1, 'rgba(99, 102, 241, 0.09)');
        ctx.strokeStyle = strokeGrad;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // 4. Drifting luminous particles + soft pointer links
      const activeNodeCount = isMobile ? 18 : nodes.length;
      for (let i = 0; i < activeNodeCount; i++) {
        const n = nodes[i];
        if (animatePositions) {
          n.xFrac = (n.xFrac + n.vx + 1) % 1;
          n.yFrac = (n.yFrac + n.vy + 1) % 1;
        }
        const px = n.xFrac * width;
        const py = n.yFrac * height;
        const rgb = NODE_COLORS[n.hue];

        if (pointer.active) {
          const dist = Math.hypot(pointer.x - px, pointer.y - py);
          if (dist < 170) {
            ctx.strokeStyle = `rgba(${rgb}, ${(1 - dist / 170) * 0.22})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = `rgba(${rgb}, ${n.alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, n.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const startTime = performance.now();
    const tick = (now: number) => {
      if (paused || shouldReduceMotion) return;
      drawFrame((now - startTime) * 0.001, true);
      rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused && !shouldReduceMotion && rafId === null) {
        rafId = requestAnimationFrame(tick);
      } else if (paused && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
      if (!pointer.active) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      }
      pointer.active = true;
    };

    const onScroll = () => {
      scrollOffset = window.scrollY || 0;
    };

    resize();
    drawFrame(1.2, false);

    if (!shouldReduceMotion) {
      rafId = requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [shouldReduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 h-full w-full pointer-events-none"
    />
  );
};
