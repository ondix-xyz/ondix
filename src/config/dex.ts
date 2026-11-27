/*
 * Robinhood Chain (4663) contracts Ondix reads. Each address was read on chain through the official RPC (re-read 26 Nov 2026 by the
 * fork test and the E2E). None of them is an Ondix contract.
 */

/** Chainlink ETH / USD standard proxy on Robinhood Chain, 8 decimals (description() "ETH / USD"). The live ETH cross-check and
 *  gas in dollars. */
export const ETH_USD_FEED = "0x78f3556b67e17df817d51ef5a990cdaf09e8d3a9";

/** Global Dollar (USDG), 6 decimals. Read for its supply only: the stablecoin a future paid rerun would use (Concept). */
export const USDG = { address: "0x5fc5360d0400a0fd4f2af552add042d716f1d168", symbol: "USDG", decimals: 6 } as const;

/** Wrapped ether (kept for the relay's read allowlist). */
export const WETH = "0x0bd7d308f8e1639fab988df18a8011f41eacad73";

/** Multicall3 at its usual address (code confirmed on Robinhood Chain). */
export const MULTICALL3 = "0xcA11bde05977b3631167028862bE2a173976CA11";
