"use client";

import { useCallback, useRef, useState } from "react";
import type { ClaimDef } from "./claims";
import { DATASET, parseSonar, sha256Hex } from "./data";
import { rerunClaim, type Report } from "./report";
import { referenceOf } from "./reference";

/*
 * Runs a claim's rerun in this browser tab: downloads the data file from this site, refuses it unless its SHA-256 is the
 * published one, then runs the same engine as the reference rerun and compares the report hash. Folds yield to the page so the
 * log streams and the tab stays responsive.
 */

export type RerunState =
  | { phase: "idle" }
  | { phase: "running"; progress: number }
  | { phase: "done"; report: Report; hash: string; matches: boolean | null; ms: number }
  | { phase: "error"; message: string };

export function useRerun(claim: ClaimDef | null) {
  const [state, setState] = useState<RerunState>({ phase: "idle" });
  const [log, setLog] = useState<string[]>([]);
  const busy = useRef(false);

  const run = useCallback(async () => {
    if (!claim?.plan || busy.current) return;
    busy.current = true;
    setLog([]);
    setState({ phase: "running", progress: 0 });
    const lines: string[] = [];
    let flushAt = 0;
    const push = (l: string) => {
      lines.push(l);
      const now = performance.now();
      if (now - flushAt > 60) {
        flushAt = now;
        setLog([...lines]);
      }
    };
    const t0 = performance.now();
    try {
      push(`GET ${DATASET.file}`);
      const res = await fetch(DATASET.file, { cache: "force-cache" });
      if (!res.ok) throw new Error(`The data file did not load (HTTP ${res.status}).`);
      const buf = await res.arrayBuffer();
      const sha = await sha256Hex(buf);
      push(`sha256  ${sha}`);
      if (sha !== DATASET.sha256) throw new Error(`The data file's SHA-256 is not the published one (${DATASET.sha256.slice(0, 12)}…). Stopped.`);
      push("sha256  matches the published value");
      const rows = parseSonar(new TextDecoder().decode(buf));
      // Total work: 10 seeds x 13 sets per kfold protocol, 208 tests for loo; count steps for the progress bar.
      const steps = (p: string) => (p === "loo" ? 8 : 130);
      const total = steps(claim.plan.primary.protocol) + steps(claim.plan.sensitivity.protocol);
      let done = 0;
      const pause = () =>
        new Promise<void>((resolve) => {
          done += 1;
          setState({ phase: "running", progress: Math.min(1, done / total) });
          setTimeout(resolve, 0);
        });
      const { report, hash } = await rerunClaim(claim, rows, sha, push, pause);
      setLog([...lines]);
      const ref = referenceOf(claim.slug);
      setState({ phase: "done", report, hash, matches: ref ? ref.hash === hash : null, ms: Math.round(performance.now() - t0) });
    } catch (e) {
      setLog([...lines]);
      setState({ phase: "error", message: e instanceof Error ? e.message : String(e) });
    } finally {
      busy.current = false;
    }
  }, [claim]);

  return { state, log, run };
}
