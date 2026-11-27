import type { Metadata } from "next";
import { PageHead } from "@/components/site/PageHead";
import { Registry } from "@/components/registry/Registry";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  path: "/claims",
  title: "Claim registry | Ondix",
  description: "Every claim Ondix tracks: the number from the paper, the rerun result, the difference, the tolerance and the verdict (Reproduced, Within tolerance, Not reproduced, Pending).",
});

export default function ClaimsPage() {
  return (
    <>
      <PageHead
        n="R"
        kicker="Public registry"
        title="Claims and"
        accent="verdicts"
        lead="One row per claim. The reference verdict comes from Ondix's own rerun (one run); the ledger verdict needs independent attestations on Robinhood Chain. Pending means not rerun yet, or not enough agreement yet."
      />
      <section className="pb-16">
        <div className="wrap">
          <Registry />
        </div>
      </section>
    </>
  );
}
