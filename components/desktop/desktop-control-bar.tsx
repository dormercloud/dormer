"use client"

import { Eye, MousePointerClick } from "lucide-react"

type DesktopControlBarProps = {
  isControlling: boolean
  canTakeControl: boolean
  busy: boolean
  takeoverActive: boolean
  takeoverByName?: string | null
  onToggleControl: () => void
}

/**
 * Floating bottom bezel pill for switching between watch-only mode and
 * interactive desktop control.
 */
export function DesktopControlBar({
  isControlling,
  canTakeControl,
  busy,
  takeoverActive,
  takeoverByName,
  onToggleControl,
}: DesktopControlBarProps) {
  return (
    <div className="flex items-center justify-center border-t border-[var(--border-subtle)] bg-[var(--bg-desk)] px-4 py-3">
      <div
        className={`inline-flex items-center gap-2 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-chrome)] pl-3.5 text-xs font-medium text-[var(--fg-muted)] ${
          canTakeControl ? "p-1" : "py-1.5 pr-3.5"
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          {isControlling ? (
            <>
              <MousePointerClick
                className="size-3.5 text-[var(--red)]"
                aria-hidden
              />
              <span className="text-[var(--fg-ink)]">In control</span>
            </>
          ) : (
            <>
              <Eye className="size-3.5 text-[var(--fg-muted)]" aria-hidden />
              <span className="text-[var(--fg-ink)]">Watching</span>
              {takeoverActive && takeoverByName ? (
                <span className="max-w-[140px] truncate text-[var(--fg-muted)]">
                  · {takeoverByName} in control
                </span>
              ) : null}
            </>
          )}
        </span>

        {canTakeControl ? (
          <button
            type="button"
            disabled={busy}
            aria-pressed={isControlling}
            onClick={onToggleControl}
            className={`cursor-pointer rounded-[9px] px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--red)] disabled:cursor-not-allowed disabled:opacity-50 ${
              isControlling
                ? "bg-[var(--red)] text-[var(--on-red)] hover:bg-[var(--red-2)]"
                : "border border-[var(--border-strong)] bg-transparent text-[var(--fg-ink)] hover:border-[var(--ink-2)]"
            }`}
          >
            {isControlling
              ? busy
                ? "Releasing..."
                : "Release control"
              : busy
                ? "Taking control..."
                : "Take control"}
          </button>
        ) : null}
      </div>
    </div>
  )
}
