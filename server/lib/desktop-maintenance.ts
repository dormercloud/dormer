import "server-only"

import { env } from "@/server/env"
import {
  pauseIdleDesktops,
  reconcileDesktops,
} from "@/server/routes/desktop/service"

const globalMaintenance = globalThis as typeof globalThis & {
  __dormerDesktopMaintenance?: boolean
}

export function startDesktopMaintenance(): void {
  if (globalMaintenance.__dormerDesktopMaintenance) return
  globalMaintenance.__dormerDesktopMaintenance = true

  const tick = () => {
    void reconcileDesktops()
      .then(() => pauseIdleDesktops())
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : "unknown"
        console.error(`[desktop] maintenance failed: ${message}`)
      })
  }

  tick()
  if (env.DESKTOP_RECONCILE_MS > 0) {
    setInterval(tick, env.DESKTOP_RECONCILE_MS)
  }
}
