import * as THREE from "three";
import {
  CAMERA_SPLINE_POINTS,
  CHAPTER_T,
  LOOKAT_SPLINE_POINTS,
  type ChapterId,
} from "./scene-config";

/**
 * Smooth Catmull-Rom spline camera rig with frame-rate independent damping
 * and clean instant snap under prefers-reduced-motion.
 */
export class CameraDirector {
  private readonly posCurve: THREE.CatmullRomCurve3;
  private readonly lookCurve: THREE.CatmullRomCurve3;

  private readonly targetPos = new THREE.Vector3();
  private readonly targetLook = new THREE.Vector3();
  private readonly currentPos = new THREE.Vector3();
  private readonly currentLook = new THREE.Vector3();

  private currentT = 0;
  private targetT = 0;
  private pointerX = 0;
  private pointerY = 0;
  private initialized = false;

  constructor() {
    this.posCurve = new THREE.CatmullRomCurve3(
      CAMERA_SPLINE_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      false,
      "catmullrom",
      0.5
    );
    this.lookCurve = new THREE.CatmullRomCurve3(
      LOOKAT_SPLINE_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      false,
      "catmullrom",
      0.5
    );
  }

  public setTargetFromScroll(
    scrollProgress: number,
    focusChapter: ChapterId | null
  ): void {
    const raw =
      focusChapter !== null ? CHAPTER_T[focusChapter] : scrollProgress;
    this.targetT = Math.min(1, Math.max(0, raw));
  }

  public setPointer(nx: number, ny: number): void {
    this.pointerX = Math.max(-1, Math.min(1, nx));
    this.pointerY = Math.max(-1, Math.min(1, ny));
  }

  public update(
    camera: THREE.PerspectiveCamera,
    deltaSec: number,
    reducedMotion: boolean
  ): void {
    if (!this.initialized || reducedMotion) {
      this.currentT = this.targetT;
      this.posCurve.getPointAt(this.currentT, this.currentPos);
      this.lookCurve.getPointAt(this.currentT, this.currentLook);
      camera.position.copy(this.currentPos);
      camera.lookAt(this.currentLook);
      this.initialized = true;
      return;
    }

    const alpha = 1 - Math.exp(-6.5 * Math.min(deltaSec, 0.1));
    this.currentT += (this.targetT - this.currentT) * alpha;

    this.posCurve.getPointAt(this.currentT, this.targetPos);
    this.lookCurve.getPointAt(this.currentT, this.targetLook);

    this.targetPos.x += this.pointerX * 0.28;
    this.targetPos.y += this.pointerY * 0.16;

    this.currentPos.lerp(this.targetPos, alpha);
    this.currentLook.lerp(this.targetLook, alpha);

    camera.position.copy(this.currentPos);
    camera.lookAt(this.currentLook);
  }
}
