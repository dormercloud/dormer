import { Host_Grotesk, JetBrains_Mono } from "next/font/google"

import "./globals.css"
import "./dormer-ui.css"
import "./dormer-cx.css"
import { Providers } from "@/components/providers"
import { ThemeProvider } from "@/components/theme-provider"
import { rootMetadata } from "@/lib/site"
import { cn } from "@/lib/utils"

export const metadata = rootMetadata()

// one quiet grotesk for every page, light at display sizes; mono only for code and addresses
const fontSans = Host_Grotesk({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-sans",
})

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased font-sans", fontSans.variable, fontMono.variable)}
    >
      <body>
        {/* the paper: a faint lattice of cube faces at the edges, and a fine grain over everything */}
        <div aria-hidden className="tex tex-blocks" />
        <div aria-hidden className="tex tex-grain" />
        <ThemeProvider>
          <Providers>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  )
}
