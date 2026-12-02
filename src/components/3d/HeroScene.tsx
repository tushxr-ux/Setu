import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_resolution;

float waveHeight(vec2 p, float t) {
  float a = sin(p.x * 2.1 + p.y * 1.4 + t * 0.55) * 0.45;
  float b = cos(p.x * 1.35 - p.y * 2.35 - t * 0.42) * 0.35;
  float c = sin((p.x + p.y) * 3.1 + t * 0.7) * 0.2;
  float d = cos(length(p - vec2(0.35, 0.45)) * 4.2 - t * 0.48) * 0.25;
  return a + b + c + d;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 st = (v_uv - 0.5) * vec2(aspect, 1.0);

  // Diagonal rotation matching Setu hero wave sweep
  float cs = 0.7431;
  float sn = 0.6691;
  vec2 p = vec2(st.x * cs - st.y * sn, st.x * sn + st.y * cs) * 1.35;

  float h = waveHeight(p, u_time);
  float hx = waveHeight(p + vec2(0.025, 0.0), u_time);
  float hy = waveHeight(p + vec2(0.0, 0.025), u_time);

  vec3 normal = normalize(vec3((h - hx) * 6.5, (h - hy) * 6.5, 1.0));
  vec3 lightDir = normalize(vec3(0.45, 0.62, 0.85));
  float diff = clamp(dot(normal, lightDir), 0.0, 1.0);
  float crest = pow(diff, 4.0);

  vec3 deepNavy = vec3(0.035, 0.075, 0.169);   // #09132b
  vec3 royalBlue = vec3(0.114, 0.306, 0.847);  // #1d4ed8
  vec3 skyGlow = vec3(0.220, 0.741, 0.973);    // #38bdf8

  float flow = smoothstep(-0.75, 0.75, h);
  vec3 col = mix(deepNavy, royalBlue, flow * 0.85 + diff * 0.18);
  col = mix(col, skyGlow, clamp(smoothstep(0.18, 0.92, h * 0.5 + crest * 0.75), 0.0, 0.78));

  // Subtle upper-right radiance behind hero glass stat cards
  float glowMask = exp(-dot(v_uv - vec2(0.76, 0.62), v_uv - vec2(0.76, 0.62)) * 4.2);
  col += skyGlow * glowMask * 0.16;

  gl_FragColor = vec4(col, 1.0);
}
`;

function createShaderProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const compile = (type: number, src: string): WebGLShader | null => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };

  const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vs || !fs || !program) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    if (program) gl.deleteProgram(program);
    return null;
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

export const HeroScene: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let rafId: number | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let viewObserver: IntersectionObserver | null = null;
    let gl: WebGLRenderingContext | null = null;
    let program: WebGLProgram | null = null;
    let buffer: WebGLBuffer | null = null;

    // Defer WebGL context init 1 frame so UI mounts and route switches paint first
    const initRaf = requestAnimationFrame(() => {
      if (cancelled) return;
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

      program = createShaderProgram(gl);
      if (!program) {
        setFallback(true);
        return;
      }

      buffer = gl.createBuffer();
      if (!buffer) {
        gl.deleteProgram(program);
        setFallback(true);
        return;
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

      const posLoc = gl.getAttribLocation(program, 'a_position');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      const uTime = gl.getUniformLocation(program, 'u_time');
      const uResolution = gl.getUniformLocation(program, 'u_resolution');

      let isInView = true;

      const syncSize = () => {
        if (!gl) return;
        const rect = canvas.getBoundingClientRect();
        const scale = rect.width < 768 ? 0.3 : 0.36;
        const w = Math.max(2, Math.round(rect.width * scale));
        const h = Math.max(2, Math.round(rect.height * scale));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
      };

      const drawFrame = (timeSec: number) => {
        if (!gl || !program) return;
        gl.useProgram(program);
        if (uTime) gl.uniform1f(uTime, timeSec);
        if (uResolution) gl.uniform2f(uResolution, canvas.width, canvas.height);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };

      syncSize();
      drawFrame(1.4);

      resizeObserver = new ResizeObserver(() => {
        syncSize();
        if (shouldReduceMotion) drawFrame(1.4);
      });
      resizeObserver.observe(canvas);

      viewObserver = new IntersectionObserver(
        (entries) => {
          isInView = entries.some((entry) => entry.isIntersecting);
        },
        { rootMargin: '150px' }
      );
      viewObserver.observe(canvas);

      const start = performance.now();
      let lastDraw = 0;

      const tick = (now: number) => {
        if (cancelled) return;
        if (isInView && !document.hidden && now - lastDraw >= 45) {
          lastDraw = now;
          drawFrame(1.4 + (now - start) * 0.00085);
        }
        rafId = requestAnimationFrame(tick);
      };

      if (!shouldReduceMotion) {
        rafId = requestAnimationFrame(tick);
      }
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(initRaf);
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      viewObserver?.disconnect();
      if (gl) {
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
      }
    };
  }, [shouldReduceMotion]);

  if (fallback) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="w-full h-full block pointer-events-none"
    />
  );
};
