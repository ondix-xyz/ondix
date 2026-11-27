import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { expectedRuntime, verifyDeployment } from "./verify-lib.mjs";

const ART = JSON.parse(readFileSync(new URL("../src/lib/contracts/artifacts.json", import.meta.url), "utf8")).contracts;
const A = (n) => `0x${n.toString(16).padStart(40, "0")}`;
const L = A(0xe0a);
const TX = `0x${"cd".repeat(32)}`;
const R = ART.OndixEvidenceLedger;

function chain(over = {}) {
  const codes = { [L]: expectedRuntime(ART), ...over.codes };
  return async (method, params) => {
    if (method === "eth_chainId") return over.chainId ?? "0x1237";
    if (method === "eth_getCode") return codes[params[0]] ?? "0x";
    if (method === "eth_getTransactionByHash") return params[0] === TX ? { input: over.input ?? R.creation, to: over.to ?? null } : null;
    if (method === "eth_getTransactionReceipt") return params[0] === TX ? { status: over.status ?? "0x1", contractAddress: over.created ?? L } : null;
    throw new Error(`unexpected ${method}`);
  };
}
const run = (over = {}, args = {}) => verifyDeployment({ ledger: L, ledgerTx: TX, rpc: chain(over), ART, ...args });

test("the ledger has no immutables, so its runtime is the artifact itself", () => {
  assert.deepEqual(R.immutables, []);
  assert.equal(expectedRuntime(ART), R.runtime.toLowerCase());
});

test("a true deployment matches", async () => {
  const r = await run();
  assert.equal(r.ok, true, r.lines.join("\n"));
});

test("wrong chain, wrong code, wrong tx details or no tx fail", async () => {
  assert.equal((await run({ chainId: "0x1" })).ok, false);
  assert.equal((await run({ codes: { [L]: "0x6000" } })).ok, false);
  assert.equal((await run({ input: `${R.creation}00` })).ok, false);
  assert.equal((await run({ status: "0x0" })).ok, false);
  assert.equal((await run({ created: A(1) })).ok, false);
  assert.equal((await run({ to: A(2) })).ok, false);
  assert.equal((await run({}, { ledgerTx: undefined })).ok, false);
});
