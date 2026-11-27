import Link from "next/link";
import { BRAND, CHAIN, hasGithub } from "@/config/brand";
import { CaBox } from "@/components/site/CaCopy";
import { Wordmark } from "@/components/site/Mark";
import { PixelBlob } from "@/components/site/PixelBlob";

/* The shot's footer: a dark panel with stepped pixel edges, wordmark, three link columns and a right-hand box (ours: the CA). */
export function SiteFooter() {
  return (
    <footer className="pb-6 pt-24" data-testid="footer">
      <div className="wrap">
        <PixelBlob color="var(--panel)" cell={40} seed={7} className="!mx-0 !mb-0 !p-0">
          <div className="ft-panel">
            <div className="grid grid-cols-1 gap-10 md:grid-cols-[1fr_1fr_1fr_1fr_1.6fr]">
              <div>
                <Wordmark size={22} />
                <p className="mt-4 max-w-[220px] text-[13px] text-[var(--muted)]">{BRAND.slogan}</p>
              </div>
              <div>
                <h4>Registry</h4>
                <ul>
                  <li><Link href="/claims">Claims</Link></li>
                  <li><Link href="/rerun">Rerun in your browser</Link></li>
                  <li><Link href="/register">Register a claim</Link></li>
                  <li><Link href="/ledger">Evidence ledger</Link></li>
                </ul>
              </div>
              <div>
                <h4>Learn</h4>
                <ul>
                  <li><Link href="/method">Method and limits</Link></li>
                  <li><Link href="/token">{BRAND.symbol}</Link></li>
                  <li><Link href="/llms.txt">llms.txt</Link></li>
                  <li><a href="/data/sonar.names">Dataset notes</a></li>
                </ul>
              </div>
              <div>
                <h4>Elsewhere</h4>
                <ul>
                  <li><a href={BRAND.x} target="_blank" rel="noreferrer">X {BRAND.xHandle}</a></li>
                  {hasGithub ? <li><a href={BRAND.github} target="_blank" rel="noreferrer">GitHub</a></li> : null}
                  <li><a href={CHAIN.explorer} target="_blank" rel="noreferrer">{CHAIN.name} explorer</a></li>
                </ul>
              </div>
              <div className="min-w-0">
                <h4>{BRAND.symbol} contract address</h4>
                <p className="mb-3 text-[13px] text-[var(--muted)]">The only address is the one shown here once it is published. Ondix never needs the token.</p>
                <CaBox testid="footer-ca" />
              </div>
            </div>
            <div className="mt-12 flex flex-col gap-2 border-t border-[var(--line)] pt-5 text-[12px] text-[var(--muted)] sm:flex-row sm:justify-between">
              <span>
                © {new Date().getFullYear()} {BRAND.name}. Prototype on {CHAIN.name}; not affiliated with Robinhood. A verdict is a record of reruns, not peer review. Not financial advice.
              </span>
              <span className="mono">{BRAND.domain}</span>
            </div>
          </div>
        </PixelBlob>
      </div>
    </footer>
  );
}
