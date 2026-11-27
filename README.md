# Ondix

Ondix is a public registry of research claims and their reruns on Robinhood Chain. A paper can report a striking number, and most readers never run the code to check it. Ondix takes one claim at a time (one number from one paper), fixes its terms before anyone reruns it (the exact band, the tolerance, the quorum), reruns it on the published data with pinned, seeded code, and publishes the result with its evidence: the data hash, the log, the report and the report hash. Independent rerunners can attest their own results on chain, and the verdict follows the quorum.

AI-assisted research reruns with traceable evidence for Robinhood Chain. One claim, one rerun, one public record of what matched and what did not.

## Read this before anything else

This repository is the working code behind https://ondix.xyz.

- **What runs today.** Five claims from one 1988 sonar study (UCI "Connectionist Bench (Sonar, Mines vs. Rocks)"). Three have a reference rerun: nearest neighbour 82.60 % against a claimed 82.7 % (Within tolerance), a network without hidden units 76.63 % against 77.1 % on test sets (Within tolerance), and the same network 82.50 % against 89.4 % on training sets (Not reproduced). Two are Pending and say why. Every rerun also runs in your browser and should give the same report hash.
- **"AI-assisted", plainly.** No AI model runs anywhere in this code today. The claim reader that drafts a claim's terms from a pasted sentence is rule-based and asks a question when a sentence holds several numbers. The rerun is plain, seeded TypeScript.
- **Live data.** Chain facts (block, gas, Chainlink ETH/USD on Robinhood Chain) come through the site's own rate-limited relay. Ledger claims and events are read from the live contract and its logs.
- **The contract.** `OndixEvidenceLedger` records claims (hash + numeric terms), attestations (report hash + result, classed on chain), revokes, disputes and the verdict. It holds no funds and has no admin. It is live on Robinhood Chain at `0xdc30664c02d5d416d5ab71d5a02b797bfff99e5f` (verified source on Blockscout). Each claim page also offers a Practice ledger with the same rules, marked as practice.
- **Planned, not built.** Paid reruns in a stablecoin, author replies, agent reruns, heavier benchmarks, an AI drafter, token features.
- **What nothing here claims.** A verdict is a record of reruns under a stated protocol, not peer review and not a judgement of the authors. The ledger proves what was attested, not that it is true. No promised value for $ONDIX.

## Layout

| Path | What it is |
|---|---|
| `src/app/` | Pages (`/`, `/claims`, `/claims/[slug]`, `/rerun`, `/register`, `/ledger`, `/method`, `/token`) and API routes (`/api/ledger`, `/api/chain`, `/api/rpc`). |
| `src/lib/rerun/` | The claim catalogue, the dataset parser, the rerun engine, reports and hashes, the browser rerun hook. |
| `src/lib/registry/` | Reason bits, the quorum rules (mirror of the Solidity library), the practice ledger, the claim reader. |
| `src/lib/server/` | Ledger reads (multicall + log scan), relay, rate limits, chain snapshot. |
| `src/components/` | Interface: home sections, claim page parts, registry, wallet dialog. |
| `contracts/` | Solidity sources (`src/`) and Foundry tests (`test/`: unit, fuzz, invariant, fork). |
| `scripts/` | `rerun.mts` (reference reruns), `verify-deployment`, the contract artifact builder. |
| `public/data/` | The UCI sonar data file and its description, byte-identical to the source. |
| `public/reports/` | The reference rerun reports (JSON with hash and log). |

## Run the tests

Node.js 20 or newer.

```
npm install
npm run typecheck
npm test
npx tsx scripts/rerun.mts --check
```

Contracts use [Foundry](https://book.getfoundry.sh/):

```
cd contracts
bash setup.sh
forge test --no-match-contract Fork
```

The fork test needs a Robinhood Chain RPC: `forge test --match-contract Fork --fork-url <rpc> --evm-version cancun`.

### What was checked for this snapshot

2026-11-27 (UTC+7), Node.js 25.8.2, forge 1.5.1: `npm run typecheck` exit 0; `npm test` 35 pass / 0 fail (the data file's SHA-256, the parser, seeded splits, every reference report hash recomputed from scratch, canonical JSON, reason-bit and verdict-code parity with the Solidity sources, the practice ledger replaying the contract scenarios, the claim reader, relay, rate limits, verify-deployment); `npx tsx scripts/rerun.mts --check` 3 of 3 SAME; `npm run build` 22 routes; `forge test` 17 unit and fuzz tests + 2 invariant tests passed (1,024 fuzz runs, 64 x 48 invariant calls); 1 fork test passed against Robinhood Chain (deploy, register, two attestations, dispute and withdrawal on real chain time). An end-to-end run on an anvil fork of Robinhood Chain (chain id 4663) passed 7 of 7: wallet dialog and network add, the navbar at 360, 390 and 1440 px, two browser reruns with the published report hashes, the practice ledger, the claim registered on chain with two attestations from the browser reruns and the verdict Within tolerance, the ledger page and registry reading the events, and a custom claim registered from the claim reader; `verify-deployment` MATCH (and FAIL for a wrong address); `/deploy` 200 on localhost and 404 on a public host. Deployment check 2026-11-27: `verify-deployment` MATCH against the mainnet ledger (runtime and creation input byte for byte). Not run: claims or attestations on mainnet.

## Look at the site

```
npm install
npm run build
npm start
```

Open http://localhost:6940. Everything works with no configuration: the registry, the claim pages, browser reruns, the practice ledger, the claim reader and live chain facts. Without `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` (32 hex) the wallet dialog shows WalletConnect as "Not configured on this site yet". Registering and attesting on chain need the ledger address in `src/config/contracts.ts`.

## Contracts

| Contract | Address | Explorer |
|---|---|---|
| OndixEvidenceLedger (with the internal library OndixQuorumMath) | `0xdc30664c02d5d416d5ab71d5a02b797bfff99e5f` | [Blockscout](https://robinhoodchain.blockscout.com/address/0xdc30664c02d5d416d5ab71d5a02b797bfff99e5f) |

A claim is registered with its hash, the hash of its source, a metric label, the claimed value, the exact band and the tolerance (all scaled by 1e6) and a quorum of 1 to 16. Each attestation carries a report hash and a result; the contract classes it as exact, within tolerance or outside. The verdict is Reproduced when the quorum is exact, Within tolerance when the quorum is exact or within, Not reproduced when the quorum is outside, and Pending otherwise, including when both sides reach the quorum. The registrant cannot attest its own claim. The registrant or another attester of the same claim can dispute an attestation, which stops counting until every dispute on it is withdrawn. `checkRegister`, `checkAttest` and `checkDispute` return the reason bits before anyone signs. No owner, no upgrade, no funds.

## Verify a deployment

```
npm run verify-deployment -- --ledger <address> --ledger-tx <creation tx>
```

For the live ledger:

```
npm run verify-deployment -- --ledger 0xdc30664c02d5d416d5ab71d5a02b797bfff99e5f --ledger-tx 0x781741d8f5337d134b21fb36dcb4d67c4ae1a3dac5ab338796c4ae7c48716098
```

The script compares the bytecode on Robinhood Chain with the build in this repository, checks the creation transaction, and prints MATCH or the first difference.

## Add the network to your wallet

| Field | Value |
|---|---|
| Network | Robinhood Chain |
| Chain ID | 4663 |
| Currency | ETH |
| RPC | https://rpc.mainnet.chain.robinhood.com |
| Explorer | https://robinhoodchain.blockscout.com |

The site offers to add it when you connect.

## Data sources and limits

- Data: UCI Machine Learning Repository, Connectionist Bench (Sonar, Mines vs. Rocks), 208 rows x 60 inputs, CC BY 4.0, served byte for byte (`sha256 e90434cdbf00fcf93ffa911fe447ae25606979658e60f1d32e155c3b5240234d`). A rerun refuses any other file.
- Claims: R. P. Gorman and T. J. Sejnowski (1988), "Analysis of hidden units in a layered network trained to classify sonar targets", Neural Networks 1(1) 75-89, doi:10.1016/0893-6080(88)90023-8, as restated in the dataset's description file. The study's own 13 random sets and its modified weight update are not published; the reruns approximate them and every claim page lists how.
- The network reruns use `Math.exp`, which other JavaScript engines may round differently in the last bit; a different report hash in another browser engine is possible and the page says so.
- Robinhood Chain RPC (official endpoint, a public fallback) and Chainlink ETH/USD on Robinhood Chain for live chain facts.
- Practice drafts stay in your browser. The ledger keeps only hashes and numbers; the claim text stays with the registrant.

## Token

$ONDIX is the community token of Ondix on Robinhood Chain. Contract address: announced on https://ondix.xyz/token at launch. It has no promised value. Token features (extra analysis quota, a discount on compute for paid reruns) are concepts; everything here works without the token, and paid reruns, if they come, can use a stablecoin.

## Deploy your own

1. Import the repository into a Next.js host (framework preset Next.js, root `./`).
2. Optional environment variables:

| Variable | What it is for | Format |
|---|---|---|
| `ROBINHOOD_RPC_URL` | Private RPC for server reads | `https://…` |
| `NEXT_PUBLIC_ROBINHOOD_RPC_URL` | Public RPC override for the browser | `https://…` |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | WalletConnect in the wallet dialog | 32 hex characters |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Shared store for rate limits | REST URL and token |
| `STORE_KEY_PREFIX` | Key prefix in a shared store | text, default `ondix:` |

3. Point the domain at the host and check `/` (200), `/api/chain` (JSON with a block number) and `/data/sonar.all-data` (200).
4. Contract: deploy `OndixEvidenceLedger` (no constructor arguments) from your own wallet (one creation transaction), put the address, block and transaction into `src/config/contracts.ts`, and run `npm run verify-deployment`.

## Contributing

Fork the repository, branch from `main`, and run `npm run typecheck`, `npm test`, `npx tsx scripts/rerun.mts --check` and `npm run build`, and `bash setup.sh && forge test` in `contracts/` before opening a pull request. New claims need a cited source, a public data file with its SHA-256 and terms fixed before the rerun. For a bug, open an issue with the expected and actual behavior and minimal steps. Keep private keys, seed phrases and environment values out of issues.

## Security

Please do not open a public issue for a suspected vulnerability. Use GitHub private vulnerability reporting: open the **Security** tab of this repository and choose **Report a vulnerability**. The contract, the API routes and transaction building are in scope; wallets, RPC providers, explorers and launchpads are not. There is no bug bounty.

## Notices and license

This project's original code is released under the [MIT License](LICENSE). The sonar data file and its description are from the UCI Machine Learning Repository under CC BY 4.0. The self-hosted fonts Space Grotesk, Pixelify Sans and JetBrains Mono are under the SIL Open Font License (`src/fonts/OFL-*.txt`). Wallet logos in `public/wallets/` belong to their projects and are used only to identify the wallet. The Ondix name, logo and artwork belong to the project and are not licensed for reuse as a brand.
