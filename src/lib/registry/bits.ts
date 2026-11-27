/*
 * Reason bits of OndixEvidenceLedger (check views and Refused(bits)), with plain words. bits.test.ts reads the Solidity file and
 * fails when a value here drifts from the contract.
 */

export type BitWord = { bit: number; key: string; label: string; help: string };

export const REASON_BITS: BitWord[] = [
  { bit: 0, key: "R_NO_CLAIM", label: "No such claim", help: "There is no claim with this number on the ledger." },
  { bit: 1, key: "R_ZERO_HASH", label: "Missing hash", help: "A claim, report or dispute reason needs a non-zero hash." },
  { bit: 2, key: "R_BAD_QUORUM", label: "Quorum out of range", help: "Between 1 and 16 agreeing attestations." },
  { bit: 3, key: "R_BAND_OVER_TOLERANCE", label: "Exact band wider than tolerance", help: "The exact band must not be wider than the tolerance." },
  { bit: 4, key: "R_TERMS_TAKEN", label: "Already registered", help: "A claim with the same hash and the same terms is already on the ledger." },
  { bit: 5, key: "R_IS_REGISTRANT", label: "Registrant cannot attest", help: "The wallet that registered a claim cannot attest it: reruns must come from someone else." },
  { bit: 6, key: "R_ALREADY_ACTIVE", label: "Already attested", help: "This wallet already has an active attestation here. Revoke it first to post a new one." },
  { bit: 7, key: "R_NOT_ACTIVE", label: "No active attestation", help: "There is no active attestation from this wallet to act on." },
  { bit: 8, key: "R_NOT_PARTICIPANT", label: "Not a participant", help: "Only the registrant or another attester of the same claim can dispute." },
  { bit: 9, key: "R_SELF_DISPUTE", label: "Own attestation", help: "Nobody disputes their own attestation; revoke it instead." },
  { bit: 10, key: "R_ALREADY_DISPUTED", label: "Already disputed", help: "This wallet already has an open dispute on that attestation." },
  { bit: 11, key: "R_NO_DISPUTE", label: "No open dispute", help: "This wallet has no open dispute on that attestation." },
  { bit: 12, key: "R_ATTESTER_CAP", label: "Attester limit reached", help: "A claim takes at most 1,000 attesters." },
];

export function namesOf(bits: bigint | number, table: BitWord[] = REASON_BITS): BitWord[] {
  const b = BigInt(bits);
  return table.filter((w) => (b >> BigInt(w.bit)) & 1n);
}

export const bitOf = (key: string) => {
  const w = REASON_BITS.find((x) => x.key === key);
  if (!w) throw new Error(`unknown bit ${key}`);
  return 1 << w.bit;
};
