"use client";

import { useEffect, useRef } from "react";
import { useLandingExperience } from "./LandingExperienceProvider";
import { OvercastSceneController } from "./scene/OvercastSceneController";

export function SceneCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<OvercastSceneController | null>(null);

  const {
    focusedRule,
    reducedMotion,
    scrollProgressRef,
    registerSceneTick,
  } = useLandingExperience();

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let controller: OvercastSceneController | null = null;
    try {
      controller = new OvercastSceneController({
        canvas,
        container,
        reducedMotion,
        onContextLost: () => {
          canvas.style.opacity = "0";
        },
      });
      controllerRef.current = controller;
    } catch {
      canvas.style.opacity = "0";
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (!controllerRef.current || reducedMotion) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      controllerRef.current.setPointer(nx, ny);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    registerSceneTick((elapsedSec, deltaSec) => {
      const ctrl = controllerRef.current;
      if (!ctrl) return;
      ctrl.setScrollProgress(scrollProgressRef.current);
      ctrl.renderFrame(elapsedSec, deltaSec);
    });

    return () => {
      registerSceneTick(null);
      window.removeEventListener("pointermove", handlePointerMove);
      controller?.dispose();
      controllerRef.current = null;
    };
  }, [reducedMotion, registerSceneTick, scrollProgressRef]);

  useEffect(() => {
    controllerRef.current?.setFocusChapter(focusedRule ?? null);
  }, [focusedRule]);

  useEffect(() => {
    controllerRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none landing-grid-bg"
    >
      <canvas
        ref={canvasRef}
        role="presentation"
        aria-hidden="true"
        className="block w-full h-full transition-opacity duration-300"
      />
      <div className="absolute inset-0 landing-vignette" />
    </div>
  );
}
