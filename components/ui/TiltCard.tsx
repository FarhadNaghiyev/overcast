"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}

/**
 * Restrained 3D perspective card with cursor-following daylight specular sheen.
 * Mutates CSS custom properties directly for 60fps compositor updates with zero
 * re-renders, and automatically disables tilt on touch or reduced-motion devices.
 */
export function TiltCard({
  children,
  className = "",
  maxTilt = 3.2,
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "touch") return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const rx = (0.5 - py) * 2 * maxTilt;
    const ry = (px - 0.5) * 2 * maxTilt;

    el.style.setProperty("--tilt-rx", `${rx.toFixed(2)}deg`);
    el.style.setProperty("--tilt-ry", `${ry.toFixed(2)}deg`);
    el.style.setProperty("--glare-x", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--glare-y", `${(py * 100).toFixed(1)}%`);
    el.style.setProperty("--glare-opacity", "1");
  }

  function handlePointerLeave() {
    const el = cardRef.current;
    if (!el) return;

    el.style.setProperty("--tilt-rx", "0deg");
    el.style.setProperty("--tilt-ry", "0deg");
    el.style.setProperty("--glare-opacity", "0");
  }

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transform:
          "perspective(1000px) rotateX(var(--tilt-rx, 0deg)) rotateY(var(--tilt-ry, 0deg))",
        transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        willChange: "transform",
      }}
      className={`relative overflow-hidden ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: "var(--glare-opacity, 0)",
          background:
            "radial-gradient(280px circle at var(--glare-x, 50%) var(--glare-y, 50%), rgba(255, 255, 255, 0.58), rgba(236, 253, 245, 0.16) 45%, transparent 72%)",
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
