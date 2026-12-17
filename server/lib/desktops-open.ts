import { env } from "@/server/env"

export const DESKTOPS_SOON = {
  code: "DESKTOPS_SOON",
  message:
    "Live desktops are being switched on. Your account and MCP address are ready; follow @dormerxyz on X for the opening.",
} as const

export const desktopsOpen = () => env.DESKTOPS_OPEN === "true"
