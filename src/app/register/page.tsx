import type { Metadata } from "next";
import { PageHead } from "@/components/site/PageHead";
import { ClientOnly } from "@/components/desk/ClientOnly";
import { RegisterForm } from "@/components/registry/RegisterForm";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  path: "/register",
  title: "Register a claim | Ondix",
  description: "Paste the sentence that states a result, check the drafted terms (value, exact band, tolerance, quorum), see the claim hash, and register it on Robinhood Chain before anyone reruns it.",
});

export default function RegisterPage() {
  return (
    <>
      <PageHead n="+" kicker="Register" title="Fix the terms" accent="before the rerun" lead="A tolerance chosen after seeing the result proves nothing. Ondix records the claim's number, its rounding and the tolerance first, as one hash." />
      <section className="pb-16">
        <div className="wrap">
          <ClientOnly fallback={<p className="text-[var(--muted)]">Loading the form…</p>}>
            <RegisterForm />
          </ClientOnly>
        </div>
      </section>
    </>
  );
}
