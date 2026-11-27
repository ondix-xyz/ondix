// Reruns every claim that has a plan, on this machine, and writes the published reference reports:
//   npx tsx scripts/rerun.mts              writes public/reports/<slug>.json ({ hash, report, log })
//   npx tsx scripts/rerun.mts --check      recomputes and compares with the committed files (exit 1 on any difference)
//   npx tsx scripts/rerun.mts <slug>       one claim only
// The data file is read from public/data/sonar.all-data and refused unless its SHA-256 is the one in src/lib/rerun/data.ts.
import { readFileSync, writeFileSync } from "node:fs";
import { CLAIMS } from "../src/lib/rerun/claims";
import { DATASET, parseSonar, sha256Hex } from "../src/lib/rerun/data";
import { rerunClaim } from "../src/lib/rerun/report";

const args = process.argv.slice(2);
const check = args.includes("--check");
const only = args.find((a) => !a.startsWith("--"));
const root = new URL("../", import.meta.url);
const bytes = readFileSync(new URL("public/data/sonar.all-data", root));
const sha = await sha256Hex(bytes);
if (sha !== DATASET.sha256) {
  console.error(`data sha256 ${sha} differs from ${DATASET.sha256}`);
  process.exit(1);
}
const rows = parseSonar(bytes.toString("utf8"));
let bad = 0;
for (const c of CLAIMS) {
  if (!c.plan || (only && c.slug !== only)) continue;
  const log: string[] = [];
  const t0 = Date.now();
  const { report, hash } = await rerunClaim(c, rows, sha, (l) => log.push(l));
  const file = new URL(`public/reports/${c.slug}.json`, root);
  const body = JSON.stringify({ hash, report, log }, null, 1) + "\n";
  if (check) {
    let same = false;
    try {
      same = (JSON.parse(readFileSync(file, "utf8")) as { hash: string }).hash === hash;
    } catch {
      same = false;
    }
    console.log(`${same ? "SAME" : "DIFF"} ${c.slug} ${hash}`);
    if (!same) bad++;
  } else {
    writeFileSync(file, body);
    console.log(`${c.slug}: ${(report.primary.valueMicro / 1e6).toFixed(4)} % (claimed ${c.claimed}), class ${report.class}, ${hash} in ${Date.now() - t0} ms`);
  }
}
process.exit(bad ? 1 : 0);
