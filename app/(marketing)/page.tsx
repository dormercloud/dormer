import { Geist, Geist_Mono } from "next/font/google"

import "../dormer-home.css"
import { DormerHome } from "@/components/dormer/home/DormerHome"
import { mcpClientGuides } from "@/lib/mcp-clients"
import { mcpUrl, pageMetadata, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/site"

export const metadata = pageMetadata({ absoluteTitle: SITE_TITLE, description: SITE_DESCRIPTION, path: "/" })

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" })
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" })

export default function Page() {
  const endpoint = mcpUrl()
  const clients = mcpClientGuides(endpoint).map(({ id, name, summary, snippets }) => ({ id, name, summary, snippets }))
  return (
    <div className={`${geist.variable} ${geistMono.variable}`}>
      <DormerHome mcp={endpoint} clients={clients} />
    </div>
  )
}
