"use client"
// The public demo, live on the landing page: the latest run from /api/demo/last, step by step,
// plus the one line that gives an agent its own desktop.
import { useEffect, useRef, useState } from "react"
import { LINKS, LIVE } from "./content"
import { ago, copyText } from "./engine"

type Step = { key: string; tool: string; label: string; status: "pending" | "running" | "ok" | "error"; ms?: number }
type Run = { status: "running" | "done" | "error"; startedAt: string; finishedAt?: string; runNumber?: number; steps: Step[] }

/** counts up to the new value instead of jumping */
function Count({ value, digits = 0 }: { value: number; digits?: number }) {
  const [shown, setShown] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    const a = from.current, t0 = performance.now(), d = 1200
    let raf = 0
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3)
      setShown(a + (value - a) * e)
      if (p < 1) raf = requestAnimationFrame(step)
      else from.current = value
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <>{shown.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}</>
}

export function LiveRun({ mcp }: { mcp: string }) {
  const [run, setRun] = useState<Run | null | undefined>(undefined)
  const [down, setDown] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [copied, setCopied] = useState(false)
  const command = `claude mcp add --transport http dormer ${mcp}`

  useEffect(() => {
    let on = true
    const load = () =>
      fetch("/api/demo/last", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((j: { run: Run | null }) => { if (on) { setRun(j.run); setDown(false) } })
        .catch(() => on && setDown(true))
    load()
    const a = setInterval(() => { if (!document.hidden) load() }, 15_000), b = setInterval(() => setNow(Date.now()), 1000)
    return () => { on = false; clearInterval(a); clearInterval(b) }
  }, [])

  const steps = run?.steps ?? []
  const passed = steps.filter((s) => s.status === "ok").length
  const total = steps.reduce((t, s) => t + (s.ms ?? 0), 0) / 1000
  const tiles = [
    { label: "run number", value: run?.runNumber, digits: 0 },
    { label: `of ${steps.length || "–"} steps passed`, value: run ? passed : undefined, digits: 0 },
    { label: "seconds, wake to finish", value: run ? total : undefined, digits: 1 },
  ]

  return (
    <section id="live" className="relative z-20 overflow-hidden bg-bone text-ink">
      <div aria-hidden className="pointer-events-none absolute -left-40 top-10 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(216,31,53,0.07),transparent_65%)] blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute -right-48 bottom-0 h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(120,90,70,0.08),transparent_65%)] blur-2xl" />
      <div className="relative w-full px-4 py-28 sm:px-8 lg:px-12 2xl:px-16 lg:py-36">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="micro flex items-center gap-2.5 text-[#1f7a58]">
              <span className={`h-2 w-2 rounded-full ${down ? "bg-crimson" : "bg-[#1f7a58] shadow-[0_0_10px_rgba(31,122,88,.5)] motion-safe:animate-pulse"}`} />
              {LIVE.label}
            </p>
            <h2 className="display-2 ink-grad mt-4">{LIVE.headline}</h2>
            <p className="body mt-5 max-w-[540px] text-ink/65">{LIVE.body}</p>
          </div>
          <div className="flex flex-wrap gap-2 self-start lg:self-auto">
            <a href={LINKS.demo} className="pill pill-solid">Watch a run live</a>
            <a href={LINKS.docs} className="pill pill-glass lg" style={{ ["--r" as string]: "12px" }}>Read the docs</a>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {tiles.map((t) => (
            <div key={t.label} className="lg p-5" style={{ ["--r" as string]: "22px" }}>
              <b className="tnum block font-mono text-[clamp(1.5rem,2.6vw,2.1rem)] font-medium tracking-[-0.03em]">{t.value != null ? <Count value={t.value} digits={t.digits} /> : "–"}</b>
              <span className="mt-1 block text-[13px] text-ink/55">{t.label}</span>
            </div>
          ))}
          <div className="lg p-5" style={{ ["--r" as string]: "22px" }}>
            <b className="tnum block font-mono text-[clamp(1.5rem,2.6vw,2.1rem)] font-medium tracking-[-0.03em]">{run?.finishedAt ? ago(run.finishedAt, now) : run?.status === "running" ? "now" : "–"}</b>
            <span className="mt-1 block text-[13px] text-ink/55">{run?.status === "running" ? "running right now" : "last finished"}</span>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          <div className="lg p-5 sm:p-6" style={{ ["--r" as string]: "26px" }}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[17px] font-semibold tracking-[-0.01em]">The latest run, tool by tool</h3>
              <span className="font-mono text-[12.5px] text-[#1f7a58]">{steps.length ? `${passed}/${steps.length} passed` : ""}</span>
            </div>
            <p className="mt-1 text-[13px] text-ink/50">Each line is one real call on a Dormer desktop, with how long it took.</p>
            <ul className="mt-4 divide-y divide-ink/[0.07]">
              {steps.map((s) => (
                <li key={s.key} className="flex items-center gap-3 whitespace-nowrap py-3 text-[13px]">
                  <span
                    className={`grid h-6 w-6 flex-none place-items-center rounded-md text-[12px] ${s.status === "ok" ? "bg-[#1f7a58]/12 text-[#1f7a58]" : s.status === "error" ? "bg-crimson/10 text-crimson" : "bg-ink/5 text-ink/40"}`}
                    aria-label={s.status === "ok" ? "passed" : s.status === "error" ? "failed" : s.status}
                  >
                    {s.status === "ok" ? "✓" : s.status === "error" ? "✗" : "…"}
                  </span>
                  <span className="truncate text-ink/85">{s.label}</span>
                  <span className="hidden font-mono text-[12px] text-ink/40 sm:inline">{s.tool}</span>
                  <span className="tnum ml-auto font-mono text-[12.5px] text-ink/60">{s.ms != null ? `${(s.ms / 1000).toFixed(1)}s` : ""}</span>
                </li>
              ))}
              {!steps.length && (
                <li className="py-3 text-[13.5px] text-ink/50">
                  {run === undefined ? "Reading the latest run…" : down ? "The demo did not answer. Retrying every 15 seconds." : <>No public run yet. <a href={LINKS.demo} className="text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">Start the first one</a> and it shows up here.</>}
                </li>
              )}
            </ul>
          </div>

          <div className="lg flex flex-col p-5 sm:p-6" style={{ ["--r" as string]: "26px" }}>
            <p className="micro text-crimson">Agents · MCP</p>
            <h3 className="mt-3 text-[22px] font-semibold leading-[1.15] tracking-[-0.02em]">Your agent calls you when it needs a hand.</h3>
            <p className="mt-3 text-[14px] leading-relaxed text-ink/60">
              Dormer ships 13 MCP tools: browser, shell, files, clicks, typing, screenshots, snapshots, and request_human, which asks you to take over for a login or a 2FA code.
            </p>
            <div className="mt-5 rounded-[16px] bg-ink p-4 ring-1 ring-ink/10">
              <p className="text-[12px] text-bone/50">Claude Code</p>
              <code className="mt-1.5 block select-all break-all font-mono text-[13px] text-[#f4c6cb]">{command}</code>
            </div>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              <button type="button" className="pill pill-sm pill-solid" onClick={async () => { if (await copyText(command)) { setCopied(true); setTimeout(() => setCopied(false), 1500) } }}>
                {copied ? "Copied" : "Copy command"}
              </button>
              <a href="#start" className="pill pill-sm pill-glass lg" style={{ ["--r" as string]: "12px" }}>Other clients</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
