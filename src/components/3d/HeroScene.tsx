import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface HeroSceneProps {
  eventSource: HTMLElement;
}

const Particles: React.FC<{ count: number; isMobile: boolean }> = ({ count, isMobile }) => {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const data = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = i * 2.3999632;
      const radius = 1.8 + ((i * 73) % 100) / 28;
      data[i * 3] = Math.cos(angle) * radius * 1.7;
      data[i * 3 + 1] = (((i * 47) % 100) / 100 - 0.5) * 4.8;
      data[i * 3 + 2] = -1.5 + (((i * 31) % 100) / 100) * 3;
    }
    return data;
  }, [count]);

  useFrame((_, dt) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += dt * 0.03;
    }
  });

  return (
    <points ref={pointsRef} key={count}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        color="#7dd3fc"
        size={isMobile ? 0.06 : 0.045}
        transparent
        opacity={isMobile ? 0.45 : 0.7}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
};

const CameraRig: React.FC<{ isMobile: boolean }> = ({ isMobile }) => {
  useFrame((state) => {
    if (isMobile) return;
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, state.pointer.x * 0.35, 0.05);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, state.pointer.y * 0.2, 0.05);
    state.camera.lookAt(0, 0, 0);
  });
  return null;
};

export const HeroScene: React.FC<HeroSceneProps> = ({ eventSource }) => {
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
    <Canvas
      key={isMobile ? 'mobile' : 'desktop'}
      dpr={isMobile ? 1 : [1, 1.5]}
      camera={{ position: [0, 0, 6], fov: 45 }}
      gl={{ alpha: true, antialias: !isMobile }}
      style={{ background: 'transparent' }}
      eventSource={eventSource}
      onCreated={(state) => {
        state.setEvents({
          compute: (event, rootState) => {
            const rect = rootState.gl.domElement.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            rootState.pointer.set(
              ((event.clientX - rect.left) / rect.width) * 2 - 1,
              -((event.clientY - rect.top) / rect.height) * 2 + 1
            );
            rootState.raycaster.setFromCamera(rootState.pointer, rootState.camera);
          },
        });
      }}
    >
      <CameraRig isMobile={isMobile} />
      <Particles count={isMobile ? 24 : 90} isMobile={isMobile} />
    </Canvas>
  );
};
