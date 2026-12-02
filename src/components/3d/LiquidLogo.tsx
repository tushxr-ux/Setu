import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

interface LiquidLogoProps {
  src: string;
  alt?: string;
  className?: string;
  speed?: number;
  liquid?: number;
  patternScale?: number;
  edge?: number;
  refraction?: number;
  patternBlur?: number;
}

interface ProcessedLogoData {
  imageData: ImageData;
  aspectRatio: number;
}

const MAX_PROCESS_SIZE = 320;
const PADDING_PX = 8;
const POISSON_ITERATIONS = 90;
const logoCache = new Map<string, Promise<ProcessedLogoData>>();

const VERTEX_SHADER = `#version 300 es
precision mediump float;

in vec2 a_position;
out vec2 vUv;

void main() {
  vUv = 0.5 * (a_position + 1.0);
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision mediump float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D u_image_texture;
uniform float u_time;
uniform float u_ratio;
uniform float u_img_ratio;
uniform float u_patternScale;
uniform float u_refraction;
uniform float u_edge;
uniform float u_patternBlur;
uniform float u_liquid;
uniform vec2 u_pointer;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(
    0.211324865405187,
    0.366025403784439,
    -0.577350269189626,
    0.024390243902439
  );
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

vec2 toLogoUv(vec2 uv) {
  vec2 centered = (uv - 0.5) * 1.03;
  if (u_ratio > u_img_ratio) {
    centered.x *= u_ratio / u_img_ratio;
  } else {
    centered.y *= u_img_ratio / u_ratio;
  }
  return centered + 0.5;
}

float sampleFrame(vec2 uv, float th) {
  float mask = 1.0;
  mask *= smoothstep(-th, th, uv.x);
  mask *= smoothstep(1.0 + th, 1.0 - th, uv.x);
  mask *= smoothstep(-th, th, uv.y);
  mask *= smoothstep(1.0 + th, 1.0 - th, uv.y);
  return mask;
}

float getColorChannel(float c1, float c2, float stripeP, vec3 w, float extraBlur, float b) {
  float ch = c2;
  float border = 0.0;
  float blur = u_patternBlur + extraBlur;

  ch = mix(ch, c1, smoothstep(0.0, blur, stripeP));
  border = w.x;
  ch = mix(ch, c2, smoothstep(border - blur, border + blur, stripeP));

  b = smoothstep(0.2, 0.8, b);
  border = w.x + 0.4 * (1.0 - b) * w.y;
  ch = mix(ch, c1, smoothstep(border - blur, border + blur, stripeP));

  border = w.x + 0.5 * (1.0 - b) * w.y;
  ch = mix(ch, c2, smoothstep(border - blur, border + blur, stripeP));

  border = w.x + w.y;
  ch = mix(ch, c1, smoothstep(border - blur, border + blur, stripeP));

  float gradT = (stripeP - border) / max(1.0 - border, 0.001);
  float grad = mix(c1, c2, smoothstep(0.0, 0.22, gradT));
  ch = mix(ch, grad, smoothstep(border - blur, border + blur, stripeP));

  return ch;
}

void main() {
  vec2 imgUv = toLogoUv(vUv);
  float frame = sampleFrame(imgUv, 0.005);

  if (frame <= 0.001) {
    fragColor = vec4(0.0);
    return;
  }

  vec4 tex = texture(u_image_texture, clamp(imgUv, 0.0, 1.0));
  float alphaMask = tex.a * frame;
  if (alphaMask <= 0.01) {
    fragColor = vec4(0.0);
    return;
  }

  float t = 0.001 * u_time;
  float edgeMask = pow(tex.r, 1.35);

  vec2 uv = (imgUv - 0.5);
  uv.x *= u_img_ratio;
  float diag = uv.x + uv.y + u_pointer.x * 0.14 - u_pointer.y * 0.08;

  float noise = snoise(uv * u_patternScale * 1.4 - vec2(0.0, 0.35 * t));
  float liquidOffset = u_liquid * noise * edgeMask;

  float dir = diag + liquidOffset;
  float bulge = 1.0 - pow(1.0 - edgeMask, 1.5);
  float b = bulge + 0.06 * sin(t + uv.x * 3.0);

  vec3 w = vec3(0.18, 0.24, 0.58);

  float cycle = 1.65;
  float stripe0 = mod(dir * u_patternScale - 0.22 * t, cycle) / cycle;
  float stripeR = mod(dir * u_patternScale - 0.22 * t + u_refraction, cycle) / cycle;
  float stripeB = mod(dir * u_patternScale - 0.22 * t - u_refraction, cycle) / cycle;

  float rimGlow = clamp(1.0 - smoothstep(0.0, 0.65, tex.r), 0.0, 1.0);
  float r = getColorChannel(0.99, 0.14, stripeR, w, 0.004 * rimGlow, b);
  float g = getColorChannel(0.99, 0.18, stripe0, w, 0.0, b);
  float bl = getColorChannel(1.00, 0.28, stripeB, w, 0.005 * rimGlow, b);

  vec3 metalBase = vec3(0.07, 0.14, 0.28);
  vec3 chromeMid = vec3(0.74, 0.88, 1.0);
  vec3 chromePeak = vec3(0.98, 0.99, 1.0);

  vec3 bands = vec3(r, g, bl);
  vec3 color = mix(metalBase, chromeMid, smoothstep(0.1, 0.72, bands));
  color = mix(color, chromePeak, smoothstep(0.72, 1.0, bands));

  // Crisp metallic edge bevel reflection
  float bevelHighlight = smoothstep(0.55, 0.96, edgeMask) * 0.22 * (1.0 - u_edge * 0.35);
  float fresnel = pow(smoothstep(0.35, 1.0, tex.r), 2.0) * (0.35 + 0.25 * sin(diag * 6.0 + t));
  color += vec3(0.55, 0.82, 1.0) * (bevelHighlight + max(fresnel, 0.0) * 0.45);
  color = clamp(color, 0.0, 1.0);

  float finalAlpha = smoothstep(0.18, 0.55, alphaMask);
  fragColor = vec4(color * finalAlpha, finalAlpha);
}
`;

function processLogoImage(src: string): Promise<ProcessedLogoData> {
  const existing = logoCache.get(src);
  if (existing) {
    return existing;
  }

  const promise = new Promise<ProcessedLogoData>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';

    img.onload = () => {
      window.setTimeout(() => {
        try {
          const rawW = img.naturalWidth || 200;
        const rawH = img.naturalHeight || 80;
        const scale = Math.min(1, MAX_PROCESS_SIZE / Math.max(rawW, rawH));
        const drawW = Math.max(16, Math.round(rawW * scale));
        const drawH = Math.max(16, Math.round(rawH * scale));
        const width = drawW + PADDING_PX * 2;
        const height = drawH + PADDING_PX * 2;

        const offscreen = document.createElement('canvas');
        offscreen.width = width;
        offscreen.height = height;
        const ctx = offscreen.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          reject(new Error('2D canvas unavailable'));
          return;
        }

        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, PADDING_PX, PADDING_PX, drawW, drawH);

        const imgData = ctx.getImageData(0, 0, width, height);
        const data = imgData.data;
        const total = width * height;
        const shapeMask = new Uint8Array(total);
        const alphaMap = new Float32Array(total);

        for (let i = 0; i < total; i++) {
          const offset = i * 4;
          const r = data[offset];
          const g = data[offset + 1];
          const b = data[offset + 2];
          const a = data[offset + 3];
          const isTransparent = a < 24;
          const isWhiteMatte = r > 236 && g > 236 && b > 236 && a > 200;

          if (!isTransparent && !isWhiteMatte) {
            shapeMask[i] = 1;
            alphaMap[i] = a / 255;
          }
        }

        const boundaryMask = new Uint8Array(total);
        const interiorList: number[] = [];
        for (let y = 1; y < height - 1; y++) {
          const rowOffset = y * width;
          for (let x = 1; x < width - 1; x++) {
            const idx = rowOffset + x;
            if (shapeMask[idx] === 1) {
              if (
                shapeMask[idx - 1] === 0 ||
                shapeMask[idx + 1] === 0 ||
                shapeMask[idx - width] === 0 ||
                shapeMask[idx + width] === 0
              ) {
                boundaryMask[idx] = 1;
              } else {
                interiorList.push(idx);
              }
            }
          }
        }

        const interiorIndices = Int32Array.from(interiorList);
        const interiorCount = interiorIndices.length;
        let u = new Float32Array(total);
        let uNext = new Float32Array(total);
        const sourceTerm = 0.022;
        let maxU = 0.0001;

        for (let iter = 0; iter < POISSON_ITERATIONS; iter++) {
          const isLast = iter === POISSON_ITERATIONS - 1;
          for (let k = 0; k < interiorCount; k++) {
            const idx = interiorIndices[k];
            const nextVal =
              0.25 *
              (u[idx - 1] +
                u[idx + 1] +
                u[idx - width] +
                u[idx + width] +
                sourceTerm);
            uNext[idx] = nextVal;
            if (isLast && nextVal > maxU) {
              maxU = nextVal;
            }
          }
          const swap = u;
          u = uNext;
          uNext = swap;
        }

        const outData = ctx.createImageData(width, height);
        const out = outData.data;

        for (let i = 0; i < total; i++) {
          const offset = i * 4;
          if (shapeMask[i] === 0) {
            out[offset] = 0;
            out[offset + 1] = 0;
            out[offset + 2] = 0;
            out[offset + 3] = 0;
            continue;
          }

          const normalized = Math.min(1, Math.max(0, 1 - u[i] / maxU));
          const bevel = Math.round(255 * Math.pow(normalized, 0.72));
          out[offset] = bevel;
          out[offset + 1] = bevel;
          out[offset + 2] = bevel;
          out[offset + 3] = Math.round(alphaMap[i] * 255);
        }

        resolve({
          imageData: outData,
          aspectRatio: width / height,
        });
      } catch (err) {
        reject(err);
      }
      }, 0);
    };

    img.onerror = () => {
      reject(new Error(`Failed to load logo image: ${src}`));
    };

    img.src = src;
  }).catch((err) => {
    logoCache.delete(src);
    throw err;
  });

  logoCache.set(src, promise);
  return promise;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const LiquidLogo: React.FC<LiquidLogoProps> = ({
  src,
  alt = 'Setu Logo',
  className = '',
  speed = 0.34,
  liquid = 0.08,
  patternScale = 2.1,
  edge = 0.36,
  refraction = 0.02,
  patternBlur = 0.006,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let rafId: number | null = null;
    let disposeGl: (() => void) | null = null;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const logoPromise = processLogoImage(src);

    // Defer WebGL2 context/shader setup 1 frame so first paint and navigation stay instant
    const initRaf = requestAnimationFrame(() => {
      if (cancelled) return;

      const gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: true,
        powerPreference: 'low-power',
      });

      if (!gl) {
        setFallback(true);
        return;
      }

      const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      const program = gl.createProgram();

      if (!vert || !frag || !program) {
        if (vert) gl.deleteShader(vert);
        if (frag) gl.deleteShader(frag);
        if (program) gl.deleteProgram(program);
        setFallback(true);
        return;
      }

      gl.attachShader(program, vert);
      gl.attachShader(program, frag);
    gl.linkProgram(program);
    gl.deleteShader(vert);
    gl.deleteShader(frag);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      setFallback(true);
      return;
    }

    const vertices = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const vertexBuffer = gl.createBuffer();
    if (!vertexBuffer) {
      gl.deleteProgram(program);
      setFallback(true);
      return;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    if (!texture) {
      gl.deleteBuffer(vertexBuffer);
      gl.deleteProgram(program);
      setFallback(true);
      return;
    }

    const uImage = gl.getUniformLocation(program, 'u_image_texture');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uRatio = gl.getUniformLocation(program, 'u_ratio');
    const uImgRatio = gl.getUniformLocation(program, 'u_img_ratio');
    const uPatternScale = gl.getUniformLocation(program, 'u_patternScale');
    const uRefraction = gl.getUniformLocation(program, 'u_refraction');
    const uEdge = gl.getUniformLocation(program, 'u_edge');
    const uPatternBlur = gl.getUniformLocation(program, 'u_patternBlur');
    const uLiquid = gl.getUniformLocation(program, 'u_liquid');
    const uPointer = gl.getUniformLocation(program, 'u_pointer');

    let imgRatio = 2.4;
    let cachedRatio = 2.4;
    let isInView = true;

      const syncCanvasSize = () => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(2, Math.round(rect.width * dpr));
      const targetH = Math.max(2, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      cachedRatio = canvas.width / Math.max(1, canvas.height);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    syncCanvasSize();
    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSize();
      if (shouldReduceMotion && !cancelled) {
        renderFrame(2200);
      }
    });
    resizeObserver.observe(canvas);

    const viewObserver = new IntersectionObserver(
      (entries) => {
        isInView = entries.some((entry) => entry.isIntersecting);
      },
      { rootMargin: '120px' }
    );
    viewObserver.observe(canvas);

    let lastTimestamp = performance.now();
    let lastRenderTimestamp = 0;
    let totalTime = 1600;

    const renderFrame = (timeMs: number) => {
      pointerCurrentRef.current.x +=
        (pointerTargetRef.current.x - pointerCurrentRef.current.x) * 0.08;
      pointerCurrentRef.current.y +=
        (pointerTargetRef.current.y - pointerCurrentRef.current.y) * 0.08;

      gl.useProgram(program);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);

      if (uImage) gl.uniform1i(uImage, 0);
      if (uTime) gl.uniform1f(uTime, timeMs);
      if (uRatio) gl.uniform1f(uRatio, cachedRatio);
      if (uImgRatio) gl.uniform1f(uImgRatio, imgRatio);
      if (uPatternScale) gl.uniform1f(uPatternScale, patternScale);
      if (uRefraction) gl.uniform1f(uRefraction, refraction);
      if (uEdge) gl.uniform1f(uEdge, edge);
      if (uPatternBlur) gl.uniform1f(uPatternBlur, patternBlur);
      if (uLiquid) gl.uniform1f(uLiquid, liquid);
      if (uPointer) {
        gl.uniform2f(uPointer, pointerCurrentRef.current.x, pointerCurrentRef.current.y);
      }

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const tick = (now: number) => {
      if (cancelled) return;
      if (isInView && !document.hidden && now - lastRenderTimestamp >= 45) {
        lastRenderTimestamp = now;
        const dt = Math.min(50, now - lastTimestamp);
        lastTimestamp = now;
        totalTime += dt * speed;
        renderFrame(totalTime);
      } else if (!isInView || document.hidden) {
        lastTimestamp = now;
      }
      rafId = requestAnimationFrame(tick);
    };

    logoPromise
      .then((processed) => {
        if (cancelled) return;
        imgRatio = processed.aspectRatio;

        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          processed.imageData.width,
          processed.imageData.height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          processed.imageData.data
        );

        renderFrame(totalTime);
        if (!shouldReduceMotion) {
          lastTimestamp = performance.now();
          rafId = requestAnimationFrame(tick);
        }
      })
      .catch(() => {
        if (!cancelled) setFallback(true);
      });

      disposeGl = () => {
        resizeObserver.disconnect();
        viewObserver.disconnect();
        if (rafId !== null) cancelAnimationFrame(rafId);
        gl.deleteTexture(texture);
        gl.deleteBuffer(vertexBuffer);
        gl.deleteProgram(program);
      };
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(initRaf);
      disposeGl?.();
    };
  }, [src, speed, liquid, patternScale, edge, refraction, patternBlur, shouldReduceMotion]);

  if (fallback) {
    return (
      <img
        src={src}
        alt={alt}
        className={`object-contain brightness-0 invert drop-shadow-[0_4px_20px_rgba(56,189,248,0.35)] ${className}`}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-label={alt}
      role="img"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointerTargetRef.current = {
          x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
          y: ((e.clientY - rect.top) / rect.height) * 2 - 1,
        };
      }}
      onPointerLeave={() => {
        pointerTargetRef.current = { x: 0, y: 0 };
      }}
      className={`block ${className}`}
    />
  );
};
