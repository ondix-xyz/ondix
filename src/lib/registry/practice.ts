import { bitOf } from "./bits";
import { classify, contested, verdict, type ClassCode, type VerdictCode } from "./quorum";

/*
 * Practice ledger: the same rules as OndixEvidenceLedger, played in the browser with named pretend wallets, so the whole flow
 * (register, attest, dispute, withdraw, revoke, verdict) can be tried without a wallet or a deployed contract. Nothing here is on
 * chain; the page says so next to it. practice.test.ts replays the contract's own test scenarios against it.
 */

export type PEvent =
  | { kind: "registered"; actor: string; at: number }
  | { kind: "attested"; actor: string; reportHash: string; resultMicro: number; cls: ClassCode; round: number; at: number }
  | { kind: "revoked"; actor: string; round: number; at: number }
  | { kind: "disputed"; actor: string; target: string; reason: string; round: number; at: number }
  | { kind: "withdrawn"; actor: string; target: string; round: number; at: number }
  | { kind: "verdict"; from: VerdictCode; to: VerdictCode; at: number };

type Att = { status: 0 | 1 | 2; cls: ClassCode; open: number; round: number; resultMicro: number; reportHash: string };

export type PracticeState = {
  registrant: string;
  claimedMicro: number;
  bandMicro: number;
  toleranceMicro: number;
  quorum: number;
  att: Record<string, Att>;
  disputes: Record<string, true>; // `${target}|${round}|${by}`
  counts: { exact: number; within: number; outside: number };
  verdict: VerdictCode;
  events: PEvent[];
  clock: number;
};

export function newPractice(registrant: string, claimedMicro: number, bandMicro: number, toleranceMicro: number, quorum: number): PracticeState {
  return {
    registrant,
    claimedMicro,
    bandMicro,
    toleranceMicro,
    quorum,
    att: {},
    disputes: {},
    counts: { exact: 0, within: 0, outside: 0 },
    verdict: 0,
    events: [{ kind: "registered", actor: registrant, at: 0 }],
    clock: 1,
  };
}

const copyState = (s: PracticeState): PracticeState => ({ ...s, att: Object.fromEntries(Object.entries(s.att).map(([k, v]) => [k, { ...v }])), disputes: { ...s.disputes }, counts: { ...s.counts }, events: [...s.events] });

function count(s: PracticeState, cls: ClassCode, d: 1 | -1) {
  if (cls === 1) s.counts.exact += d;
  else if (cls === 2) s.counts.within += d;
  else if (cls === 3) s.counts.outside += d;
}

function settle(s: PracticeState) {
  const next = verdict(s.counts.exact, s.counts.within, s.counts.outside, s.quorum);
  if (next !== s.verdict) {
    s.events.push({ kind: "verdict", from: s.verdict, to: next, at: s.clock++ });
    s.verdict = next;
  }
}

export type Outcome = { ok: true; state: PracticeState } | { ok: false; bits: number };

export function checkAttest(s: PracticeState, who: string, reportHash: string): number {
  let bits = 0;
  if (!/^0x[0-9a-f]{64}$/i.test(reportHash) || /^0x0+$/.test(reportHash)) bits |= bitOf("R_ZERO_HASH");
  if (who === s.registrant) bits |= bitOf("R_IS_REGISTRANT");
  if (s.att[who]?.status === 1) bits |= bitOf("R_ALREADY_ACTIVE");
  return bits;
}

export function attest(prev: PracticeState, who: string, reportHash: string, resultMicro: number): Outcome {
  const bits = checkAttest(prev, who, reportHash);
  if (bits) return { ok: false, bits };
  const s = copyState(prev);
  const cls = classify(BigInt(s.claimedMicro), BigInt(resultMicro), BigInt(s.bandMicro), BigInt(s.toleranceMicro));
  const round = (s.att[who]?.round ?? 0) + 1;
  s.att[who] = { status: 1, cls, open: 0, round, resultMicro, reportHash };
  count(s, cls, 1);
  s.events.push({ kind: "attested", actor: who, reportHash, resultMicro, cls, round, at: s.clock++ });
  settle(s);
  return { ok: true, state: s };
}

export function revoke(prev: PracticeState, who: string): Outcome {
  const a = prev.att[who];
  if (!a || a.status !== 1) return { ok: false, bits: bitOf("R_NOT_ACTIVE") };
  const s = copyState(prev);
  const b = s.att[who];
  b.status = 2;
  if (b.open === 0) count(s, b.cls, -1);
  s.events.push({ kind: "revoked", actor: who, round: b.round, at: s.clock++ });
  settle(s);
  return { ok: true, state: s };
}

export function checkDispute(s: PracticeState, by: string, target: string): number {
  let bits = 0;
  const a = s.att[target];
  if (!a || a.status !== 1) bits |= bitOf("R_NOT_ACTIVE");
  if (by === target) bits |= bitOf("R_SELF_DISPUTE");
  if (by !== s.registrant && s.att[by]?.status !== 1) bits |= bitOf("R_NOT_PARTICIPANT");
  if (a?.status === 1 && s.disputes[`${target}|${a.round}|${by}`]) bits |= bitOf("R_ALREADY_DISPUTED");
  return bits;
}

export function dispute(prev: PracticeState, by: string, target: string, reason: string): Outcome {
  let bits = checkDispute(prev, by, target);
  if (!reason.trim()) bits |= bitOf("R_ZERO_HASH");
  if (bits) return { ok: false, bits };
  const s = copyState(prev);
  const a = s.att[target];
  s.disputes[`${target}|${a.round}|${by}`] = true;
  a.open += 1;
  if (a.open === 1) count(s, a.cls, -1);
  s.events.push({ kind: "disputed", actor: by, target, reason: reason.trim().slice(0, 140), round: a.round, at: s.clock++ });
  settle(s);
  return { ok: true, state: s };
}

export function withdraw(prev: PracticeState, by: string, target: string): Outcome {
  const a = prev.att[target];
  const key = a ? `${target}|${a.round}|${by}` : "";
  if (!a || !prev.disputes[key]) return { ok: false, bits: bitOf("R_NO_DISPUTE") };
  const s = copyState(prev);
  const b = s.att[target];
  delete s.disputes[key];
  b.open -= 1;
  if (b.open === 0 && b.status === 1) count(s, b.cls, 1);
  s.events.push({ kind: "withdrawn", actor: by, target, round: b.round, at: s.clock++ });
  settle(s);
  return { ok: true, state: s };
}

export const isContested = (s: PracticeState) => contested(s.counts.exact, s.counts.within, s.counts.outside, s.quorum);
