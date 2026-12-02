import React, { Component, type ErrorInfo, type ReactNode, useEffect, useState } from 'react';
import * as THREE from 'three';
import { ShaderGradient, ShaderGradientCanvas } from '@shadergradient/react';
import { useReducedMotion } from 'motion/react';

// @shadergradient/react targets older Three.js shader chunk names removed in three@0.187.
const LEGACY_SHADER_CHUNKS = [
  'uv2_pars_fragment',
  'uv2_pars_vertex',
  'uv2_vertex',
  'cube_uv_reflection_fragment',
  'encodings_fragment',
  'transmissionmap_pars_fragment',
  'transmissionmap_fragment',
] as const;

const missingChunkPatch: Record<string, string> = {};
for (const chunkName of LEGACY_SHADER_CHUNKS) {
  if (!(chunkName in THREE.ShaderChunk)) {
    missingChunkPatch[chunkName] = '';
  }
}
if (Object.keys(missingChunkPatch).length > 0) {
  Object.assign(THREE.ShaderChunk, missingChunkPatch);
}

class ShaderErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Gracefully fall back to the underlying CSS hero gradient if WebGL fails.
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

export const HeroScene: React.FC = () => {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? !window.matchMedia('(min-width: 768px)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsMobile(!mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return (
    <ShaderErrorBoundary>
      <ShaderGradientCanvas
        className="w-full h-full"
        style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
        pointerEvents="none"
        pixelDensity={isMobile ? 1 : 1.35}
        fov={45}
        lazyLoad={false}
      >
        <ShaderGradient
          control="props"
          type="waterPlane"
          animate={shouldReduceMotion ? 'off' : 'on'}
          uSpeed={0.18}
          uStrength={2.1}
          uDensity={1.3}
          uFrequency={5.2}
          uAmplitude={1.1}
          positionX={-0.1}
          positionY={0}
          positionZ={0}
          rotationX={0}
          rotationY={10}
          rotationZ={42}
          color1="#09132b"
          color2="#1d4ed8"
          color3="#38bdf8"
          reflection={0.18}
          lightType="3d"
          brightness={1.1}
          grain="off"
          cAzimuthAngle={180}
          cPolarAngle={92}
          cDistance={3.4}
          cameraZoom={1}
          enableTransition={false}
          zoomOut={false}
        />
      </ShaderGradientCanvas>
    </ShaderErrorBoundary>
  );
};
