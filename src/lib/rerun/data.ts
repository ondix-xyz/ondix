/*
 * The dataset behind the reference claims: "Connectionist Bench (Sonar, Mines vs. Rocks)" from the UCI Machine Learning
 * Repository, the data Gorman and Sejnowski used in 1988. The file is kept byte for byte as UCI serves it (public/data/sonar.all-data)
 * so anyone can compare its SHA-256 with a fresh download.
 */

export const DATASET = {
  name: "UCI Connectionist Bench (Sonar, Mines vs. Rocks)",
  file: "/data/sonar.all-data",
  notes: "/data/sonar.names",
  sha256: "e90434cdbf00fcf93ffa911fe447ae25606979658e60f1d32e155c3b5240234d",
  notesSha256: "f3d650ae9772b1a5021d977fe9f8194259f3dddec1922128c8104cf1c4e7250f",
  bytes: 87776,
  rows: 208,
  features: 60,
  classes: { M: "metal cylinder (mine)", R: "rock" },
  source: "https://archive.ics.uci.edu/ml/machine-learning-databases/undocumented/connectionist-bench/sonar/sonar.all-data",
  sourcePage: "https://archive.ics.uci.edu/dataset/151/connectionist+bench+sonar+mines+vs+rocks",
  license: "CC BY 4.0 (UCI Machine Learning Repository)",
  downloaded: "2026-11-27",
} as const;

export type Row = { x: Float64Array; y: 0 | 1 };

/** Parses the CSV: 60 numbers then "M" or "R". Throws on anything else, so a damaged file never runs silently. */
export function parseSonar(text: string): Row[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const rows = lines.map((line, i) => {
    const parts = line.split(",");
    if (parts.length !== DATASET.features + 1) throw new Error(`Line ${i + 1}: expected ${DATASET.features + 1} fields, found ${parts.length}.`);
    const x = new Float64Array(DATASET.features);
    for (let k = 0; k < DATASET.features; k++) {
      const v = Number(parts[k]);
      if (!Number.isFinite(v)) throw new Error(`Line ${i + 1}: field ${k + 1} is not a number.`);
      x[k] = v;
    }
    const label = parts[DATASET.features].trim();
    if (label !== "M" && label !== "R") throw new Error(`Line ${i + 1}: label "${label}" is neither M nor R.`);
    return { x, y: (label === "M" ? 1 : 0) as 0 | 1 };
  });
  if (rows.length !== DATASET.rows) throw new Error(`Expected ${DATASET.rows} rows, found ${rows.length}.`);
  return rows;
}

/** SHA-256 of bytes as lower-case hex, with WebCrypto (browser and Node 20+). */
export async function sha256Hex(bytes: ArrayBuffer | Uint8Array): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
