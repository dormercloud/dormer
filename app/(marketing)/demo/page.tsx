import { LiveDemo } from "@/components/marketing/live-demo"
import { BRAND } from "@/lib/brand"
import { pageMetadata } from "@/lib/site"
import { readLastDemo } from "@/lib/demo-last"

export const dynamic = "force-dynamic"

export const metadata = pageMetadata({
  title: "Live demo",
  description: `Watch a real ${BRAND.name} desktop wake up, run a shell command, open Chrome, read a page, take a screenshot, lock out the agent during a human takeover and pause. No account needed.`,
  path: "/demo",
})

export default function DemoPage() {
  return (
    <section className="pp-page" aria-label="Live demo">
      <div className="pp-demo">
        <div className="pp-demo-copy">
          <h1 className="pp-h1">Watch it run</h1>
          <p className="pp-lede">
            One button wakes a real {BRAND.name} desktop and drives it with the
            same commands an agent sends over MCP: a shell command, Chrome, a
            page read, a screenshot. Then a human takes control and the
            agent&apos;s next click is refused, control is handed back, and the
            desktop pauses with disk and memory kept. No account, nothing to
            install.
          </p>
          <p className="pp-small pp-after">
            Every step is written to the log as it happens, with the tool it
            called and the time it took.
          </p>
        </div>
        <LiveDemo initial={readLastDemo()} />
      </div>
    </section>
  )
}
