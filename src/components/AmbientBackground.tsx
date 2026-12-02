import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

interface FloatingNode {
  xFrac: number;
  yFrac: number;
  vx: number;
  vy: number;
  radius: number;
  hueIdx: 0 | 1 | 2;
}

const NODE_FILLS = [
  'rgba(56, 189, 248, 0.24)',
  'rgba(37, 99, 235, 0.20)',
  'rgba(99, 102, 241, 0.18)',
] as const;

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
    let scale = 0.65;
    let rafId: number | null = null;
    let paused = document.hidden;

    const pointer = { x: -9999, y: -9999, targetX: -9999, targetY: -9999, active: false };
    let scrollOffset = window.scrollY || 0;

    const nodes: FloatingNode[] = Array.from({ length: 24 }, (_, i) => ({
      xFrac: ((i * 73 + 19) % 100) / 100,
      yFrac: ((i * 41 + 11) % 100) / 100,
      vx: (i % 2 === 0 ? 1 : -1) * (0.00022 + (i % 5) * 0.00005),
      vy: (i % 3 === 0 ? -1 : 1) * (0.00018 + (i % 4) * 0.00004),
      radius: 1.5 + (i % 3) * 0.85,
      hueIdx: (i % 3) as 0 | 1 | 2,
    }));

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      scale = width < 768 ? 0.55 : 0.65;
      canvas.width = Math.max(1, Math.floor(width * scale));
      canvas.height = Math.max(1, Math.floor(height * scale));
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };

    const drawFrame = (timeSec: number, animatePositions: boolean) => {
      ctx.clearRect(0, 0, width, height);

      if (pointer.active) {
        pointer.x += (pointer.targetX - pointer.x) * 0.08;
        pointer.y += (pointer.targetY - pointer.y) * 0.08;
      }

      const scrollShift = (scrollOffset * 0.06) % Math.max(1, height * 0.4);
      const isMobile = width < 768;

      // Flowing Setu bridge silk ribbon waves across viewport
      const ribbonCount = isMobile ? 2 : 3;
      const step = isMobile ? 48 : 36;
      for (let w = 0; w < ribbonCount; w++) {
        const baseY = height * (0.34 + w * 0.24) - scrollShift * 0.15;
        const amp = 24 + w * 10;
        const freq = 0.0042 - w * 0.0006;
        const speed = 0.48 + w * 0.18;

        ctx.beginPath();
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

        ctx.strokeStyle = w === 1 ? 'rgba(37, 99, 235, 0.22)' : 'rgba(56, 189, 248, 0.20)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Advance + batch luminous drifting nodes (3 path fills total instead of 24+)
      const activeNodeCount = isMobile ? 14 : nodes.length;
      const buckets: Array<Array<{ px: number; py: number; r: number }>> = [[], [], []];

      for (let i = 0; i < activeNodeCount; i++) {
        const n = nodes[i];
        if (animatePositions) {
          n.xFrac = (n.xFrac + n.vx + 1) % 1;
          n.yFrac = (n.yFrac + n.vy + 1) % 1;
        }
        const px = n.xFrac * width;
        const py = n.yFrac * height;
        buckets[n.hueIdx].push({ px, py, r: n.radius });

        if (pointer.active) {
          const dist = Math.hypot(pointer.x - px, pointer.y - py);
          if (dist < 170) {
            ctx.strokeStyle = `rgba(37, 99, 235, ${(1 - dist / 170) * 0.2})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      for (let h = 0; h < 3; h++) {
        const group = buckets[h];
        if (!group.length) continue;
        ctx.fillStyle = NODE_FILLS[h];
        ctx.beginPath();
        for (const pt of group) {
          ctx.moveTo(pt.px + pt.r, pt.py);
          ctx.arc(pt.px, pt.py, pt.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    };

    const startTime = performance.now();
    let lastDrawTime = 0;
    const tick = (now: number) => {
      if (paused || shouldReduceMotion) return;
      if (now - lastDrawTime >= 33) {
        lastDrawTime = now;
        drawFrame((now - startTime) * 0.001, true);
      }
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
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{
        backgroundImage: [
          'radial-gradient(circle at 18% 24%, rgba(56, 189, 248, 0.18), transparent 45%)',
          'radial-gradient(circle at 82% 52%, rgba(59, 130, 246, 0.14), transparent 48%)',
          'radial-gradient(circle at 48% 85%, rgba(99, 102, 241, 0.12), transparent 44%)',
          'radial-gradient(rgba(30, 64, 175, 0.08) 1px, transparent 0)',
          'linear-gradient(135deg, #f8fbff 0%, #f2f7ff 50%, #eef4ff 100%)',
        ].join(', '),
        backgroundSize: '100% 100%, 100% 100%, 100% 100%, 56px 56px, 100% 100%',
      }}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};
