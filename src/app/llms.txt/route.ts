import { BRAND, CHAIN } from "@/config/brand";
import { CONTRACTS, ledgerLive } from "@/config/contracts";
import { CLAIMS } from "@/lib/rerun/claims";
import { DATASET } from "@/lib/rerun/data";
import { REFERENCE } from "@/lib/rerun/reference";

export const dynamic = "force-static";

export function GET() {
  const lines = [
    `# ${BRAND.name}`,
    "",
    `> ${BRAND.slogan} ${BRAND.tagline} A claim is one number from one paper, registered with an exact band, a tolerance and a quorum before any rerun. Ondix reruns it on the published data (SHA-256 pinned) with seeded code and publishes the report, its log and its keccak256 hash; anyone can rerun it in the browser and compare the hash. OndixEvidenceLedger records attestations (report hash + result) on ${CHAIN.name} and sets the verdict (Reproduced, Within tolerance, Not reproduced, Pending) from the quorum; attestations can be revoked or disputed. No AI model runs today: the claim reader is rule-based. Not peer review. Not affiliated with Robinhood.`,
    "",
    `Network: ${CHAIN.name} (chain ${CHAIN.id})`,
    `Registry: ${BRAND.url}/claims`,
    `Rerun in the browser: ${BRAND.url}/rerun`,
    `Data: ${BRAND.url}${DATASET.file} (sha256 ${DATASET.sha256})`,
    `Ledger API: ${BRAND.url}/api/ledger`,
    `OndixEvidenceLedger: ${ledgerLive() ? CONTRACTS.ledger : "not deployed yet"}`,
    "",
    "## Claims",
    ...CLAIMS.map((c) => {
      const r = REFERENCE[c.slug];
      return `- ${BRAND.url}/claims/${c.slug}: claimed ${c.claimed} %, ${r ? `rerun ${(r.report.primary.valueMicro / 1e6).toFixed(4)} %, report ${BRAND.url}/reports/${c.slug}.json (hash ${r.hash})` : "not rerun yet"}`;
    }),
  ];
  return new Response(lines.join("\n") + "\n", { headers: { "content-type": "text/plain; charset=utf-8" } });
}
