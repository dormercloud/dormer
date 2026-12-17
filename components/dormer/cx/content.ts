// Every word and number on the landing page. Figures come from the Dormer engine
// (lib/plans.ts, lib/desktop-idle.ts, the MCP tools in server/), so the page never says more than the engine does.
import { DESKTOP_IDLE_MINUTES } from "@/lib/desktop-idle"
import { PLAN_CATALOG } from "@/lib/plans"

const FREE = PLAN_CATALOG.free

export const ENGINE = {
  idleMinutes: DESKTOP_IDLE_MINUTES, // a quiet desktop pauses after this
  sessionMinutes: FREE.sandboxTimeoutSeconds / 60,
  freeCalls: FREE.dailyMcpCallsLimit ?? 0,
  snapshots: [PLAN_CATALOG.free.maxSnapshots, PLAN_CATALOG.personal.maxSnapshots, PLAN_CATALOG.team.maxSnapshots] as const,
  auditDays: FREE.auditRetentionDays,
  tools: 13, // 10 desktop_* tools + request_human, check_human_status, submit_code
} as const

export const LINKS = {
  docs: "/docs",
  demo: "/demo",
  links: "/links",
  desktop: "/desktop",
  signIn: "/auth/sign-in?redirectTo=%2Fdesktop",
} as const

export const MENU = [
  { label: "Overview", href: "#top", note: "What Dormer is" },
  { label: "Principles", href: "#principles", note: "How the desktop is kept" },
  { label: "Focus", href: "#focus", note: "Desktop, address, watch, take over" },
  { label: "Stack", href: "#stack", note: "What a desktop is made of" },
  { label: "Specification", href: "#spec", note: "Every limit the engine enforces" },
  { label: "Connect", href: "#start", note: "Add Dormer to your client" },
  { label: "Live", href: "#live", note: "The latest public run" },
] as const

export const MENU_LINKS = [
  { label: "Live demo", href: LINKS.demo },
  { label: "Docs", href: LINKS.docs },
  { label: "Desktop", href: LINKS.desktop },
  { label: "Official links", href: LINKS.links },
] as const

export const HERO = {
  label: "Cloud desktop for AI agents",
  headline: ["A Desktop", "That Stays"],
  body: "Your agent gets its own Linux desktop, with a browser, a terminal and a disk, on one MCP address. It stays signed in between runs. Watch it live, and take over when it calls.",
  cta: { label: "Connect your agent", href: "#start" },
} as const

export const PRINCIPLES = {
  label: "01 · Principles",
  headline: "Built to Stay",
  points: [
    { title: "Its own machine.", text: "Every agent gets a separate Linux desktop in the cloud, never your laptop. Your keys, files and browser sessions stay where they are." },
    { title: "It keeps its place.", text: `A quiet desktop pauses after ${DESKTOP_IDLE_MINUTES} minutes. It wakes with the same tabs, cookies, files and notes, so the agent never signs in twice.` },
    { title: "You keep the window.", text: "Watch its real screen from any browser tab. When it needs a login or a 2FA code, take over, then hand it back." },
  ],
} as const

export type FocusIcon = "desktop" | "address" | "watch" | "helm"
export const FOCUS = {
  label: "02 · Focus",
  headline: "Focus",
  items: [
    { icon: "desktop" as FocusIcon, title: "One desktop per agent", text: ["X11, Chromium, a terminal and a persistent /home, in a hardware-isolated sandbox.", "It belongs to one person, or to one team."] },
    { icon: "address" as FocusIcon, title: "One MCP address", text: ["Paste one URL into Claude, Codex, Cursor or any MCP client. Nothing to install.", "Sign in once with OAuth. No token to copy."] },
    { icon: "watch" as FocusIcon, title: "Watch it live", text: ["The desktop streams over noVNC to any browser tab.", "Every tool call lands in an audit log you can read back."] },
    { icon: "helm" as FocusIcon, title: "Take over", text: ["Take the mouse and keyboard for a login or a 2FA prompt.", "Hand it back and the agent carries on from the same screen."] },
  ],
} as const

/** The glass slabs in the stack carousel, in scroll order. */
export const STACK = {
  label: "03 · Stack",
  headline: "What a Desktop Is Made Of",
  items: [
    { badge: "X11", layer: "Desktop", face: "Linux desktop", spec: "X11 · one per agent", icon: "box", title: "Linux desktop", text: "A full GUI desktop of its own, isolated from every other one." },
    { badge: "CHROMIUM", layer: "Browser", face: "Chromium", spec: "stays signed in", icon: "globe", title: "Chromium", text: "A real browser whose cookies and tabs survive every pause." },
    { badge: "SHELL", layer: "Terminal", face: "Shell", spec: "desktop_shell", icon: "prompt", title: "Terminal", text: "Run any command, install any tool, read what it printed." },
    { badge: "HOME", layer: "Disk", face: "/home", spec: "kept between runs", icon: "disk", title: "Persistent /home", text: "Files and notes on disk, there again when the desktop wakes." },
    { badge: "MCP", layer: "Protocol", face: "MCP over HTTP", spec: `${ENGINE.tools} desktop tools`, icon: "chain", title: "One MCP address", text: "Browser, shell, files, clicks, typing, screenshots and a call for you, as tools." },
    { badge: "OAUTH", layer: "Access", face: "OAuth", spec: "sign in once", icon: "key", title: "OAuth sign-in", text: "Your client signs in with your account. No API key to paste." },
    { badge: "NOVNC", layer: "Watch", face: "noVNC", spec: "any browser tab", icon: "eye", title: "Live view", text: "Watch the real screen, and take over when it asks." },
    { badge: "SNAPSHOT", layer: "Memory", face: "Snapshots", spec: `up to ${ENGINE.snapshots[2]} saved`, icon: "shield", title: "Snapshots", text: "Save the whole desktop and roll back to it later." },
  ],
} as const

export const SPEC = {
  label: "04 · Specification",
  headline: "Desktop Specification",
  rows: [
    { k: "Idle pause", v: `${ENGINE.idleMinutes} min`, d: "A desktop with nothing to do pauses, and keeps everything." },
    { k: "Session", v: `${ENGINE.sessionMinutes} min`, d: "Longest run before the sandbox is paused and resumed." },
    { k: "Free calls", v: `${ENGINE.freeCalls} / day`, d: "MCP tool calls on the Free plan. Paid plans have no cap." },
    { k: "Snapshots", v: `${ENGINE.snapshots[0]} · ${ENGINE.snapshots[1]} · ${ENGINE.snapshots[2]}`, d: "Saved desktops on Free, Personal and Team." },
    { k: "Audit log", v: `${ENGINE.auditDays} days`, d: "Every tool call, kept for reading back. 90 days on Team." },
    { k: "Watch", v: "Any tab", d: "Live view over noVNC. Teams can share watching and takeover." },
    { k: "Chain", v: "Robinhood", d: "Where $DORMER lives." },
  ],
  anchors: [] as { node: number; title: string; sub: string }[],
} as const

export const WARP = {
  title: "Your desktop, kept.",
  body: "Tabs, files and sign-ins stay where your agent left them, through every pause.",
} as const

export const START = {
  label: "05 · Connect",
  headline: "Connect Your Agent",
  body: [
    "Pick the client your agent runs in. The panel shows the exact line or file to add, with your Dormer address already in it.",
    "The first call asks you to sign in to Dormer in the browser. After that your agent has its desktop, and it stays signed in between runs.",
  ],
  submit: "Copy",
} as const

export const LIVE = {
  label: "06 · Live",
  headline: "Running in the Open",
  body: "The public demo wakes a real Dormer desktop and runs its tools in front of you. This is the latest run, step by step, read from the engine.",
} as const

export const FOOTER = {
  statement: ["A desktop that stays.", "Watched live, yours to steer."],
  origin: "Named for the window in the roof: a light left on while you sleep, and your agent still at work.",
  copyright: `© ${new Date().getFullYear()} Dormer.`,
} as const
