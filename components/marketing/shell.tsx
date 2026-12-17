"use client"

import { usePathname } from "next/navigation"

import { SiteFooter, SiteNav, SiteNotice } from "@/components/dormer/site/chrome"

/** The public pages. The landing draws its own scene, nav and footer; every other page gets the shared frame. */
export function MarketingShell({ children }: { children: React.ReactNode }) {
  const isHome = usePathname() === "/"
  if (isHome) return <main id="main">{children}</main>
  return (
    <div className="ps">
      <SiteNotice />
      <SiteNav />
      <main id="main" className="ps-main">
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}
