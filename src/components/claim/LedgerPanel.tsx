"use client";

import { useEffect, useMemo, useState } from "react";
import { Btn } from "@/components/site/Btn";
import { CopyChip } from "@/components/site/CaCopy";
import { Stamp } from "@/components/claim/Stamp";
import { useWallet } from "@/components/wallet/WalletProvider";
import { useWalletModal } from "@/components/wallet/WalletButton";
import { explorerAddress, explorerTx, shortAddress } from "@/config/brand";
import { CONTRACTS, ledgerLive } from "@/config/contracts";
import { explain } from "@/lib/client";
import * as tx from "@/lib/ledgerTx";
import { namesOf } from "@/lib/registry/bits";
import * as P from "@/lib/registry/practice";
import { CLASS_WORDS, classify } from "@/lib/registry/quorum";
import { toMicro, type ClaimDef } from "@/lib/rerun/claims";
import { referenceOf } from "@/lib/rerun/reference";
import { claimHash, fmtMicro } from "@/lib/rerun/report";
import { useJson } from "@/lib/useJson";
import type { LedgerView } from "@/lib/server/ledger";

/*
 * The claim's ledger section. On chain (once OndixEvidenceLedger is deployed): status, attestations, the event trail, and the
 * actions (register, attest, revoke, dispute, withdraw) signed by the visitor's wallet after the contract's own check view.
 * Practice: the same rules played with four pretend wallets in this tab, so the flow can be tried without a wallet.
 */

export type Evidence = { hash: string; valueMicro: number } | null;

export function LedgerPanel({ claim, evidence }: { claim: ClaimDef; evidence: Evidence }) {
  const [mode, setMode] = useState<"chain" | "practice">(ledgerLive() ? "chain" : "practice");
  return (
    <div className="grid gap-5" data-testid="ledger-panel">
      <div className="flex flex-wrap items-center gap-3">
        <div className="seg" role="group" aria-label="Ledger mode">
          <button type="button" aria-pressed={mode === "chain"} onClick={() => setMode("chain")} data-testid="mode-chain">
            On chain
          </button>
          <button type="button" aria-pressed={mode === "practice"} onClick={() => setMode("practice")} data-testid="mode-practice">
            Practice (no wallet)
          </button>
        </div>
        {mode === "practice" ? <span className="chip sample">Practice · nothing is on chain</span> : null}
      </div>
      {mode === "chain" ? <ChainLedger claim={claim} evidence={evidence} /> : <PracticeLedger claim={claim} evidence={evidence} />}
    </div>
  );
}

function ChainLedger({ claim, evidence }: { claim: ClaimDef; evidence: Evidence }) {
  const live = ledgerLive();
  const { data, error } = useJson<LedgerView>(live ? "/api/ledger" : null, 20_000);
  const wallet = useWallet();
  const { open } = useWalletModal();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; tx?: string } | null>(null);
  const [reason, setReason] = useState("");
  const hash = claimHash(claim);
  const terms = useMemo(() => tx.termsOf(claim), [claim]);
  const onChain = data?.claims.find((c) => c.claimHash.toLowerCase() === hash.toLowerCase() && Number(c.quorum) === claim.quorum && BigInt(c.tolerance) === terms.tolerance) ?? null;
  const ref = referenceOf(claim.slug);
  const ev = evidence ?? (ref ? { hash: ref.hash, valueMicro: ref.report.primary.valueMicro } : null);

  if (!live)
    return (
      <div className="panel grid gap-3" data-testid="chain-off">
        <p className="text-[15px]">
          <b>Not deployed yet.</b> OndixEvidenceLedger is built and tested but has no address on Robinhood Chain yet, so this claim has no on-chain attestations: its ledger verdict is <b>Pending</b>. Switch to Practice to try the full flow with the same rules.
        </p>
      </div>
    );
  if (!data) return <p className="text-[14px] text-[var(--muted)]">{error ?? "Reading the ledger…"}</p>;

  async function act(name: string, fn: () => Promise<string>, check?: () => Promise<bigint>) {
    if (!wallet.address) return open();
    if (!wallet.onChain) return wallet.switchNetwork();
    setMsg(null);
    setBusy(name);
    try {
      if (check) {
        const bits = await check();
        if (bits !== 0n) {
          setMsg({ ok: false, text: `Refused before signing: ${namesOf(bits).map((w) => w.label).join(", ")}.` });
          return;
        }
      }
      const h = await fn();
      setMsg({ ok: true, text: `${name}: confirmed.`, tx: h });
    } catch (e) {
      setMsg({ ok: false, text: explain(e) });
    } finally {
      setBusy(null);
    }
  }

  const me = wallet.address?.toLowerCase();
  const mine = onChain?.attestations.find((a) => a.attester.toLowerCase() === me && a.status === 1);
  return (
    <div className="grid gap-4" data-testid="chain-ledger">
      <p className="text-[13px] text-[var(--muted)]">
        Contract{" "}
        <a className="underline" href={explorerAddress(CONTRACTS.ledger)} target="_blank" rel="noreferrer">
          {shortAddress(CONTRACTS.ledger)}
        </a>{" "}
        · head block {data.head?.toLocaleString("en-US") ?? "—"} · read {new Date(data.readAt).toLocaleTimeString("en-GB")}
      </p>
      {!onChain ? (
        <div className="panel grid gap-3">
          <p>This claim (these exact terms) is not on the ledger yet.</p>
          <div>
            <Btn variant="solid" disabled={!!busy} onClick={() => act("Register", () => tx.registerClaim(wallet.address!, wallet.sendTransaction, terms), () => tx.checkRegister(terms))} testid="chain-register">
              {busy === "Register" ? "Waiting…" : "Register this claim"}
            </Btn>
          </div>
        </div>
      ) : (
        <div className="panel grid gap-4" data-testid="chain-claim">
          <div className="flex flex-wrap items-center gap-3">
            <Stamp v={onChain.verdict} testid="chain-verdict" />
            <span className="text-[14px]">
              Claim #{onChain.id} · exact {onChain.exactN} · within {onChain.withinN} · outside {onChain.outsideN} · quorum {onChain.quorum}
              {onChain.contested ? " · contested (both sides reached the quorum)" : ""}
            </span>
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>Attester</th>
                <th>Result</th>
                <th>Class</th>
                <th>Status</th>
                <th>Report</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {onChain.attestations.map((a) => (
                <tr key={a.attester}>
                  <td className="mono">{shortAddress(a.attester)}</td>
                  <td>{fmtMicro(Number(a.result), 4)}</td>
                  <td>{CLASS_WORDS[a.class]}</td>
                  <td>{a.status === 1 ? (a.openDisputes ? `Disputed (${a.openDisputes})` : "Counted") : "Revoked"}</td>
                  <td>
                    <CopyChip value={a.reportHash} head={8} tail={6} />
                  </td>
                  <td>
                    {a.status === 1 && a.attester.toLowerCase() !== me ? (
                      <Btn size="sm" disabled={!!busy || !reason.trim()} onClick={() => act("Dispute", () => tx.dispute(wallet.address!, wallet.sendTransaction, BigInt(onChain.id), a.attester, reason), () => tx.checkDispute(BigInt(onChain.id), wallet.address!, a.attester))}>
                        Dispute
                      </Btn>
                    ) : null}{" "}
                    {a.status === 1 && a.openDisputes > 0 ? (
                      <Btn size="sm" disabled={!!busy} onClick={() => act("Withdraw dispute", () => tx.withdrawDispute(wallet.address!, wallet.sendTransaction, BigInt(onChain.id), a.attester))}>
                        Withdraw
                      </Btn>
                    ) : null}
                  </td>
                </tr>
              ))}
              {onChain.attestations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-[var(--muted)]">
                    No attestations yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
          <label className="field max-w-[520px]">
            <span>Dispute reason (hashed on chain)</span>
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. the split differs from the paper's protocol" />
          </label>
          <div className="flex flex-wrap gap-3">
            {ev ? (
              <Btn
                variant="solid"
                disabled={!!busy || !!mine}
                testid="chain-attest"
                onClick={() =>
                  act(
                    "Attest",
                    () => tx.attest(wallet.address!, wallet.sendTransaction, BigInt(onChain.id), ev.hash as `0x${string}`, BigInt(ev.valueMicro)),
                    async () => (await tx.checkAttest(BigInt(onChain.id), wallet.address!, ev.hash as `0x${string}`, BigInt(ev.valueMicro))).bits,
                  )
                }
              >
                {busy === "Attest" ? "Waiting…" : `Attest ${fmtMicro(ev.valueMicro, 4)} %`}
              </Btn>
            ) : null}
            {mine ? (
              <Btn disabled={!!busy} onClick={() => act("Revoke", () => tx.revoke(wallet.address!, wallet.sendTransaction, BigInt(onChain.id)))} testid="chain-revoke">
                Revoke my attestation
              </Btn>
            ) : null}
          </div>
          <p className="text-[12px] text-[var(--muted)]">
            Attesting posts {evidence ? "the report hash of the rerun you just ran in this tab" : "the reference report hash (run it yourself first to attest your own)"}. The contract classes the result itself; the registrant cannot attest.
          </p>
        </div>
      )}
      {msg ? (
        <p className={`note ${msg.ok ? "" : "bad"}`} data-testid="chain-msg">
          {msg.text}{" "}
          {msg.tx ? (
            <a className="underline" href={explorerTx(msg.tx)} target="_blank" rel="noreferrer">
              View the transaction
            </a>
          ) : null}
        </p>
      ) : null}
      <EventList events={data.events.filter((e) => !onChain || Number(e.args.claimId) === onChain.id).slice(0, 30)} />
    </div>
  );
}

function EventList({ events }: { events: LedgerView["events"] }) {
  if (!events.length) return null;
  return (
    <div>
      <p className="label mb-2">Evidence trail (events)</p>
      <ol className="grid gap-1 text-[13px]" data-testid="chain-events">
        {events.map((e) => (
          <li key={`${e.tx}-${e.logIndex}`} className="flex flex-wrap gap-x-3 border-b border-[var(--line)] py-1.5">
            <span className="mono text-[var(--muted)]">#{e.block}</span>
            <span className="lime">{e.name}</span>
            <span className="min-w-0 break-all text-[var(--muted)]">
              {Object.entries(e.args)
                .filter(([k]) => !["claimHash", "sourceHash", "reasonHash"].includes(k))
                .map(([k, v]) => `${k}=${typeof v === "string" && v.startsWith("0x") && v.length > 20 ? shortAddress(v) : v}`)
                .join(" ")}
            </span>
            <a className="underline" href={explorerTx(e.tx)} target="_blank" rel="noreferrer">
              tx
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

const ACTORS = ["Registrant", "Rerunner A", "Rerunner B", "Rerunner C"];

function PracticeLedger({ claim, evidence }: { claim: ClaimDef; evidence: Evidence }) {
  const ref = referenceOf(claim.slug);
  const start = () => P.newPractice("Registrant", toMicro(claim.claimed), toMicro(claim.exactBand), toMicro(claim.tolerance), claim.quorum);
  const [s, setS] = useState<P.PracticeState>(start);
  const [actor, setActor] = useState("Rerunner A");
  const [target, setTarget] = useState("Rerunner B");
  const [custom, setCustom] = useState(claim.claimed.toFixed(2));
  const [reason, setReason] = useState("split differs from the paper");
  const [err, setErr] = useState<string | null>(null);
  const [flash, setFlash] = useState(0);
  useEffect(() => setS(start()), [claim.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  const base = evidence ?? (ref ? { hash: ref.hash, valueMicro: ref.report.primary.valueMicro } : null);
  const apply = (o: P.Outcome) => {
    if (!o.ok) {
      setErr(`Refused: ${namesOf(o.bits).map((w) => w.label).join(", ")}.`);
      return;
    }
    setErr(null);
    if (o.state.verdict !== s.verdict) setFlash((f) => f + 1);
    setS(o.state);
  };
  const fakeHash = (seed: string) => {
    let h = 0n;
    for (const ch of seed) h = (h * 131n + BigInt(ch.charCodeAt(0))) % (1n << 256n);
    return `0x${h.toString(16).padStart(64, "0").slice(-64)}`;
  };
  const customMicro = Math.round(Number(custom) * 1e6);
  return (
    <div className="grid gap-4" data-testid="practice">
      <div className="flex flex-wrap items-center gap-3">
        <Stamp v={s.verdict} big drop key={flash} testid="practice-verdict" />
        <span className="text-[14px]">
          exact {s.counts.exact} · within {s.counts.within} · outside {s.counts.outside} · quorum {s.quorum}
          {P.isContested(s) ? " · contested" : ""}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="field">
          <span>Act as</span>
          <select value={actor} onChange={(e) => setActor(e.target.value)} data-testid="practice-actor">
            {ACTORS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Other result (%)</span>
          <input inputMode="decimal" value={custom} onChange={(e) => setCustom(e.target.value)} data-testid="practice-custom" />
        </label>
        <label className="field">
          <span>Dispute target</span>
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            {ACTORS.filter((a) => a !== "Registrant").map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-3">
        {base ? (
          <Btn variant="solid" size="sm" onClick={() => apply(P.attest(s, actor, base.hash, base.valueMicro))} testid="practice-attest">
            Attest {fmtMicro(base.valueMicro, 2)} % ({evidence ? "your rerun" : "reference"})
          </Btn>
        ) : null}
        <Btn size="sm" disabled={!Number.isFinite(customMicro)} onClick={() => apply(P.attest(s, actor, fakeHash(`${actor}${custom}${s.clock}`), customMicro))} testid="practice-attest-custom">
          Attest {Number.isFinite(customMicro) ? `${custom} %` : "a result"} ({CLASS_WORDS[Number.isFinite(customMicro) ? classify(BigInt(s.claimedMicro), BigInt(customMicro), BigInt(s.bandMicro), BigInt(s.toleranceMicro)) : 0]})
        </Btn>
        <Btn size="sm" onClick={() => apply(P.revoke(s, actor))} testid="practice-revoke">
          Revoke
        </Btn>
        <Btn size="sm" onClick={() => apply(P.dispute(s, actor, target, reason))} testid="practice-dispute">
          Dispute {target}
        </Btn>
        <Btn size="sm" onClick={() => apply(P.withdraw(s, actor, target))}>
          Withdraw dispute
        </Btn>
        <Btn size="sm" onClick={() => setS(start())}>
          Reset
        </Btn>
      </div>
      <label className="field max-w-[520px]">
        <span>Dispute reason</span>
        <input value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      {err ? (
        <p className="note bad" data-testid="practice-error">
          {err}
        </p>
      ) : null}
      <ol className="grid gap-1 text-[13px]" data-testid="practice-events">
        {[...s.events].reverse().map((e, i) => (
          <li key={i} className="flex flex-wrap gap-x-3 border-b border-[var(--line)] py-1.5">
            <span className="mono text-[var(--muted)]">t{e.at}</span>
            <span className="lime">{e.kind}</span>
            <span className="text-[var(--muted)]">
              {e.kind === "registered" && `${e.actor} registered the claim`}
              {e.kind === "attested" && `${e.actor}: ${fmtMicro(e.resultMicro, 4)} % · ${CLASS_WORDS[e.cls]} · round ${e.round} · ${e.reportHash.slice(0, 10)}…`}
              {e.kind === "revoked" && `${e.actor} revoked round ${e.round}`}
              {e.kind === "disputed" && `${e.actor} disputed ${e.target}: “${e.reason}”`}
              {e.kind === "withdrawn" && `${e.actor} withdrew the dispute on ${e.target}`}
              {e.kind === "verdict" && `verdict ${["Pending", "Reproduced", "Within tolerance", "Not reproduced"][e.from]} → ${["Pending", "Reproduced", "Within tolerance", "Not reproduced"][e.to]}`}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
