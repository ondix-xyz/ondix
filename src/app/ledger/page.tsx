import type { Metadata } from "next";
import { PageHead } from "@/components/site/PageHead";
import { LedgerBoard } from "@/components/registry/LedgerBoard";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  path: "/ledger",
  title: "Evidence ledger | Ondix",
  description: "Live Robinhood Chain facts and the OndixEvidenceLedger trail: every claim, attestation, revoke, dispute and verdict change, with transaction links.",
});

export default function LedgerPage() {
  return (
    <>
      <PageHead n="L" kicker="On Robinhood Chain" title="The evidence" accent="ledger" lead="Claims, attestations, revokes, disputes and verdict changes are contract events. This page reads them straight from the chain; it stores nothing of its own." />
      <section className="pb-16">
        <div className="wrap">
          <LedgerBoard />
        </div>
      </section>
    </>
  );
}
