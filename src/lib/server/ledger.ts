import "server-only";
import { decodeEventLog, decodeFunctionResult, encodeFunctionData, type Abi } from "viem";
import { CONTRACTS, ledgerLive } from "@/config/contracts";
import { LEDGER_ABI } from "@/lib/abi";
import { scanBack } from "@/lib/logscan";
import { headBlock, logReader, memo, multicall, type RawLog } from "@/lib/server/chainread";

/*
 * Everything the site shows from OndixEvidenceLedger: every claim with its counters and verdict, every attestation of each claim,
 * and the event trail (ClaimRegistered, Attested, Revoked, Disputed, DisputeWithdrawn, VerdictChanged) from logs since the
 * deployment block. Reads are batched through Multicall3, cached 15 s, one read at a time; the scan says which blocks it could not read.
 */

const MAX_CLAIMS = 200;
const MAX_ATTESTERS = 50;

export type ChainClaim = {
  id: number;
  registrant: string;
  registeredAt: number;
  quorum: number;
  verdict: number;
  exactN: number;
  withinN: number;
  outsideN: number;
  attesterCount: number;
  claimedValue: string;
  exactBand: string;
  tolerance: string;
  claimHash: string;
  sourceHash: string;
  metric: string;
  contested: boolean;
  attestations: { attester: string; status: number; class: number; openDisputes: number; round: number; result: string; attestedAt: number; reportHash: string }[];
};

export type ChainEvent = { name: string; block: number; tx: string; logIndex: number; args: Record<string, string | number | boolean> };

export type LedgerView = {
  deployed: boolean;
  address: string | null;
  head: number | null;
  claims: ChainClaim[];
  events: ChainEvent[];
  scan: { fromBlock: number; toBlock: number; gaps: [number, number][]; stopped: boolean } | null;
  readAt: number;
};

const enc = (fn: string, args: unknown[] = []) => encodeFunctionData({ abi: LEDGER_ABI, functionName: fn, args } as never);
function dec<T>(fn: string, raw: string | null): T | null {
  if (!raw) return null;
  try {
    return decodeFunctionResult({ abi: LEDGER_ABI as Abi, functionName: fn, data: raw as `0x${string}` } as never) as T;
  } catch {
    return null;
  }
}

const text32 = (b: string) => {
  const hex = b.replace(/^0x/, "").replace(/(00)+$/, "");
  let s = "";
  for (let i = 0; i < hex.length; i += 2) s += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
  return s.replace(/[^\x20-\x7e]/g, "");
};

const flat = (v: unknown): string | number | boolean => (typeof v === "bigint" ? v.toString() : typeof v === "number" || typeof v === "boolean" ? v : String(v));

async function readAll(): Promise<LedgerView> {
  const address = CONTRACTS.ledger;
  const head = await headBlock().catch(() => null);
  const [countRaw] = await multicall([{ to: address, data: enc("claimCount") }]);
  const count = Number(dec<bigint>("claimCount", countRaw) ?? 0n);
  const ids = Array.from({ length: Math.min(count, MAX_CLAIMS) }, (_, i) => count - i);
  const claimRaw = await multicall(ids.flatMap((id) => [{ to: address, data: enc("claim", [BigInt(id)]) }, { to: address, data: enc("attesters", [BigInt(id), 0n, BigInt(MAX_ATTESTERS)]) }, { to: address, data: enc("contested", [BigInt(id)]) }]));
  type C = { registrant: string; registeredAt: bigint; quorum: number; verdict: number; exactN: number; withinN: number; outsideN: number; attesterCount: number; claimedValue: bigint; exactBand: bigint; tolerance: bigint; claimHash: string; sourceHash: string; metric: string };
  const partial = ids.map((id, k) => ({ id, c: dec<C>("claim", claimRaw[k * 3]), who: dec<readonly string[]>("attesters", claimRaw[k * 3 + 1]) ?? [], contested: dec<boolean>("contested", claimRaw[k * 3 + 2]) ?? false }));
  const attCalls = partial.flatMap((p) => p.who.map((a) => ({ to: address, data: enc("attestation", [BigInt(p.id), a]) })));
  const attRaw = await multicall(attCalls);
  type A = { status: number; class: number; openDisputes: number; round: number; result: bigint; attestedAt: bigint; reportHash: string };
  let at = 0;
  const claims: ChainClaim[] = [];
  for (const p of partial) {
    const atts = p.who.map((a) => ({ a, v: dec<A>("attestation", attRaw[at++]) }));
    if (!p.c) continue;
    claims.push({
      id: p.id,
      registrant: p.c.registrant,
      registeredAt: Number(p.c.registeredAt),
      quorum: p.c.quorum,
      verdict: p.c.verdict,
      exactN: p.c.exactN,
      withinN: p.c.withinN,
      outsideN: p.c.outsideN,
      attesterCount: p.c.attesterCount,
      claimedValue: p.c.claimedValue.toString(),
      exactBand: p.c.exactBand.toString(),
      tolerance: p.c.tolerance.toString(),
      claimHash: p.c.claimHash,
      sourceHash: p.c.sourceHash,
      metric: text32(p.c.metric),
      contested: p.contested,
      attestations: atts.filter((x) => x.v).map(({ a, v }) => ({ attester: a, status: v!.status, class: v!.class, openDisputes: v!.openDisputes, round: v!.round, result: v!.result.toString(), attestedAt: Number(v!.attestedAt), reportHash: v!.reportHash })),
    });
  }
  let events: ChainEvent[] = [];
  let scan: LedgerView["scan"] = null;
  if (head !== null) {
    const from = Math.max(0, CONTRACTS.block || 0);
    const r = await scanBack<RawLog>(logReader({ address, topics: [] }), from, head, { maxCalls: 24 });
    scan = { fromBlock: r.fromBlock, toBlock: r.toBlock, gaps: r.gaps, stopped: r.stopped };
    events = r.logs
      .map((l) => {
        try {
          const d = decodeEventLog({ abi: LEDGER_ABI, data: l.data as `0x${string}`, topics: l.topics as [`0x${string}`, ...`0x${string}`[]] }) as unknown as { eventName: string; args: Record<string, unknown> };
          const args: ChainEvent["args"] = {};
          for (const [k, v] of Object.entries(d.args ?? {})) args[k] = k === "metric" ? text32(String(v)) : flat(v);
          return { name: d.eventName, block: Number(BigInt(l.blockNumber)), tx: l.transactionHash, logIndex: Number(BigInt(l.logIndex)), args };
        } catch {
          return null;
        }
      })
      .filter((e): e is ChainEvent => e !== null)
      .sort((a, b) => b.block - a.block || b.logIndex - a.logIndex)
      .slice(0, 400);
  }
  return { deployed: true, address, head, claims, events, scan, readAt: Date.now() };
}

const cached = memo(15_000, () => readAll(), 2);

export async function readLedger(): Promise<LedgerView> {
  if (!ledgerLive()) return { deployed: false, address: null, head: null, claims: [], events: [], scan: null, readAt: Date.now() };
  return cached("all");
}
