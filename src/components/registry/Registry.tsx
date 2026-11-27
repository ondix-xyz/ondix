"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Stamp } from "@/components/claim/Stamp";
import { ledgerLive } from "@/config/contracts";
import { CLAIMS } from "@/lib/rerun/claims";
import { REFERENCE, referenceVerdict } from "@/lib/rerun/reference";
import { claimHash, fmtMicro, fmtSigned } from "@/lib/rerun/report";
import { VERDICT_WORDS } from "@/lib/registry/quorum";
import { useJson } from "@/lib/useJson";
import type { LedgerView } from "@/lib/server/ledger";

/* The public registry: every catalogued claim with its reference verdict, plus claims registered by anyone on the ledger. */
export function Registry() {
  const [filter, setFilter] = useState<number | "all">("all");
  const [q, setQ] = useState("");
  const { data } = useJson<LedgerView>(ledgerLive() ? "/api/ledger" : null, 30_000);
  const rows = useMemo(
    () =>
      CLAIMS.map((c) => {
        const ref = REFERENCE[c.slug];
        const chain = data?.claims.find((x) => x.claimHash.toLowerCase() === claimHash(c).toLowerCase());
        return { c, ref, v: referenceVerdict(c), chain };
      }),
    [data],
  );
  const known = new Set(CLAIMS.map((c) => claimHash(c).toLowerCase()));
  const others = (data?.claims ?? []).filter((x) => !known.has(x.claimHash.toLowerCase()));
  const shown = rows.filter((r) => (filter === "all" || r.v === filter) && (!q || `${r.c.title} ${r.c.statement}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end gap-4">
        <div className="seg" role="group" aria-label="Filter by verdict">
          {(["all", 1, 2, 3, 0] as const).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} data-testid={`filter-${f}`}>
              {f === "all" ? "All" : VERDICT_WORDS[f]}
            </button>
          ))}
        </div>
        <label className="field min-w-[220px] flex-1 sm:max-w-[320px]">
          <span>Search</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="nearest, hidden, test set…" />
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="tbl min-w-[760px]" data-testid="registry">
          <thead>
            <tr>
              <th>Claim</th>
              <th>Claimed</th>
              <th>Rerun</th>
              <th>Diff.</th>
              <th>Tolerance</th>
              <th>Reference verdict</th>
              <th>Ledger</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ c, ref, v, chain }) => (
              <tr key={c.slug}>
                <td className="max-w-[320px]">
                  <Link href={`/claims/${c.slug}`} className="font-semibold uppercase hover:text-[var(--lime)]">
                    {c.title}
                  </Link>
                  <p className="mt-1 text-[12px] text-[var(--muted)]">{c.location}</p>
                </td>
                <td className="px text-[20px]">{c.claimed.toFixed(1)}</td>
                <td className="px lime text-[20px]">{ref ? fmtMicro(ref.report.primary.valueMicro) : "—"}</td>
                <td>{ref ? fmtSigned(ref.report.differenceMicro) : "—"}</td>
                <td>±{c.tolerance.toFixed(1)}</td>
                <td>
                  <Stamp v={v} />
                </td>
                <td className="text-[13px] text-[var(--muted)]">{chain ? `#${chain.id} · ${VERDICT_WORDS[chain.verdict]}` : ledgerLive() ? "Not registered" : "Not deployed"}</td>
              </tr>
            ))}
            {shown.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-[var(--muted)]">
                  No claim matches.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {others.length ? (
        <div>
          <p className="label mb-3">Registered by others on the ledger (terms only; the text stays with the registrant)</p>
          <table className="tbl">
            <tbody>
              {others.map((o) => (
                <tr key={o.id}>
                  <td className="mono">#{o.id}</td>
                  <td>{o.metric}</td>
                  <td>{fmtMicro(Number(o.claimedValue), 2)}</td>
                  <td>±{fmtMicro(Number(o.tolerance), 2)}</td>
                  <td>
                    <Stamp v={o.verdict} />
                  </td>
                  <td className="mono text-[12px]">{o.claimHash.slice(0, 14)}…</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
