/* Questions shown on /method and in its FAQ structured data. */
export const FAQ = [
  { q: "What is a claim on Ondix?", a: "One number from one paper (a table cell, a figure value or a sentence), registered with how close counts as exact, a tolerance and a quorum before anyone reruns it." },
  { q: "Do I need a wallet or the token?", a: "No. Reading claims, rerunning them in the browser and the practice ledger need neither. A wallet is only needed to register a claim or attest on Robinhood Chain, and the token is never needed." },
  { q: "Is the AI deciding the verdict?", a: "No. Today no AI model runs at all: the claim reader is rule-based, the rerun is seeded code, and the verdict is computed by the contract from attestations." },
  { q: "Can a verdict be wrong?", a: "Yes. It records reruns under a stated protocol. If the protocol differs from the study's, the result can differ too; every claim page lists the differences. Disputes exist for this reason." },
  { q: "Does the contract hold money?", a: "No. OndixEvidenceLedger is not payable, holds no tokens and has no admin. Paid reruns are a Concept." },
];
