import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CameraDirector } from "./camera-director";
import {
  createCloudSculpture,
  type CloudSculptureHandle,
} from "./cloud-sculpture";
import { disposeObject } from "./dispose";
import {
  DESKTOP_BUDGET,
  MOBILE_BUDGET,
  type ChapterId,
  type SceneBudget,
} from "./scene-config";

export interface SceneControllerOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  reducedMotion: boolean;
  onContextLost?: () => void;
}

/**
 * Facade managing Three.js WebGLRenderer, procedural HDR IBL,
 * adaptive device budgets, resize/visibility handling, and GPU teardown.
 * Driven externally by GSAP's unified ticker — owns zero requestAnimationFrame loops.
 */
export class OvercastSceneController {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly envRenderTarget: THREE.WebGLRenderTarget;
  private readonly sculpture: CloudSculptureHandle;
  private readonly director: CameraDirector;
  private readonly budget: SceneBudget;
  private readonly resizeObserver: ResizeObserver;
  private readonly container: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly onContextLostCallback?: () => void;

  private scrollProgress = 0;
  private focusChapter: ChapterId | null = null;
  private reducedMotion: boolean;
  private isHidden = false;
  private isDisposed = false;

  constructor(options: SceneControllerOptions) {
    this.canvas = options.canvas;
    this.container = options.container;
    this.reducedMotion = options.reducedMotion;
    this.onContextLostCallback = options.onContextLost;

    const isMobile = window.innerWidth < 768;
    this.budget = isMobile ? MOBILE_BUDGET : DESKTOP_BUDGET;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !isMobile,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2("#090b10", 0.042);

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);

    // Procedural HDR Image-Based Lighting (zero external HDR asset fetch)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Studio key + semantic rim lights
    const keyLight = new THREE.DirectionalLight("#e2e8f0", 1.35);
    keyLight.position.set(4.5, 6.5, 5.0);
    this.scene.add(keyLight);

    const amberRim = new THREE.PointLight("#f59e0b", 2.4, 14);
    amberRim.position.set(3.8, 1.4, 2.6);
    this.scene.add(amberRim);

    const emeraldFill = new THREE.PointLight("#10b981", 2.2, 15);
    emeraldFill.position.set(-4.2, -1.2, 3.2);
    this.scene.add(emeraldFill);

    this.sculpture = createCloudSculpture(this.budget);
    this.scene.add(this.sculpture.group);

    this.director = new CameraDirector();
    this.director.update(this.camera, 0.016, true);

    this.resize(width, height);

    this.resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.round(entry.contentRect.width));
      const h = Math.max(1, Math.round(entry.contentRect.height));
      this.resize(w, h);
    });
    this.resizeObserver.observe(this.container);

    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    this.canvas.addEventListener("webglcontextlost", this.handleContextLost);
  }

  private resize(width: number, height: number): void {
    if (this.isDisposed) return;
    const dpr = Math.min(window.devicePixelRatio || 1, this.budget.maxDpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private handleVisibilityChange = (): void => {
    this.isHidden = document.hidden;
  };

  private handleContextLost = (event: Event): void => {
    event.preventDefault();
    this.onContextLostCallback?.();
  };

  public setScrollProgress(progress: number): void {
    this.scrollProgress = Math.min(1, Math.max(0, progress));
  }

  public setFocusChapter(chapter: ChapterId | null): void {
    this.focusChapter = chapter;
  }

  public setPointer(nx: number, ny: number): void {
    this.director.setPointer(nx, ny);
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  public renderFrame(elapsedSec: number, deltaSec: number): void {
    if (this.isDisposed || this.isHidden) return;

    this.director.setTargetFromScroll(this.scrollProgress, this.focusChapter);
    this.director.update(this.camera, deltaSec, this.reducedMotion);
    this.sculpture.update(elapsedSec, this.scrollProgress, this.reducedMotion);

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;

    this.resizeObserver.disconnect();
    document.removeEventListener(
      "visibilitychange",
      this.handleVisibilityChange
    );
    this.canvas.removeEventListener(
      "webglcontextlost",
      this.handleContextLost
    );

    disposeObject(this.scene);
    this.envRenderTarget.dispose();
    this.renderer.dispose();
  }
}
