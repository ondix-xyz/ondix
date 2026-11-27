/*
 * Claim reader: a deterministic, rule-based parser (no AI model) that drafts claim terms from one pasted sentence. It finds the
 * numbers, the metric words and the claim's precision, proposes the exact band (half of the last reported digit) and asks a
 * question instead of guessing when the sentence holds more than one candidate number. Everything it drafts stays editable.
 */

export type Candidate = { value: number; text: string; unit: "percent" | "fraction" | "plain"; decimals: number; index: number };
export type Draft = {
  candidates: Candidate[];
  chosen: Candidate | null;
  metric: string | null;
  exactBand: number | null;
  spread: number | null;
  questions: string[];
};

const METRICS: [RegExp, string][] = [
  [/\b(correct classification|accuracy|accurate|% right|percent right|correct)\b/i, "accuracy %"],
  [/\berror rate|\berror\b/i, "error %"],
  [/\bauroc|\bauc\b|area under the (roc )?curve/i, "AUROC"],
  [/\bf1\b|f-score|f1-score/i, "F1"],
  [/\bprecision\b/i, "precision"],
  [/\brecall\b/i, "recall"],
  [/\br\^?2\b|r-squared|coefficient of determination/i, "R²"],
];

const NUM = /(\d+(?:\.\d+)?)\s*(%|percent\b)?/gi;
const STD = /(?:std\.?\s*dev\.?|standard deviation|s\.d\.|±|\+\/-)\s*(\d+(?:\.\d+)?)/i;

export function readClaim(sentence: string): Draft {
  const text = sentence.trim();
  const questions: string[] = [];
  const spreadMatch = STD.exec(text);
  const spread = spreadMatch ? Number(spreadMatch[1]) : null;
  const spreadAt = spreadMatch ? spreadMatch.index : -1;
  const candidates: Candidate[] = [];
  for (const m of text.matchAll(NUM)) {
    const raw = m[1];
    const idx = m.index ?? 0;
    // Skip the spread itself, years, table/figure numbers and reference markers.
    if (spreadMatch && idx >= spreadAt && idx <= spreadAt + spreadMatch[0].length) continue;
    const before = text.slice(Math.max(0, idx - 8), idx).toLowerCase();
    if (/(table|fig\.?|figure|ref\.?|vol\.?|no\.?|pp\.?|\[)\s*$/.test(before)) continue;
    const value = Number(raw);
    if (!m[2] && /^(19|20)\d\d$/.test(raw)) continue;
    const decimals = raw.includes(".") ? raw.split(".")[1].length : 0;
    const unit = m[2] ? "percent" : value > 0 && value < 1 && decimals > 0 ? "fraction" : "plain";
    if (unit === "plain" && !/\d\.\d/.test(raw) && value < 2) continue;
    candidates.push({ value, text: m[0].trim(), unit, decimals, index: idx });
  }
  let metric: string | null = null;
  for (const [re, name] of METRICS) if (re.test(text)) {
    metric = name;
    break;
  }
  if (!metric) questions.push("Which metric is this number (accuracy, error rate, AUROC, F1…)?");
  const percents = candidates.filter((c) => c.unit !== "plain");
  let chosen: Candidate | null = null;
  if (candidates.length === 0) questions.push("No number found. Paste the sentence that states the result.");
  else if (percents.length === 1) chosen = percents[0];
  else if (candidates.length === 1) chosen = candidates[0];
  else questions.push(`The sentence has ${candidates.length} numbers (${candidates.map((c) => c.text).join(", ")}). Which one is the claim?`);
  const exactBand = chosen ? Number((0.5 * 10 ** -chosen.decimals).toFixed(chosen.decimals + 1)) : null;
  if (chosen && chosen.unit === "fraction") questions.push("The value looks like a fraction (0..1). Keep it as a fraction or convert it to percent?");
  return { candidates, chosen, metric, exactBand, spread, questions };
}

/** Picks one candidate after a question, recomputing the exact band. */
export function choose(d: Draft, index: number): Draft {
  const c = d.candidates[index];
  if (!c) return d;
  return { ...d, chosen: c, exactBand: Number((0.5 * 10 ** -c.decimals).toFixed(c.decimals + 1)), questions: d.questions.filter((q) => !q.startsWith("The sentence has")) };
}
