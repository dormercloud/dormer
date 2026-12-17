// The Dormer mark: eight cubes, opened up around one centre, the way the hero cube floats on the page.
// Faces are lit from the top left: bone top, warm grey left, deep grey right. The front cube is the lacquer red.

type Face = "top" | "left" | "right"
export const MARK_VIEWBOX = "-2.245 -2.58 4.49 5.16"
export const PIECES: { f: Face; red: boolean; d: string }[] = [
  { f: "top", red: false, d: "M0 -1L0.866 -0.5L0 0L-0.866 -0.5Z" },
  { f: "left", red: false, d: "M-0.866 -0.5L0 0L0 1L-0.866 0.5Z" },
  { f: "right", red: false, d: "M0 0L0.866 -0.5L0.866 0.5L0 1Z" },
  { f: "top", red: false, d: "M0 -2.5L0.866 -2L0 -1.5L-0.866 -2Z" },
  { f: "left", red: false, d: "M-0.866 -2L0 -1.5L0 -0.5L-0.866 -1Z" },
  { f: "right", red: false, d: "M0 -1.5L0.866 -2L0.866 -1L0 -0.5Z" },
  { f: "top", red: false, d: "M-1.299 -0.25L-0.433 0.25L-1.299 0.75L-2.165 0.25Z" },
  { f: "left", red: false, d: "M-2.165 0.25L-1.299 0.75L-1.299 1.75L-2.165 1.25Z" },
  { f: "right", red: false, d: "M-1.299 0.75L-0.433 0.25L-0.433 1.25L-1.299 1.75Z" },
  { f: "top", red: false, d: "M1.299 -0.25L2.165 0.25L1.299 0.75L0.433 0.25Z" },
  { f: "left", red: false, d: "M0.433 0.25L1.299 0.75L1.299 1.75L0.433 1.25Z" },
  { f: "right", red: false, d: "M1.299 0.75L2.165 0.25L2.165 1.25L1.299 1.75Z" },
  { f: "top", red: false, d: "M-1.299 -1.75L-0.433 -1.25L-1.299 -0.75L-2.165 -1.25Z" },
  { f: "left", red: false, d: "M-2.165 -1.25L-1.299 -0.75L-1.299 0.25L-2.165 -0.25Z" },
  { f: "right", red: false, d: "M-1.299 -0.75L-0.433 -1.25L-0.433 -0.25L-1.299 0.25Z" },
  { f: "top", red: false, d: "M1.299 -1.75L2.165 -1.25L1.299 -0.75L0.433 -1.25Z" },
  { f: "left", red: false, d: "M0.433 -1.25L1.299 -0.75L1.299 0.25L0.433 -0.25Z" },
  { f: "right", red: false, d: "M1.299 -0.75L2.165 -1.25L2.165 -0.25L1.299 0.25Z" },
  { f: "top", red: false, d: "M0 0.5L0.866 1L0 1.5L-0.866 1Z" },
  { f: "left", red: false, d: "M-0.866 1L0 1.5L0 2.5L-0.866 2Z" },
  { f: "right", red: false, d: "M0 1.5L0.866 1L0.866 2L0 2.5Z" },
  { f: "top", red: true, d: "M0 -1L0.866 -0.5L0 0L-0.866 -0.5Z" },
  { f: "left", red: true, d: "M-0.866 -0.5L0 0L0 1L-0.866 0.5Z" },
  { f: "right", red: true, d: "M0 0L0.866 -0.5L0.866 0.5L0 1Z" },
]

const FILL: Record<Face, [string, string]> = { top: ["#ffffff", "#ebe6de"], left: ["#cfc7bd", "#b4aba0"], right: ["#7d736b", "#5a514b"] }
const RED: Record<Face, [string, string]> = { top: ["#f6727f", "#e2263b"], left: ["#d81f35", "#b8172b"], right: ["#9c1126", "#7a0b1d"] }

/** The Dormer mark: the embossed quatrefoil logo (public/brand), square with soft corners. */
export function Monogram({ className = "" }: { className?: string; draw?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/dormer-logo-512.jpg"
      alt=""
      aria-hidden
      className={className}
      style={className ? { objectFit: "cover", borderRadius: 6 } : { width: 28, height: 28, objectFit: "cover", borderRadius: 7, flex: "none" }}
    />
  )
}
