import type { Metadata } from "next";
import { PageHead, Tag } from "@/components/site/PageHead";
import { RerunPicker } from "@/components/registry/RerunPicker";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  path: "/rerun",
  title: "Rerun a claim in your browser | Ondix",
  description: "Download the published data file, check its SHA-256, run the same seeded code and compare your report hash with the published reference rerun. Nothing leaves your browser.",
});

export default function RerunPage() {
  return (
    <>
      <PageHead n="R" kicker="Rerun in this tab" title="Same file, same code," accent="same hash?" lead="The rerun runs here, in your browser, from the files this site serves. If your report hash equals the published one, you reproduced the reference rerun yourself.">
        <div className="mt-6 flex flex-wrap gap-2">
          <Tag kind="proto" />
          <Tag kind="live" />
        </div>
      </PageHead>
      <section className="pb-16">
        <div className="wrap">
          <RerunPicker />
        </div>
      </section>
    </>
  );
}
