import { keccak256, stringToBytes } from "viem";
import { claimRecord, PAPER, toMicro, type ClaimDef } from "./claims";
import { DATASET, type Row } from "./data";
import { ENGINE_VERSION, runProtocol, type Logger, type ProtocolResult, type Yield } from "./engine";
import { classify, type ClassCode } from "@/lib/registry/quorum";

/*
 * A rerun report: the claim, the data and code versions, both protocol results, the difference and the class. No timestamps or
 * machine details, so two honest reruns of the same code on the same file produce the same JSON and the same keccak256 hash.
 */

/** JSON with object keys sorted at every level: one byte sequence per value. */
export function canonical(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  const o = value as Record<string, unknown>;
  return `{${Object.keys(o)
    .filter((k) => o[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
    .join(",")}}`;
}

export const hashOf = (value: unknown) => keccak256(stringToBytes(canonical(value)));
export const claimHash = (c: ClaimDef) => hashOf(claimRecord(c));
export const sourceHash = () => keccak256(stringToBytes(`doi:${PAPER.doi}`));

export type Report = {
  schema: "ondix.report/1";
  claim: { slug: string; hash: string; statement: string };
  data: { name: string; sha256: string; rows: number };
  code: { engine: string; protocol: string; model: unknown };
  claimedMicro: number;
  exactBandMicro: number;
  toleranceMicro: number;
  primary: ProtocolResult;
  sensitivity: ProtocolResult & { why: string };
  differenceMicro: number;
  class: ClassCode;
  sensitivityClass: ClassCode;
};

export function buildReport(c: ClaimDef, primary: ProtocolResult, sensitivity: ProtocolResult, dataSha256: string): Report {
  if (!c.plan) throw new Error("This claim has no rerun plan.");
  const claimed = toMicro(c.claimed);
  const band = toMicro(c.exactBand);
  const tol = toMicro(c.tolerance);
  return {
    schema: "ondix.report/1",
    claim: { slug: c.slug, hash: claimHash(c), statement: c.statement },
    data: { name: DATASET.name, sha256: dataSha256, rows: DATASET.rows },
    code: { engine: ENGINE_VERSION, protocol: c.plan.primary.protocol, model: c.plan.primary.model },
    claimedMicro: claimed,
    exactBandMicro: band,
    toleranceMicro: tol,
    primary,
    sensitivity: { ...sensitivity, why: c.plan.sensitivity.why },
    differenceMicro: primary.valueMicro - claimed,
    class: classify(BigInt(claimed), BigInt(primary.valueMicro), BigInt(band), BigInt(tol)),
    sensitivityClass: classify(BigInt(claimed), BigInt(sensitivity.valueMicro), BigInt(band), BigInt(tol)),
  };
}

/** Runs a claim's plan end to end: primary protocol, then the sensitivity protocol. */
export async function rerunClaim(c: ClaimDef, rows: Row[], dataSha256: string, log: Logger = () => {}, pause?: Yield): Promise<{ report: Report; hash: `0x${string}` }> {
  if (!c.plan) throw new Error(c.notRunReason ?? "This claim has no rerun plan.");
  log(`claim   ${c.slug}`);
  log(`hash    ${claimHash(c)}`);
  log(`data    ${DATASET.name}, ${rows.length} rows, sha256 ${dataSha256.slice(0, 16)}…`);
  log(`engine  ${ENGINE_VERSION}`);
  const primary = await runProtocol(rows, c.plan.primary.model, c.plan.primary.protocol, log, pause);
  log(`sensitivity: ${c.plan.sensitivity.why}`);
  const sensitivity = await runProtocol(rows, c.plan.sensitivity.model, c.plan.sensitivity.protocol, log, pause);
  const report = buildReport(c, primary, sensitivity, dataSha256);
  const hash = hashOf(report);
  log(`report  ${hash}`);
  return { report, hash };
}

export const fmtMicro = (v: number, digits = 2) => (v / 1e6).toFixed(digits);
export const fmtSigned = (v: number, digits = 2) => `${v > 0 ? "+" : v < 0 ? "−" : "±"}${Math.abs(v / 1e6).toFixed(digits)}`;
