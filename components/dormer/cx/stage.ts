"use client";
// One shared scroll clock for the DOM and the 3D scene.
// Every <section data-stage> is one stage. stage.raw is a float: 2.4 means "40 % of the way from section 2 to section 3".
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export const stage = {
  raw: 0, // from scroll, jumps with the page
  s: 0, // damped copy the scene reads
  px: 0, py: 0, // pointer, -1..1
  reduce: false,
  lenis: null as Lenis | null,
  /** the hero session: the rubik turns one layer per metered second and stops when the session ends */
  meter: { running: true, tick: 0 },
  /** true once the 3D scene has drawn its first frames (environment loaded) */
  sceneReady: false,
  listeners: new Set<(raw: number) => void>(),
};

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Lenis smooth scrolling, the GSAP ticker, and the stage clock. Mount once. */
export function useStageDriver() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    stage.reduce = reduce;
    const lenis = reduce ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    stage.lenis = lenis;

    let tops: number[] = [];
    const measure = () => {
      tops = Array.from(document.querySelectorAll<HTMLElement>("[data-stage]")).map((e) => e.getBoundingClientRect().top + window.scrollY);
    };
    const update = () => {
      const y = window.scrollY;
      let s = 0;
      for (let i = 0; i < tops.length - 1; i++) if (y >= tops[i]) s = i + Math.min(1, (y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]));
      if (tops.length && y >= tops[tops.length - 1]) s = tops.length - 1;
      stage.raw = s;
      stage.listeners.forEach((f) => f(s));
    };

    const tick = (t: number) => lenis?.raf(t * 1000);
    if (lenis) {
      lenis.on("scroll", () => { ScrollTrigger.update(); update(); });
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }
    const onScroll = () => { if (!lenis) update(); };
    const onResize = () => { measure(); update(); };
    const onPointer = (e: PointerEvent) => { stage.px = (e.clientX / window.innerWidth) * 2 - 1; stage.py = (e.clientY / window.innerHeight) * 2 - 1; };
    // in-page links glide with Lenis instead of jumping
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a[href^='#']") as HTMLAnchorElement | null;
      if (!a) return;
      const el = document.querySelector(a.getAttribute("href")!);
      if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el as HTMLElement, { duration: 1.6 }); else el.scrollIntoView();
      history.replaceState(null, "", a.getAttribute("href"));
    };

    measure(); update();
    const ro = new ResizeObserver(onResize); ro.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("click", onClick);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("click", onClick);
      gsap.ticker.remove(tick);
      lenis?.destroy(); stage.lenis = null;
    };
  }, []);
}

/** Subscribe a DOM effect to the stage clock (runs on every scroll frame, no React renders). */
export function useStage(fn: (raw: number) => void) {
  useEffect(() => { stage.listeners.add(fn); fn(stage.raw); return () => { stage.listeners.delete(fn); }; }, [fn]);
}
