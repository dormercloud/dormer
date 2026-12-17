"use client";
// The editorial DOM that scrolls over the fixed glass scene, dressed in liquid glass.
// Pure UI: engine data comes in through props, actions go out through callbacks (see EngineAdapter.tsx).
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { FOCUS, FOOTER, HERO, LINKS, MENU, MENU_LINKS, PRINCIPLES, SPEC, STACK, START, WARP, type FocusIcon } from "./content";
import { clamp01, smooth, stage, useStage } from "./stage";
import { HeroIdle } from "./HeroIdle";
import { StackMarquee } from "./StackMarquee";
import { Monogram } from "./Monogram";
import { LiveRun } from "./LiveRun";
import { copyText } from "./engine";
import { siGithub, siNpm, siX } from "simple-icons";
import { CONNECT_LINKS } from "@/lib/official-links";

export type TokenSlot = { symbol: string; ca: string } | null;
export type ClientGuide = { id: string; name: string; summary: string; snippets: { filename: string; code: string }[] };
export type ScrollSectionsProps = {
  /** the MCP address of this deployment */
  mcp: string;
  /** setup guides from lib/mcp-clients.ts */
  clients: ClientGuide[];
  token: TokenSlot;
  /** sign in, or open the desktop when signed in */
  start: { href: string; label: string };
};

const SECTIONS = [
  { id: "top", label: "Overview" }, { id: "principles", label: "Principles" }, { id: "focus", label: "Focus" },
  { id: "stack", label: "Stack" }, { id: "spec", label: "Specification" }, { id: "start", label: "Connect" },
] as const;
/** stage clock value → which nav item is current */
const sectionAt = (raw: number) => (raw >= 5.6 ? 5 : Math.min(4, Math.max(0, Math.round(raw - 0.15))));

/* ───────────── shared bits ───────────── */

/** the SVG lens that bends whatever sits behind .lg-liquid (Chromium reads it through backdrop-filter) */
function LiquidLens() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <filter id="liquid-lens" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="2" seed="7" result="n" />
        <feGaussianBlur in="n" stdDeviation="3" result="b" />
        <feDisplacementMap in="SourceGraphic" in2="b" scale="34" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`micro ink-warm ${className}`}>{children}</p>;
}

function Panel({ id, stageIndex, vh, children, inner = "" }: { id: string; stageIndex: number; vh: number; children: React.ReactNode; inner?: string }) {
  return (
    <section id={id} data-stage={stageIndex} className="panel relative z-10" style={{ ["--h" as string]: `${vh}vh` }}>
      <div className={`panel-inner flex w-full px-4 sm:px-8 lg:px-12 2xl:px-16 ${inner}`}>{children}</div>
    </section>
  );
}

function Glyph({ icon }: { icon: FocusIcon }) {
  const p: Record<FocusIcon, React.ReactNode> = {
    desktop: <><rect x="4.5" y="5.5" width="15" height="10.5" rx="2" /><path d="M9.5 19h5M12 16v3" /></>,
    address: <><path d="M10 14a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5L11.4 7.6" /><path d="M14 10a3.5 3.5 0 0 0-5 0l-2.5 2.5a3.5 3.5 0 0 0 5 5l1.1-1.1" /></>,
    watch: <><path d="M3.5 12s3-5.5 8.5-5.5 8.5 5.5 8.5 5.5-3 5.5-8.5 5.5S3.5 12 3.5 12z" /><circle cx="12" cy="12" r="2.4" /></>,
    helm: <><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.4" /><path d="M12 3.5V7M12 17v3.5M3.5 12H7M17 12h3.5M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" /></>,
  };
  return (
    <span className="lg grid h-11 w-11 place-items-center text-crimson" style={{ ["--r" as string]: "14px" }}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{p[icon]}</svg>
    </span>
  );
}

/* ───────────── nav, side rail, menu ───────────── */

function Nav({ current, onMenu, start }: { current: number; onMenu: () => void; start: ScrollSectionsProps["start"] }) {
  return (
    <header className="site-nav fixed inset-x-0 top-4 z-50 flex justify-center px-4 sm:px-8 lg:px-12 2xl:px-16">
      <nav aria-label="Main" className="lg lg-liquid lg-auto flex w-full items-center justify-between gap-2 py-1.5 pl-4 pr-1.5" style={{ ["--r" as string]: "18px" }}>
        <a href="#top" className="flex items-center gap-2.5" aria-label="Dormer, back to top">
          <Monogram className="h-[24px] w-[21px]" />
          <span className="text-[15px] font-semibold tracking-[-0.02em]">Dormer</span>
        </a>
        <div className="hidden items-center md:flex">
          {SECTIONS.slice(1, 5).map((s, i) => <a key={s.id} href={`#${s.id}`} className="nav-link" aria-current={current === i + 1}>{s.label}</a>)}
          <a href={LINKS.demo} className="nav-link">Demo</a>
          <a href="#live" className="nav-link">Live</a>
          <a href={LINKS.docs} className="nav-link">Docs</a>
        </div>
        <div className="flex items-center gap-1.5">
          <Socials />
          <button type="button" onClick={onMenu} className="pill pill-sm pill-glass md:hidden" aria-haspopup="dialog">Menu</button>
          <a href={start.href} className="pill pill-sm pill-solid">{start.label}</a>
        </div>
      </nav>
    </header>
  );
}

/** the official accounts in lib/official-links.ts; none are shown until they are set */
function Socials() {
  const icon: Record<string, string> = { X: siX.path, GitHub: siGithub.path, npm: siNpm.path };
  const items = CONNECT_LINKS.filter((l) => icon[l.label]);
  if (!items.length) return null;
  return (
    <div className="flex items-center sm:mr-1">
      {items.map((it) => (
        <a key={it.href} href={it.href} target="_blank" rel="noopener" aria-label={`Dormer on ${it.label}`} title={`Dormer on ${it.label}`}
          className="nav-social grid h-7 w-7 place-items-center rounded-[8px] sm:h-9 sm:w-9">
          <svg viewBox="0 0 24 24" className="h-[15px] w-[15px] sm:h-[16px] sm:w-[16px]" fill="currentColor" aria-hidden><path d={icon[it.label]} /></svg>
        </a>
      ))}
    </div>
  );
}

function Rail({ current }: { current: number }) {
  return (
    <nav aria-label="Sections" className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 lg:block">
      <ul className="lg lg-auto flex flex-col items-center gap-2.5 px-2 py-3" style={{ ["--r" as string]: "16px" }}>
        {SECTIONS.map((s, i) => (
          <li key={s.id}>
            <a href={`#${s.id}`} aria-label={s.label} aria-current={current === i} className="group relative block p-1">
              <span className={`block w-1.5 rounded-full transition-all duration-500 ${current === i ? "h-5 bg-crimson" : "h-1.5 bg-current opacity-40 group-hover:opacity-90"}`} />
              <span className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-[12px] text-bone opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">{s.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function MenuSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    stage.lenis?.stop();
    ref.current?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); stage.lenis?.start(); };
  }, [open, onClose]);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label="Site menu" hidden={!open} data-open={open}
      className="menu fixed inset-0 z-[60] overflow-y-auto bg-bone/50 p-3 backdrop-blur-md">
      <div className="lg flex min-h-full flex-col p-6" style={{ ["--r" as string]: "32px" }}>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2.5"><Monogram className="h-[24px] w-[21px]" /><span className="text-[15px] font-semibold">Dormer</span></span>
          <button type="button" onClick={onClose} className="pill pill-sm pill-glass lg" style={{ ["--r" as string]: "12px" }}>Close</button>
        </div>
        <nav aria-label="Sections" className="mt-10 grid flex-1 content-center">
          {MENU.map((m, i) => (
            <a key={m.href} href={m.href} onClick={onClose} className="group flex items-baseline justify-between gap-4 border-t border-ink/10 py-4">
              <span className="text-[clamp(1.7rem,6vw,2.6rem)] font-semibold tracking-[-0.035em] transition-transform duration-500 group-hover:translate-x-1.5">{m.label}</span>
              <span className="micro text-ink/45">{String(i + 1).padStart(2, "0")}</span>
            </a>
          ))}
        </nav>
        <div className="mt-8 flex flex-wrap gap-2">
          {MENU_LINKS.map((l) => <a key={l.label} href={l.href} className="pill pill-sm pill-glass lg" style={{ ["--r" as string]: "12px" }}>{l.label}</a>)}
        </div>
      </div>
    </div>
  );
}

/* ───────────── sections ───────────── */

function Hero({ token }: { token: TokenSlot }) {
  const [copied, setCopied] = useState(false);
  // On wide screens the cube sits in the middle of the first screen and the headline is split around it.
  // Elsewhere the cube floats above and everything stacks below it.
  return (
    <Panel id="top" stageIndex={0} vh={150} inner="items-end pb-14 max-lg:pt-[56svh] lg:items-center lg:pb-0">
      <div className="hero">
        <h1 className="display hero-head">
          {HERO.headline.map((l, i) => <span key={l} className="hero-line block overflow-hidden pb-[0.06em]"><span className="ink-grad block" style={{ transitionDelay: `${120 + i * 110}ms` }}>{l}</span></span>)}
        </h1>
        <div className="hero-foot">
          <div className="max-w-[470px]">
            <p className="lead text-ink/72">{HERO.body}</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href={HERO.cta.href} className="pill pill-solid">{HERO.cta.label}</a>
              <a href="#principles" className="pill pill-glass lg lg-liquid" style={{ ["--r" as string]: "12px" }}>How it works</a>
            </div>
            {token && (
              <div className="lg mt-5 inline-flex items-center gap-3 py-1.5 pl-4 pr-1.5" style={{ ["--r" as string]: "16px" }}>
                <span className="text-[13px] font-semibold text-crimson">${token.symbol}</span>
                <span className="font-mono text-[12.5px] text-ink/85" title={token.ca}>{token.ca.slice(0, 6)}…{token.ca.slice(-4)}</span>
                <button type="button" className="pill pill-sm pill-solid !h-8"
                  onClick={async () => { if (await copyText(token.ca)) { setCopied(true); setTimeout(() => setCopied(false), 1500); } }}>
                  {copied ? "Copied" : "Copy CA"}
                </button>
              </div>
            )}
          </div>
          <HeroIdle />
        </div>
      </div>
    </Panel>
  );
}

function Principles() {
  return (
    <Panel id="principles" stageIndex={1} vh={160} inner="items-end pb-14 lg:items-center lg:pb-0">
      <div className="lg lg-liquid w-full max-w-[540px] p-7 sm:p-9" style={{ ["--r" as string]: "32px" }} data-reveal>
        <Eyebrow>{PRINCIPLES.label}</Eyebrow>
        <h2 className="display-2 ink-grad mt-4">{PRINCIPLES.headline}</h2>
        <ol className="mt-8 space-y-6">
          {PRINCIPLES.points.map((p, i) => (
            <li key={p.title} className="grid grid-cols-[auto_1fr] gap-4">
              <span className="lg grid h-9 w-9 place-items-center text-[12.5px] font-semibold text-crimson" style={{ ["--r" as string]: "12px" }}>{String(i + 1).padStart(2, "0")}</span>
              <p className="body text-ink/65"><span className="font-semibold text-ink">{p.title}</span> {p.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </Panel>
  );
}

function Focus() {
  return (
    <Panel id="focus" stageIndex={2} vh={200} inner="items-end pb-10 lg:pb-14">
      <div className="w-full">
        <Eyebrow>{FOCUS.label}</Eyebrow>
        <h2 className="display-2 ink-grad mt-3">{FOCUS.headline}</h2>
        <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {FOCUS.items.map((it) => (
            <article key={it.title} className="lg lg-liquid p-6" style={{ ["--r" as string]: "26px" }} data-reveal>
              <Glyph icon={it.icon} />
              <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.02em] text-ink">{it.title}</h3>
              {it.text.map((p) => <p key={p} className="mt-2 text-[14px] leading-[1.55] text-ink/62">{p}</p>)}
            </article>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function Stack() {
  const [idx, setIdx] = useState(0);
  const bar = useRef<HTMLSpanElement>(null);
  const last = useRef(0);
  useStage(useCallback((raw: number) => {
    const u = clamp01((raw - 3) / 0.6);
    if (bar.current) bar.current.style.transform = `scaleX(${u})`;
    const i = Math.max(0, Math.min(STACK.items.length - 1, Math.round(u * 6.2 + 1.2)));
    if (i !== last.current) { last.current = i; setIdx(i); }
  }, []));
  const it = STACK.items[idx];
  return (
    <Panel id="stack" stageIndex={3} vh={260} inner="flex-col justify-between pb-10 pt-32 lg:pb-14 lg:pt-36">
      <div className="max-w-[1000px]">
        <Eyebrow>{STACK.label}</Eyebrow>
        <h2 className="display-2 ink-grad mt-3">{STACK.headline}</h2>
      </div>
      <div className="lg lg-liquid flex w-full max-w-[560px] items-center gap-5 p-4 pr-6" style={{ ["--r" as string]: "26px" }} aria-live="polite">
        <span className="lg grid h-14 w-14 shrink-0 place-items-center text-[13px] font-semibold text-crimson" style={{ ["--r" as string]: "18px" }}>{String(idx + 1).padStart(2, "0")}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold tracking-[-0.02em] text-ink">{it.title}</p>
          <p className="mt-0.5 truncate text-[14px] text-ink/62">{it.text}</p>
          <span className="mt-3 block h-[3px] w-full overflow-hidden rounded-full bg-ink/12"><span ref={bar} className="block h-full w-full origin-left rounded-full bg-gradient-to-r from-[#f0606f] to-crimson" style={{ transform: "scaleX(0)" }} /></span>
        </div>
      </div>
    </Panel>
  );
}

function Spec() {
  return (
    <Panel id="spec" stageIndex={4} vh={180} inner="items-end justify-end pb-10 lg:items-center lg:pb-0">
      <div className="lg lg-liquid w-full p-6 sm:p-8 lg:w-[min(580px,47%)]" style={{ ["--r" as string]: "32px" }} data-reveal>
        <Eyebrow>{SPEC.label}</Eyebrow>
        <h2 className="display-2 ink-grad mt-3">{SPEC.headline}</h2>
        <dl className="mt-6">
          {SPEC.rows.map((r) => (
            <div key={r.k} className="grid grid-cols-[5.5rem_6.5rem_1fr] items-baseline gap-3 border-t border-ink/10 py-3 sm:grid-cols-[6.5rem_7.5rem_1fr]">
              <dt className="text-[13px] text-ink/50">{r.k}</dt>
              <dd className="tnum text-[15px] font-semibold text-ink">{r.v}</dd>
              <dd className="text-[13px] leading-[1.5] text-ink/55">{r.d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Panel>
  );
}

function Warp() {
  // the scattered pieces come back as one sorted cube (Scene3D, pose 5); the line settles in under it
  const ref = useRef<HTMLDivElement>(null);
  useStage(useCallback((raw: number) => {
    const el = ref.current; if (!el) return;
    const o = smooth(4.62, 4.92, raw) * (1 - smooth(5.12, 5.3, raw));
    el.style.opacity = String(o);
    el.style.transform = `translateY(${(1 - smooth(4.62, 4.98, raw)) * 18}px)`;
  }, []));
  return (
    <section data-stage={5} className="relative z-10 h-[220vh]">
      <div className="sticky top-0 flex h-[100svh] items-end justify-center px-6 pb-[9svh]">
        <div ref={ref} className="text-center" style={{ opacity: 0 }}>
          <h2 className="display-2 text-ink">{WARP.title}</h2>
          <p className="body mx-auto mt-3 max-w-[38ch] text-ink/60">{WARP.body}</p>
        </div>
      </div>
    </section>
  );
}

function Start({ mcp, clients, start }: Pick<ScrollSectionsProps, "mcp" | "clients" | "start">) {
  const uid = useId();
  const [id, setId] = useState(clients[0]?.id ?? "");
  const [tab, setTab] = useState(0);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const guide = clients.find((c) => c.id === id) ?? clients[0];
  const snip = guide?.snippets[Math.min(tab, (guide?.snippets.length ?? 1) - 1)];
  const copy = async () => {
    if (!snip) return;
    const ok = await copyText(snip.code);
    setStatus(ok ? { kind: "ok", text: snip.filename === "terminal" ? "Copied. Paste it into your terminal." : `Copied. Paste it into ${snip.filename}.` } : { kind: "err", text: "Your browser blocked the clipboard. Select the text above and copy it." });
  };

  return (
    <section id="start" data-stage={6} className="relative z-20 overflow-hidden bg-[#f8f6f1] text-ink">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(216,31,53,0.10),transparent_65%)] blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-52 -left-40 h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,rgba(150,120,95,0.12),transparent_65%)] blur-2xl" />
      <div className="relative grid w-full gap-12 px-4 py-28 sm:px-8 lg:grid-cols-[42fr_58fr] lg:gap-16 lg:px-12 2xl:px-16 lg:py-36">
        <div>
          <p className="micro text-crimson">{START.label}</p>
          <h2 className="display-2 ink-dark mt-4">{START.headline}</h2>
          <div className="mt-7 max-w-[460px] space-y-4">{START.body.map((p) => <p key={p} className="body text-ink/60">{p}</p>)}</div>
          <div className="mt-8 flex flex-wrap gap-2">
            <a href={start.href} className="pill pill-sm pill-dark">{start.label}</a>
            <a href={LINKS.docs} className="pill pill-sm lg lg-light text-ink" style={{ ["--r" as string]: "12px" }}>Read the docs</a>
          </div>
        </div>

        <div className="lg lg-light self-start p-6 sm:p-8" style={{ ["--r" as string]: "32px" }}>
          <label className="block">
            <span className="text-[13px] font-medium text-ink/60">Your MCP address</span>
            <input readOnly value={mcp} onFocus={(e) => e.currentTarget.select()} className="field tnum mt-1.5 font-mono text-[14px]" aria-describedby={`${uid}-a`} />
            <span id={`${uid}-a`} className="mt-1.5 block text-[12.5px] text-ink/50">The same address for every client. Sign in once when it asks.</span>
          </label>

          <label className="mt-5 block">
            <span className="text-[13px] font-medium text-ink/60">Client</span>
            <select value={guide?.id} onChange={(e) => { setId(e.target.value); setTab(0); setStatus(null); }} className="field mt-1.5">
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          {guide && <p className="mt-2 text-[12.5px] leading-relaxed text-ink/50">{guide.summary}</p>}

          {guide && guide.snippets.length > 1 && (
            <div className="mt-5 grid grid-flow-col gap-1 rounded-[14px] bg-[#ebe6de] p-1" role="tablist" aria-label="Setup method">
              {guide.snippets.map((sn, i) => (
                <button key={sn.filename} type="button" role="tab" aria-selected={tab === i} onClick={() => { setTab(i); setStatus(null); }}
                  className={`truncate rounded-[11px] px-3 py-2 font-mono text-[12.5px] transition-all duration-300 ${tab === i ? "bg-white shadow-[0_2px_8px_rgba(26,21,18,0.1)]" : "text-ink/60 hover:bg-white/60"}`}>
                  {sn.filename}
                </button>
              ))}
            </div>
          )}

          {snip && (
            <div className="mt-5 rounded-[18px] bg-ink p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <p className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /><span className="ml-2 font-mono text-[12px] text-bone/50">{snip.filename}</span></p>
              <pre className="mt-3 max-h-[260px] overflow-auto whitespace-pre-wrap break-all font-mono text-[13px] leading-relaxed text-[#f4c6cb]"><code className="select-all">{snip.code}</code></pre>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-end gap-4">
            <p role="status" aria-live="polite" className={`text-[13.5px] ${status?.kind === "err" ? "text-crimson" : "text-[#1f7a58]"}`}>{status?.text}</p>
            <button type="button" onClick={copy} className="pill pill-dark">{START.submit}</button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer data-stage={7} className="relative z-20 bg-bone text-ink">
      <div className="w-full px-4 pb-8 pt-16 sm:px-8 lg:px-12 2xl:px-16">
        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-end">
          <div>
            <span className="flex items-center gap-2.5"><Monogram className="h-[24px] w-[21px]" /><span className="text-[15px] font-semibold">Dormer</span></span>
            <p className="mt-5 text-[clamp(1.3rem,2.2vw,1.75rem)] font-semibold leading-[1.25] tracking-[-0.03em]">{FOOTER.statement[0]}<br /><span className="text-ink/45">{FOOTER.statement[1]}</span></p>
          </div>
          <div className="flex flex-wrap gap-2">
            {MENU_LINKS.map((l) => <a key={l.label} href={l.href} className="pill pill-sm pill-glass lg" style={{ ["--r" as string]: "12px" }}>{l.label}</a>)}
            <a href="/legal/terms" className="pill pill-sm pill-glass lg" style={{ ["--r" as string]: "12px" }}>Terms</a>
            <a href="/legal/privacy" className="pill pill-sm pill-glass lg" style={{ ["--r" as string]: "12px" }}>Privacy</a>
          </div>
        </div>
        <div className="mt-10 h-px bg-ink/10" />
        <p className="mt-6 max-w-[520px] text-[13px] italic leading-relaxed text-ink/45">{FOOTER.origin}</p>
        <p className="mt-3 text-[12.5px] text-ink/40">{FOOTER.copyright}</p>
      </div>
    </footer>
  );
}

/* ───────────── page ───────────── */

export function ScrollSections({ mcp, clients, token, start }: ScrollSectionsProps) {
  const [menu, setMenu] = useState(false);
  const [current, setCurrent] = useState(0);
  const cur = useRef(0);
  const flash = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);

  // the tile wall dissolves into the paper of the next section; header polarity; current section
  useStage(useCallback((raw: number) => {
    const f = smooth(5.28, 5.5, raw) * (1 - smooth(5.88, 6.02, raw));
    if (flash.current) flash.current.style.opacity = String(f);
    const r = document.getElementById("start")?.getBoundingClientRect();
    document.documentElement.dataset.polarity = f > 0.5 || (!!r && r.top <= 60 && r.bottom > 60) ? "light" : "dark";
    const c = sectionAt(raw);
    if (c !== cur.current) { cur.current = c; setCurrent(c); }
  }, []));

  // the glass sheen follows the pointer across every pane in view
  useEffect(() => {
    let raf = 0, x = 0, y = 0;
    const paint = () => {
      raf = 0;
      document.querySelectorAll<HTMLElement>(".lg").forEach((el) => {
        const b = el.getBoundingClientRect();
        if (b.bottom < -200 || b.top > innerHeight + 200) return;
        el.style.setProperty("--mx", `${x - b.left}px`); el.style.setProperty("--my", `${y - b.top}px`);
      });
    };
    const onMove = (e: PointerEvent) => { x = e.clientX; y = e.clientY; if (!raf) raf = requestAnimationFrame(paint); };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); };
  }, []);

  // reveals: rise out of a soft blur
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    // the hero headline rises once the page mounts (home.tsx adds .ready); the hero itself is already on screen, so it has no reveals
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        // a curtain drawn up from the bottom edge, with a short rise: the panel is uncovered, not faded in
        gsap.from(el, { y: 28, clipPath: "inset(100% 0% 0% 0% round 28px)", duration: 1.15, ease: "expo.out", clearProps: "clipPath,transform",
          scrollTrigger: { trigger: el, start: "top 90%", toggleActions: "play none none reverse" } });
      });
    }, root);
    const t = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => { clearTimeout(t); ctx.revert(); };
  }, []);

  return (
    <div ref={root} className="relative">
      <LiquidLens />
      <Nav current={current} onMenu={() => setMenu(true)} start={start} />
      <Rail current={current} />
      <MenuSheet open={menu} onClose={useCallback(() => setMenu(false), [])} />
      <main>
        <Hero token={token} />
        <StackMarquee />
        <Principles />
        <Focus />
        <Stack />
        <Spec />
        <Warp />
        <Start mcp={mcp} clients={clients} start={start} />
        <LiveRun mcp={mcp} />
      </main>
      <Footer />
      <div ref={flash} aria-hidden className="pointer-events-none fixed inset-0 z-[15] bg-[#f8f6f1]" style={{ opacity: 0 }} />
    </div>
  );
}
