import type { Metadata } from "next";
import { Btn } from "@/components/site/Btn";
import { Kick, Tag } from "@/components/site/PageHead";
import { PixelBlob } from "@/components/site/PixelBlob";
import { HeroBlocks, HeroGlyph, IsoBars, IsoSeal, IsoStack } from "@/components/home/HeroArt";
import { FactsStrip } from "@/components/home/FactsStrip";
import { ClaimTabs } from "@/components/home/ClaimTabs";
import { MarkGlyph } from "@/components/site/Mark";
import { BRAND, CHAIN } from "@/config/brand";
import { CONTRACTS, ledgerLive } from "@/config/contracts";
import { CLAIMS, PAPER, claimBySlug } from "@/lib/rerun/claims";
import { DATASET } from "@/lib/rerun/data";
import { ENGINE_VERSION } from "@/lib/rerun/engine";
import { REFERENCE, rerunClaims } from "@/lib/rerun/reference";
import { fmtMicro } from "@/lib/rerun/report";
import { HOME_DESCRIPTION, HOME_TITLE, appLd, ldJson, pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({ path: "/", title: HOME_TITLE, description: HOME_DESCRIPTION });

export default function Home() {
  const nn = claimBySlug("sonar-nearest-neighbour")!;
  const nnRef = REFERENCE[nn.slug];
  const nnValue = nnRef.report.primary.valueMicro / 1e6;
  const nnLoo = nnRef.report.sensitivity.valueMicro / 1e6;
  const logLines = nnRef.log.filter((l) => /seed|all seeds|report|sha256|loo\]/.test(l)).slice(0, 9);
  const done = rerunClaims().length;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(appLd)} />

      {/* HERO */}
      <section className="hero" data-testid="hero">
        <HeroBlocks />
        <HeroGlyph />
        <div className="wrap relative">
          <h1 className="h1 max-w-[1080px]">
            <span className="rise">
              <span style={{ ["--d" as string]: "0ms" }}>AI-assisted research</span>
            </span>
            <span className="rise">
              <span style={{ ["--d" as string]: "90ms" }}>reruns with traceable</span>
            </span>
          </h1>
          <div className="mt-2 grid grid-cols-1 md:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)]">
            <div className="hidden md:block" />
            <div>
              <p className="h1 px lime">
                <span className="typed inline-block" style={{ ["--d" as string]: "350ms" }}>
                  evidence
                </span>
                <span className="caret" aria-hidden="true" />
              </p>
              <p className="lede mt-7 max-w-[470px]" data-reveal="">
                {BRAND.slogan} One claim from one paper, rerun on the published data with pinned code, compared with a tolerance fixed in advance, and kept as a public record.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4" data-reveal="">
                <Btn href="/rerun" variant="solid" testid="hero-rerun">
                  Rerun a claim
                </Btn>
                <Btn href="/claims" testid="hero-claims">
                  Read the registry
                </Btn>
              </div>
              <p className="mt-5 text-[13px] text-[var(--muted)]" data-reveal="">
                “AI-assisted” today means a rule-based claim reader that drafts the claim terms from a pasted sentence; no AI model is running. The rerun itself is plain, seeded code.
              </p>
            </div>
          </div>
        </div>
        <div className="wrap relative mt-20">
          <p className="mb-6 text-center text-[13px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">Read live from the chain and the files, not from a slide</p>
          <FactsStrip />
        </div>
      </section>

      {/* [1] KEY STAT on the lime band */}
      <section className="band on-lime" data-testid="stat-band">
        <div className="wrap grid grid-cols-1 items-center gap-6 py-16 lg:grid-cols-[1fr_1fr] lg:py-6">
          <div className="lg:py-20">
            <Kick n="1">One number, checked in the open</Kick>
            <p className="mt-5 max-w-[470px] text-[15px] text-[rgba(11,13,5,0.78)]" data-reveal="">
              In {PAPER.year}, a sonar study reported that a nearest-neighbour classifier got {nn.claimed.toFixed(1)} % of {DATASET.rows} sonar returns right. Ondix reran it on the same file, with its SHA-256 pinned and every split seeded.
            </p>
            <div className="mt-8 flex flex-wrap gap-4" data-reveal="">
              <Btn href="/method" variant="line-dark">
                The method
              </Btn>
              <Btn href={`/claims/${nn.slug}`} variant="dark">
                Open the claim
              </Btn>
            </div>
          </div>
          <PixelBlob color="var(--panel)" cell={52} seed={3} testid="stat-blob">
            <div className="py-6 sm:px-6">
              <p className="px text-[clamp(56px,7vw,104px)] leading-none text-white">
                <span data-count={nnValue.toFixed(2)} data-dec="2">
                  {nnValue.toFixed(2)}
                </span>
                %
              </p>
              <p className="mt-6 text-[18px] font-semibold uppercase">Nearest neighbour, rerun</p>
              <p className="mt-2 max-w-[360px] text-[14px] text-[#c4c6c9]">
                Claimed {nn.claimed.toFixed(1)} %. Rerun over 13 sets × 10 seeds: {nnValue.toFixed(2)} %, within the ±{nn.tolerance.toFixed(1)}-point tolerance. Leave-one-out gives {nnLoo.toFixed(2)} %.
              </p>
            </div>
          </PixelBlob>
        </div>
      </section>

      {/* [2] the claim list + glowing panel */}
      <section className="relative py-24" data-testid="claims-section">
        <div className="wrap">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1fr]">
            <Kick n="2">The claim page is the product</Kick>
            <p className="max-w-[460px] text-[15px] text-[var(--muted)] lg:justify-self-end" data-reveal="">
              Every claim gets one page: the sentence from the paper, the number, the tolerance fixed before anyone reran it, the rerun result, the difference, the data and code versions, the logs, and every attestation. {done} of {CLAIMS.length} claims below have a reference rerun; the rest wait, and say why.
            </p>
          </div>
          <div className="mt-14">
            <ClaimTabs />
          </div>
        </div>
      </section>

      {/* [3] process: three pixel blobs */}
      <section className="py-16" data-testid="process">
        <div className="wrap">
          <Kick n="3">From a sentence in a paper to a verdict anyone can check</Kick>
          <div className="mt-10 grid gap-2">
            <PixelBlob color="var(--lime)" ink="var(--lime-ink)" cell={44} seed={11} className="lg:mr-[34%]">
              <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
                <div>
                  <p className="text-[24px] font-semibold uppercase">01 Register the claim</p>
                  <p className="mt-3 max-w-[440px] text-[14px]">
                    The sentence, the number, the metric, the exact band (the claim’s own rounding), the tolerance and the quorum go into one record. Its hash is fixed before any rerun, so the goalposts cannot move later.
                  </p>
                </div>
                <IsoStack />
              </div>
            </PixelBlob>
            <PixelBlob color="#ffffff" ink="#0b0b0b" cell={44} seed={12} className="lg:ml-[16%] lg:mr-[14%]">
              <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
                <div>
                  <p className="text-[24px] font-semibold uppercase">02 Rerun on the published data</p>
                  <p className="mt-3 max-w-[440px] text-[14px]">
                    The data file is checked against its SHA-256, the code is a pinned version, every random split is seeded. The run writes a log and a report; the report hash is the same on every machine that runs it honestly.
                  </p>
                </div>
                <IsoBars />
              </div>
            </PixelBlob>
            <PixelBlob color="var(--panel)" cell={44} seed={13} className="lg:ml-[30%]">
              <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
                <div>
                  <p className="text-[24px] font-semibold uppercase">03 Attest, dispute, settle</p>
                  <p className="mt-3 max-w-[440px] text-[14px] text-[#c4c6c9]">
                    Independent rerunners post their report hash and result on {CHAIN.name}. The contract classes each result and sets the verdict once the quorum agrees. Attestations can be revoked; participants can dispute one, and it stops counting.
                  </p>
                </div>
                <IsoSeal />
              </div>
            </PixelBlob>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="wrap">
          <div className="brk brk-draw relative p-[6px]" style={{ ["--x" as string]: 0 }}>
            <div className="band on-lime relative overflow-hidden px-6 py-16 text-center sm:px-16" data-testid="cta">
              <span className="jump absolute left-[6%] top-[22%] h-[26px] w-[26px] bg-black" style={{ ["--jx" as string]: "26px", ["--jy" as string]: "26px" }} aria-hidden="true" />
              <span className="jump absolute right-[10%] top-[14%] h-[26px] w-[26px] bg-black" style={{ ["--jx" as string]: "-26px", ["--jy" as string]: "26px", ["--jo" as string]: "1.6s" }} aria-hidden="true" />
              <span className="jump absolute bottom-[12%] left-[16%] h-[26px] w-[26px] bg-black" style={{ ["--jx" as string]: "26px", ["--jy" as string]: "-26px", ["--jo" as string]: "3.2s" }} aria-hidden="true" />
              <span className="jump absolute bottom-[20%] right-[4%] h-[26px] w-[26px] bg-black" style={{ ["--jx" as string]: "-26px", ["--jy" as string]: "-26px", ["--jo" as string]: "4.8s" }} aria-hidden="true" />
              <p className="px mx-auto max-w-[760px] text-[clamp(30px,4vw,54px)] uppercase leading-[1.05]" data-reveal="">
                Rerun it yourself, in this tab
              </p>
              <p className="mx-auto mt-5 max-w-[560px] text-[15px]" data-reveal="">
                Your browser downloads the {DATASET.bytes.toLocaleString("en-US")}-byte data file, checks its SHA-256, runs the same seeded code and gets the same report hash, or shows you where it differs.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-4" data-reveal="">
                <Btn href="/method" variant="line-dark">
                  Read the method
                </Btn>
                <Btn href="/rerun" variant="dark" testid="cta-rerun">
                  Start the rerun
                </Btn>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* [4] evidence trail (the shot's testimonials slot) */}
      <section className="py-20" data-testid="evidence">
        <div className="wrap">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1fr]">
            <Kick n="4">The evidence trail</Kick>
            <p className="max-w-[460px] text-[15px] text-[var(--muted)] lg:justify-self-end" data-reveal="">
              No quotes, no logos: the evidence is the files and the hashes. Each card below is a real value from the nearest-neighbour rerun; the centre card is the actual log.
            </p>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-6">
            <div className="ev-card md:col-span-2 md:mt-6">
              <div className="dither" />
              <p className="label">Data file</p>
              <p className="mt-3 text-[22px] font-semibold uppercase leading-tight">208 rows × 60 inputs</p>
              <p className="mono mt-3 break-all text-[12px] text-[var(--muted)]">sha256 {DATASET.sha256}</p>
            </div>
            <div className="hidden md:col-span-2 md:block" />
            <div className="ev-card md:col-span-2">
              <div className="dither" style={{ ["--dc" as string]: "rgba(120,200,255,0.35)" }} />
              <p className="label">Code</p>
              <p className="mt-3 text-[22px] font-semibold uppercase leading-tight">{ENGINE_VERSION}</p>
              <p className="mt-3 text-[13px] text-[var(--muted)]">Seeds 1–10 for the splits, 1001–1010 for network weights. No dependencies.</p>
            </div>
            <div className="glow breathe md:col-span-4 md:col-start-2 p-6" data-testid="evidence-log">
              <div className="dots" />
              <div className="relative">
                <p className="label lime">Reference rerun log · {nn.slug}</p>
                <pre className="mono mt-4 overflow-x-auto whitespace-pre-wrap break-all text-[12px] leading-[1.7] text-[#d9dccd]">{logLines.join("\n")}</pre>
                <p className="mt-4 text-right text-[13px] font-semibold uppercase">
                  Report hash <span className="mono lime break-all text-[12px] normal-case">{nnRef.hash}</span>
                </p>
              </div>
            </div>
            <div className="ev-card md:col-span-2 md:col-start-2">
              <div className="dither" style={{ ["--dc" as string]: "rgba(255,255,255,0.35)" }} />
              <p className="label">Source</p>
              <p className="mt-3 text-[18px] font-semibold uppercase leading-tight">{PAPER.authors}, {PAPER.year}</p>
              <a className="mono mt-3 block break-all text-[12px] text-[var(--muted)] underline" href={PAPER.doiUrl} target="_blank" rel="noreferrer">
                doi:{PAPER.doi}
              </a>
            </div>
            <div className="ev-card md:col-span-2 md:col-start-5">
              <div className="dither" style={{ ["--dc" as string]: "rgba(228,255,62,0.5)" }} />
              <p className="label">Ledger</p>
              <p className="mt-3 text-[22px] font-semibold uppercase leading-tight">OndixEvidenceLedger</p>
              <p className="mt-3 text-[13px] text-[var(--muted)]">
                {ledgerLive() ? (
                  <>
                    Live on {CHAIN.name}: <span className="mono break-all">{CONTRACTS.ledger}</span>. The claim pages also keep a practice ledger with the same rules, marked as practice.
                  </>
                ) : (
                  "Not deployed yet. Until it is, the claim pages show a practice ledger with the same rules, marked as practice."
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* [5] roles (the shot's team slot) */}
      <section className="py-20" data-testid="roles">
        <div className="wrap">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1fr]">
            <Kick n="5">Who does what</Kick>
            <p className="max-w-[460px] text-[15px] text-[var(--muted)] lg:justify-self-end" data-reveal="">
              Three roles run today. Three more are written down as Concept and are not built.
            </p>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { t: "Registrant", s: "Writes the claim and its terms", d: "Registers one number with its tolerance and quorum. Cannot attest their own claim.", tag: "proto" as const, tone: "#d5e6a0" },
              { t: "Rerunner", s: "Reruns and attests", d: "Runs the code on the data, posts the report hash and result. Can revoke, and can dispute other attestations.", tag: "proto" as const, tone: "#e4ff3e" },
              { t: "Reader", s: "Checks without a wallet", d: "Reads the claim page, reruns in the browser, compares the hash. Nothing to sign, no token.", tag: "proto" as const, tone: "#ffffff" },
              { t: "Funder", s: "Pays for a rerun", d: "A stablecoin payment for a rerun job. Not built: Ondix holds no funds today.", tag: "concept" as const, tone: "#444444" },
              { t: "Author", s: "Answers on the page", d: "A signed reply from the paper's authors next to the verdict. Not built.", tag: "concept" as const, tone: "#2a2a2a" },
              { t: "Agent", s: "Reruns on request", d: "A script or AI agent that takes a claim and attests a result through the same contract. Not built.", tag: "concept" as const, tone: "#1c1c1c" },
            ].map((r, i) => (
              <div key={r.t} className="text-center" data-reveal="" style={{ ["--delay" as string]: `${(i % 3) * 80}ms` }}>
                <div className="role-art mx-auto w-full max-w-[300px]" style={{ background: r.tone, color: r.tone === "#ffffff" || r.tone.startsWith("#d") || r.tone === "#e4ff3e" ? "#1e2410" : "#e4ff3e" }}>
                  <MarkGlyph size={110} />
                </div>
                <p className="mt-6 text-[24px] font-semibold uppercase">{r.t}</p>
                <p className="text-[17px]">{r.s}</p>
                <p className="mx-auto mt-2 max-w-[300px] text-[13px] text-[var(--muted)]">{r.d}</p>
                <div className="mt-3">
                  <Tag kind={r.tag} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* closing two panels with the giant pixel word */}
      <section className="py-16" data-testid="next">
        <div className="wrap">
          <div className="brk brk-draw p-[6px]">
            <div className="next">
              <div className="border border-[var(--line-2)] bg-black">
                <div>
                  <p className="label lime">[1]</p>
                  <p className="mt-3 max-w-[260px] text-[15px]">Rerun one of the {done} claims in your browser and compare the hash.</p>
                </div>
                <div>
                  <Btn href="/rerun" variant="solid">
                    Start a rerun
                  </Btn>
                </div>
              </div>
              <div className="band on-lime">
                <div>
                  <p className="label" style={{ color: "var(--lime-ink)" }}>
                    [2]
                  </p>
                  <p className="mt-3 max-w-[260px] text-[15px]">Have a number you want checked? Register it with its tolerance, before anyone reruns it.</p>
                </div>
                <div>
                  <Btn href="/register" variant="dark">
                    Register a claim
                  </Btn>
                </div>
              </div>
              <p className="word" data-reveal="" aria-hidden="true">
                <span className="wi">RUN IT TWICE</span>
              </p>
            </div>
          </div>
          <p className="mt-6 text-center text-[12px] text-[var(--muted)]">
            Reference reruns of {rerunClaims().map((c) => `${fmtMicro(REFERENCE[c.slug].report.primary.valueMicro)} %`).join(", ")} were produced on {"27 Nov 2026"}; the claim pages show the logs.
          </p>
        </div>
      </section>
    </>
  );
}
