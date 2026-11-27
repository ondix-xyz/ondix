/* App page header in the shot's section style: [n] kicker, caps heading with an optional lime pixel accent, a lede. */
export function PageHead({ n, kicker, title, accent, lead, children }: { n?: string; kicker: string; title: string; accent?: string; lead?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="pb-10 pt-12 sm:pt-16">
      <div className="wrap">
        <p className="label" data-reveal="">
          {n ? <span className="lime">[{n}] </span> : null}
          {kicker}
        </p>
        <h1 className="h1 mt-4 max-w-[1000px]" data-reveal="">
          {title}
          {accent ? (
            <>
              {" "}
              <span className="px lime">{accent}</span>
            </>
          ) : null}
        </h1>
        {lead ? (
          <div className="lede mt-5 max-w-[760px] text-[var(--muted)]" data-reveal="">
            {lead}
          </div>
        ) : null}
        {children}
      </div>
    </section>
  );
}

export function Tag({ kind }: { kind: "proto" | "concept" | "sample" | "live" }) {
  const t = { proto: ["Prototype", "proto"], concept: ["Concept", ""], sample: ["Sample data", "sample"], live: ["Live", "live"] }[kind];
  return <span className={`chip ${t[1]}`}>{t[0]}</span>;
}

/** Section heading with the shot's [n] kicker. */
export function Kick({ n, children, className = "", as = "h2" }: { n: string; children: React.ReactNode; className?: string; as?: "h2" | "h3" }) {
  const H = as;
  return (
    <div className={`kick ${className}`} data-reveal="">
      <span className="n">[{n}]</span>
      <H className={as === "h2" ? "h2" : "h3"}>{children}</H>
    </div>
  );
}
