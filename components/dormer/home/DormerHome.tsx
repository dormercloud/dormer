"use client"

// The Dormer landing. Section for section it follows the house layout (hero, two-up intro with a large photo,
// three recordings, four photo cards, three steps with an attached box, a live panel, what runs where, measured,
// CLI, roadmap, pricing, token, closing band). Every limit it states comes from the engine (lib/plans.ts and
// lib/desktop-idle.ts through ENGINE), so the page never says more than the engine does.
import { useEffect, useMemo, useRef, useState } from "react"

import { ENGINE, LINKS } from "@/components/dormer/cx/content"
import { BRAND } from "@/lib/brand"
import { GITHUB_REPO_URL, NPM_PACKAGE_URL, X_HANDLE } from "@/lib/official-links"

type Tok = { retired?: string[]; launchAt?: number; buy?: string | null; explorer?: string; deadBalance?: string | null; supply?: string | null; burns?: { tx?: string; amount?: string }[] }
type Client = { id: string; name: string; summary: string; snippets: { filename: string; code: string }[] }

const IMG = (n: string) => `/home/${n}.jpg`

function Mark({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/dormer-logo-512.jpg" alt="" aria-hidden className={"mk " + (className ?? "")} />
}
const Ico = {
  x: <svg viewBox="0 0 24 24"><path fill="currentColor" d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.3 4.7H5.5l11.2 14.5z" /></svg>,
  gh: <svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 2.9.8.1-.7.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.7 9.7 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z" /></svg>,
  doc: <svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" strokeWidth="2" d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7" /></svg>,
  copy: <svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" strokeWidth="2" d="M8 8h12v12H8zM4 16V4h12" /></svg>,
  max: <svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" strokeWidth="2" d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></svg>,
}
const Ticks = () => (<><i className="tk a" /><i className="tk b" /><i className="tk c" /><i className="tk d" /></>)

const NODES_L = [["Browser", "M2 4h12v9H2zM2 7h12"], ["Terminal", "M3 5l3 3-3 3M8 11h5"], ["Disk", "M3 4h10v8H3zM5 9h6"]] as const
const NODES_R = [["MCP address", "M5 8h6M8 5v6M2 8a6 6 0 1 0 12 0A6 6 0 1 0 2 8"], ["Live view", "M1 8s3-5 7-5 7 5 7 5-3 5-7 5-7-5-7-5zM8 6a2 2 0 1 0 0 4 2 2 0 1 0 0-4"], ["Take over", "M5 3v7l2-2 2 4 2-1-2-4h3z"]] as const
const WORKS = ["Claude Code", "Codex", "Cursor", "Gemini CLI", "VS Code", "Windsurf"]

export function DormerHome({ mcp, clients }: { mcp: string; clients: Client[] }) {
  const [ca, setCa] = useState<string | null>(null)
  const [tok, setTok] = useState<Tok>({})
  const [now, setNow] = useState(0)
  const [pick, setPick] = useState(clients[0]?.id ?? "")
  const [tab, setTab] = useState(0)
  const [copied, setCopied] = useState("")
  const [big, setBig] = useState<string | null>(null)
  const [ny, setNy] = useState("--:--")
  const root = useRef<HTMLDivElement>(null)
  const client = useMemo(() => clients.find((c) => c.id === pick) ?? clients[0], [clients, pick])
  const snip = client?.snippets[Math.min(tab, (client?.snippets.length ?? 1) - 1)]

  useEffect(() => {
    fetch("/token.json", { cache: "no-store" }).then((r) => r.json()).then((j) => { setCa(j?.ca || null); setTok(j || {}) }).catch(() => {})
    const tick = () => setNy(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }))
    tick(); const t = setInterval(() => { tick(); setNow(Date.now()) }, 1000); setNow(Date.now())
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target) } }), { rootMargin: "0px 0px -8% 0px" })
    root.current?.querySelectorAll(".rv").forEach((el) => io.observe(el))
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setBig(null) }
    addEventListener("keydown", key)
    return () => { clearInterval(t); io.disconnect(); removeEventListener("keydown", key) }
  }, [])

  const copy = async (text: string, what: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(""), 1600) } catch { /* the text stays selectable */ }
  }
  const left = !ca && tok.launchAt && now && tok.launchAt > now ? tok.launchAt - now : 0
  const cd = left ? [Math.floor(left / 864e5), Math.floor(left / 36e5) % 24, Math.floor(left / 6e4) % 60, Math.floor(left / 1e3) % 60] : null
  const cdText = cd ? `${cd[0] ? cd[0] + "d " : ""}${String(cd[1]).padStart(2, "0")}:${String(cd[2]).padStart(2, "0")}:${String(cd[3]).padStart(2, "0")}` : ""
  const num = (v?: string | null) => (v == null ? "–" : Number(v).toLocaleString("en-US", { maximumFractionDigits: 0 }))
  const burnedPct = tok.deadBalance && tok.supply ? (100 * Number(tok.deadBalance)) / Number(tok.supply) : null
  // Name the launchpad from the Buy link Studio set (Pons by default).
  const venue = (() => { try { const h = new URL(tok.buy || "").hostname.replace(/^www\./, ""); return h.includes("ponsfamily") ? "Pons" : h } catch { return "Pons" } })()
  const short = ca ? `${ca.slice(0, 6)}…${ca.slice(-4)}` : "at launch"
  const xHref = X_HANDLE ? `https://x.com/${X_HANDLE}` : "#"

  return (
    <div className="nh" ref={root}>
      {/* 01 · hero */}
      <header className="nh-hero" id="top">
        <div className="hero-bg" style={{ backgroundImage: `url(${IMG("hero")})` }} /><div className="hero-shade" />
        <nav className="nav wrap">
          <a className="brand" href="#top"><Mark />{BRAND.name}</a>
          <div className="seg">
            <a className="on" href="#top">Overview</a><a href="#intro">How it works</a><a href="#connect">Connect</a><a href="#spec">Specification</a><a href="#roadmap">Roadmap</a><a href="#pricing">Pricing</a><a href="#token">Token</a>
          </div>
          <div className="right">
            <button className="ca" onClick={() => ca && copy(ca, "ca")}><span>CA</span><i /><b>{copied === "ca" ? "copied" : short}</b>{Ico.copy}</button>
            <a className="ib" href={xHref} aria-label="X">{Ico.x}</a>
            <a className="ib" href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" aria-label="GitHub">{Ico.gh}</a>
            <a className="ib" href={LINKS.docs} aria-label="Docs">{Ico.doc}</a>
            {ca && tok.buy ? <a className="btn amber navbuy" href={tok.buy!} target="_blank" rel="noopener noreferrer">Buy {BRAND.ticker}</a> : null}
            <a className="btn white navdesk" href={LINKS.desktop}>Open your desktop</a>
          </div>
        </nav>
        <div className="hero-in wrap">
          <span className="kick"><i />Cloud desktop for AI agents · Robinhood Chain</span>
          <h1>You sleep.<br />Your agent keeps working.</h1>
          <p className="nh-lead">Your agent gets its own Linux desktop in the cloud, with a browser, a terminal and a disk, on one MCP address. It stays signed in between runs and keeps its place through every pause. Watch it live, and take over when it calls.</p>
          <div className="ctas">{ca && tok.buy ? <a className="btn amber" href={tok.buy!} target="_blank" rel="noopener noreferrer">Buy {BRAND.ticker} on {venue}</a> : null}<a className={"btn " + (ca && tok.buy ? "glass" : "white")} href="#connect">Connect your agent</a>{ca && tok.buy ? null : <a className="btn glass" href={LINKS.desktop}>Open your desktop</a>}</div>
          {ca ? <button className="cabar" onClick={() => copy(ca, "cab")}><span>CA</span><code>{ca}</code><b>{copied === "cab" ? "COPIED" : "COPY"}</b></button> : null}
          {!ca && tok.retired?.length ? <p className="retired">Not ours: <code>{tok.retired.map((r) => `${r.slice(0, 6)}…${r.slice(-4)}`).join(", ")}</code> is a retired first launch. Don't buy it; the real CA appears here at launch.</p> : null}
          <div className="strip">{cdText ? <><b className="cd">$DORMER launches in {cdText}</b> ·</> : ca && tok.buy ? <><b>$DORMER is live</b> · <a href={tok.buy} target="_blank" rel="noopener noreferrer">buy on {venue}</a> ·</> : null}<b>One MCP address</b> {ENGINE.tools} desktop tools · <a href="#spec">pauses after {ENGINE.idleMinutes} min, keeps everything</a> · <a href={LINKS.docs}>setup guides</a> · <a href="#where">what runs where</a></div>
          <div className="diagram" aria-hidden>
            <svg className="wires" viewBox="0 0 680 250" preserveAspectRatio="none">
              <path d="M136 30 H200 V95 H262" /><path d="M136 125 H262" /><path d="M136 220 H200 V155 H262" />
              <path d="M544 30 H480 V95 H418" /><path d="M544 125 H418" /><path d="M544 220 H480 V155 H418" />
              <path className="flow" d="M136 30 H200 V95 H262" /><path className="flow" style={{ animationDelay: "-1.2s" }} d="M544 125 H418" /><path className="flow" style={{ animationDelay: "-2.1s" }} d="M136 220 H200 V155 H262" />
            </svg>
            {NODES_L.map(([t, d], i) => <div key={t} className="node" style={{ left: 0, top: 14 + i * 95 }}><span><svg viewBox="0 0 16 16"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.4" /></svg></span>{t}</div>)}
            {NODES_R.map(([t, d], i) => <div key={t} className="node" style={{ right: 0, top: 14 + i * 95 }}><span><svg viewBox="0 0 16 16"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.4" /></svg></span>{t}</div>)}
            <div className="core"><i /><i /><i /><i /><Mark /></div>
          </div>
          <div className="tracks"><span>WORKS WITH</span>{WORKS.map((w) => <b key={w}>{w}</b>)}<b>+ any MCP client</b></div>
        </div>
      </header>

      <main>
        {/* 02 · intro: large photo + three cards */}
        <section className="sec" id="intro">
          <div className="wrap">
            <div className="head rv"><div><div className="label"><i />v1 · the engine</div><h2>One desktop.<br />One address.</h2></div><p>Every agent gets a desktop of its own, never your laptop. Paste one address into your MCP client, sign in once, and it has a browser, a terminal and a disk that stay where it left them.</p></div>
            <div className="photo-xl rv"><img src={IMG("desk")} alt="" loading="lazy" /><div className="clock-ov"><div><span>YOUR TIME</span><b>{ny}</b></div><div><span>YOUR AGENT&apos;S DESKTOP</span><b>AWAKE · 24/7</b></div></div></div>
            <div className="grid g3 ticks rv">
              <div className="cell"><div className="eyebrow">Its own machine · microVM</div><h3>A Linux desktop of its own</h3><p>X11, a real Chromium, a terminal and a persistent /home, in a hardware-isolated sandbox. Your keys, files and sessions stay on your machine.</p></div>
              <div className="cell"><div className="eyebrow">One address · OAuth</div><h3>{ENGINE.tools} tools on one MCP URL</h3><p>Browser, shell, files, clicks, typing, screenshots and a call for you, as tools. Your client signs in with your account; no API key to paste.</p></div>
              <div className="cell"><div className="eyebrow">Check it yourself</div><h3>Open source, end to end</h3><p>The engine, the desktop image and the CLI are public. Read how a desktop boots, what each tool does and where every call is logged.</p></div>
              <Ticks />
            </div>
            <div className="btns rv"><a className="btn ink" href="#connect">Connect your agent</a><a className="btn out" href="#where">What runs where</a><a className="btn out" href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">Read the code</a></div>
          </div>
        </section>

        {/* 03 · recordings */}
        <section className="sec">
          <div className="wrap">
            <div className="head rv"><div><div className="label"><i />New · Dormer v1</div><h2>Watch it work.<br />Step in when it calls.</h2></div><p>Captured from the Dormer engine running locally. The console, the connect panel and the address are the real app, not a mock-up.</p></div>
            <div className="grid g3 ticks rv">
              {[
                ["shot-desktop", "The desktop console", "Start, pause and watch your agent's desktop. Every tool call it makes lands in the audit log beside the screen."],
                ["shot-connect", "Connect any client", "Pick the client your agent runs in. The panel shows the exact line or file to add, with your address already in it."],
                ["shot-docs", "A guide for every client", "Claude Code, Codex, Cursor, Gemini CLI, VS Code, Windsurf and more, each with its own setup steps."],
              ].map(([img, t, p], i) => (
                <div className="cell rec" key={img}>
                  <button className="shot" onClick={() => setBig(`/home/${img}.png`)}><img src={`/home/${img}.png`} alt={t} loading="lazy" /><span className="wl">{Ico.max}Watch larger</span></button>
                  <div className="n">0{i + 1}</div><h3>{t}</h3><p>{p}</p>
                </div>
              ))}
              <Ticks />
            </div>
            <div className="btns rv"><a className="btn ink" href={LINKS.desktop}>Open your desktop</a><a className="btn out" href={LINKS.docs}>Setup guides</a><a className="btn out" href="#spec">Specification</a></div>
          </div>
        </section>

        {/* 04 · four photo cards */}
        <section className="sec">
          <div className="wrap">
            <div className="center rv"><div className="label"><i />Built for the night shift</div><h2>Everything your agent needs, on one desktop.</h2><p>No daemon on your laptop, no browser profile to share. The desktop lives in the cloud; you watch it from any tab.</p></div>
            <div className="grid g4 ticks rv">
              {[
                ["f1", "It stays signed in", "Cookies, tabs and sessions survive every pause, so the agent never logs in twice."],
                ["servers", "It keeps its place", `A quiet desktop pauses after ${ENGINE.idleMinutes} minutes and wakes with the same tabs, files and notes.`],
                ["f3", "Watch it live", "The real screen streams over noVNC to any browser tab. Every tool call is logged."],
                ["f4", "Take over", "Take the mouse and keyboard for a login or a 2FA code, then hand it back."],
              ].map(([img, t, p]) => <div className="cell pc" key={t}><img src={IMG(img)} alt="" loading="lazy" /><h3>{t}</h3><p>{p}</p></div>)}
              <Ticks />
            </div>
          </div>
        </section>

        {/* 05 · three steps + attached address box */}
        <section className="sec">
          <div className="wrap">
            <div className="head rv"><div><div className="label"><i />How it works · three steps</div><h2>From your client<br />to its desktop.</h2></div><p>The first call opens a sign-in in your browser. After that your agent has its desktop, and it stays signed in between runs.</p></div>
            <div className="grid g3 ticks rv">
              <div className="cell rec"><div className="mock"><div className="bar"><i /><i /><i /><em>your client</em></div><div className="ln"><span>transport</span><span>http</span></div><div className="ln"><span>address</span><span className="hl">{mcp.replace(/^https?:\/\//, "")}</span></div><div className="ln"><span>auth</span><span>OAuth</span></div><div className="ln"><span>install</span><span>nothing</span></div></div><div className="n">01</div><h3>Paste one address</h3><p>Add the MCP address to Claude Code, Codex, Cursor or any MCP client. The panel below shows the exact line.</p></div>
              <div className="cell rec"><div className="mock"><div className="bar"><i /><i /><i /><em>first call</em></div><div className="ln"><span>sign in</span><span className="hl">browser · once</span></div><div className="ln"><span>desktop</span><span>boots or resumes</span></div><div className="ln"><span>tools</span><span>{ENGINE.tools}</span></div><div className="ln"><span>free calls</span><span>{ENGINE.freeCalls} / day</span></div></div><div className="n">02</div><h3>Sign in once</h3><p>Your client opens a sign-in. No token to copy. The agent then has a desktop of its own, booted or resumed.</p></div>
              <div className="cell rec"><div className="mock"><div className="bar"><i /><i /><i /><em>you</em></div><div className="ln"><span>watch</span><span className="hl">any browser tab</span></div><div className="ln"><span>take over</span><span>mouse + keyboard</span></div><div className="ln"><span>idle pause</span><span>{ENGINE.idleMinutes} min</span></div><div className="ln"><span>audit log</span><span>{ENGINE.auditDays} days</span></div></div><div className="n">03</div><h3>Watch and take over</h3><p>Open the desktop in any tab. When it asks for a login or a 2FA code, take the controls, then hand them back.</p></div>
              <i className="tk a" /><i className="tk b" />
            </div>
            <div className="scanbox ticks rv">
              <div><h3>Your MCP address</h3><p>The same address works in every client. The first call asks you to sign in to {BRAND.name} in the browser; nothing is stored on your machine.</p></div>
              <div><label>MCP address</label><div className="r"><input readOnly value={mcp} onFocus={(e) => e.currentTarget.select()} /><button className="btn ink sm" onClick={() => copy(mcp, "mcp")}>{copied === "mcp" ? "Copied" : "Copy"}</button></div></div>
              <i className="tk c" /><i className="tk d" />
            </div>
          </div>
        </section>

        {/* 06 · live panel: connect */}
        <section className="sec" id="connect">
          <div className="wrap">
            <div className="head rv"><div><div className="label"><i />Connect · {clients.length} clients</div><h2>Connect it<br />before you sleep.</h2></div><p>Pick the client your agent runs in. The panel shows the exact command or file to add, with your {BRAND.name} address already in it.</p></div>
            <div className="nh-panel ticks rv">
              <div className="ph"><div><div className="eyebrow">Setup · {client?.name}</div><h3>Add {BRAND.name} to {client?.name}</h3><p className="sub">{client?.summary}</p></div><span className="tag open">ONE ADDRESS</span></div>
              <div className="chips">{clients.map((c) => <button key={c.id} className={"chip" + (c.id === client?.id ? " on" : "")} onClick={() => { setPick(c.id); setTab(0) }}>{c.name}</button>)}</div>
              {client && client.snippets.length > 1 && <div className="tabs">{client.snippets.map((s, i) => <button key={s.filename} className={i === tab ? "on" : ""} onClick={() => setTab(i)}>{s.filename}</button>)}</div>}
              <div className="code"><div className="code-h"><span>{snip?.filename}</span><button onClick={() => snip && copy(snip.code, "snip")}>{copied === "snip" ? "COPIED" : "COPY"}</button></div><pre>{snip?.code}</pre></div>
              <p className="foot">Sign-in is OAuth in your client. No API key goes in a file. Full steps for every client are in the <a href={LINKS.docs}>setup guides</a>.</p>
              <Ticks />
            </div>
          </div>
        </section>

        {/* 07 · what runs where */}
        <section className="sec" id="where">
          <div className="wrap split rv">
            <div><h3 className="h3l">What runs where</h3><p className="muted">Your laptop runs nothing but your MCP client. The desktop, its browser and its disk live in an isolated microVM; the {BRAND.name} server only starts, pauses and logs it.</p></div>
            <table className="tbl where">
              <thead><tr><th /><th>Your laptop</th><th>Agent desktop</th><th>{BRAND.name} server</th><th>Your browser tab</th></tr></thead>
              <tbody>
                <tr className="hi"><td>Agent actions<small>{ENGINE.tools} MCP tools</small></td><td className="no">–</td><td className="yes">✓</td><td className="yes">✓</td><td className="no">–</td></tr>
                <tr><td>Sign-ins and cookies<small>kept through every pause</small></td><td className="no">–</td><td className="yes">✓</td><td className="no">–</td><td className="no">–</td></tr>
                <tr><td>Files and notes<small>persistent /home</small></td><td className="no">–</td><td className="yes">✓</td><td className="no">–</td><td className="no">–</td></tr>
                <tr><td>Live view<small>noVNC stream</small></td><td className="no">–</td><td className="yes">✓</td><td className="yes">✓</td><td className="yes">✓</td></tr>
                <tr><td>Audit log<small>every tool call</small></td><td className="no">–</td><td className="no">–</td><td className="yes">✓</td><td className="yes">✓</td></tr>
                <tr><td>Your keys and files<small>never leave your machine</small></td><td className="yes">✓</td><td className="no">–</td><td className="no">–</td><td className="no">–</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 08 · measured */}
        <section className="sec" id="spec">
          <div className="wrap">
            <div className="head rv"><div><div className="label"><i />Specification</div><h2>Limits from the engine,<br />not a pitch.</h2></div><p>Every figure is read from the engine&apos;s own plan table and idle timer, the same values the server enforces.</p></div>
            <div className="grid g4 ticks meas rv">
              <div className="cell"><div className="big">{ENGINE.idleMinutes}<small>min</small></div><h3>Idle pause</h3><p>A desktop with nothing to do pauses, and keeps everything.</p></div>
              <div className="cell"><div className="big">{ENGINE.sessionMinutes}<small>min</small></div><h3>Session</h3><p>Longest run before the sandbox is paused and resumed.</p></div>
              <div className="cell"><div className="big">{ENGINE.freeCalls}<small>/ day</small></div><h3>Free calls</h3><p>MCP tool calls on the Free plan. Paid plans have no cap.</p></div>
              <div className="cell"><div className="big">{ENGINE.snapshots.join(" · ")}</div><h3>Snapshots</h3><p>Saved desktops on Free, Personal and Team. Audit log kept {ENGINE.auditDays} days.</p></div>
              <Ticks />
            </div>
          </div>
        </section>

        {/* 09 · cli */}
        <section className="sec" id="cli">
          <div className="wrap split rv">
            <div><div className="label"><i />CLI</div><h3 className="h3l">Connect from your terminal.</h3><p className="muted">Pick a client with the arrow keys and {BRAND.name.toLowerCase()}-cli adds the address for you, or prints the config and changes nothing. <code>doctor</code> shows which clients are installed and connected.</p><a className="btn ink sm" href={NPM_PACKAGE_URL} target="_blank" rel="noopener noreferrer" style={{ marginTop: 22 }}>&gt;_ dormer-cli on npm</a><a className="btn out sm" href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" style={{ marginTop: 22, marginLeft: 10 }}>GitHub</a></div>
            <pre className="term"><span className="p">$</span> npx dormer-cli{"\n"}<span className="g">? Connect which client?  › Claude Code</span>{"\n"}<span className="p">$</span> npx dormer-cli connect claude-code --dry-run{"\n"}<span className="a">claude mcp add --transport http dormer {mcp}</span>{"\n"}<span className="p">$</span> npx dormer-cli url{"\n"}<span className="g">{mcp}</span></pre>
          </div>
        </section>

        {/* 10 · roadmap */}
        <section className="sec" id="roadmap">
          <div className="wrap">
            <div className="head rv"><div><div className="label"><i />Roadmap</div><h2>Built in layers.<br />Desktop first.</h2></div><p>Phase 01 is the engine on this site. Nothing later is promised by a date; each phase ships only when it runs on real desktops.</p></div>
            <div className="grid g3 ticks road rv">
              <div className="cell pc"><img src={IMG("r1")} alt="" loading="lazy" /><div className="phase live">Phase 01 · engine ready</div><h3>Desktop</h3><p>A persistent Linux desktop per agent, one MCP address with OAuth, live view and takeover.</p><ul><li>{ENGINE.tools} desktop tools over MCP</li><li>Pause after {ENGINE.idleMinutes} min, wake as it was</li><li>Snapshots and a full audit log</li></ul></div>
              <div className="cell pc"><img src={IMG("r2")} alt="" loading="lazy" /><div className="phase">Phase 02 · not live yet</div><h3>Night shift</h3><p>Hand your agent a task list before you sleep and read what it did in the morning.</p><ul><li>Queued tasks that run while you are away</li><li>Morning report from the audit log</li><li>dormer-cli on npm</li></ul></div>
              <div className="cell pc"><img src={IMG("r3")} alt="" loading="lazy" /><div className="phase">Phase 03 · not live yet</div><h3>Holders</h3><p>Hold $DORMER in a linked wallet and your account moves up a plan.</p><ul><li>Wallet link in Settings</li><li>Plan from your $DORMER balance</li><li>Team desktops with handoff</li></ul></div>
              <Ticks />
            </div>
            <p className="note">No {BRAND.name} app, bot or browser extension is published. Do not install anything that claims to be ours unless it is announced on this site.</p>
          </div>
        </section>

        {/* 11 · pricing */}
        <section className="sec" id="pricing">
          <div className="wrap">
            <div className="head rv"><div><div className="label"><i />Pricing</div><h2>Free to start.<br />More for holders.</h2></div><p>The Free plan runs today. Personal and Team are planned for $DORMER holders: hold the amount in your own wallet, link it, and the plan follows. No staking, no lock.</p></div>
            <div className="grid g3 ticks tiers rv">
              <div className="cell"><h3>Free</h3><div className="price">0 <small>$DORMER needed</small></div><ul><li>One desktop for your agent</li><li>{ENGINE.freeCalls} MCP calls a day</li><li>{ENGINE.snapshots[0]} snapshots</li><li>Audit log for {ENGINE.auditDays} days</li></ul><a className="btn out full" href={LINKS.desktop}>Start free</a></div>
              <div className="cell feat"><h3>Personal</h3><div className="price">10M <small>$DORMER held</small></div><ul><li>No daily call cap</li><li>{ENGINE.snapshots[1]} snapshots</li><li>Watch from any tab</li></ul><a className="btn ink full" href="#roadmap">Ships with Phase 03</a></div>
              <div className="cell"><h3>Team</h3><div className="price">Soon</div><ul><li>Everything in Personal</li><li>{ENGINE.snapshots[2]} snapshots, 90-day audit</li><li>Shared watching and handoff</li></ul><a className="btn out full" href="#roadmap">Ships with Phase 03</a></div>
              <Ticks />
            </div>
            <p className="note">Proposed model. Only the Free plan runs today; the rest ship with the phases named, and thresholds can change before release. Holding $DORMER gives access to software features only; it is not an investment and carries no claim on anything.</p>
          </div>
        </section>

        {/* 12 · token */}
        <section className="sec" id="token">
          <div className="wrap tok rv">
            <div>
              <div className="label"><i />{BRAND.ticker} on {BRAND.chain}</div>
              <h2>Contract address<br />and chart</h2>
              <p className="muted">The token lives on Robinhood Chain (chain id 4663). Check the address below against the explorer before you interact with any contract that claims to be ours.</p>
              <div className="cabox ticks"><div className="eyebrow">{BRAND.ticker} contract · Robinhood Chain</div><div className="r"><code>{ca ?? "Posted here at launch"}</code><button className="copy" onClick={() => ca && copy(ca, "ca2")}>{copied === "ca2" ? "COPIED" : ca ? "COPY" : "SOON"}</button></div><Ticks /></div>
              {ca ? (<div className="burn"><div className="eyebrow">Burned forever</div><div className="bn">{num(tok.deadBalance)} {BRAND.ticker}</div><p>{burnedPct != null ? `${burnedPct.toFixed(2)}% of the supply sits at the dead address. ` : "Read from the dead address on Robinhood Chain. "}<a href={`${tok.explorer}/token/${ca}`} target="_blank" rel="noopener noreferrer">Check it on the explorer</a></p></div>) : (<div className="burn"><div className="eyebrow">{cdText ? "Launch" : "Supply"}</div><div className="bn">{cdText || `1,000,000,000 ${BRAND.ticker}`}</div><p>{cdText ? "The contract address appears here and in our pinned post at launch, nowhere else." : "Burns are shown here from the dead address once the token is live."}{tok.retired?.length ? <> Not ours: <code>{tok.retired.map((r) => `${r.slice(0, 6)}…${r.slice(-4)}`).join(", ")}</code> (a retired first launch).</> : null}</p></div>)}
              <div className="links">{ca && tok.buy ? <a className="buy" href={tok.buy} target="_blank" rel="noopener noreferrer">Buy {BRAND.ticker} on {venue} ↗</a> : null}<a href={ca ? `${tok.explorer}/token/${ca}` : "#token"} target={ca ? "_blank" : undefined} rel="noopener noreferrer">{BRAND.ticker} on the explorer</a><a href={LINKS.docs}>Connect your agent</a><a href={NPM_PACKAGE_URL} target="_blank" rel="noopener noreferrer">dormer-cli on npm</a><a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">Source code on GitHub</a></div>
            </div>
            <div className="tokimg"><img src={IMG("token")} alt="" loading="lazy" /><div className="ov"><Mark />{ca && tok.buy ? <a className="btn amber" href={tok.buy!} target="_blank" rel="noopener noreferrer">Open the chart on {venue} ↗</a> : <p>The chart link appears here once the token is live.</p>}</div></div>
          </div>
        </section>
      </main>

      {/* 13 · closing band + footer */}
      <div className="cta">
        <div className="cta-bg" style={{ backgroundImage: `url(${IMG("cta")})` }} /><div className="cta-shade" />
        <div className="wrap cta-in rv">
          <div><div className="label lt"><i />Start tonight</div><h2>Give it a desk.<br />Get some sleep.</h2></div>
          <div className="ctas"><a className="btn white" href="#connect">Connect your agent</a><a className="btn glass" href={LINKS.desktop}>Open your desktop</a></div>
        </div>
        <footer className="wrap"><a className="fb" href="#top"><Mark /><u>{BRAND.name}</u></a><a className="ib" href={xHref} aria-label="X">{Ico.x}</a><a className="ib" href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" aria-label="GitHub">{Ico.gh}</a><a className="ib" href={LINKS.docs} aria-label="Docs">{Ico.doc}</a><p>Cloud desktops for AI agents · Robinhood Chain · Phase 01 engine. Open source at github.com/dormercloud/dormer, built on the Fenestra engine (MIT / Apache-2.0). Not financial advice.</p></footer>
      </div>

      {big && <div className="lb" onClick={() => setBig(null)}><button aria-label="Close">×</button><img src={big} alt="" /></div>}
    </div>
  )
}
