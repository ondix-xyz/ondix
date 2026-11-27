import nn from "../../../public/reports/sonar-nearest-neighbour.json";
import netTest from "../../../public/reports/sonar-no-hidden-test.json";
import netTrain from "../../../public/reports/sonar-no-hidden-train.json";
import { CLAIMS, type ClaimDef } from "./claims";
import type { Report } from "./report";
import { classAsVerdict, VERDICT, type VerdictCode } from "@/lib/registry/quorum";

/*
 * The published reference reruns: produced by `npx tsx scripts/rerun.mts` on 27 Nov 2026 and committed as JSON (public/reports).
 * rerun.test.ts recomputes every one and fails if a hash changes. The browser rerun compares its own hash with these.
 */

export type Reference = { hash: string; report: Report; log: string[] };

export const REFERENCE: Record<string, Reference> = {
  "sonar-nearest-neighbour": nn as unknown as Reference,
  "sonar-no-hidden-test": netTest as unknown as Reference,
  "sonar-no-hidden-train": netTrain as unknown as Reference,
};

export const RERUN_DATE = "2026-11-27";

export function referenceOf(slug: string): Reference | null {
  return REFERENCE[slug] ?? null;
}

/** The verdict the reference rerun alone points to (one rerun; the ledger needs the claim's quorum). */
export function referenceVerdict(c: ClaimDef): VerdictCode {
  const r = referenceOf(c.slug);
  return r ? classAsVerdict(r.report.class) : VERDICT.PENDING;
}

export const rerunClaims = () => CLAIMS.filter((c) => c.plan);
export const pendingClaims = () => CLAIMS.filter((c) => !c.plan);
