"use client";

import { useEffect, useMemo, useState } from "react";
import { Btn } from "@/components/site/Btn";
import { CopyChip } from "@/components/site/CaCopy";
import { Tag } from "@/components/site/PageHead";
import { useWallet } from "@/components/wallet/WalletProvider";
import { useWalletModal } from "@/components/wallet/WalletButton";
import { explorerTx } from "@/config/brand";
import { ledgerLive } from "@/config/contracts";
import { explain } from "@/lib/client";
import * as tx from "@/lib/ledgerTx";
import { bitOf, namesOf } from "@/lib/registry/bits";
import { choose, readClaim, type Draft } from "@/lib/registry/reader";
import { hashOf } from "@/lib/rerun/report";

/*
 * Register a claim: paste the sentence, the rule-based reader drafts the terms (and asks when it cannot tell), you check and edit
 * them, the page shows the canonical record and its hash, the same refusal rules as the contract, then registers on chain from
 * your wallet, or keeps a practice draft in this browser while the ledger is not deployed.
 */

const SAMPLE = "Gorman and Sejnowski further report that a nearest neighbor classifier on the same data gave an 82.7% probability of correct classification.";
const KEY = "ondix:drafts";

type Saved = { hash: string; at: number; metric: string; claimed: number; tolerance: number; source: string };

export function RegisterForm() {
  const [sentence, setSentence] = useState(SAMPLE);
  const [draft, setDraft] = useState<Draft>(() => readClaim(SAMPLE));
  const [source, setSource] = useState("doi:10.1016/0893-6080(88)90023-8");
  const [location, setLocation] = useState("Results, nearest-neighbour comparison");
  const [metric, setMetric] = useState("accuracy %");
  const [claimed, setClaimed] = useState("82.7");
  const [band, setBand] = useState("0.05");
  const [tolerance, setTolerance] = useState("2.0");
  const [quorum, setQuorum] = useState("2");
  const [data, setData] = useState("");
  const [code, setCode] = useState("");
  const [saved, setSaved] = useState<Saved[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; tx?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const wallet = useWallet();
  const { open } = useWalletModal();

  useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem(KEY) ?? "[]") as Saved[]);
    } catch {
      setSaved([]);
    }
  }, []);

  const read = (s: string) => {
    const d = readClaim(s);
    setDraft(d);
    if (d.chosen) {
      setClaimed(String(d.chosen.value));
      if (d.exactBand !== null) setBand(String(d.exactBand));
    }
    if (d.metric) setMetric(d.metric);
  };
  const pick = (i: number) => {
    const d = choose(draft, i);
    setDraft(d);
    if (d.chosen) setClaimed(String(d.chosen.value));
    if (d.exactBand !== null) setBand(String(d.exactBand));
  };

  const nums = { claimed: Number(claimed), band: Number(band), tolerance: Number(tolerance), quorum: Number(quorum) };
  const record = useMemo(
    () => ({ schema: "ondix.claim/1", statement: sentence.trim(), source: source.trim(), location: location.trim(), metric, claimed, exactBand: band, tolerance, quorum: nums.quorum, data: data.trim() || null, code: code.trim() || null }),
    [sentence, source, location, metric, claimed, band, tolerance, nums.quorum, data, code],
  );
  const hash = hashOf(record);
  let bits = 0;
  if (!sentence.trim() || !source.trim()) bits |= bitOf("R_ZERO_HASH");
  if (!Number.isInteger(nums.quorum) || nums.quorum < 1 || nums.quorum > 16) bits |= bitOf("R_BAD_QUORUM");
  if (!(nums.band <= nums.tolerance)) bits |= bitOf("R_BAND_OVER_TOLERANCE");
  const numbersOk = [nums.claimed, nums.band, nums.tolerance].every((n) => Number.isFinite(n)) && nums.band >= 0 && nums.tolerance >= 0;
  const terms = tx.customTerms({ record, source, metric, claimed: nums.claimed, exactBand: nums.band, tolerance: nums.tolerance, quorum: nums.quorum }, hash);

  async function register() {
    setMsg(null);
    if (!ledgerLive()) {
      const next = [{ hash, at: Date.now(), metric, claimed: nums.claimed, tolerance: nums.tolerance, source }, ...saved.filter((s) => s.hash !== hash)].slice(0, 20);
      setSaved(next);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // storage refused: the draft stays on screen
      }
      setMsg({ ok: true, text: "Saved as a practice draft in this browser. Nothing was sent anywhere." });
      return;
    }
    if (!wallet.address) return open();
    if (!wallet.onChain) return wallet.switchNetwork();
    setBusy(true);
    try {
      const chainBits = await tx.checkRegister(terms);
      if (chainBits !== 0n) {
        setMsg({ ok: false, text: `The ledger would refuse: ${namesOf(chainBits).map((w) => w.label).join(", ")}.` });
        return;
      }
      const h = await tx.registerClaim(wallet.address, wallet.sendTransaction, terms);
      setMsg({ ok: true, text: "Registered.", tx: h });
    } catch (e) {
      setMsg({ ok: false, text: explain(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="grid gap-5">
        <label className="field">
          <span>The sentence from the paper</span>
          <textarea value={sentence} onChange={(e) => setSentence(e.target.value)} data-testid="reg-sentence" />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Btn size="sm" onClick={() => read(sentence)} testid="reg-read">
            Read the sentence
          </Btn>
          <span className="text-[12px] text-[var(--muted)]">Claim reader: rule-based, no AI model running.</span>
          <Tag kind="proto" />
        </div>
        {draft.questions.length ? (
          <div className="note warn grid gap-2" data-testid="reg-questions">
            {draft.questions.map((q) => (
              <p key={q}>{q}</p>
            ))}
            {draft.candidates.length > 1 && !draft.chosen ? (
              <div className="flex flex-wrap gap-2">
                {draft.candidates.map((c, i) => (
                  <Btn key={`${c.text}-${i}`} size="sm" onClick={() => pick(i)}>
                    {c.text}
                  </Btn>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-[13px] text-[var(--muted)]" data-testid="reg-read-ok">
            Found {draft.chosen?.text ?? "—"}{draft.spread !== null ? `, spread ${draft.spread}` : ""}; metric {draft.metric ?? "—"}; exact band ±{draft.exactBand ?? "—"} (half of the last reported digit).
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field">
            <span>Source (DOI or URL)</span>
            <input value={source} onChange={(e) => setSource(e.target.value)} />
          </label>
          <label className="field">
            <span>Where (table, figure, section)</span>
            <input value={location} onChange={(e) => setLocation(e.target.value)} />
          </label>
          <label className="field">
            <span>Metric</span>
            <input value={metric} onChange={(e) => setMetric(e.target.value)} />
          </label>
          <label className="field">
            <span>Claimed value</span>
            <input inputMode="decimal" value={claimed} onChange={(e) => setClaimed(e.target.value)} data-testid="reg-claimed" />
          </label>
          <label className="field">
            <span>Exact band (±)</span>
            <input inputMode="decimal" value={band} onChange={(e) => setBand(e.target.value)} />
          </label>
          <label className="field">
            <span>Tolerance (±)</span>
            <input inputMode="decimal" value={tolerance} onChange={(e) => setTolerance(e.target.value)} data-testid="reg-tolerance" />
          </label>
          <label className="field">
            <span>Quorum (1–16)</span>
            <input inputMode="numeric" value={quorum} onChange={(e) => setQuorum(e.target.value)} data-testid="reg-quorum" />
          </label>
          <label className="field">
            <span>Data (URL + sha256, optional)</span>
            <input value={data} onChange={(e) => setData(e.target.value)} />
          </label>
          <label className="field sm:col-span-2">
            <span>Code (repository + commit, optional)</span>
            <input value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
        </div>
      </div>
      <div className="grid content-start gap-5">
        <div className="glow p-6">
          <div className="dots" />
          <div className="relative grid gap-3">
            <p className="label lime">Claim record → hash</p>
            <pre className="mono max-h-[260px] overflow-auto whitespace-pre-wrap break-all text-[12px] text-[#d9dccd]">{JSON.stringify(record, null, 1)}</pre>
            <CopyChip value={hash} head={12} tail={10} />
            <p className="text-[12px] text-[var(--muted)]">The text stays off chain; the hash and the numeric terms go on chain. Changing any word changes the hash.</p>
          </div>
        </div>
        <div className="grid gap-2" data-testid="reg-checks">
          {bits || !numbersOk ? (
            <p className="note bad">
              Would be refused: {[...namesOf(bits).map((w) => w.label), ...(numbersOk ? [] : ["numbers missing"])].join(", ")}.
            </p>
          ) : (
            <p className="note">Same rules as the contract: passes (hash present, quorum in range, exact band within tolerance).</p>
          )}
          <Btn variant="solid" onClick={register} disabled={busy || !!bits || !numbersOk} testid="reg-go">
            {ledgerLive() ? (busy ? "Waiting…" : "Register on Robinhood Chain") : "Save as a practice draft"}
          </Btn>
          {!ledgerLive() ? <p className="text-[12px] text-[var(--muted)]">The ledger is not deployed yet: drafts stay in this browser only.</p> : null}
          {msg ? (
            <p className={`note ${msg.ok ? "" : "bad"}`} data-testid="reg-msg">
              {msg.text}{" "}
              {msg.tx ? (
                <a className="underline" href={explorerTx(msg.tx)} target="_blank" rel="noreferrer">
                  View the transaction
                </a>
              ) : null}
            </p>
          ) : null}
        </div>
        {saved.length ? (
          <div>
            <p className="label mb-2">Practice drafts in this browser</p>
            <ul className="grid gap-1 text-[13px]">
              {saved.map((s) => (
                <li key={s.hash} className="flex flex-wrap gap-2 border-b border-[var(--line)] py-1">
                  <span className="mono">{s.hash.slice(0, 12)}…</span>
                  <span>
                    {s.metric} {s.claimed} ±{s.tolerance}
                  </span>
                  <span className="text-[var(--muted)]">{s.source}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
