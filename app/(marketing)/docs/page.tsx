import { CopySnippet } from "@/components/marketing/copy-snippet"
import { mcpClientGuides } from "@/lib/mcp-clients"
import { mcpUrl, pageMetadata } from "@/lib/site"

export const metadata = pageMetadata({
  title: "Docs",
  description:
    "Connect Claude, Codex, ChatGPT, Gemini, Cursor, Grok, Hermes, VS Code or Windsurf to your Dormer desktop over OAuth.",
  path: "/docs",
})

export default function DocsPage() {
  const endpoint = mcpUrl()
  const guides = mcpClientGuides(endpoint)

  return (
    <section className="pp-page" aria-label="Docs">
      <div className="pp-docs">
        <aside className="pp-docs-index">
          <nav aria-label="Clients" className="lg" style={{ ["--r" as string]: "20px" }}>
            <p className="pp-docs-index-title">Clients in this list</p>
            <ol>
              {guides.map((g, i) => (
                <li key={g.id}>
                  <a href={`#${g.id}`}>
                    <span className="pp-num">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span>{g.name}</span>
                    <span>{g.lab}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="pp-docs-main">
          <h1 className="pp-h1">Connect an agent to your desktop</h1>
          <p className="pp-lede">
            Point a client at this address. When it asks you to sign in, approve
            the request in your browser. You never paste an API key.
          </p>

          <div className="pp-docs-address">
            <CopySnippet filename="MCP address" code={endpoint} />
          </div>
          <p className="pp-small pp-docs-note">
            OAuth metadata is published at{" "}
            <code>/.well-known/oauth-protected-resource</code> and{" "}
            <code>/.well-known/oauth-authorization-server</code>. A CLI on your
            machine can use the address above. Claude Desktop connectors and
            ChatGPT on the web call the server from their own cloud, so the
            address has to be public HTTPS on port 443.
          </p>

          <ol className="pp-docs-list">
            {guides.map((guide, i) => (
              <li key={guide.id} id={guide.id} className="pp-entry">
                <span className="pp-num pp-entry-num">
                  No. {String(i + 1).padStart(2, "0")}
                </span>
                <div className="pp-entry-body">
                  <div className="pp-entry-head">
                    <h2 className="pp-h2">{guide.name}</h2>
                    <a
                      href={guide.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pp-link"
                    >
                      {guide.lab} docs
                    </a>
                  </div>
                  <p>{guide.summary}</p>
                  <ol className="pp-steps">
                    {guide.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <div className="pp-snippets">
                    {guide.snippets.map((snippet) => (
                      <CopySnippet
                        key={snippet.filename}
                        filename={snippet.filename}
                        code={snippet.code}
                      />
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
