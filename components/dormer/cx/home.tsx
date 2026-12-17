"use client"
// The landing page: the 3D scene, the pointer torch and the scrolling sections. The tile intro (Intro.tsx) is off for now.
// Engine data (MCP address, client guides, token, session) comes in from the server page and the session hook.
import dynamic from "next/dynamic"
import { useEffect } from "react"
import { useStart } from "@/components/dormer/site/chrome"
import { BRAND } from "@/lib/brand"
import { TOKEN_CONTRACT_ADDRESS } from "@/lib/token"
import { Torch } from "./Intro"
import { ScrollSections, type ClientGuide } from "./ScrollSections"
import { useStageDriver } from "./stage"

const Scene3D = dynamic(() => import("./Scene3D"), { ssr: false })

export function CxHome({ mcp, clients }: { mcp: string; clients: ClientGuide[] }) {
  useStageDriver()
  const s = useStart()
  // the page is bone from edge to edge; the rest of the app keeps its own background.
  // With no intro, the headline rises on the first frame instead of when the intro opens.
  useEffect(() => {
    const root = document.documentElement
    root.classList.add("cx-root")
    const raf = requestAnimationFrame(() => root.classList.add("ready"))
    return () => { cancelAnimationFrame(raf); root.classList.remove("cx-root", "ready") }
  }, [])
  const token = TOKEN_CONTRACT_ADDRESS ? { symbol: BRAND.ticker.replace("$", ""), ca: TOKEN_CONTRACT_ADDRESS } : null
  return (
    <div className="cx">
      <Scene3D />
      <Torch />
      <ScrollSections mcp={mcp} clients={clients} token={token} start={{ href: s.href, label: s.signedIn ? "Open desktop" : "Start" }} />
    </div>
  )
}
