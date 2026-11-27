"use client";

import { CHAIN } from "@/config/brand";
import { ledgerLive } from "@/config/contracts";
import { useChain, gwei } from "@/components/site/useChain";
import { DATASET } from "@/lib/rerun/data";
import { ENGINE_VERSION } from "@/lib/rerun/engine";
import { useEffect, useRef } from "react";

/* The shot's logo row, filled with live facts instead of client logos: chain block (live), gas, data hash, engine, ledger status. */
export function FactsStrip() {
  const { data } = useChain();
  const blockRef = useRef<HTMLElement>(null);
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (data?.block && last.current !== null && data.block !== last.current && blockRef.current) {
      const el = blockRef.current;
      el.classList.remove("flash");
      void el.offsetWidth;
      el.classList.add("flash");
    }
    if (data?.block) last.current = data.block;
  }, [data?.block]);
  return (
    <div className="facts" data-testid="facts">
      <div className="fact brk">
        <b ref={blockRef} data-testid="fact-block">{data?.block ? `#${data.block.toLocaleString("en-US")}` : "reading…"}</b>
        <span>{CHAIN.name} block · live</span>
      </div>
      <div className="fact">
        <b>{data ? `${gwei(data.gasPriceWei)} gwei` : "—"}</b>
        <span>gas price · live</span>
      </div>
      <div className="fact">
        <b className="mono text-[14px]">{DATASET.sha256.slice(0, 10)}…</b>
        <span>data file SHA-256</span>
      </div>
      <div className="fact">
        <b>{ENGINE_VERSION.replace("ondix-rerun ", "v")}</b>
        <span>rerun engine, seeds 1–10</span>
      </div>
      <div className="fact">
        <b>{ledgerLive() ? (data?.ledgerCode ? "Live" : "Checking") : "Not deployed"}</b>
        <span>evidence ledger contract</span>
      </div>
    </div>
  );
}
