/*
 * Ondix mark: the owner's round mark (public/brand/mark.webp, built by referensi/tools/apply-owner-assets.mjs; bump ?v= when it
 * changes), drawn as a CSS mask so it takes any colour: lime in the header and footer (the owner's colour), dark on the lime role
 * tiles. Not next/image, so small sizes never render blank.
 */
const MARK_SRC = "/brand/mark.webp?v=92c03a93";

export function MarkGlyph({ size = 26, color = "currentColor" }: { size?: number; color?: string }) {
  const mask = `url(${MARK_SRC}) center / contain no-repeat`;
  return (
    <span
      aria-hidden="true"
      data-testid="brand-mark"
      style={{ display: "inline-block", flex: "none", width: size, height: size, background: color, WebkitMask: mask, mask }}
    />
  );
}

export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <span className="wordmark" style={{ fontSize: size }}>
      <MarkGlyph size={Math.round(size * 1.05)} color="var(--lime)" />
      Ondix
    </span>
  );
}
