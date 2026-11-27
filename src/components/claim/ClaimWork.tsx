"use client";

import { useCallback, useState } from "react";
import { Kick } from "@/components/site/PageHead";
import { CLAIMS } from "@/lib/rerun/claims";
import { LedgerPanel, type Evidence } from "./LedgerPanel";
import { RerunPanel } from "./RerunPanel";

/* The interactive half of a claim page: rerun in the tab, then the ledger (on chain or practice) using that rerun's hash. */
export function ClaimWork({ slug }: { slug: string }) {
  const claim = CLAIMS.find((c) => c.slug === slug)!;
  const [evidence, setEvidence] = useState<Evidence>(null);
  const onDone = useCallback((r: { hash: string; valueMicro: number }) => setEvidence(r), []);
  return (
    <>
      <section className="py-14" id="rerun">
        <div className="wrap">
          <Kick n="3">Rerun it here</Kick>
          <div className="mt-8">
            <RerunPanel claim={claim} onDone={onDone} />
          </div>
        </div>
      </section>
      <section className="py-14" id="ledger">
        <div className="wrap">
          <Kick n="4">Attestations and verdict</Kick>
          <p className="mt-4 max-w-[760px] text-[15px] text-[var(--muted)]">
            The ledger verdict needs {claim.quorum} agreeing attestations from wallets other than the registrant. A disputed attestation stops counting until every dispute on it is withdrawn; if both sides reach the quorum the claim stays Pending.
          </p>
          <div className="mt-8">
            <LedgerPanel claim={claim} evidence={evidence} />
          </div>
        </div>
      </section>
    </>
  );
}
