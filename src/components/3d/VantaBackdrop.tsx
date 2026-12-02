import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import VantaFog, { type VantaFogEffect } from 'vanta/dist/vanta.fog.min';
import { useReducedMotion } from 'motion/react';

export const VantaBackdrop: React.FC<{ className?: string }> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const effectRef = useRef<VantaFogEffect | null>(null);
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [isNearView, setIsNearView] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNearView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isNearView || shouldReduceMotion || effectRef.current) {
      return;
    }

    try {
      effectRef.current = VantaFog({
        el,
        THREE,
        mouseControls: true,
        touchControls: true,
        gyroControls: false,
        minHeight: 200,
        minWidth: 200,
        highlightColor: 0x38bdf8,
        midtoneColor: 0x1d4ed8,
        lowlightColor: 0x09132b,
        baseColor: 0x060d20,
        blurFactor: 0.65,
        speed: 0.85,
        zoom: 0.9,
        scale: 2,
        scaleMobile: 4,
      });
    } catch {
      effectRef.current = null;
    }

    return () => {
      if (effectRef.current) {
        effectRef.current.renderer?.dispose();
        effectRef.current.destroy();
        effectRef.current = null;
      }
    };
  }, [isNearView, shouldReduceMotion]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${className}`}
    />
  );
};
