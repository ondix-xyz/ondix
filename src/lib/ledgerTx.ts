"use client";

import { encodeFunctionData, keccak256, stringToBytes } from "viem";
import { CONTRACTS } from "@/config/contracts";
import { LEDGER_ABI } from "@/lib/abi";
import { read, simulate, waitForReceipt } from "@/lib/client";
import { claimHash, sourceHash } from "@/lib/rerun/report";
import { toMicro, type ClaimDef } from "@/lib/rerun/claims";

/*
 * Every write to OndixEvidenceLedger from the browser: the check view first (reason bits shown before the wallet opens), then an
 * eth_call from the sender, then the visitor's own wallet signs. The site never signs anything.
 */

export type Send = (tx: { to?: string; data: string }) => Promise<string>;

const metric32 = (s: string) => {
  const bytes = stringToBytes(s.slice(0, 31));
  const out = new Uint8Array(32);
  out.set(bytes);
  return `0x${[...out].map((b) => b.toString(16).padStart(2, "0")).join("")}` as `0x${string}`;
};

export type ClaimTerms = { claimHash: `0x${string}`; sourceHash: `0x${string}`; metric: `0x${string}`; claimedValue: bigint; exactBand: bigint; tolerance: bigint; quorum: number };

export function termsOf(c: ClaimDef): ClaimTerms {
  return {
    claimHash: claimHash(c),
    sourceHash: sourceHash(),
    metric: metric32(c.metric),
    claimedValue: BigInt(toMicro(c.claimed)),
    exactBand: BigInt(toMicro(c.exactBand)),
    tolerance: BigInt(toMicro(c.tolerance)),
    quorum: c.quorum,
  };
}

export function customTerms(input: { record: unknown; source: string; metric: string; claimed: number; exactBand: number; tolerance: number; quorum: number }, hash: `0x${string}`): ClaimTerms {
  return {
    claimHash: hash,
    sourceHash: keccak256(stringToBytes(input.source.trim())),
    metric: metric32(input.metric),
    claimedValue: BigInt(toMicro(input.claimed)),
    exactBand: BigInt(toMicro(input.exactBand)),
    tolerance: BigInt(toMicro(input.tolerance)),
    quorum: input.quorum,
  };
}

const L = () => CONTRACTS.ledger;

export async function checkRegister(t: ClaimTerms): Promise<bigint> {
  return read<bigint>({ to: L(), abi: LEDGER_ABI, fn: "checkRegister", args: [t] });
}
export async function claimIdOfTerms(t: ClaimTerms): Promise<bigint> {
  const key = await read<`0x${string}`>({ to: L(), abi: LEDGER_ABI, fn: "termsKey", args: [t] });
  return read<bigint>({ to: L(), abi: LEDGER_ABI, fn: "claimIdOfTerms", args: [key] });
}
export async function checkAttest(id: bigint, who: string, reportHash: `0x${string}`, result: bigint): Promise<{ bits: bigint; predicted: number }> {
  const [bits, predicted] = await read<[bigint, number]>({ to: L(), abi: LEDGER_ABI, fn: "checkAttest", args: [id, who, reportHash, result] });
  return { bits, predicted: Number(predicted) };
}
export async function checkDispute(id: bigint, who: string, attester: string): Promise<bigint> {
  return read<bigint>({ to: L(), abi: LEDGER_ABI, fn: "checkDispute", args: [id, who, attester] });
}

async function send(from: string, sendTx: Send, data: `0x${string}`) {
  await simulate(from, L(), data);
  const hash = await sendTx({ to: L(), data });
  const r = await waitForReceipt(hash, 180_000);
  if (!r.ok) throw new Error("The transaction reverted.");
  return hash;
}

export const registerClaim = (from: string, s: Send, t: ClaimTerms) => send(from, s, encodeFunctionData({ abi: LEDGER_ABI, functionName: "registerClaim", args: [t] } as never));
export const attest = (from: string, s: Send, id: bigint, reportHash: `0x${string}`, result: bigint) => send(from, s, encodeFunctionData({ abi: LEDGER_ABI, functionName: "attest", args: [id, reportHash, result] } as never));
export const revoke = (from: string, s: Send, id: bigint) => send(from, s, encodeFunctionData({ abi: LEDGER_ABI, functionName: "revoke", args: [id] } as never));
export const dispute = (from: string, s: Send, id: bigint, attester: string, reason: string) =>
  send(from, s, encodeFunctionData({ abi: LEDGER_ABI, functionName: "dispute", args: [id, attester, keccak256(stringToBytes(reason.trim()))] } as never));
export const withdrawDispute = (from: string, s: Send, id: bigint, attester: string) => send(from, s, encodeFunctionData({ abi: LEDGER_ABI, functionName: "withdrawDispute", args: [id, attester] } as never));
