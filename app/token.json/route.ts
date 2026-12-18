import { readFile } from "node:fs/promises"

import { TOKEN_CONTRACT_ADDRESS } from "@/lib/token"

export const dynamic = "force-dynamic"

// The Studio (/studio) writes the token facts to this file, so the CA, Buy link, countdown and burns show without a redeploy.
const TOKEN_FILE = process.env.TOKEN_FILE || "/etc/dormer/token.json"
const ADDRESS = /^0x[0-9a-fA-F]{40}$/

type TokenFile = { ca?: unknown; buy?: unknown; retired?: unknown; launchAt?: unknown; deadBalance?: unknown; supply?: unknown; burns?: { token?: string; tx?: string; amount?: string; t?: string }[] }

export async function GET() {
  let f: TokenFile = {}
  try {
    f = JSON.parse(await readFile(TOKEN_FILE, "utf8")) as TokenFile
  } catch {
    // No file yet: fall back to the built-in address (empty before launch).
  }
  const ca = typeof f.ca === "string" && ADDRESS.test(f.ca) ? f.ca : TOKEN_CONTRACT_ADDRESS || null
  const burns = ca && Array.isArray(f.burns) ? f.burns.filter((b) => b.token?.toLowerCase() === ca.toLowerCase()).map(({ tx, amount, t }) => ({ tx, amount, t })) : []
  return Response.json(
    {
      ca,
      launchAt: typeof f.launchAt === "number" ? f.launchAt : 0,
      // The launchpad page set in Studio; Pons when none is set.
      buy: ca ? (typeof f.buy === "string" && /^https:\/\/[^\s"<>]+$/.test(f.buy) ? f.buy : `https://ponsfamily.com/launchpad/${ca}`) : null,
      explorer: "https://robinhoodchain.blockscout.com",
      deadBalance: ca && typeof f.deadBalance === "string" ? f.deadBalance : null,
      supply: ca && typeof f.supply === "string" ? f.supply : null,
      burns,
      // Contracts from earlier launches that are not $DORMER any more: the page warns people off them.
      retired: Array.isArray(f.retired) ? f.retired.filter((a): a is string => typeof a === "string" && ADDRESS.test(a) && a.toLowerCase() !== ca?.toLowerCase()) : [],
    },
    { headers: { "cache-control": "no-store" } }
  )
}
