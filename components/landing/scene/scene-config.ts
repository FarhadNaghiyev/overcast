export type ChapterId =
  | "hero"
  | "disk"
  | "ip"
  | "vm"
  | "simulator"
  | "closing";

export interface SceneBudget {
  monolithCount: number;
  particleCount: number;
  maxDpr: number;
}

export const DESKTOP_BUDGET: SceneBudget = {
  monolithCount: 148,
  particleCount: 460,
  maxDpr: 2,
};

export const MOBILE_BUDGET: SceneBudget = {
  monolithCount: 74,
  particleCount: 200,
  maxDpr: 1,
};

export const CHAPTER_T: Record<ChapterId, number> = {
  hero: 0.0,
  disk: 0.24,
  ip: 0.44,
  vm: 0.64,
  simulator: 0.82,
  closing: 1.0,
};

export const CAMERA_SPLINE_POINTS: readonly [number, number, number][] = [
  [0.6, 1.45, 7.8],
  [3.65, 1.15, 4.35],
  [0.85, 2.25, 1.85],
  [3.7, 0.45, 1.15],
  [-1.7, 2.8, 7.1],
  [0.0, 3.55, 6.35],
];

export const LOOKAT_SPLINE_POINTS: readonly [number, number, number][] = [
  [-1.15, 0.15, 0.0],
  [1.45, 0.35, 1.25],
  [-1.05, 1.1, -2.3],
  [1.35, -0.4, -2.0],
  [0.2, 0.1, -0.3],
  [-0.3, 0.2, 0.0],
];

export const ARTIFACT_POSITIONS = {
  disk: [2.65, 0.4, 1.35] as const,
  ip: [-0.85, 1.35, -2.4] as const,
  vm: [2.4, -0.45, -2.05] as const,
};
