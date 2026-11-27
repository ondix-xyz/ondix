import { isAddress } from "@/config/brand";

/*
 * Ondix's own contract on Robinhood Chain (chain 4663). Not deployed yet: the owner deploys it from /deploy (localhost only), then
 * pastes the address, block and creation tx here. Check it yourself: `npm run verify-deployment -- --ledger <address>
 * --ledger-tx <tx>` prints MATCH.
 *   ledger  OndixEvidenceLedger (+ internal library OndixQuorumMath, inlined): claims with their terms (claim hash, value, exact
 *           band, tolerance, quorum), attestations (report hash, result, class), revoke, disputes, verdict from the quorum.
 *           No funds, no admin, no upgrade.
 */
const DEPLOYED = {
  ledger: "",
  /** Block of the deployment transaction (log scans start here). */
  block: 0,
  /** Creation transaction. */
  tx: "",
};

/**
 * Local tests only: NEXT_PUBLIC_ONDIX_TEST_CONTRACTS='{"ledger":"0x…","block":1}' at build time points a second build at a
 * contract on an anvil chain. Never set it on Vercel.
 */
function testOverride(): typeof DEPLOYED | null {
  const raw = process.env.NEXT_PUBLIC_ONDIX_TEST_CONTRACTS;
  if (!raw) return null;
  try {
    const v = { ...DEPLOYED, ...(JSON.parse(raw) as Partial<typeof DEPLOYED>) };
    return isAddress(v.ledger) ? v : null;
  } catch {
    return null;
  }
}

export const CONTRACTS = testOverride() ?? DEPLOYED;
export const ledgerLive = () => isAddress(CONTRACTS.ledger);
export const CONTRACT_NAME = "OndixEvidenceLedger" as const;
