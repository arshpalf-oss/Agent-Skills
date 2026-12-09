import { useEffect, useRef } from "react";
import { useRaf } from "../motion/useRaf";
import { prefersReduced } from "../motion/tokens";

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform float uGrain;
uniform float uSpeed;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = vUv - 0.5;
  p.x *= uRes.x / max(uRes.y, 1.0);
  float t = uTime * 0.05 * uSpeed;

  // domain-warped mesh gradient — three colour fields folding into each other
  vec2 q = vec2(fbm(p * 1.3 + t), fbm(p * 1.3 - t + 4.7));
  vec2 r = vec2(fbm(p * 1.8 + q * 1.7 + t * 1.2), fbm(p * 1.8 + q * 1.7 - t + 2.3));
  float f = fbm(p * 1.15 + r * 1.9);

  vec3 col = mix(uA, uB, smoothstep(0.18, 0.86, f));
  col = mix(col, uC, smoothstep(0.42, 1.0, length(r) * 0.95));

  // a slow travelling sheen
  float sheen = pow(max(0.0, 1.0 - abs(p.y * 2.2 + sin(t * 3.0) * 0.35)), 6.0);
  col += vec3(0.05, 0.05, 0.06) * sheen;

  // vignette
  float v = smoothstep(1.05, 0.2, length(p));
  col *= mix(0.66, 1.0, v);

  // film grain
  float g = hash(vUv * uRes + fract(uTime) * 428.0) - 0.5;
  col += g * uGrain;

  gl_FragColor = vec4(col, 1.0);
}`;

/**
 * A full-screen WebGL mesh gradient.
 * One context, dpr capped, paused offscreen / hidden / blurred, disposed on unmount,
 * and rendered exactly once for `prefers-reduced-motion` (a still frame, not motion).
 */
export function ShaderBackdrop({
  a = "#1a1230",
  b = "#2b3a7a",
  c = "#0a0a12",
  grain = 0.05,
  speed = 1,
  fps = 30,
  className,
}: {
  a?: string;
  b?: string;
  c?: string;
  grain?: number;
  speed?: number;
  fps?: number;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const gl = useRef<WebGLRenderingContext | null>(null);
  const prog = useRef<WebGLProgram | null>(null);
  const uniforms = useRef<Record<string, WebGLUniformLocation | null>>({});

  const rgb = (hex: string): [number, number, number] => {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };

  useEffect(() => {
    const cvs = canvas.current;
    const box = host.current;
    if (!cvs || !box) return;
    const ctx = cvs.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!ctx) return;

    const compile = (type: number, src: string) => {
      const s = ctx.createShader(type)!;
      ctx.shaderSource(s, src);
      ctx.compileShader(s);
      return s;
    };
    const p = ctx.createProgram()!;
    ctx.attachShader(p, compile(ctx.VERTEX_SHADER, VERT));
    ctx.attachShader(p, compile(ctx.FRAGMENT_SHADER, FRAG));
    ctx.linkProgram(p);
    ctx.useProgram(p);

    const buf = ctx.createBuffer();
    ctx.bindBuffer(ctx.ARRAY_BUFFER, buf);
    ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ctx.STATIC_DRAW);
    const loc = ctx.getAttribLocation(p, "aPos");
    ctx.enableVertexAttribArray(loc);
    ctx.vertexAttribPointer(loc, 2, ctx.FLOAT, false, 0, 0);

    gl.current = ctx;
    prog.current = p;
    uniforms.current = {
      uRes: ctx.getUniformLocation(p, "uRes"),
      uTime: ctx.getUniformLocation(p, "uTime"),
      uA: ctx.getUniformLocation(p, "uA"),
      uB: ctx.getUniformLocation(p, "uB"),
      uC: ctx.getUniformLocation(p, "uC"),
      uGrain: ctx.getUniformLocation(p, "uGrain"),
      uSpeed: ctx.getUniformLocation(p, "uSpeed"),
    };

    ctx.uniform3fv(uniforms.current.uA, rgb(a));
    ctx.uniform3fv(uniforms.current.uB, rgb(b));
    ctx.uniform3fv(uniforms.current.uC, rgb(c));
    ctx.uniform1f(uniforms.current.uGrain, grain);
    ctx.uniform1f(uniforms.current.uSpeed, speed);

    const resize = () => {
      const r = box.getBoundingClientRect();
      const dpr = Math.min(1.25, window.devicePixelRatio || 1);
      cvs.width = Math.max(1, Math.round(r.width * dpr));
      cvs.height = Math.max(1, Math.round(r.height * dpr));
      ctx.viewport(0, 0, cvs.width, cvs.height);
      ctx.uniform2f(uniforms.current.uRes, cvs.width, cvs.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    // a still frame for reduced motion
    ctx.uniform1f(uniforms.current.uTime, 12);
    ctx.drawArrays(ctx.TRIANGLES, 0, 3);

    return () => {
      ro.disconnect();
      ctx.deleteBuffer(buf);
      ctx.deleteProgram(p);
      ctx.getExtension("WEBGL_lose_context")?.loseContext();
      gl.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, b, c, grain, speed]);

  const still = useRef(prefersReduced());

  useRaf(
    host,
    (t) => {
      const ctx = gl.current;
      const p = prog.current;
      if (!ctx || !p || still.current) return;
      ctx.uniform1f(uniforms.current.uTime, t);
      ctx.drawArrays(ctx.TRIANGLES, 0, 3);
    },
    { fps },
  );

  return (
    <div ref={host} className={className} aria-hidden="true">
      <canvas ref={canvas} style={{ width: "100%", height: "100%", display: "block" }} />
    </div>
  );
}
