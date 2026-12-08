"use client";

import { useEffect, useRef } from "react";

export type SiriOrbState = "idle" | "hover" | "thinking" | "responding";

interface SiriAiOrbProps {
  size?: number;
  state?: SiriOrbState;
  className?: string;
}

interface PlasmaLobe {
  rxFactor: number;
  ryFactor: number;
  fx: number;
  fy: number;
  px: number;
  py: number;
  radiusScale: number;
  innerColor: string;
  midColor: string;
}

const PLASMA_LOBES: readonly PlasmaLobe[] = [
  {
    rxFactor: 0.24,
    ryFactor: 0.21,
    fx: 1.0,
    fy: 1.35,
    px: 0.2,
    py: 1.1,
    radiusScale: 0.72,
    innerColor: "rgba(56, 189, 248, 0.92)",
    midColor: "rgba(56, 189, 248, 0.28)",
  },
  {
    rxFactor: 0.26,
    ryFactor: 0.22,
    fx: -1.15,
    fy: 0.9,
    px: 2.0,
    py: 0.4,
    radiusScale: 0.74,
    innerColor: "rgba(168, 85, 247, 0.90)",
    midColor: "rgba(168, 85, 247, 0.26)",
  },
  {
    rxFactor: 0.22,
    ryFactor: 0.25,
    fx: 0.85,
    fy: -1.25,
    px: 3.7,
    py: 2.3,
    radiusScale: 0.68,
    innerColor: "rgba(244, 114, 182, 0.88)",
    midColor: "rgba(244, 114, 182, 0.24)",
  },
  {
    rxFactor: 0.25,
    ryFactor: 0.19,
    fx: -0.75,
    fy: -1.05,
    px: 4.8,
    py: 3.9,
    radiusScale: 0.76,
    innerColor: "rgba(37, 99, 235, 0.85)",
    midColor: "rgba(37, 99, 235, 0.24)",
  },
  {
    rxFactor: 0.19,
    ryFactor: 0.24,
    fx: 1.4,
    fy: 0.7,
    px: 1.4,
    py: 5.1,
    radiusScale: 0.62,
    innerColor: "rgba(52, 211, 153, 0.76)",
    midColor: "rgba(52, 211, 153, 0.20)",
  },
  {
    rxFactor: 0.12,
    ryFactor: 0.12,
    fx: 1.65,
    fy: -1.5,
    px: 0.8,
    py: 2.8,
    radiusScale: 0.46,
    innerColor: "rgba(224, 242, 254, 0.92)",
    midColor: "rgba(186, 230, 253, 0.28)",
  },
];

interface WaveRibbon {
  color: string;
  freq: number;
  speed: number;
  phase: number;
  baseAmp: number;
  lineWidth: number;
}

const WAVE_RIBBONS: readonly WaveRibbon[] = [
  {
    color: "rgba(125, 211, 252, 0.75)",
    freq: 2.1,
    speed: 2.4,
    phase: 0,
    baseAmp: 0.08,
    lineWidth: 2.0,
  },
  {
    color: "rgba(216, 180, 254, 0.70)",
    freq: 2.9,
    speed: -1.9,
    phase: 1.7,
    baseAmp: 0.07,
    lineWidth: 1.7,
  },
  {
    color: "rgba(249, 168, 212, 0.68)",
    freq: 3.4,
    speed: 3.1,
    phase: 3.1,
    baseAmp: 0.055,
    lineWidth: 1.4,
  },
];

function getStateTargets(state: SiriOrbState): {
  speed: number;
  waveBoost: number;
  lobeSpread: number;
} {
  switch (state) {
    case "thinking":
      return { speed: 2.25, waveBoost: 2.5, lobeSpread: 1.18 };
    case "responding":
      return { speed: 1.75, waveBoost: 2.1, lobeSpread: 1.12 };
    case "hover":
      return { speed: 1.35, waveBoost: 1.45, lobeSpread: 1.06 };
    default:
      return { speed: 0.88, waveBoost: 1.0, lobeSpread: 1.0 };
  }
}

/**
 * Siri-inspired fluid optical light orb rendered on a HiDPI 2D canvas
 * with additive color blending, harmonic plasma waves, and specular glass depth.
 */
export function SiriAiOrb({
  size = 60,
  state = "idle",
  className = "",
}: SiriAiOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<SiriOrbState>(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxSize = Math.round(size * dpr);
    canvas.width = pxSize;
    canvas.height = pxSize;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let phase = 0.6;
    let currentSpeed = getStateTargets(stateRef.current).speed;
    let currentWaveBoost = getStateTargets(stateRef.current).waveBoost;
    let currentSpread = getStateTargets(stateRef.current).lobeSpread;
    let rafId = 0;
    let lastTs = performance.now();

    function drawFrame(t: number, waveBoost: number, spread: number) {
      if (!ctx) return;
      const w = pxSize;
      const h = pxSize;
      const cx = w / 2;
      const cy = h / 2;
      const radius = w / 2;

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Deep dark-indigo glass cavity base
      ctx.globalCompositeOperation = "source-over";
      const bg = ctx.createRadialGradient(
        cx * 0.82,
        cy * 0.72,
        radius * 0.08,
        cx,
        cy,
        radius
      );
      bg.addColorStop(0, "#172554");
      bg.addColorStop(0.55, "#090f26");
      bg.addColorStop(1, "#040712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Additive optical light ribbons
      ctx.globalCompositeOperation = "lighter";
      for (const lobe of PLASMA_LOBES) {
        const lx =
          cx +
          Math.cos(t * lobe.fx + lobe.px) * radius * lobe.rxFactor * spread;
        const ly =
          cy +
          Math.sin(t * lobe.fy + lobe.py) * radius * lobe.ryFactor * spread;
        const lr = radius * lobe.radiusScale;

        const grad = ctx.createRadialGradient(lx, ly, lr * 0.04, lx, ly, lr);
        grad.addColorStop(0, lobe.innerColor);
        grad.addColorStop(0.45, lobe.midColor);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Siri-style harmonic equator sine-wave filaments
      const steps = 28;
      for (const wave of WAVE_RIBBONS) {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = u * w;
          const envelope = Math.sin(u * Math.PI);
          const y =
            cy +
            Math.sin(u * Math.PI * wave.freq + t * wave.speed + wave.phase) *
              radius *
              wave.baseAmp *
              waveBoost *
              envelope;
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = wave.color;
        ctx.lineWidth = wave.lineWidth * dpr;
        ctx.stroke();
      }

      // Specular glass highlight + inner spherical vignette
      ctx.globalCompositeOperation = "source-over";
      const gloss = ctx.createRadialGradient(
        cx * 0.62,
        cy * 0.5,
        radius * 0.02,
        cx * 0.68,
        cy * 0.56,
        radius * 0.62
      );
      gloss.addColorStop(0, "rgba(255, 255, 255, 0.55)");
      gloss.addColorStop(0.35, "rgba(255, 255, 255, 0.14)");
      gloss.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = gloss;
      ctx.fillRect(0, 0, w, h);

      const rim = ctx.createRadialGradient(
        cx,
        cy,
        radius * 0.72,
        cx,
        cy,
        radius
      );
      rim.addColorStop(0, "rgba(0, 0, 0, 0)");
      rim.addColorStop(1, "rgba(2, 6, 23, 0.55)");
      ctx.fillStyle = rim;
      ctx.fillRect(0, 0, w, h);

      ctx.restore();
    }

    drawFrame(phase, currentWaveBoost, currentSpread);

    if (reducedMotion) {
      return;
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const target = getStateTargets(stateRef.current);
      const blend = 1 - Math.exp(-dt * 6);
      currentSpeed += (target.speed - currentSpeed) * blend;
      currentWaveBoost += (target.waveBoost - currentWaveBoost) * blend;
      currentSpread += (target.lobeSpread - currentSpread) * blend;

      phase += dt * currentSpeed;
      drawFrame(phase, currentWaveBoost, currentSpread);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId || document.hidden) return;
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    startLoop();

    return () => {
      stopLoop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [size]);

  const isEnergized = state === "thinking" || state === "responding";

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Outer breathing ambient aura */}
      <span
        className={`siri-orb-aura pointer-events-none absolute -inset-1.5 rounded-full blur-md transition-opacity duration-300 ${
          isEnergized ? "opacity-95" : state === "hover" ? "opacity-85" : "opacity-65"
        }`}
        style={{
          background:
            "radial-gradient(circle at 30% 30%, rgba(56, 189, 248, 0.7), rgba(168, 85, 247, 0.55) 55%, rgba(244, 114, 182, 0.45) 85%, transparent)",
        }}
      />

      {/* Rotating chromatic rim */}
      <span
        className="siri-orb-ring pointer-events-none absolute -inset-[1.5px] rounded-full opacity-80"
        style={{
          background:
            "conic-gradient(from 0deg, #38bdf8, #818cf8, #c084fc, #f472b6, #34d399, #38bdf8)",
        }}
      />

      {/* Glass sphere housing the additive liquid-light canvas */}
      <span className="relative inline-flex items-center justify-center w-full h-full rounded-full bg-[#050816] p-[1.5px] shadow-[0_8px_24px_rgba(3,105,161,0.32)] overflow-hidden">
        <canvas
          ref={canvasRef}
          className="w-full h-full rounded-full block"
          style={{ width: "100%", height: "100%" }}
        />
      </span>
    </span>
  );
}
