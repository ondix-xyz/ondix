import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { REASON_BITS, namesOf } from "./bits";
import { CLASS, VERDICT, classify, verdict } from "./quorum";
import { attest, checkDispute, dispute, newPractice, revoke, withdraw, type PracticeState } from "./practice";

const sol = readFileSync(new URL("../../../contracts/src/OndixEvidenceLedger.sol", import.meta.url), "utf8");
const lib = readFileSync(new URL("../../../contracts/src/OndixQuorumMath.sol", import.meta.url), "utf8");

test("every reason bit matches the contract", () => {
  const found = [...sol.matchAll(/uint256 public constant (R_[A-Z_]+) = 1 << (\d+);/g)].map((m) => [m[1], Number(m[2])] as const);
  assert.equal(found.length, REASON_BITS.length);
  for (const [key, bit] of found) assert.equal(REASON_BITS.find((w) => w.key === key)?.bit, bit, key);
  assert.deepEqual(namesOf(0b101).map((w) => w.key), ["R_NO_CLAIM", "R_BAD_QUORUM"]);
});

test("class and verdict codes match the library", () => {
  const val = (name: string) => Number(new RegExp(`${name} = (\\d+);`).exec(lib)?.[1]);
  assert.equal(val("CLASS_EXACT"), CLASS.EXACT);
  assert.equal(val("CLASS_WITHIN"), CLASS.WITHIN);
  assert.equal(val("CLASS_OUTSIDE"), CLASS.OUTSIDE);
  assert.equal(val("VERDICT_REPRODUCED"), VERDICT.REPRODUCED);
  assert.equal(val("VERDICT_WITHIN"), VERDICT.WITHIN);
  assert.equal(val("VERDICT_NOT_REPRODUCED"), VERDICT.NOT_REPRODUCED);
});

test("classify follows the bands, verdict needs a quorum and goes pending when contested", () => {
  const c = 82_700_000n;
  assert.equal(classify(c, 82_692_308n, 50_000n, 2_000_000n), CLASS.EXACT);
  assert.equal(classify(c, 82_596_154n, 50_000n, 2_000_000n), CLASS.WITHIN);
  assert.equal(classify(c, 80_700_000n, 50_000n, 2_000_000n), CLASS.WITHIN);
  assert.equal(classify(c, 80_699_999n, 50_000n, 2_000_000n), CLASS.OUTSIDE);
  assert.equal(verdict(2, 0, 0, 2), VERDICT.REPRODUCED);
  assert.equal(verdict(1, 1, 0, 2), VERDICT.WITHIN);
  assert.equal(verdict(0, 0, 2, 2), VERDICT.NOT_REPRODUCED);
  assert.equal(verdict(1, 0, 1, 2), VERDICT.PENDING);
  assert.equal(verdict(1, 0, 1, 1), VERDICT.PENDING);
  assert.equal(verdict(5, 5, 5, 0), VERDICT.PENDING);
});

const ok = (o: ReturnType<typeof attest>): PracticeState => {
  if (!o.ok) throw new Error(`refused ${o.bits}`);
  return o.state;
};

test("practice ledger replays the contract scenarios", () => {
  let s = newPractice("reg", 82_700_000, 50_000, 2_000_000, 2);
  const h = (n: number) => `0x${n.toString(16).padStart(64, "0")}`;
  assert.equal(attest(s, "reg", h(1), 82_700_000).ok, false);
  s = ok(attest(s, "a", h(1), 82_692_308));
  assert.equal(s.verdict, VERDICT.PENDING);
  assert.equal(attest(s, "a", h(2), 1).ok, false);
  s = ok(attest(s, "b", h(2), 82_596_154));
  assert.equal(s.verdict, VERDICT.WITHIN);
  // Outsiders cannot dispute; participants can, and a dispute uncounts until withdrawn.
  assert.notEqual(checkDispute(s, "x", "a"), 0);
  s = ok(dispute(s, "reg", "a", "seed not pinned"));
  assert.equal(s.verdict, VERDICT.PENDING);
  s = ok(dispute(s, "b", "a", "split"));
  s = ok(withdraw(s, "reg", "a"));
  assert.equal(s.counts.exact, 0);
  s = ok(withdraw(s, "b", "a"));
  assert.equal(s.verdict, VERDICT.WITHIN);
  // Revoke while disputed does not uncount twice; a new round starts clean.
  s = ok(dispute(s, "reg", "b", "why"));
  s = ok(revoke(s, "b"));
  assert.equal(s.counts.within, 0);
  s = ok(withdraw(s, "reg", "b"));
  assert.equal(s.counts.within, 0);
  s = ok(attest(s, "b", h(3), 60_000_000));
  assert.equal(s.att.b.round, 2);
  assert.equal(s.counts.outside, 1);
  const kinds = s.events.map((e) => e.kind);
  assert.ok(kinds.includes("verdict"));
});
