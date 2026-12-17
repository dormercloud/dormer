import { readFileSync } from "node:fs"
import { join } from "node:path"

export const ogSize = {
  width: 1200,
  height: 630,
}

export const ogContentType = "image/png"

// The site palette, literal because ImageResponse cannot read CSS variables.
const BONE = "#EFEBE4"
const INK = "#1A1512"
const MUTE = "#6E655D"
const RED = "#D81F35"
const LINE = "rgba(26,21,18,0.12)"

// flat face colours of the cube mark (components/dormer/cx/Monogram.tsx draws them as gradients)

const MARK_SRC = `data:image/jpeg;base64,${readFileSync(join(process.cwd(), "public/brand/dormer-logo-512.jpg")).toString("base64")}`

function Mark({ height }: { height: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={MARK_SRC} width={height} height={height} style={{ borderRadius: height * 0.12 }} alt="" />
}

export function OgCard({ endpoint }: { endpoint: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        backgroundColor: BONE,
        backgroundImage: "radial-gradient(circle at 78% 30%, #FBF9F5 0%, #EFEBE4 60%)",
        color: INK,
        padding: "64px 72px",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: "34px" }}>
          <Mark height={46} />
          Dormer
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
          <div style={{ display: "flex", fontSize: "64px", lineHeight: 1, letterSpacing: "-0.04em", maxWidth: "620px" }}>
            A desktop that stays.
          </div>
          <div style={{ display: "flex", fontSize: "26px", color: MUTE, maxWidth: "600px" }}>
            A cloud desktop for AI agents. One MCP address. Watch it live, take over when it calls.
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "14px", fontSize: "22px" }}>
          <div style={{ display: "flex", width: "10px", height: "10px", borderRadius: "10px", backgroundColor: RED }} />
          <div style={{ display: "flex", padding: "12px 22px", borderRadius: "14px", border: `1px solid ${LINE}`, backgroundColor: "rgba(255,255,255,0.6)" }}>
            {endpoint}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "360px" }}>
        <Mark height={400} />
      </div>
    </div>
  )
}

export function MarkIcon({ size }: { size: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: BONE,
        borderRadius: size * 0.22,
      }}
    >
      <Mark height={size * 0.78} />
    </div>
  )
}
