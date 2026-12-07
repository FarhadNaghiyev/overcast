"use client";

import dynamic from "next/dynamic";

const LazySceneCanvas = dynamic(
  () => import("./SceneCanvas").then((mod) => mod.SceneCanvas),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none landing-grid-bg"
      >
        <div className="absolute inset-0 landing-vignette" />
      </div>
    ),
  }
);

/**
 * Client boundary that defers Three.js bundle loading off the initial SSR payload.
 */
export function SceneCanvasLoader() {
  return <LazySceneCanvas />;
}
