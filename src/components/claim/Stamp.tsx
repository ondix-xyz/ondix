import { VERDICT_WORDS } from "@/lib/registry/quorum";

/* Verdict stamp: Reproduced (lime fill), Within tolerance (lime outline), Not reproduced (signal red outline), Pending (dashed grey). */
export function Stamp({ v, big = false, drop = false, testid }: { v: number; big?: boolean; drop?: boolean; testid?: string }) {
  return (
    <span className={`stamp v${v}${big ? " big" : ""}${drop ? " drop" : ""}`} data-testid={testid} data-verdict={v}>
      {VERDICT_WORDS[v] ?? "Pending"}
    </span>
  );
}
