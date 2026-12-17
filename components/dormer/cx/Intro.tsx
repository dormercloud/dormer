"use client";
// Two quiet pieces of atmosphere.
// Intro: the mark draws itself cube by cube, a red hairline fills with the wait, and once the 3D scene
// has really drawn its first frames the field of bone tiles turns away, centre first.
// Torch: the scene sits a little darker than it is, and a soft light follows the pointer through it.
import { useEffect, useRef, useState } from "react";
import { stage } from "./stage";
import { Monogram } from "./Monogram";

const MIN_MS = 1700, MAX_MS = 8000;

const COLS = 8, ROWS = 5

export function Intro() {
  const [phase, setPhase] = useState<"wait" | "open" | "gone">("wait");
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    if (reduce) { root.classList.add("ready"); setPhase("gone"); return; }
    stage.lenis?.stop();
    const t0 = performance.now();
    let raf = 0, done = false;
    const open = () => {
      if (done) return; done = true;
      setPhase("open"); stage.lenis?.start();
      setTimeout(() => root.classList.add("ready"), 420);
      setTimeout(() => setPhase("gone"), 2000);
    };
    const tick = () => {
      const ms = performance.now() - t0;
      // the hairline fills with the wait, and completes once the scene has drawn
      if (bar.current) bar.current.style.transform = `scaleX(${stage.sceneReady ? Math.min(1, ms / MIN_MS) : Math.min(0.9, ms / MAX_MS)})`;
      if ((stage.sceneReady && ms >= MIN_MS) || ms >= MAX_MS) open(); else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); stage.lenis?.start(); };
  }, []);

  if (phase === "gone") return null;
  return (
    <div className="intro fixed inset-0 z-[100]" data-phase={phase} aria-hidden style={{ ["--cols" as string]: COLS, ["--rows" as string]: ROWS }}>
      {Array.from({ length: COLS * ROWS }, (_, k) => {
        const c = k % COLS, r = Math.floor(k / COLS);
        const d = Math.hypot(c - (COLS - 1) / 2, (r - (ROWS - 1) / 2) * 1.4);
        return <span key={k} className="intro-tile" style={{ ["--d" as string]: `${Math.round(d * 70)}ms` }} />;
      })}
      <div className="intro-mark absolute inset-0 grid place-items-center">
        <div className="flex flex-col items-center">
          <Monogram draw className="mark-glow h-[72px] w-[63px]" />
          <span className="intro-bar mt-8"><i ref={bar} style={{ transform: "scaleX(0)" }} /></span>
          <span className="mt-3 text-[10.5px] font-medium uppercase tracking-[0.32em] text-ink/45">Dormer</span>
        </div>
      </div>
    </div>
  );
}

export function Torch() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setOn(true);
    let tx = innerWidth * 0.64, ty = innerHeight * 0.42, x = tx, y = ty, raf = 0;
    const move = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY; };
    const loop = () => {
      x += (tx - x) * 0.07; y += (ty - y) * 0.07; // the light trails the hand a little, like a lamp being carried
      ref.current?.style.setProperty("--tx", `${x}px`); ref.current?.style.setProperty("--ty", `${y}px`);
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", move, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  if (!on) return null;
  return <div ref={ref} aria-hidden className="torch pointer-events-none fixed inset-0 z-[5]" />;
}
