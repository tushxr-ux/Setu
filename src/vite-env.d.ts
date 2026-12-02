/// <reference types="vite/client" />

// Allow PNG/SVG/JPG imports
declare module '*.png' {
  const src: string;
  export default src;
}
declare module '*.svg' {
  const src: string;
  export default src;
}
declare module '*.jpg' {
  const src: string;
  export default src;
}
declare module '*.jpeg' {
  const src: string;
  export default src;
}
declare module '*.webp' {
  const src: string;
  export default src;
}

declare module 'vanta/dist/vanta.fog.min' {
  export interface VantaFogEffect {
    destroy: () => void;
    setOptions: (options: Record<string, unknown>) => void;
    resize: () => void;
    renderer?: {
      dispose: () => void;
    } | null;
  }

  export interface VantaFogOptions {
    el: HTMLElement | string;
    THREE?: unknown;
    mouseControls?: boolean;
    touchControls?: boolean;
    gyroControls?: boolean;
    minHeight?: number;
    minWidth?: number;
    scale?: number;
    scaleMobile?: number;
    highlightColor?: number;
    midtoneColor?: number;
    lowlightColor?: number;
    baseColor?: number;
    blurFactor?: number;
    speed?: number;
    zoom?: number;
    backgroundAlpha?: number;
  }

  const VantaFog: (options: VantaFogOptions) => VantaFogEffect;
  export default VantaFog;
}
