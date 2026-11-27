"use client";

import { useEffect, useRef } from "react";
import { Btn } from "@/components/site/Btn";
import { CopyChip } from "@/components/site/CaCopy";
import { Stamp } from "@/components/claim/Stamp";
import type { ClaimDef } from "@/lib/rerun/claims";
import { referenceOf } from "@/lib/rerun/reference";
import { canonical, fmtMicro, fmtSigned } from "@/lib/rerun/report";
import { useRerun } from "@/lib/rerun/useRerun";
import { CLASS_WORDS, classAsVerdict } from "@/lib/registry/quorum";

/* Runs the claim's rerun in this tab and compares its report hash with the published reference report. */
export function RerunPanel({ claim, onDone }: { claim: ClaimDef; onDone?: (r: { hash: string; valueMicro: number }) => void }) {
  const { state, log, run } = useRerun(claim);
  const box = useRef<HTMLPreElement>(null);
  const ref = referenceOf(claim.slug);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [log]);
  useEffect(() => {
    if (state.phase === "done") onDone?.({ hash: state.hash, valueMicro: state.report.primary.valueMicro });
  }, [state, onDone]);
  if (!claim.plan) return <p className="note warn">{claim.notRunReason}</p>;
  const download = () => {
    if (state.phase !== "done") return;
    const blob = new Blob([JSON.stringify({ hash: state.hash, report: state.report, log }, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${claim.slug}-report.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="grid gap-4" data-testid="rerun-panel">
      <div className="flex flex-wrap items-center gap-3">
        <Btn variant="solid" onClick={run} disabled={state.phase === "running"} testid="rerun-go">
          {state.phase === "running" ? "Running…" : state.phase === "done" ? "Run again" : "Rerun in this tab"}
        </Btn>
        <span className="text-[13px] text-[var(--muted)]">
          {claim.plan.primary.model.model === "knn1" ? "About a second." : "About 5 to 10 seconds: 260 network trainings."} Nothing leaves your browser.
        </span>
      </div>
      {state.phase === "running" ? (
        <div className="bar" aria-label="Progress">
          <i style={{ ["--w" as string]: `${Math.round(state.progress * 100)}%` }} />
        </div>
      ) : null}
      <pre ref={box} className="console" data-testid="rerun-log" aria-live="polite">
        {log.length ? log.join("\n") : "The log of your rerun appears here, line by line."}
      </pre>
      {state.phase === "error" ? <p className="note bad">{state.message}</p> : null}
      {state.phase === "done" ? (
        <div className="panel grid gap-3" data-testid="rerun-result">
          <div className="flex flex-wrap items-center gap-3">
            <Stamp v={classAsVerdict(state.report.class)} drop />
            <span className="text-[15px]">
              {fmtMicro(state.report.primary.valueMicro, 4)} % against {claim.claimed.toFixed(1)} % ({fmtSigned(state.report.differenceMicro)} points) · {CLASS_WORDS[state.report.class]} · {(state.ms / 1000).toFixed(1)} s
            </span>
          </div>
          <p className="text-[14px]" data-testid="rerun-match">
            {state.matches === true ? (
              <span className="lime">Your report hash equals the published reference report hash: same data, same code, same result.</span>
            ) : state.matches === false ? (
              <span style={{ color: "var(--no)" }}>Your report hash differs from the published one. Download both and compare: a different browser engine can round exp() differently in the network runs.</span>
            ) : (
              "No reference report to compare with."
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span className="label">Your hash</span>
            <CopyChip value={state.hash} head={10} tail={8} />
            {ref ? (
              <>
                <span className="label">Reference</span>
                <CopyChip value={ref.hash} head={10} tail={8} />
              </>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-3">
            <Btn size="sm" onClick={download}>
              Download report JSON
            </Btn>
            <span className="self-center text-[12px] text-[var(--muted)]">{canonical(state.report).length.toLocaleString("en-US")} bytes canonical JSON, hashed with keccak256.</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
