"use client"
// This visit, kept like a Dormer desktop: awake while you are here, paused after the real idle window
// (lib/desktop-idle.ts), and resumed exactly where it stopped. The cube in the scene turns one layer per awake second,
// so a pause freezes it mid-turn and a resume carries on from the same state.
import { useCallback, useEffect, useRef, useState } from "react"
import { ENGINE } from "./content"
import { stage } from "./stage"

const IDLE_S = ENGINE.idleMinutes * 60
const clock = (s: number) => [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":")
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`

export function HeroIdle() {
  const [awake, setAwake] = useState(0) // seconds awake, across pauses
  const [quiet, setQuiet] = useState(0) // seconds since the last pointer, key or scroll
  const [paused, setPaused] = useState<null | { at: number; why: "you" | "idle" }>(null)
  const acc = useRef(0)
  const since = useRef(Date.now())
  const lastAct = useRef(Date.now())

  const pause = useCallback((why: "you" | "idle") => {
    acc.current += Math.floor((Date.now() - since.current) / 1000)
    setAwake(acc.current)
    setPaused({ at: acc.current, why })
  }, [])

  const resume = () => {
    since.current = Date.now()
    lastAct.current = Date.now()
    setQuiet(0)
    setPaused(null)
  }

  useEffect(() => {
    stage.meter.running = !paused
    if (paused) return
    const id = setInterval(() => {
      const s = acc.current + Math.floor((Date.now() - since.current) / 1000)
      setAwake(s)
      stage.meter.tick = s
      const q = Math.floor((Date.now() - lastAct.current) / 1000)
      setQuiet(q)
      if (q >= IDLE_S) pause("idle")
    }, 250)
    return () => clearInterval(id)
  }, [paused, pause])

  useEffect(() => {
    const act = () => { lastAct.current = Date.now() }
    const evs = ["pointermove", "keydown", "wheel", "touchstart"] as const
    evs.forEach((e) => window.addEventListener(e, act, { passive: true }))
    return () => { evs.forEach((e) => window.removeEventListener(e, act)); stage.meter.running = true }
  }, [])

  const left = Math.max(0, IDLE_S - quiet)
  // the fuse: one square per minute of the idle window, lit while that minute is still ahead of the pause
  const mins = ENGINE.idleMinutes
  const litMinutes = paused ? 0 : left / 60

  return (
    <div className="hero-idle idle" data-paused={paused ? "" : undefined}>
      <div className="idle-top">
        <span className={paused ? "idle-dot idle-dot--off" : "live-dot"} />
        <span>{paused ? "Visit paused, kept as it was" : "This visit, awake"}</span>
      </div>
      <div className="idle-row">
        <span className="idle-clock tnum" aria-label={`${awake} seconds awake`}>{clock(awake)}</span>
        <button type="button" onClick={paused ? resume : () => pause("you")} className="idle-btn"
          aria-label={paused ? "Resume this visit" : "Pause this visit"} title={paused ? "Resume" : "Pause"}>
          {paused
            ? <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden><path d="M4.5 2.8v10.4L13 8z" /></svg>
            : <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden><rect x="3.5" y="2.8" width="3" height="10.4" rx=".6" /><rect x="9.5" y="2.8" width="3" height="10.4" rx=".6" /></svg>}
        </button>
      </div>
      <div className="idle-fuse" role="img" aria-label={paused ? "Paused" : `Pauses after ${mmss(left)} of quiet`}>
        <span className="idle-cells">
          {Array.from({ length: mins }, (_, i) => {
            const fill = Math.max(0, Math.min(1, litMinutes - i))
            return <i key={i} style={{ ["--f" as string]: fill }} />
          })}
        </span>
        <span className="idle-left tnum">{paused ? "paused" : <>pauses in <b>{mmss(left)}</b></>}</span>
      </div>
      <p className="idle-note">
        {paused
          ? "The cube stopped mid-turn. Resume and it carries on from the same state, the way a desktop wakes with its tabs and files."
          : `The cube turns one layer per second you are here. Each square is a minute of quiet left before this visit pauses, like a Dormer desktop after ${mins} idle minutes.`}
      </p>
    </div>
  )
}
