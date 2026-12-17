"use client";
// "Works with the clients your agents already use": a ticker, like the crawl under a news broadcast. An ink plate
// on the left holds the label and the count; the MCP clients lib/mcp-clients.ts has a setup guide for run past it
// inside a porcelain strip, each on its own key, with a small cube between them.
// Logos are from simple-icons (CC0); a client without a published mark gets a plain terminal glyph.
import { siClaude, siCursor, siGithubcopilot, siGooglegemini, siModelcontextprotocol, siWindsurf } from "simple-icons";
import { LINKS } from "./content";

type Item = { name: string; path?: string };
const ITEMS: Item[] = [
  { name: "Claude Code", path: siClaude.path },
  { name: "Codex" },
  { name: "Cursor", path: siCursor.path },
  { name: "Gemini CLI", path: siGooglegemini.path },
  { name: "VS Code Copilot", path: siGithubcopilot.path },
  { name: "Windsurf", path: siWindsurf.path },
  { name: "Grok" },
  { name: "Any MCP client", path: siModelcontextprotocol.path },
];

function Mark({ it, copy = false }: { it: Item; copy?: boolean }) {
  return (
    <li aria-hidden={copy || undefined} className="tick-item">
      <span className="tick-key">
        <svg viewBox="0 0 24 24" className="h-[14px] w-[14px]" fill="currentColor" aria-hidden>
          {it.path ? <path d={it.path} /> : (
            // no published mark: a terminal prompt, for a client that runs on the command line
            <path fillRule="evenodd" d="M3 4h18a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm1 2v12h16V6H4Zm2.3 2.3 4 3.7-4 3.7-1.4-1.4 2.5-2.3-2.5-2.3 1.4-1.4ZM12 14h6v2h-6v-2Z" />
          )}
        </svg>
      </span>
      <span className="whitespace-nowrap">{it.name}</span>
      {/* the separator: the scene's cube, drawn small */}
      <svg viewBox="0 0 20 20" className="tick-sep" aria-hidden>
        <path d="M10 2 17 6v8l-7 4-7-4V6z" fill="#fbfaf7" stroke="rgba(26,21,18,.28)" strokeWidth="1" strokeLinejoin="round" />
        <path d="M10 2 17 6l-7 4-7-4z" fill="#d81f35" />
        <path d="M10 10v8" stroke="rgba(26,21,18,.28)" strokeWidth="1" />
      </svg>
    </li>
  );
}

export function StackMarquee() {
  return (
    <section aria-labelledby="runs-on" className="marquee-band relative z-10 py-[clamp(3rem,7vh,5rem)]">
      <div className="w-full px-4 sm:px-8 lg:px-12 2xl:px-16">
        <div className="tick lg" style={{ ["--r" as string]: "15px" }}>
          <div className="tick-plate">
            <h2 id="runs-on" className="tick-title">Works with</h2>
            <span className="tick-count"><span className="tnum">{ITEMS.length}</span> MCP clients</span>
          </div>
          <div className="tick-window">
            <ul className="tick-track" aria-label="MCP clients Dormer works with">
              {ITEMS.map((it) => <Mark key={it.name} it={it} />)}
              {ITEMS.map((it) => <Mark key={"copy-" + it.name} it={it} copy />)}
            </ul>
          </div>
        </div>
        <p className="mt-4 text-[13.5px] text-ink/55">
          Each one has a setup guide.{" "}
          <a href={LINKS.docs} className="text-ink underline decoration-ink/30 underline-offset-[3px] hover:decoration-crimson">Read the guides</a>
        </p>
      </div>
    </section>
  );
}
