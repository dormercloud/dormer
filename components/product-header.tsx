import type { ReactNode } from "react"

import { cn } from "cn"

import { SiteBrand } from "@/components/dormer/site/chrome"

export const productNavLink =
  "text-[var(--fg-muted)] transition-colors hover:text-[var(--fg-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--red)]"

export const productIconButton =
  "relative flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[var(--fg-muted)] transition-colors before:absolute before:-inset-2 before:content-[''] hover:bg-[rgba(26,21,18,0.06)] hover:text-[var(--fg-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--red)] sm:before:hidden"

/** The product screens' bar: the same porcelain capsule as the site nav, with the screen's own controls on the right. */
export function ProductHeader({
  meta,
  children,
  className,
}: {
  meta?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <header className="sticky top-3 z-40 px-3 sm:px-4">
      <div
        className={cn(
          "lg mx-auto flex min-h-14 items-center justify-between gap-3 py-1.5 pl-4 pr-2 text-[13.5px]",
          className
        )}
        style={{ ["--r" as string]: "18px" }}
      >
        <div className="flex min-w-0 items-center gap-4">
          <SiteBrand />
          {meta}
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">{children}</div>
      </div>
    </header>
  )
}
