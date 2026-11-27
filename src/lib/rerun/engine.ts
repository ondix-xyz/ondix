import type { Row } from "./data";

/*
 * The rerun engine. Plain TypeScript, no dependencies, deterministic: every random choice comes from a seeded mulberry32
 * generator, so the same code on the same file gives the same numbers (and the same report hash) in Node and in the browser.
 *
 * Two models, both as described for the 1988 sonar study:
 *   knn1  nearest neighbour, squared Euclidean distance over the 60 inputs, ties go to the earlier training row.
 *   net0  back-propagation network with no hidden units: 60 inputs, 2 sigmoid outputs (mine, rock), weights uniform in
 *         [-0.3, 0.3], learning rate 2.0, momentum 0, 300 epochs, output errors below 0.2 treated as zero.
 * Two protocols:
 *   kfold13x10  the 208 rows shuffled into 13 disjoint sets of 16; each set tested once against a model trained on the other 12;
 *               repeated with seeds 1..10 (the study's angle-independent series: 13 sets, each run 10 times).
 *   loo         leave-one-out: each row tested against all the others (one run; no randomness).
 */

export const ENGINE_VERSION = "ondix-rerun 1.0.0";

export type Protocol = "kfold13x10" | "loo";
export type NetUpdate = "batch" | "pattern";
export type ModelSpec = { model: "knn1" } | { model: "net0"; update: NetUpdate; measure: "test" | "train" };

export type ProtocolResult = {
  protocol: Protocol;
  model: ModelSpec;
  correct: number;
  total: number;
  /** Percent x 1e6, rounded half up from correct / total. */
  valueMicro: number;
  /** Per seed, percent x 1e6 (one entry for loo). */
  perSeed: number[];
};

export type Logger = (line: string) => void;
/** Called between folds so a browser can paint; Node passes nothing. */
export type Yield = () => Promise<void>;

export function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates over 0..n-1 with the seeded generator, cut into `k` sets of `size`. */
export function folds(n: number, k: number, size: number, seed: number): number[][] {
  const r = mulberry32(seed);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return Array.from({ length: k }, (_, f) => idx.slice(f * size, f * size + size));
}

export const micro = (correct: number, total: number) => Math.floor((correct * 100_000_000 + Math.floor(total / 2)) / total);

function dist2(a: Float64Array, b: Float64Array) {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return s;
}

export function nearest(train: Row[], x: Float64Array): 0 | 1 {
  let best = Infinity;
  let y: 0 | 1 = 0;
  for (const t of train) {
    const d = dist2(t.x, x);
    if (d < best) {
      best = d;
      y = t.y;
    }
  }
  return y;
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** Trains the no-hidden-unit network. Weights row o: 60 inputs then the bias. */
export function trainNet0(train: Row[], rand: () => number, update: NetUpdate): Float64Array[] {
  const n = train[0].x.length;
  const W = [0, 1].map(() => {
    const w = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) w[i] = rand() * 0.6 - 0.3;
    return w;
  });
  const LR = 2.0;
  for (let epoch = 0; epoch < 300; epoch++) {
    const G = update === "batch" ? [new Float64Array(n + 1), new Float64Array(n + 1)] : null;
    for (const t of train) {
      const target = [t.y, 1 - t.y];
      for (let o = 0; o < 2; o++) {
        const w = W[o];
        let z = w[n];
        for (let i = 0; i < n; i++) z += w[i] * t.x[i];
        const a = sigmoid(z);
        let err = target[o] - a;
        if (Math.abs(err) < 0.2) err = 0;
        const g = err * a * (1 - a);
        if (G) {
          const acc = G[o];
          for (let i = 0; i < n; i++) acc[i] += g * t.x[i];
          acc[n] += g;
        } else {
          const step = LR * g;
          for (let i = 0; i < n; i++) w[i] += step * t.x[i];
          w[n] += step;
        }
      }
    }
    if (G) {
      for (let o = 0; o < 2; o++) for (let i = 0; i <= n; i++) W[o][i] += (LR * G[o][i]) / train.length;
    }
  }
  return W;
}

export function predictNet0(W: Float64Array[], x: Float64Array): 0 | 1 {
  const n = x.length;
  const z = W.map((w) => {
    let s = w[n];
    for (let i = 0; i < n; i++) s += w[i] * x[i];
    return s;
  });
  return z[0] > z[1] ? 1 : 0;
}

const pct = (v: number) => `${(v / 1e6).toFixed(4)} %`;

/** Runs one model under one protocol, logging each step. */
export async function runProtocol(rows: Row[], spec: ModelSpec, protocol: Protocol, log: Logger = () => {}, pause?: Yield): Promise<ProtocolResult> {
  const label = spec.model === "knn1" ? "1-nearest-neighbour" : `no-hidden-unit network (${spec.update} updates, ${spec.measure} accuracy)`;
  if (protocol === "loo") {
    log(`[${protocol}] ${label}: ${rows.length} leave-one-out tests`);
    let correct = 0;
    for (let i = 0; i < rows.length; i++) {
      const train = rows.filter((_, j) => j !== i);
      const pred = spec.model === "knn1" ? nearest(train, rows[i].x) : predictNet0(trainNet0(train, mulberry32(1000 + i), spec.update), rows[i].x);
      if (pred === rows[i].y) correct++;
      if (pause && i % 26 === 25) await pause();
    }
    const v = micro(correct, rows.length);
    log(`[${protocol}] ${correct} / ${rows.length} correct = ${pct(v)}`);
    return { protocol, model: spec, correct, total: rows.length, valueMicro: v, perSeed: [v] };
  }
  log(`[${protocol}] ${label}: 13 sets x 16 rows, seeds 1..10`);
  let correct = 0;
  let total = 0;
  const perSeed: number[] = [];
  for (let seed = 1; seed <= 10; seed++) {
    const sets = folds(rows.length, 13, 16, seed);
    const init = mulberry32(1000 + seed);
    let c = 0;
    let t = 0;
    for (const set of sets) {
      const out = new Set(set);
      const train = rows.filter((_, j) => !out.has(j));
      if (spec.model === "knn1") {
        for (const i of set) if (nearest(train, rows[i].x) === rows[i].y) c++;
        t += set.length;
      } else {
        const W = trainNet0(train, init, spec.update);
        const scored = spec.measure === "test" ? set.map((i) => rows[i]) : train;
        for (const r of scored) if (predictNet0(W, r.x) === r.y) c++;
        t += scored.length;
      }
      if (pause) await pause();
    }
    const v = micro(c, t);
    perSeed.push(v);
    correct += c;
    total += t;
    log(`[${protocol}] seed ${String(seed).padStart(2, " ")}: ${c} / ${t} = ${pct(v)}`);
  }
  const v = micro(correct, total);
  log(`[${protocol}] all seeds: ${correct} / ${total} = ${pct(v)}`);
  return { protocol, model: spec, correct, total, valueMicro: v, perSeed };
}
