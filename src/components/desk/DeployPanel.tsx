"use client";

import { useState } from "react";
import artifacts from "@/lib/contracts/artifacts.json";
import { CHAIN } from "@/config/brand";
import { useWallet } from "@/components/wallet/WalletProvider";
import { useWalletModal } from "@/components/wallet/WalletButton";
import { explain, waitForReceipt } from "@/lib/client";
import { Btn } from "@/components/site/Btn";

/* Deploys OndixEvidenceLedger from the owner's wallet and prints what to paste into src/config/contracts.ts. */
export function DeployPanel() {
  const wallet = useWallet();
  const { open } = useWalletModal();
  const [out, setOut] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const a = artifacts.contracts.OndixEvidenceLedger;
  async function deploy() {
    setErr(null);
    setBusy(true);
    try {
      const hash = await wallet.sendTransaction({ data: a.creation });
      const r = await waitForReceipt(hash, 300_000);
      if (!r.ok || !r.contractAddress) throw new Error("The deployment reverted.");
      setOut(`ledger: "${r.contractAddress}",\nblock: ${r.blockNumber},\ntx: "${hash}",`);
    } catch (e) {
      setErr(explain(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="wrap pb-28 pt-10">
      <section className="panel grid max-w-[720px] gap-4">
        <p className="text-[14px] text-[var(--muted)]">
          Creation code {(a.creation.length - 2) / 2} bytes, sha256 {a.sha256.slice(0, 16)}…. Network: {CHAIN.name} ({CHAIN.id}).
        </p>
        {!wallet.address ? (
          <Btn onClick={open}>Connect the owner wallet</Btn>
        ) : !wallet.onChain ? (
          <Btn onClick={wallet.switchNetwork}>Switch to {CHAIN.name}</Btn>
        ) : (
          <Btn onClick={deploy} disabled={busy} testid="deploy-go">
            {busy ? "Waiting for the receipt…" : "Deploy the evidence ledger"}
          </Btn>
        )}
        {err ? <p className="note bad">{err}</p> : null}
        {out ? <pre className="overflow-x-auto rounded-[6px] bg-[var(--panel)] p-4 text-[12.5px]">{out}</pre> : null}
        <p className="text-[13px] text-[var(--faint)]">Then paste the three lines into DEPLOYED in src/config/contracts.ts, run npm run verify-deployment, and verify the source with the kit in referensi/explorer.</p>
      </section>
    </div>
  );
}
