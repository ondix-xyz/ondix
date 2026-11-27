/*
 * Hero art (server-rendered, deterministic): the grey checkerboard field on the right (cells fade in one by one, a few flicker)
 * and the dot-matrix rerun glyph on the left (two arrows chasing round a ring, drawn with 0 and 1 characters that light up cell by
 * cell and then shimmer). Pure decoration: aria-hidden.
 */

function rnd(n: number) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const GREYS = ["#1c1c1c", "#2a2a2a", "#444444", "#141414", "#333333"];

export function HeroBlocks() {
  const cols = 6;
  const rows = 6;
  const cells: { c: string; fl: boolean; ad: number; fd: number; fo: number }[] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const k = y * cols + x;
      const r = rnd(k + 3);
      // Checkerboard bias: alternating cells, denser to the right.
      const on = ((x + y) % 2 === 0 && r < 0.35 + x * 0.1) || r < 0.06 + x * 0.04;
      cells.push({ c: on ? GREYS[Math.floor(rnd(k + 9) * GREYS.length)] : "transparent", fl: on && rnd(k + 5) < 0.25, ad: Math.round(rnd(k + 11) * 1400), fd: 6 + Math.round(rnd(k + 2) * 5), fo: Math.round(rnd(k + 7) * 6) });
    }
  return (
    <div className="hero-blocks" aria-hidden="true">
      {cells.map((c, i) => (
        <i key={i} className={c.fl ? "fl" : undefined} style={{ ["--c" as string]: c.c, ["--ad" as string]: `${c.ad}ms`, ["--fd" as string]: `${c.fd}s`, ["--fo" as string]: `${c.fo}s` }} />
      ))}
    </div>
  );
}

export function HeroGlyph() {
  const N = 33;
  const c = (N - 1) / 2;
  const cells: { x: number; y: number; ch: string; ad: number; sh: boolean }[] = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const dx = x - c;
      const dy = y - c;
      const r = Math.sqrt(dx * dx + dy * dy);
      const a = (Math.atan2(dy, dx) * 180) / Math.PI; // -180..180
      const deg = (a + 360) % 360;
      let on = false;
      // Ring between radius 10 and 15, with two gaps (the arrows' tails).
      if (r >= 10 && r <= 15 && !(deg > 300 && deg < 340) && !(deg > 120 && deg < 160)) on = true;
      // Arrowheads at the gap ends: triangles pointing along the ring.
      const head = (cx: number, cy: number, dir: number) => {
        const px = x - cx;
        const py = y - cy;
        const along = px * Math.cos(dir) + py * Math.sin(dir);
        const across = -px * Math.sin(dir) + py * Math.cos(dir);
        return along >= -5 && along <= 3 && Math.abs(across) <= (3 - along) * 1.05;
      };
      const h1 = (300 * Math.PI) / 180;
      const h2 = (120 * Math.PI) / 180;
      if (head(c + 12.5 * Math.cos(h1), c + 12.5 * Math.sin(h1), h1 + Math.PI / 2)) on = true;
      if (head(c + 12.5 * Math.cos(h2), c + 12.5 * Math.sin(h2), h2 + Math.PI / 2)) on = true;
      // Centre cell block: the claim.
      if (Math.abs(dx) <= 2 && Math.abs(dy) <= 2) on = true;
      if (on) cells.push({ x, y, ch: rnd(x * 41 + y * 7) < 0.5 ? "0" : "1", ad: Math.round(deg * 4 + r * 10), sh: rnd(x + y * 33) < 0.3 });
    }
  return (
    <svg className="hero-glyph" viewBox={`0 0 ${N * 9} ${N * 9}`} aria-hidden="true">
      {cells.map((k) => (
        <text key={`${k.x}-${k.y}`} x={k.x * 9 + 1} y={k.y * 9 + 8} className={`cell${k.sh ? " sh" : ""}`} style={{ ["--ad" as string]: `${300 + k.ad}ms`, ["--sd" as string]: `${2 + (k.x % 4)}s`, ["--so" as string]: `${(k.y % 5) * 0.4}s` }}>
          {k.ch}
        </text>
      ))}
    </svg>
  );
}

/* Isometric icons for the three process steps (our own drawings). */
export function IsoStack({ tone = "#e4ff3e" }: { tone?: string }) {
  return (
    <svg viewBox="0 0 160 150" width="160" height="150" aria-hidden="true" className="float">
      {[0, 1, 2].map((k) => {
        const y = 92 - k * 30;
        return (
          <g key={k} stroke="#0b0d05" strokeWidth="1.4" strokeLinejoin="round">
            <path d={`M80 ${y - 24} L128 ${y} L80 ${y + 24} L32 ${y} Z`} fill={k === 2 ? tone : "#f4ffb8"} />
            <path d={`M32 ${y} L80 ${y + 24} L80 ${y + 40} L32 ${y + 16} Z`} fill="#c9e02c" />
            <path d={`M128 ${y} L80 ${y + 24} L80 ${y + 40} L128 ${y + 16} Z`} fill="#9fb51c" />
          </g>
        );
      })}
    </svg>
  );
}

export function IsoBars() {
  const bars = [30, 54, 42, 70];
  return (
    <svg viewBox="0 0 180 160" width="170" height="150" aria-hidden="true" className="float" style={{ ["--fo" as string]: "1.2s" }}>
      <path d="M90 150 L170 110 L90 70 L10 110 Z" fill="#e6e6e6" stroke="#111" strokeWidth="1.2" />
      {bars.map((h, i) => {
        const bx = 40 + i * 26;
        const by = 112 - i * 6;
        return (
          <g key={i} stroke="#111" strokeWidth="1.2" strokeLinejoin="round">
            <path d={`M${bx} ${by - h} l12 -6 l12 6 l-12 6 Z`} fill="#fff" />
            <path d={`M${bx} ${by - h} l12 6 v${h} l-12 -6 Z`} fill="#cfcfcf" />
            <path d={`M${bx + 12} ${by - h + 6} l12 -6 v${h} l-12 6 Z`} fill="#a9a9a9" />
          </g>
        );
      })}
    </svg>
  );
}

export function IsoSeal() {
  return (
    <svg viewBox="0 0 160 160" width="150" height="150" aria-hidden="true" className="float" style={{ ["--fo" as string]: "2.4s" }}>
      <g stroke="#0b0d05" strokeWidth="1.4" strokeLinejoin="round">
        <path d="M80 30 L132 56 L132 98 L80 124 L28 98 L28 56 Z" fill="#c9e02c" />
        <path d="M80 30 L132 56 L80 82 L28 56 Z" fill="#e4ff3e" />
        <path d="M80 82 L80 124 L28 98 L28 56 Z" fill="#9fb51c" />
        <path d="M52 56 L66 63 L102 45" fill="none" stroke="#0b0d05" strokeWidth="6" strokeLinecap="square" />
      </g>
    </svg>
  );
}
