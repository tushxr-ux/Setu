import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

const FOG_VERTEX = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// 3-octave domain-warped fog shader matching Setu's #060d20 / #09132b / #1d4ed8 / #38bdf8 palette
const FOG_FRAGMENT = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_mouse;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.65;
  mat2 rot = mat2(0.877, 0.479, -0.479, 0.877);
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(17.1, 31.7);
    a *= 0.35;
  }
  return v;
}

void main() {
  vec2 st = v_uv * 2.7;
  st.x *= 0.72 * (u_res.x / max(u_res.y, 1.0));
  st += (u_mouse - 0.5) * 0.25;

  float t = u_time * 0.85;
  vec2 q = vec2(fbm(st), fbm(st + vec2(1.4, 2.2)));
  vec2 r = vec2(
    fbm(st + q + vec2(1.7, 9.2) + vec2(0.15, 0.12) * t),
    fbm(st + q + vec2(8.3, 2.8) + vec2(-0.11, 0.14) * t)
  );
  float f = fbm(st + r);

  vec3 base = vec3(0.024, 0.051, 0.125);      // #060d20
  vec3 low = vec3(0.035, 0.075, 0.169);       // #09132b
  vec3 mid = vec3(0.114, 0.306, 0.847);       // #1d4ed8
  vec3 hi = vec3(0.220, 0.741, 0.973);        // #38bdf8

  vec3 col = mix(base, low, clamp(f * f * 3.6, 0.0, 1.0));
  col = mix(col, mid, clamp(length(q) * 0.82, 0.0, 1.0));
  col = mix(col, hi, clamp(r.x * 0.85, 0.0, 1.0));
  vec3 finalCol = mix(base, col, clamp(f * f * f + 0.6 * f * f + 0.5 * f, 0.0, 1.0));

  gl_FragColor = vec4(finalCol, 1.0);
}
`;

function compileProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const make = (type: number, src: string) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };
  const vs = make(gl.VERTEX_SHADER, FOG_VERTEX);
  const fs = make(gl.FRAGMENT_SHADER, FOG_FRAGMENT);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    if (prog) gl.deleteProgram(prog);
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

export const VantaBackdrop: React.FC<{ className?: string }> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || shouldReduceMotion) return;

    let cancelled = false;
    let isInView = false;
    let rafId: number | null = null;
    let initTimerId = 0;

    let gl: WebGLRenderingContext | null = null;
    let prog: WebGLProgram | null = null;
    let buf: WebGLBuffer | null = null;
    let resizeObs: ResizeObserver | null = null;

    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    const onMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        pointer.tx = (e.clientX - rect.left) / rect.width;
        pointer.ty = 1 - (e.clientY - rect.top) / rect.height;
      }
    };

    const startFog = () => {
      if (cancelled || gl) return;
      gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
      });
      if (!gl) {
        setFallback(true);
        return;
      }
      prog = compileProgram(gl);
      if (!prog) {
        setFallback(true);
        return;
      }
      buf = gl.createBuffer();
      if (!buf) {
        gl.deleteProgram(prog);
        setFallback(true);
        return;
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const posLoc = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      const uTime = gl.getUniformLocation(prog, 'u_time');
      const uRes = gl.getUniformLocation(prog, 'u_res');
      const uMouse = gl.getUniformLocation(prog, 'u_mouse');

      const syncSize = () => {
        if (!gl) return;
        const rect = container.getBoundingClientRect();
        const scale = rect.width < 600 ? 0.22 : 0.28;
        const w = Math.max(2, Math.round(rect.width * scale));
        const h = Math.max(2, Math.round(rect.height * scale));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
      };

      const render = (timeSec: number) => {
        if (!gl || !prog) return;
        pointer.x += (pointer.tx - pointer.x) * 0.06;
        pointer.y += (pointer.ty - pointer.y) * 0.06;
        gl.useProgram(prog);
        if (uTime) gl.uniform1f(uTime, timeSec);
        if (uRes) gl.uniform2f(uRes, canvas.width, canvas.height);
        if (uMouse) gl.uniform2f(uMouse, pointer.x, pointer.y);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };

      syncSize();
      render(1.0);

      resizeObs = new ResizeObserver(syncSize);
      resizeObs.observe(container);
      window.addEventListener('mousemove', onMove, { passive: true });

      const t0 = performance.now();
      let lastDraw = 0;
      const loop = (now: number) => {
        if (cancelled) return;
        if (isInView && !document.hidden && now - lastDraw >= 45) {
          lastDraw = now;
          render(1.0 + (now - t0) * 0.001);
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    };

    const viewObs = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        isInView = visible;
        if (visible && !gl && !initTimerId) {
          initTimerId = window.setTimeout(startFog, 80);
        }
      },
      { rootMargin: '240px' }
    );
    viewObs.observe(container);

    return () => {
      cancelled = true;
      window.clearTimeout(initTimerId);
      if (rafId !== null) cancelAnimationFrame(rafId);
      viewObs.disconnect();
      resizeObs?.disconnect();
      window.removeEventListener('mousemove', onMove);
      if (gl) {
        if (buf) gl.deleteBuffer(buf);
        if (prog) gl.deleteProgram(prog);
      }
    };
  }, [shouldReduceMotion]);

  if (fallback || shouldReduceMotion) {
    return (
      <div
        ref={containerRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${className}`}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${className}`}
    >
      <canvas ref={canvasRef} className="w-full h-full block vanta-canvas" />
    </div>
  );
};
