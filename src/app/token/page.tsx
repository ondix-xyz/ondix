import { BRAND, CHAIN, TOKEN, buyUrl, chartUrl } from "@/config/brand";
import { CaBox } from "@/components/site/CaCopy";
import { PageHead, Tag } from "@/components/site/PageHead";
import { Btn } from "@/components/site/Btn";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbLd, pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  path: "/token",
  title: `${BRAND.symbol}: the community token of Ondix`,
  description: `${BRAND.symbol} on ${BRAND.chainName}: contract address, launch status and token features (Concept). The registry, the reruns and the ledger work without the token.`,
});

// From the owner's proposal; none of these exist yet.
const FEATURES = ["Extra analysis quota (more reruns queued per day)", "A discount on compute for paid rerun jobs"];

export default function TokenPage() {
  const live = TOKEN.isLive;
  const chart = chartUrl(BRAND.ca);
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: BRAND.symbol, path: "/token" }])} />
      <PageHead n="$" kicker={`${BRAND.tokenName} · ${CHAIN.name}`} title="The community token" accent={BRAND.symbol} lead={`The community token of ${BRAND.name}. Reading claims, rerunning them and attesting on the ledger never need it.`} />
      <div className="wrap grid gap-6 pb-20 lg:grid-cols-2">
        <section className="panel grid content-start gap-5" data-testid="token-panel">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/mark-tile.webp?v=6f8d8f18" alt={`${BRAND.symbol} token logo`} width={56} height={56} className="rounded-full" data-testid="token-logo" />
            <div>
              <p className="text-[28px] font-semibold uppercase leading-none">{BRAND.tokenName}</p>
              <p className="mono mt-1 text-[13px] text-[var(--muted)]">
                {BRAND.symbol} · {CHAIN.name} · gas ETH
              </p>
            </div>
          </div>
          <CaBox testid="token-ca" />
          <p className="text-[15px] text-[var(--muted)]">
            {live
              ? "This is the only contract of the token. Anything else using the name is not this project. We never send direct messages first."
              : "Not launched yet. The address is published here and on X at launch; anything earlier is not this project. Launchpad: TBA."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Btn href={buyUrl()} external variant="solid">
              {live ? "Open on the launchpad" : "At launch"}
            </Btn>
            {chart ? (
              <Btn href={chart} external>
                Chart
              </Btn>
            ) : null}
            <Btn href={BRAND.x} external>
              {BRAND.xHandle}
            </Btn>
          </div>
        </section>
        <section className="panel">
          <div className="flex items-center justify-between">
            <h2 className="h3">Token features</h2>
            <Tag kind="concept" />
          </div>
          <ul className="mt-5 grid gap-3 text-[16px]">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-center justify-between gap-3 border-t border-[var(--line)] pt-3">
                {f} <span className="chip">Concept</span>
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 border-t border-[var(--line)] pt-3">
              Registry, browser reruns, attestations <span className="chip proto">Works without the token</span>
            </li>
          </ul>
          <p className="mt-5 text-[14px] text-[var(--muted)]">
            Paid reruns, if they come, can be paid in a stablecoin without the token. Token features come only after the reruns prove useful. Holding the token gives no share of anything and nothing here is a promise of value.
          </p>
        </section>
      </div>
    </>
  );
}
