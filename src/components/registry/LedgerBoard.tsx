"use client";

import { Stamp } from "@/components/claim/Stamp";
import { gwei, useChain } from "@/components/site/useChain";
import { CHAIN, explorerAddress, explorerTx, shortAddress } from "@/config/brand";
import { CONTRACTS, ledgerLive } from "@/config/contracts";
import { useJson } from "@/lib/useJson";
import { REASON_BITS } from "@/lib/registry/bits";
import { fmtMicro } from "@/lib/rerun/report";
import type { LedgerView } from "@/lib/server/ledger";

/* The whole evidence trail: live chain facts, every claim on the ledger, and every event from the deployment block on. */
export function LedgerBoard() {
  const chain = useChain();
  const live = ledgerLive();
  const { data, error } = useJson<LedgerView>(live ? "/api/ledger" : null, 20_000);
  return (
    <div className="grid gap-10">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4" data-testid="ledger-facts">
        {[
          ["Network", `${CHAIN.name} (${CHAIN.id})`],
          ["Head block", chain.data?.block ? `#${chain.data.block.toLocaleString("en-US")}` : chain.error ? "unreachable" : "reading…"],
          ["Gas price", chain.data ? `${gwei(chain.data.gasPriceWei)} gwei` : "—"],
          ["ETH / USD (Chainlink)", chain.data?.ethUsd ? `$${chain.data.ethUsd.price.toFixed(2)}` : "—"],
        ].map(([k, v]) => (
          <div key={k} className="min-w-0 border-t border-[var(--line-2)] pt-3">
            <p className="label">{k}</p>
            <p className="mt-2 break-words text-[20px] font-semibold">{v}</p>
          </div>
        ))}
      </div>
      {!live ? (
        <div className="panel grid gap-3" data-testid="ledger-off">
          <p className="text-[16px]">
            <b>OndixEvidenceLedger is not deployed yet.</b> The contract is written and tested (unit, fuzz, invariants and a Robinhood Chain fork test); the owner deploys it from a local-only page. Until then there are no on-chain claims or events to show here, and no numbers are invented in their place.
          </p>
          <p className="text-[14px] text-[var(--muted)]">Each claim page has a Practice ledger with the same rules, clearly marked as practice.</p>
        </div>
      ) : !data ? (
        <p className="text-[var(--muted)]">{error ?? "Reading the ledger…"}</p>
      ) : (
        <>
          <p className="break-all text-[13px] text-[var(--muted)]">
            Contract{" "}
            <a className="underline" href={explorerAddress(CONTRACTS.ledger)} target="_blank" rel="noreferrer">
              {CONTRACTS.ledger}
            </a>{" "}
            · {data.claims.length} claims · scanned blocks {data.scan?.fromBlock ?? "—"}–{data.scan?.toBlock ?? "—"}
            {data.scan?.gaps.length ? ` · ${data.scan.gaps.length} unread ranges` : ""}
          </p>
          <div className="overflow-x-auto">
            <table className="tbl min-w-[720px]" data-testid="ledger-claims">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Metric</th>
                  <th>Claimed</th>
                  <th>Tolerance</th>
                  <th>Exact / within / outside</th>
                  <th>Quorum</th>
                  <th>Verdict</th>
                </tr>
              </thead>
              <tbody>
                {data.claims.map((c) => (
                  <tr key={c.id}>
                    <td className="mono">{c.id}</td>
                    <td>{c.metric}</td>
                    <td>{fmtMicro(Number(c.claimedValue), 2)}</td>
                    <td>±{fmtMicro(Number(c.tolerance), 2)}</td>
                    <td>
                      {c.exactN} / {c.withinN} / {c.outsideN}
                    </td>
                    <td>{c.quorum}</td>
                    <td>
                      <Stamp v={c.verdict} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ol className="grid gap-1 text-[13px]" data-testid="ledger-events">
            {data.events.map((e) => (
              <li key={`${e.tx}-${e.logIndex}`} className="flex flex-wrap gap-x-3 border-b border-[var(--line)] py-1.5">
                <span className="mono text-[var(--muted)]">#{e.block}</span>
                <span className="lime">{e.name}</span>
                <span className="min-w-0 break-all text-[var(--muted)]">
                  claim {String(e.args.claimId ?? "—")}
                  {e.args.attester ? ` · ${shortAddress(String(e.args.attester))}` : ""}
                  {e.args.result !== undefined ? ` · ${fmtMicro(Number(e.args.result), 4)}` : ""}
                </span>
                <a className="underline" href={explorerTx(e.tx)} target="_blank" rel="noreferrer">
                  tx
                </a>
              </li>
            ))}
          </ol>
        </>
      )}
      <div>
        <p className="label mb-3">Why the ledger can refuse (the check views return these bits before you sign)</p>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[620px]">
            <tbody>
              {REASON_BITS.map((b) => (
                <tr key={b.key}>
                  <td className="mono text-[12px]">bit {b.bit}</td>
                  <td>{b.label}</td>
                  <td className="text-[var(--muted)]">{b.help}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
