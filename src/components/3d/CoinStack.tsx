import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

interface CoinStackProps {
  amount: number;
  hovered?: boolean;
}

const SIZE = 72; // 2x retina buffer for w-9 h-9 (36px) CSS display
const restingSpriteCache = new Map<number, HTMLCanvasElement>();

function getCoinCount(amount: number): number {
  if (amount >= 100000) return 6;
  if (amount >= 75000) return 5;
  if (amount >= 50000) return 4;
  if (amount >= 25000) return 3;
  if (amount >= 10000) return 2;
  return 1;
}

function drawCoinStack2D(
  ctx: CanvasRenderingContext2D,
  count: number,
  liftRatio: number,
  shimmerPhase: number
): void {
  ctx.clearRect(0, 0, SIZE, SIZE);

  const rx = 20;
  const ry = 7.4;
  const edgeHeight = 5.4;
  const stepY = 5.6 + liftRatio * 1.4;
  const baseCx = SIZE * 0.5;
  const baseCy = SIZE - 13;

  // Ground contact shadow under stack
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(baseCx, baseCy + edgeHeight + 2, rx * 0.94, ry * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  for (let i = 0; i < count; i++) {
    const jitterX = (i % 2 === 0 ? -1 : 1) * 0.9;
    const bob = i === count - 1 ? liftRatio * 1.8 : 0;
    const cx = baseCx + jitterX;
    const cy = baseCy - i * stepY - bob;

    // Coin cylindrical edge
    const edgeGrad = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy);
    edgeGrad.addColorStop(0, '#92400e');
    edgeGrad.addColorStop(0.28, '#f59e0b');
    edgeGrad.addColorStop(0.55, '#d97706');
    edgeGrad.addColorStop(0.85, '#b45309');
    edgeGrad.addColorStop(1, '#78350f');

    ctx.beginPath();
    ctx.ellipse(cx, cy + edgeHeight, rx, ry, 0, 0, Math.PI, false);
    ctx.lineTo(cx - rx, cy);
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fillStyle = edgeGrad;
    ctx.fill();

    // Subtle milled edge ridges
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.35)';
    ctx.lineWidth = 0.8;
    for (let t = -3; t <= 3; t++) {
      const tx = cx + t * 5;
      const dy = Math.sqrt(Math.max(0, 1 - Math.pow((tx - cx) / rx, 2))) * ry;
      ctx.beginPath();
      ctx.moveTo(tx, cy + dy * 0.85);
      ctx.lineTo(tx, cy + dy * 0.85 + edgeHeight - 0.8);
      ctx.stroke();
    }

    // Top metallic coin face
    const faceGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    faceGrad.addColorStop(0, '#fef08a');
    faceGrad.addColorStop(0.45, '#facc15');
    faceGrad.addColorStop(1, '#d97706');

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = faceGrad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Inner stamped bezel ring on top face
    if (i === count - 1) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.72, ry * 0.7, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(146, 64, 14, 0.42)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Dynamic diagonal specular gleam when hovered
      if (shimmerPhase > 0) {
        const sx = cx + Math.sin(shimmerPhase * 3.2) * rx * 0.45;
        const gleam = ctx.createRadialGradient(sx, cy - 1, 0, sx, cy - 1, rx * 0.55);
        gleam.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
        gleam.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = gleam;
        ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
        ctx.restore();
      }
    }
  }
}

function getRestingSprite(count: number): HTMLCanvasElement {
  const cached = restingSpriteCache.get(count);
  if (cached) return cached;

  const sprite = document.createElement('canvas');
  sprite.width = SIZE;
  sprite.height = SIZE;
  const sCtx = sprite.getContext('2d');
  if (sCtx) {
    drawCoinStack2D(sCtx, count, 0, 0);
  }
  restingSpriteCache.set(count, sprite);
  return sprite;
}

export const CoinStack: React.FC<CoinStackProps> = ({ amount, hovered = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shouldReduceMotion = Boolean(useReducedMotion());
  const count = getCoinCount(amount);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!hovered || shouldReduceMotion) {
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.drawImage(getRestingSprite(count), 0, 0);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      const liftRatio = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
      drawCoinStack2D(ctx, count, liftRatio, elapsed + 0.4);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [count, hovered, shouldReduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      width={SIZE}
      height={SIZE}
      aria-label={`${count} reward coin${count > 1 ? 's' : ''}`}
      className="w-9 h-9 shrink-0 pointer-events-none select-none"
    />
  );
};
