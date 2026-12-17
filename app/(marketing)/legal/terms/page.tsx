import { LegalDoc } from "@/components/marketing/legal-doc"
import { pageMetadata } from "@/lib/site"

export const metadata = pageMetadata({
  title: "terms",
  description:
    "Terms governing access to Dormer persistent cloud desktops, MCP endpoints, acceptable use, and plans.",
  path: "/legal/terms",
})

export default function TermsPage() {
  return (
    <LegalDoc
      activeTab="terms"
      filename="terms.md"
      title="Terms of service"
      subtitle="Rules for using Dormer desktops, MCP endpoints and plans."
      lastUpdated="Dec 17, 2026"
    >
      <section>
        <h2>1. The service</h2>
        <p>
          Dormer provides persistent, isolated Linux cloud desktops accessible
          over an authenticated Model Context Protocol (MCP) endpoint and live
          browser VNC. By creating an account or connecting an AI client, you
          agree to these terms.
        </p>
      </section>

      <section>
        <h2>2. Accounts &amp; MCP credentials</h2>
        <p>
          You are responsible for safeguarding your account credentials, OAuth
          tokens, and personal MCP endpoint URLs. Anyone holding your active MCP
          token or session can drive your cloud desktop and access websites
          signed in inside that desktop. Message{" "}
          <a href="https://x.com/dormerxyz">@dormerxyz on X</a> right away if
          you suspect unauthorized access.
        </p>
      </section>

      <section>
        <h2>3. Acceptable use</h2>
        <p>
          You may not use Dormer cloud desktops or MCP endpoints to perform
          harmful, abusive, or unlawful activity, including:
        </p>
        <ul>
          <li>
            Unauthorized access, vulnerability scanning, DDoS attacks, or
            credential stuffing against external networks or accounts.
          </li>
          <li>
            Cryptocurrency mining, botnets, malware distribution, or automated
            spam campaigns.
          </li>
          <li>
            Attempting to escape microVM isolation or interfere with other
            users&apos; workloads or host infrastructure.
          </li>
        </ul>
      </section>

      <section>
        <h2>4. Plans</h2>
        <p>
          Dormer offers a Free tier (subject to daily MCP call and idle timeout
          limits). Personal and Team plans are proposed for $DORMER holders
          (holding the amount in your own wallet, no payment, no staking, no
          lock); their terms will be published here before they open. Holding
          $DORMER gives access to software features only. It is not an
          investment and carries no claim on Dormer or anything else.
        </p>
      </section>

      <section>
        <h2>5. Suspension &amp; termination</h2>
        <p>
          We may suspend or terminate accounts that violate these terms, exceed
          abusive resource patterns, or create security risks for the platform.
          You may stop using the service and request account deletion at any
          time.
        </p>
      </section>

      <section>
        <h2>6. Limitation of liability &amp; contact</h2>
        <p>
          To the maximum extent permitted by law, Dormer is not liable for
          indirect, incidental, or consequential damages, or for loss of data or
          third-party account disruptions caused by automated agent actions.
          Questions regarding these terms can be sent to{" "}
          <a href="/links">the contact on our official links page</a>.
        </p>
      </section>
    </LegalDoc>
  )
}
