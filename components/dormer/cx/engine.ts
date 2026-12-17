"use client"
// The seams where the Dormer engine plugs into this UI. Components only call these.
import { useState } from "react"

/** Copies text and reports whether it worked, so the button can say so. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function useCopied(ms = 1600) {
  const [copied, setCopied] = useState<string | null>(null)
  const copy = async (text: string, id = text) => {
    if (await copyText(text)) {
      setCopied(id)
      setTimeout(() => setCopied((c) => (c === id ? null : c)), ms)
    }
  }
  return { copied, copy }
}

export const ago = (iso: string | undefined, now: number) => {
  if (!iso) return ""
  const s = Math.max(0, (now - Date.parse(iso)) / 1000)
  return s < 60 ? `${Math.floor(s)}s ago` : s < 3600 ? `${Math.floor(s / 60)}m ago` : s < 86400 ? `${Math.floor(s / 3600)}h ago` : `${Math.floor(s / 86400)}d ago`
}
