"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MutableRefObject,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import type { RuleChapterId } from "./data/landing-content";
import type { ChapterId } from "./scene/scene-config";

export type SceneTickFn = (elapsedSec: number, deltaSec: number) => void;

interface LandingExperienceContextValue {
  activeChapter: ChapterId;
  setActiveChapter: (chapter: ChapterId) => void;
  focusedRule: RuleChapterId | null;
  setFocusedRule: (rule: RuleChapterId | null) => void;
  reducedMotion: boolean;
  scrollProgressRef: MutableRefObject<number>;
  registerSceneTick: (fn: SceneTickFn | null) => void;
  scrollToSection: (targetId: string) => void;
}

const LandingExperienceContext =
  createContext<LandingExperienceContextValue | null>(null);

export function useLandingExperience(): LandingExperienceContextValue {
  const ctx = useContext(LandingExperienceContext);
  if (!ctx) {
    throw new Error(
      "useLandingExperience must be used inside LandingExperienceProvider"
    );
  }
  return ctx;
}

function subscribeReducedMotion(callback: () => void): () => void {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

/**
 * Coordinates Lenis smooth scroll, GSAP ScrollTrigger, and the Three.js scene
 * from a single GSAP ticker loop, with full reduced-motion support.
 */
export function LandingExperienceProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [activeChapter, setActiveChapter] = useState<ChapterId>("hero");
  const [focusedRule, setFocusedRule] = useState<RuleChapterId | null>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const scrollProgressRef = useRef(0);
  const sceneTickRef = useRef<SceneTickFn | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    let lenis: Lenis | null = null;
    if (!reducedMotion) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        autoRaf: false,
      });
      lenis.on("scroll", ScrollTrigger.update);
      lenisRef.current = lenis;
    } else {
      lenisRef.current = null;
    }

    const gsapCtx = gsap.context(() => {
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
        },
      });
    });

    const onTick = (timeSec: number, deltaMs: number) => {
      if (lenis) {
        lenis.raf(timeSec * 1000);
      }
      sceneTickRef.current?.(timeSec, Math.max(0.001, deltaMs / 1000));
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          ScrollTrigger.refresh();
        }
      });
    }

    return () => {
      cancelled = true;
      gsap.ticker.remove(onTick);
      gsapCtx.revert();
      if (lenis) {
        lenis.destroy();
      }
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const registerSceneTick = useCallback((fn: SceneTickFn | null) => {
    sceneTickRef.current = fn;
  }, []);

  const scrollToSection = useCallback(
    (targetId: string) => {
      const normalized = targetId.startsWith("#") ? targetId : `#${targetId}`;
      const el = document.querySelector(normalized);
      if (!el) return;

      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.scrollTo(normalized, { offset: -72 });
        return;
      }

      el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    },
    [reducedMotion]
  );

  const value = useMemo<LandingExperienceContextValue>(
    () => ({
      activeChapter,
      setActiveChapter,
      focusedRule,
      setFocusedRule,
      reducedMotion,
      scrollProgressRef,
      registerSceneTick,
      scrollToSection,
    }),
    [
      activeChapter,
      focusedRule,
      reducedMotion,
      registerSceneTick,
      scrollToSection,
    ]
  );

  return (
    <LandingExperienceContext.Provider value={value}>
      {children}
    </LandingExperienceContext.Provider>
  );
}
