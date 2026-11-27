import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClaimWork } from "@/components/claim/ClaimWork";
import { Ruler } from "@/components/claim/Ruler";
import { Stamp } from "@/components/claim/Stamp";
import { CopyChip } from "@/components/site/CaCopy";
import { Kick, Tag } from "@/components/site/PageHead";
import { CLAIMS, PAPER, claimBySlug } from "@/lib/rerun/claims";
import { DATASET } from "@/lib/rerun/data";
import { ENGINE_VERSION } from "@/lib/rerun/engine";
import { RERUN_DATE, referenceOf, referenceVerdict } from "@/lib/rerun/reference";
import { claimHash, fmtMicro, fmtSigned } from "@/lib/rerun/report";
import { CLASS_WORDS } from "@/lib/registry/quorum";
import { breadcrumbLd, ldJson, pageMeta } from "@/lib/seo";

export function generateStaticParams() {
  return CLAIMS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = claimBySlug((await params).slug);
  if (!c) return {};
  const ref = referenceOf(c.slug);
  return pageMeta({
    path: `/claims/${c.slug}`,
    title: `${c.title} | Ondix claim`,
    description: `${c.statement} ${ref ? `Rerun on the published data: ${fmtMicro(ref.report.primary.valueMicro)} % (${CLASS_WORDS[ref.report.class]}).` : "Not rerun yet."} Tolerance ±${c.tolerance} points, data and code versions, logs and attestations.`,
    type: "article",
  });
}

const protoWords: Record<string, string> = { kfold13x10: "13 sets × 16 rows, seeds 1–10", loo: "leave-one-out (208 tests)" };
const modelWords = (m: { model: string; update?: string; measure?: string }) => (m.model === "knn1" ? "1-nearest-neighbour, Euclidean" : `no-hidden-unit network, ${m.update} updates, ${m.measure} accuracy`);

export default async function ClaimPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = claimBySlug((await params).slug);
  if (!c) notFound();
  const ref = referenceOf(c.slug);
  const v = referenceVerdict(c);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(breadcrumbLd([{ name: "Claims", path: "/claims" }, { name: c.title, path: `/claims/${c.slug}` }]))} />
      <section className="pb-10 pt-12 sm:pt-16" data-testid="claim-head">
        <div className="wrap">
          <p className="label" data-reveal="">
            <Link href="/claims" className="lime underline">
              Claims
            </Link>{" "}
            / {PAPER.authors}, {PAPER.year}
          </p>
          <div className="mt-5 grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.4fr_0.6fr]">
            <div>
              <h1 className="h2" data-reveal="">
                {c.title}
              </h1>
              <blockquote className="mt-6 border-l-2 border-[var(--lime)] pl-5 text-[clamp(18px,1.8vw,24px)] leading-snug" data-reveal="">
                “{c.statement}”
              </blockquote>
              <p className="mt-4 text-[14px] text-[var(--muted)]" data-reveal="">
                {c.location}. Paper: {PAPER.title}, {PAPER.venue} ({PAPER.year}),{" "}
                <a className="underline" href={PAPER.doiUrl} target="_blank" rel="noreferrer">
                  doi:{PAPER.doi}
                </a>
                .
              </p>
            </div>
            <div className="panel dark grid justify-items-start gap-3" data-reveal="">
              <span className="label">Reference rerun</span>
              <Stamp v={v} big drop testid="claim-verdict" />
              <span className="label mt-2">Ledger verdict</span>
              <span className="text-[14px]">Pending until {c.quorum} independent attestations agree (see [4]).</span>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14" data-testid="claim-compare">
        <div className="wrap">
          <Kick n="1">Claimed vs rerun</Kick>
          {ref ? (
            <>
              <div className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-4">
                {[
                  ["Claimed", `${c.claimed.toFixed(1)}%`, ""],
                  ["Rerun", `${fmtMicro(ref.report.primary.valueMicro)}%`, "lime"],
                  ["Difference", `${fmtSigned(ref.report.differenceMicro)}`, ""],
                  ["Tolerance", `±${c.tolerance.toFixed(1)}`, ""],
                ].map(([k, val, cls]) => (
                  <div key={k} className="border-t border-[var(--line-2)] pt-3" data-reveal="">
                    <p className="label">{k}</p>
                    <p className={`px mt-2 text-[clamp(34px,4vw,56px)] leading-none ${cls}`}>{val}</p>
                  </div>
                ))}
              </div>
              <div className="mt-10">
                <Ruler
                  claimed={c.claimed}
                  band={c.exactBand}
                  tolerance={c.tolerance}
                  results={[
                    { label: "rerun", value: ref.report.primary.valueMicro / 1e6 },
                    { label: ref.report.sensitivity.protocol === "loo" ? "loo" : "alt", value: ref.report.sensitivity.valueMicro / 1e6 },
                  ]}
                />
              </div>
              <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="panel">
                  <p className="label lime">Primary protocol · counts toward the verdict</p>
                  <p className="mt-2 text-[15px]">
                    {modelWords(ref.report.primary.model)}; {protoWords[ref.report.primary.protocol]}. {ref.report.primary.correct.toLocaleString("en-US")} of {ref.report.primary.total.toLocaleString("en-US")} correct = {fmtMicro(ref.report.primary.valueMicro, 4)} %. {CLASS_WORDS[ref.report.class]}.
                  </p>
                  <p className="mt-3 text-[13px] text-[var(--muted)]">Per seed: {ref.report.primary.perSeed.map((x) => fmtMicro(x)).join(" · ")}</p>
                </div>
                <div className="panel">
                  <p className="label">Sensitivity · shown, not counted</p>
                  <p className="mt-2 text-[15px]">
                    {modelWords(ref.report.sensitivity.model)}; {protoWords[ref.report.sensitivity.protocol]}: {fmtMicro(ref.report.sensitivity.valueMicro, 4)} % ({CLASS_WORDS[ref.report.sensitivityClass]}).
                  </p>
                  <p className="mt-3 text-[13px] text-[var(--muted)]">{ref.report.sensitivity.why}</p>
                </div>
              </div>
            </>
          ) : (
            <p className="note warn mt-8 max-w-[760px]">{c.notRunReason}</p>
          )}
        </div>
      </section>

      <section className="py-14" data-testid="claim-versions">
        <div className="wrap">
          <Kick n="2">Versions and evidence</Kick>
          <dl className="kv mt-8 max-w-[980px]">
            <dt>Claim hash</dt>
            <dd>
              <CopyChip value={claimHash(c)} head={12} tail={10} />
            </dd>
            <dt>Terms</dt>
            <dd>
              {c.metric}, claimed {c.claimed.toFixed(1)}, exact ±{c.exactBand.toFixed(2)}, tolerance ±{c.tolerance.toFixed(1)}, quorum {c.quorum}. Fixed before the rerun; part of the hash.
            </dd>
            <dt>Data</dt>
            <dd>
              {DATASET.name}, {DATASET.rows} rows, {DATASET.bytes.toLocaleString("en-US")} bytes ·{" "}
              <a className="underline" href={DATASET.file}>
                file
              </a>{" "}
              ·{" "}
              <a className="underline" href={DATASET.sourcePage} target="_blank" rel="noreferrer">
                source
              </a>{" "}
              · {DATASET.license}
              <br />
              <span className="mono text-[12px] text-[var(--muted)]">sha256 {DATASET.sha256}</span>
            </dd>
            <dt>Code</dt>
            <dd>
              {ENGINE_VERSION} (src/lib/rerun/engine.ts in the public repository), no dependencies, seeded with mulberry32. <Tag kind="proto" />
            </dd>
            {ref ? (
              <>
                <dt>Report hash</dt>
                <dd>
                  <CopyChip value={ref.hash} head={12} tail={10} />{" "}
                  <a className="underline text-[13px]" href={`/reports/${c.slug}.json`}>
                    report JSON
                  </a>
                </dd>
                <dt>Reference rerun</dt>
                <dd>{RERUN_DATE}, Node.js, same engine as the browser rerun.</dd>
              </>
            ) : null}
            <dt>What differs from the study</dt>
            <dd>
              <ul className="grid gap-1">
                {(c.caveats.length ? c.caveats : ["Not rerun yet."]).map((x) => (
                  <li key={x}>— {x}</li>
                ))}
              </ul>
            </dd>
          </dl>
          {ref ? (
            <details className="mt-8 max-w-[980px]">
              <summary className="cursor-pointer text-[14px] lime">Reference log ({ref.log.length} lines)</summary>
              <pre className="console mt-3">{ref.log.join("\n")}</pre>
            </details>
          ) : null}
        </div>
      </section>

      {c.plan ? <ClaimWork slug={c.slug} /> : null}
    </>
  );
}
