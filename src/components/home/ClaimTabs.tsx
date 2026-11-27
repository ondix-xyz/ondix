"use client";

import { useState } from "react";
import { Btn } from "@/components/site/Btn";
import { Stamp } from "@/components/claim/Stamp";
import { CLAIMS } from "@/lib/rerun/claims";
import { REFERENCE, referenceVerdict } from "@/lib/rerun/reference";
import { fmtMicro, fmtSigned } from "@/lib/rerun/report";

/* The shot's services list + glowing panel, used for the claim list: pick a claim, the panel shows its rerun at a glance. */
export function ClaimTabs() {
  const [sel, setSel] = useState(CLAIMS[0].slug);
  const c = CLAIMS.find((x) => x.slug === sel) ?? CLAIMS[0];
  const ref = REFERENCE[c.slug];
  return (
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <p className="mb-5 text-[22px] uppercase">Claims in the registry</p>
        <div className="tabs" role="tablist" aria-label="Claims">
          {CLAIMS.map((x) => (
            <button key={x.slug} type="button" role="tab" className="tab" aria-selected={x.slug === sel} onClick={() => setSel(x.slug)} data-testid={`tab-${x.slug}`}>
              {x.title}
            </button>
          ))}
        </div>
      </div>
      <div className="glow breathe p-7 sm:p-10" role="tabpanel" key={c.slug} data-testid="claim-panel">
        <div className="dots" />
        <div className="tabpanel relative grid justify-items-center gap-4 text-center">
          <Stamp v={referenceVerdict(c)} drop />
          <p className="text-[26px] font-semibold uppercase leading-tight">{c.title}</p>
          <p className="max-w-[520px] text-[15px] text-[var(--muted)]">“{c.statement}”</p>
          {ref ? (
            <dl className="mt-2 grid w-full max-w-[460px] grid-cols-3 gap-3 text-left">
              <div>
                <dt className="label">Claimed</dt>
                <dd className="px text-[26px]">{c.claimed.toFixed(1)}%</dd>
              </div>
              <div>
                <dt className="label">Rerun</dt>
                <dd className="px lime text-[26px]">{fmtMicro(ref.report.primary.valueMicro)}%</dd>
              </div>
              <div>
                <dt className="label">Difference</dt>
                <dd className="px text-[26px]">{fmtSigned(ref.report.differenceMicro)}</dd>
              </div>
            </dl>
          ) : (
            <p className="note warn max-w-[460px] text-left">{c.notRunReason}</p>
          )}
          <p className="text-[12px] text-[var(--muted)]">
            Tolerance ±{c.tolerance.toFixed(1)} points, set before the rerun. {ref ? "One reference rerun; the ledger needs " + c.quorum + " independent ones." : ""}
          </p>
          <Btn href={`/claims/${c.slug}`} variant="solid" testid="open-claim">
            Open the claim page
          </Btn>
        </div>
      </div>
    </div>
  );
}
