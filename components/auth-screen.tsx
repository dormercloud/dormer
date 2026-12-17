"use client"

import { HydrationBoundary, type DehydratedState } from "@tanstack/react-query"
import Link from "next/link"

import { Auth } from "@/components/auth/auth"
import { Organization } from "@/components/auth/organization/organization"
import { OrganizationSwitcher } from "@/components/auth/organization/organization-switcher"
import { Settings } from "@/components/auth/settings/settings"
import { SiteNav } from "@/components/dormer/site/chrome"
import { ProductHeader } from "@/components/product-header"

function WorkspaceNavHeader({
  section,
  width,
  hideSettings = false,
}: {
  section: string
  width: string
  hideSettings?: boolean
}) {
  return (
    <ProductHeader
      className={width}
      meta={<span className="hidden truncate text-[13px] text-[var(--fg-muted)] sm:inline">{section}</span>}
    >
      <OrganizationSwitcher compact hideSettings={hideSettings} />
      <Link href="/desktop" className="pill pill-sm pill-solid">
        Open desktop
      </Link>
    </ProductHeader>
  )
}

const AUTH_POINTS = [
  "Signed in to the sites it uses, between every run",
  "Watch it live, and take over for a login or 2FA",
  "One MCP address for Claude, Codex, Cursor and more",
] as const

export function AuthScreen({ path }: { path: string }) {
  return (
    <div className="ps">
      <SiteNav cta={false} />
      <main className="pa">
        <section aria-labelledby="pa-title">
          <h1 id="pa-title" className="pp-h1">
            Your desktop,
            <br />
            where you left it
          </h1>
          <ul className="pa-points">
            {AUTH_POINTS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <Link href="/demo" className="pa-demo pill pill-glass lg" style={{ ["--r" as string]: "12px" }}>
            Watch a real run first, no account needed
          </Link>
        </section>
        <div className="pa-card lg lg-light" style={{ ["--r" as string]: "28px" }}>
          <Auth path={path} socialPosition="top" />
          <p className="pa-legal">
            By continuing you accept the <Link href="/legal/terms">Terms</Link> and{" "}
            <Link href="/legal/privacy">Privacy policy</Link>.
          </p>
        </div>
      </main>
    </div>
  )
}

export function SettingsScreen({
  path,
  state,
  openMenu = false,
}: {
  path: string
  state: DehydratedState
  openMenu?: boolean
}) {
  return (
    <HydrationBoundary state={state}>
      <div className="ps">
        <WorkspaceNavHeader section="Settings" width="max-w-6xl" hideSettings />
        <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
          <Settings path={path} openMenu={openMenu} />
        </main>
      </div>
    </HydrationBoundary>
  )
}

export function OrganizationScreen({
  path,
  state,
}: {
  path: string
  state: DehydratedState
}) {
  return (
    <HydrationBoundary state={state}>
      <div className="ps">
        <WorkspaceNavHeader section="Organization" width="max-w-6xl" />
        <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
          <Organization path={path} />
        </main>
      </div>
    </HydrationBoundary>
  )
}
