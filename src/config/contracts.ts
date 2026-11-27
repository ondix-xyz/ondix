import { isAddress } from "@/config/brand";

/*
 * Ondix's own contract on Robinhood Chain (chain 4663). Deployed 27 Nov 2026 by the owner; address, block and creation tx
 * below. Check it yourself: `npm run verify-deployment -- --ledger <address>
 * --ledger-tx <tx>` prints MATCH.
 *   ledger  OndixEvidenceLedger (+ internal library OndixQuorumMath, inlined): claims with their terms (claim hash, value, exact
 *           band, tolerance, quorum), attestations (report hash, result, class), revoke, disputes, verdict from the quorum.
 *           No funds, no admin, no upgrade.
 */
const DEPLOYED = {
  ledger: "0xdc30664c02d5d416d5ab71d5a02b797bfff99e5f",
  /** Block of the deployment transaction (log scans start here). */
  block: 124238438,
  /** Creation transaction. */
  tx: "0x781741d8f5337d134b21fb36dcb4d67c4ae1a3dac5ab338796c4ae7c48716098",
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
