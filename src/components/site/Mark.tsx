/*
 * Ondix mark (placeholder until the owner's logo arrives; referensi/tools/apply-owner-assets.mjs swaps the image files): a pixel
 * ring (the rerun loop) around one centre cell (the claim), drawn on a 7 x 7 pixel grid like the rest of the site.
 */
export const MARK_CELLS: [number, number][] = [
  [2, 0], [3, 0], [4, 0],
  [1, 1], [5, 1],
  [0, 2], [6, 2],
  [0, 3], [3, 3], [6, 3],
  [0, 4], [6, 4],
  [1, 5], [5, 5],
  [2, 6], [3, 6],
];

export function MarkGlyph({ size = 26, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 7 7" aria-hidden="true" data-testid="brand-mark" shapeRendering="crispEdges">
      {MARK_CELLS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={color} />
      ))}
    </svg>
  );
}

export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <span className="wordmark" style={{ fontSize: size }}>
      <MarkGlyph size={Math.round(size * 1.05)} />
      Ondix
    </span>
  );
}
