"use client";

import Link from "next/link";
import { useState } from "react";
import { RerunPanel } from "@/components/claim/RerunPanel";
import { CLAIMS } from "@/lib/rerun/claims";
import { DATASET } from "@/lib/rerun/data";

/* Pick a claim, rerun it in this tab. */
export function RerunPicker() {
  const runnable = CLAIMS.filter((c) => c.plan);
  const [slug, setSlug] = useState(runnable[0].slug);
  const c = runnable.find((x) => x.slug === slug)!;
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.7fr_1.3fr]">
      <div>
        <div className="tabs" role="tablist" aria-label="Claims with a rerun">
          {runnable.map((x) => (
            <button key={x.slug} type="button" role="tab" className="tab" aria-selected={x.slug === slug} onClick={() => setSlug(x.slug)} data-testid={`pick-${x.slug}`}>
              {x.title}
            </button>
          ))}
        </div>
        <div className="mt-8 grid gap-2 text-[13px] text-[var(--muted)]">
          <p>
            Steps: download <a className="underline" href={DATASET.file}>{DATASET.file}</a> from this site → SHA-256 must equal <span className="mono break-all">{DATASET.sha256}</span> → parse 208 × 60 → primary protocol → sensitivity protocol → canonical report JSON → keccak256.
          </p>
          <p>
            Same code as the reference rerun (src/lib/rerun). The hash matches when the data, the code and the arithmetic match; network runs use Math.exp, which other browser engines may round differently in the last bit.
          </p>
          <Link className="lime underline" href={`/claims/${c.slug}`}>
            Open this claim's page →
          </Link>
        </div>
      </div>
      <div key={c.slug}>
        <p className="mb-2 text-[22px] font-semibold uppercase">{c.title}</p>
        <p className="mb-6 text-[15px] text-[var(--muted)]">“{c.statement}”</p>
        <RerunPanel claim={c} />
      </div>
    </div>
  );
}
