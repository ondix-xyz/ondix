import { DATASET } from "./data";
import type { ModelSpec, Protocol } from "./engine";

/*
 * The claim catalogue. Every claim is one number from one paper, written down BEFORE the rerun with its terms: the metric, the
 * claimed value, how close counts as exact (the claim's own rounding) and the tolerance. These terms go into the claim hash, so
 * they cannot be moved after a result is known.
 *
 * Source of the numbers: Gorman and Sejnowski (1988), as restated in the "RESULTS" section of the dataset's description file
 * (public/data/sonar.names, sha256 in DATASET.notesSha256). Ondix did not take them from the paper's PDF; the description file is
 * the cited intermediate.
 */

export const PAPER = {
  title: "Analysis of hidden units in a layered network trained to classify sonar targets",
  authors: "R. Paul Gorman and Terrence J. Sejnowski",
  venue: "Neural Networks, vol. 1, no. 1, pp. 75-89",
  year: 1988,
  doi: "10.1016/0893-6080(88)90023-8",
  doiUrl: "https://doi.org/10.1016/0893-6080(88)90023-8",
} as const;

export type Plan = { primary: { model: ModelSpec; protocol: Protocol }; sensitivity: { model: ModelSpec; protocol: Protocol; why: string } };

export type ClaimDef = {
  slug: string;
  /** Short label for lists. */
  title: string;
  /** The claim in the paper's own terms. */
  statement: string;
  /** Where the number sits. */
  location: string;
  metric: "accuracy %";
  claimed: number;
  /** Half of the last reported digit: 82.7 covers 82.65 .. 82.75. */
  exactBand: number;
  tolerance: number;
  quorum: number;
  /** A rerun Ondix can run here, or the reason it has not been run. */
  plan: Plan | null;
  notRunReason?: string;
  /** What the rerun does differently from the study, said up front. */
  caveats: string[];
};

const knn = { model: "knn1" } as const;
const net = (update: "batch" | "pattern", measure: "test" | "train") => ({ model: "net0", update, measure }) as const;

export const CLAIMS: ClaimDef[] = [
  {
    slug: "sonar-nearest-neighbour",
    title: "Nearest neighbour, 82.7 % correct",
    statement: "A nearest neighbour classifier on the same data gave an 82.7% probability of correct classification.",
    location: "Results, comparison with a nearest-neighbour classifier (restated in the dataset description, RESULTS section)",
    metric: "accuracy %",
    claimed: 82.7,
    exactBand: 0.05,
    tolerance: 2.0,
    quorum: 2,
    plan: {
      primary: { model: knn, protocol: "kfold13x10" },
      sensitivity: { model: knn, protocol: "loo", why: "The study does not say how the nearest-neighbour figure was split; leave-one-out is the other common reading." },
    },
    caveats: [
      "The study's own 13 random sets are not published, so the rerun draws its own with seeds 1 to 10.",
      "Distance: squared Euclidean over the 60 raw inputs, no scaling (the study does not mention any).",
    ],
  },
  {
    slug: "sonar-no-hidden-test",
    title: "No hidden units, 77.1 % on test sets",
    statement: "Angle-independent series, network with 0 hidden units: 77.1% right on the test set (std. dev. 8.3).",
    location: "Results table, angle-independent series, row 0 hidden units, column % right on test set",
    metric: "accuracy %",
    claimed: 77.1,
    exactBand: 0.05,
    tolerance: 2.0,
    quorum: 2,
    plan: {
      primary: { model: net("batch", "test"), protocol: "kfold13x10" },
      sensitivity: { model: net("pattern", "test"), protocol: "kfold13x10", why: "The study calls its weight update slightly different from the standard form without giving it; per-pattern updates are the other reading." },
    },
    caveats: [
      "The study's modified weight-update formula is not described in the source; the rerun uses full-batch updates averaged over the training set.",
      "Learning rate 2.0, momentum 0, 300 epochs, errors under 0.2 ignored and initial weights in [-0.3, 0.3] follow the source.",
    ],
  },
  {
    slug: "sonar-no-hidden-train",
    title: "No hidden units, 89.4 % on training sets",
    statement: "Angle-independent series, network with 0 hidden units: 89.4% right on the training set (std. dev. 2.1).",
    location: "Results table, angle-independent series, row 0 hidden units, column % right on training set",
    metric: "accuracy %",
    claimed: 89.4,
    exactBand: 0.05,
    tolerance: 2.0,
    quorum: 2,
    plan: {
      primary: { model: net("batch", "train"), protocol: "kfold13x10" },
      sensitivity: { model: net("pattern", "train"), protocol: "kfold13x10", why: "Same two readings of the weight update as the test-set claim." },
    },
    caveats: ["Same network and settings as the test-set claim; accuracy is measured on the 192 training rows of each split after training."],
  },
  {
    slug: "sonar-twelve-hidden-test",
    title: "Twelve hidden units, 84.7 % on test sets",
    statement: "Angle-independent series, network with 12 hidden units: 84.7% right on the test set (std. dev. 5.7).",
    location: "Results table, angle-independent series, row 12 hidden units, column % right on test set",
    metric: "accuracy %",
    claimed: 84.7,
    exactBand: 0.05,
    tolerance: 2.0,
    quorum: 2,
    plan: null,
    notRunReason: "Not rerun yet: the reference runner covers networks without hidden units only. Anyone may rerun it and attest.",
    caveats: [],
  },
  {
    slug: "sonar-balanced-split",
    title: "Balanced split, 90.4 % on the test set",
    statement: "Angle-dependent series, network with 12 hidden units: 90.4% right on the test set (std. dev. 1.8).",
    location: "Results table, angle-dependent series, row 12 hidden units, column % right on test set",
    metric: "accuracy %",
    claimed: 90.4,
    exactBand: 0.05,
    tolerance: 2.0,
    quorum: 2,
    plan: null,
    notRunReason: "Not rerun yet: the balanced 104 / 104 split is marked in the separate mines and rocks files, which this reference rerun does not use.",
    caveats: [],
  },
];

export const claimBySlug = (slug: string) => CLAIMS.find((c) => c.slug === slug) ?? null;

/** Value of a claim term as int64 metric x 1e6 (what the ledger stores). */
export const toMicro = (v: number) => Math.round(v * 1e6);

/** The canonical record whose keccak256 is the claim hash. Terms are strings so rounding never changes the hash. */
export function claimRecord(c: ClaimDef) {
  return {
    schema: "ondix.claim/1",
    slug: c.slug,
    paper: { title: PAPER.title, authors: PAPER.authors, venue: PAPER.venue, year: PAPER.year, doi: PAPER.doi },
    statement: c.statement,
    location: c.location,
    metric: c.metric,
    claimed: c.claimed.toFixed(1),
    exactBand: c.exactBand.toFixed(2),
    tolerance: c.tolerance.toFixed(1),
    quorum: c.quorum,
    dataset: { name: DATASET.name, sha256: DATASET.sha256, rows: DATASET.rows },
  };
}
