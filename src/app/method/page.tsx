import type { Metadata } from "next";
import { Kick, PageHead, Tag } from "@/components/site/PageHead";
import { JsonLd } from "@/components/JsonLd";
import { CHAIN } from "@/config/brand";
import { ledgerLive } from "@/config/contracts";
import { FAQ } from "@/lib/faq";
import { PAPER } from "@/lib/rerun/claims";
import { DATASET } from "@/lib/rerun/data";
import { ENGINE_VERSION } from "@/lib/rerun/engine";
import { faqLd, pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  path: "/method",
  title: "Method and limits | Ondix",
  description: "How Ondix fixes a claim's terms, reruns it on pinned data with seeded code, classes the result, and settles a verdict with independent attestations on Robinhood Chain. And what a verdict does not mean.",
});

const STATUS: [string, "proto" | "concept", string][] = [
  ["Claim registry with reference reruns (3 claims rerun, 2 waiting)", "proto", "Runs on this site; the numbers come from real reruns."],
  ["Rerun in the browser with the same report hash", "proto", "Download, SHA-256 check, seeded engine, keccak256 of the canonical report."],
  ["Rule-based claim reader", "proto", "Drafts terms from a sentence; asks when a sentence holds several numbers. No AI model."],
  ["OndixEvidenceLedger contract", "proto", ledgerLive() ? `Built, tested and live on ${CHAIN.name}. The practice ledger keeps the same rules.` : "Built and tested; not deployed yet. Practice ledger with the same rules meanwhile."],
  ["AI drafting of claims and protocols", "concept", "Would need a documented model key; not wired."],
  ["Paid rerun jobs (stablecoin) and compute for heavy claims", "concept", "Ondix holds no funds today."],
  ["Author responses, agent reruns, more datasets", "concept", "Not built."],
];

export default function MethodPage() {
  return (
    <>
      <JsonLd data={faqLd(FAQ)} />
      <PageHead n="M" kicker="Method" title="What a verdict" accent="means" lead="A verdict is a record of reruns against fixed terms. It is not peer review, it does not say the paper is right or wrong, and it covers one number only." />

      <section className="py-12">
        <div className="wrap grid gap-10 lg:grid-cols-2">
          <div>
            <Kick n="1" as="h3">
              Terms first
            </Kick>
            <p className="mt-4 text-[15px] text-[var(--muted)]">
              A claim is one number. Before any rerun it gets an exact band (half of its last reported digit: 82.7 covers 82.65 to 82.75), a tolerance chosen by the registrant (Ondix uses ±2.0 points for the sonar claims) and a quorum (how many independent reruns must agree). All of it goes into the claim record whose keccak256 is the claim hash.
            </p>
          </div>
          <div>
            <Kick n="2" as="h3">
              Pinned data, seeded code
            </Kick>
            <p className="mt-4 text-[15px] text-[var(--muted)]">
              The data file is refused unless its SHA-256 is {DATASET.sha256.slice(0, 16)}…. The engine ({ENGINE_VERSION}) has no dependencies; every random split and every initial weight comes from a seeded generator. The report has no timestamps or machine details, so honest reruns give the same report hash.
            </p>
          </div>
          <div>
            <Kick n="3" as="h3">
              Classes and verdicts
            </Kick>
            <p className="mt-4 text-[15px] text-[var(--muted)]">
              Each result is Exact (inside the exact band), Within tolerance, or Outside. The ledger verdict: <b>Reproduced</b> when the quorum of attestations is exact; <b>Within tolerance</b> when the quorum is exact or within; <b>Not reproduced</b> when the quorum is outside; <b>Pending</b> otherwise, including when both sides reach the quorum (contested).
            </p>
          </div>
          <div>
            <Kick n="4" as="h3">
              Independence and disputes
            </Kick>
            <p className="mt-4 text-[15px] text-[var(--muted)]">
              The registrant cannot attest their own claim. The registrant and the other attesters of the same claim can dispute an attestation with a reason (hashed on chain); a disputed attestation stops counting until every dispute on it is withdrawn. Attesters can revoke. The contract holds no funds and has no admin.
            </p>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="wrap">
          <Kick n="5">The reference claims</Kick>
          <p className="mt-5 max-w-[860px] text-[15px] text-[var(--muted)]">
            All five come from {PAPER.authors}, “{PAPER.title}”, {PAPER.venue}, {PAPER.year} (doi:{PAPER.doi}), as restated in the description file that ships with the {DATASET.name} ({DATASET.license}). Ondix did not read the paper's PDF; the description file (sha256 {DATASET.notesSha256.slice(0, 12)}…) is the cited intermediate. The study's 13 random sets and its modified weight-update formula are not published, so the reruns approximate them and say so on every claim page.
          </p>
        </div>
      </section>

      <section className="py-12">
        <div className="wrap">
          <Kick n="6">What runs today, what does not</Kick>
          <div className="mt-8 overflow-x-auto">
            <table className="tbl min-w-[640px]" data-testid="status-table">
              <tbody>
                {STATUS.map(([k, t, d]) => (
                  <tr key={k}>
                    <td className="font-semibold">{k}</td>
                    <td>
                      <Tag kind={t} />
                    </td>
                    <td className="text-[var(--muted)]">{d}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="wrap">
          <Kick n="7">What Ondix does not claim</Kick>
          <ul className="mt-6 grid max-w-[860px] gap-2 text-[15px] text-[var(--muted)]">
            <li>— It does not check that an attester really ran the code: the ledger records what people attested. The browser rerun lets anyone check a report hash themselves.</li>
            <li>— A reproduced number does not make a paper correct, and a number that was not reproduced does not make it wrong: the protocol may differ, and the claim pages list how.</li>
            <li>— It is not peer review and it does not judge authors.</li>
            <li>— Reruns cover small, CPU-sized benchmarks today. Bigger claims wait.</li>
            <li>— Data lives with its source; Ondix serves a byte-identical copy of one public file with its licence.</li>
            <li>— It runs on {CHAIN.name} and is not affiliated with Robinhood.</li>
          </ul>
        </div>
      </section>

      <section className="py-12">
        <div className="wrap">
          <Kick n="8">Questions</Kick>
          <div className="mt-6 grid max-w-[900px] gap-3">
            {FAQ.map((f) => (
              <details key={f.q} className="panel">
                <summary className="cursor-pointer font-semibold">{f.q}</summary>
                <p className="mt-3 text-[15px] text-[var(--muted)]">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
