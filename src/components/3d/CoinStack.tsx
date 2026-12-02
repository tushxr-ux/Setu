import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface CoinStackProps {
  amount: number;
  hovered?: boolean;
}

const SIZE = 96;
const MAX_COINS = 6;
const BASE_ANGLE = 0.4;

interface SharedCoinRig {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  group: THREE.Group;
  coins: THREE.Group[];
}

let sharedRig: SharedCoinRig | null = null;
let webglUnavailable = false;

function getSharedRig(): SharedCoinRig | null {
  if (sharedRig || webglUnavailable) return sharedRig;
  try {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(SIZE, SIZE, false);
    renderer.setPixelRatio(1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
    camera.position.set(0, 1.45, 3.6);
    camera.lookAt(0, 0.35, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const key = new THREE.DirectionalLight(0xfffbeb, 2.2);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x93c5fd, 0.9);
    rim.position.set(-3, 1.5, -2);
    scene.add(rim);

    const group = new THREE.Group();
    const outerGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.14, 28);
    const innerGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.16, 24);
    const outerMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.78, roughness: 0.24 });
    const innerMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.65, roughness: 0.3 });

    const coins: THREE.Group[] = [];
    for (let i = 0; i < MAX_COINS; i++) {
      const coin = new THREE.Group();
      coin.add(new THREE.Mesh(outerGeo, outerMat));
      coin.add(new THREE.Mesh(innerGeo, innerMat));
      coin.position.set(i % 2 === 0 ? 0.04 : -0.04, i * 0.17, (i % 3 - 1) * 0.03);
      group.add(coin);
      coins.push(coin);
    }
    scene.add(group);

    sharedRig = { renderer, scene, camera, group, coins };
    return sharedRig;
  } catch {
    webglUnavailable = true;
    return null;
  }
}

export function getCoinCount(amount: number): number {
  return Math.min(MAX_COINS, Math.max(1, Math.ceil((amount - 5000) / 8500)));
}

function drawFallbackStack(ctx: CanvasRenderingContext2D, count: number) {
  ctx.clearRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < count; i++) {
    const y = 74 - i * 10;
    const x = 48 + (i % 2 === 0 ? 2 : -2);
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(x, y, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderToCanvas(target: HTMLCanvasElement, count: number, angle: number, lift: number) {
  const ctx = target.getContext('2d');
  if (!ctx) return;
  const rig = getSharedRig();
  if (!rig) {
    drawFallbackStack(ctx, count);
    return;
  }

  for (let i = 0; i < rig.coins.length; i++) {
    rig.coins[i].visible = i < count;
  }
  rig.group.rotation.y = angle;
  rig.group.position.y = lift - (count - 1) * 0.05;
  rig.renderer.render(rig.scene, rig.camera);

  ctx.clearRect(0, 0, SIZE, SIZE);
  ctx.drawImage(rig.renderer.domElement, 0, 0);
}

export const CoinStack: React.FC<CoinStackProps> = ({ amount, hovered = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const count = getCoinCount(amount);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!hovered) {
      renderToCanvas(canvas, count, BASE_ANGLE, 0);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      renderToCanvas(canvas, count, BASE_ANGLE + elapsed * 1.8, Math.sin(elapsed * 4) * 0.05);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [count, hovered]);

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
