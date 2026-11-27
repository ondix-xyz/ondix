"use client";

import { useEffect, useRef, useState } from "react";

/*
 * The shot's ragged pixel shape. The box itself is a solid panel (so it reads fine without JS); this adds edge cells on a measured
 * grid around it: cells that stick out (same colour) and bites cut into its border (page colour). Cells carry --i, their order in a
 * diagonal sweep, so CSS can assemble them on entry and dissolve them on exit ([data-pixels] in Motion.tsx).
 */

function hash(x: number, y: number, seed: number) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

type Props = {
  children: React.ReactNode;
  color?: string;
  ink?: string;
  cell?: number;
  seed?: number;
  className?: string;
  testid?: string;
  style?: React.CSSProperties;
};

export function PixelBlob({ children, color = "var(--panel)", ink = "#fff", cell = 48, seed = 1, className = "", testid, style }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number; c: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const c = window.innerWidth <= 640 ? 22 : cell;
      setSize({ w: el.offsetWidth, h: el.offsetHeight, c });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cell]);

  const cells: { x: number; y: number; w: number; h: number; fill: string; i: number }[] = [];
  let W = 0;
  let H = 0;
  if (size) {
    const c = size.c;
    const cols = Math.max(1, Math.floor(size.w / c));
    const rows = Math.max(1, Math.floor(size.h / c));
    W = size.w + 4 * c;
    H = size.h + 4 * c;
    // Grid index -> pixel position, anchored to the real box edges so outside cells touch the box on every side.
    const px = (g: number, n: number, len: number) => (g < 2 ? g * c : g >= n + 2 ? 2 * c + len + (g - n - 2) * c : g === n + 1 ? 2 * c + len - c : 2 * c + (g - 2) * c);
    const ext = (g: number, n: number, len: number) => (g >= 2 && g < n + 2 && g === n ? Math.max(0, len - n * c) : 0);
    const filled = new Set<string>();
    const ringOf = (gx: number, gy: number) => {
      const inside = gx >= 2 && gx < cols + 2 && gy >= 2 && gy < rows + 2;
      return { inside, ring: inside ? Math.min(gx - 2, cols + 1 - gx, gy - 2, rows + 1 - gy) : Math.max(2 - gx, gx - (cols + 1), 2 - gy, gy - (rows + 1)) };
    };
    // Pass 1: ring 1 (touching the box) and the bites cut into the border.
    for (let gy = 0; gy < rows + 4; gy++)
      for (let gx = 0; gx < cols + 4; gx++) {
        const { inside, ring } = ringOf(gx, gy);
        const r = hash(gx, gy, seed);
        const corner = (gx < 2 || gx > cols + 1) && (gy < 2 || gy > rows + 1);
        if (!inside && ring === 1 && !corner && r < 0.5) filled.add(`${gx},${gy}`);
        else if (inside && ring === 0 && r < 0.1) cells.push({ x: px(gx, cols, size.w), y: px(gy, rows, size.h), w: c, h: c, fill: "var(--page)", i: gx + gy });
      }
    // Pass 2: ring 2 only directly behind a ring-1 cell, so nothing floats loose.
    for (let gy = 0; gy < rows + 4; gy++)
      for (let gx = 0; gx < cols + 4; gx++) {
        const { inside, ring } = ringOf(gx, gy);
        if (inside || ring !== 2) continue;
        const ix = gx === 0 ? 1 : gx === cols + 3 ? cols + 2 : gx;
        const iy = gy === 0 ? 1 : gy === rows + 3 ? rows + 2 : gy;
        if (filled.has(`${ix},${iy}`) && hash(gx, gy, seed + 5) < 0.35) filled.add(`${gx},${gy}`);
      }
    for (const k of filled) {
      const [gx, gy] = k.split(",").map(Number);
      cells.push({ x: px(gx, cols, size.w), y: px(gy, rows, size.h), w: c + ext(gx, cols, size.w), h: c + ext(gy, rows, size.h), fill: color, i: gx + gy });
    }
  }

  return (
    <div ref={ref} className={`pblob ${className}`} data-pixels="" data-testid={testid} style={{ ["--c" as string]: color, ["--ci" as string]: ink, ["--cell" as string]: `${cell}px`, ...style }}>
      {size ? (
        <svg className="pedge" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" shapeRendering="crispEdges" style={{ inset: `-${size.c * 2}px`, width: W, height: H }}>
          {cells.map((k) => (
            <rect key={`${k.x}-${k.y}`} x={k.x} y={k.y} width={k.w} height={k.h} fill={k.fill} style={{ ["--i" as string]: k.i }} />
          ))}
        </svg>
      ) : null}
      <div className="pin">{children}</div>
    </div>
  );
}
