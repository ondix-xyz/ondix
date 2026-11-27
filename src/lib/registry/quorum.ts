/*
 * TypeScript mirror of contracts/src/OndixQuorumMath.sol. quorum.test.ts checks the constants against the Solidity file and the
 * rules on shared vectors, so the practice ledger and the claim pages say exactly what the contract would.
 */

export const CLASS = { NONE: 0, EXACT: 1, WITHIN: 2, OUTSIDE: 3 } as const;
export const VERDICT = { PENDING: 0, REPRODUCED: 1, WITHIN: 2, NOT_REPRODUCED: 3 } as const;
export type ClassCode = (typeof CLASS)[keyof typeof CLASS];
export type VerdictCode = (typeof VERDICT)[keyof typeof VERDICT];

export const CLASS_WORDS: Record<number, string> = { 0: "—", 1: "Exact", 2: "Within tolerance", 3: "Outside tolerance" };
export const VERDICT_WORDS: Record<number, string> = { 0: "Pending", 1: "Reproduced", 2: "Within tolerance", 3: "Not reproduced" };

export function classify(claimed: bigint, result: bigint, exactBand: bigint, tolerance: bigint): ClassCode {
  const d = result > claimed ? result - claimed : claimed - result;
  if (d <= exactBand) return CLASS.EXACT;
  if (d <= tolerance) return CLASS.WITHIN;
  return CLASS.OUTSIDE;
}

export function contested(exactN: number, withinN: number, outsideN: number, quorum: number): boolean {
  return quorum > 0 && exactN + withinN >= quorum && outsideN >= quorum;
}

export function verdict(exactN: number, withinN: number, outsideN: number, quorum: number): VerdictCode {
  if (quorum === 0) return VERDICT.PENDING;
  if (contested(exactN, withinN, outsideN, quorum)) return VERDICT.PENDING;
  if (exactN >= quorum) return VERDICT.REPRODUCED;
  if (exactN + withinN >= quorum) return VERDICT.WITHIN;
  if (outsideN >= quorum) return VERDICT.NOT_REPRODUCED;
  return VERDICT.PENDING;
}

/** Class of a single rerun, as the verdict word a reader expects ("Reproduced" for an exact match). */
export function classAsVerdict(c: ClassCode): VerdictCode {
  return c === CLASS.EXACT ? VERDICT.REPRODUCED : c === CLASS.WITHIN ? VERDICT.WITHIN : c === CLASS.OUTSIDE ? VERDICT.NOT_REPRODUCED : VERDICT.PENDING;
}
