import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CLAIMS, claimBySlug, claimRecord } from "./claims";
import { DATASET, parseSonar, sha256Hex } from "./data";
import { folds, micro, mulberry32, nearest } from "./engine";
import { canonical, claimHash, hashOf, rerunClaim } from "./report";

const bytes = readFileSync(new URL("../../../public/data/sonar.all-data", import.meta.url));

test("the data file is the one UCI serves (sha256) and parses to 208 x 60", async () => {
  assert.equal(await sha256Hex(bytes), DATASET.sha256);
  const rows = parseSonar(bytes.toString("utf8"));
  assert.equal(rows.length, 208);
  assert.equal(rows.filter((r) => r.y === 1).length, 111);
  assert.equal(rows.filter((r) => r.y === 0).length, 97);
  assert.throws(() => parseSonar("1,2,M"));
});

test("seeded folds are disjoint, cover 208 rows and repeat exactly", () => {
  const a = folds(208, 13, 16, 3);
  const b = folds(208, 13, 16, 3);
  assert.deepEqual(a, b);
  assert.equal(new Set(a.flat()).size, 208);
  assert.notDeepEqual(folds(208, 13, 16, 4), a);
  const r = mulberry32(1);
  assert.equal(r(), mulberry32(1)());
});

test("micro rounds half up and nearest neighbour picks the closest row", () => {
  assert.equal(micro(172, 208), 82_692_308);
  assert.equal(micro(1, 3), 33_333_333);
  const rows = [
    { x: new Float64Array([0, 0]), y: 0 as const },
    { x: new Float64Array([1, 1]), y: 1 as const },
  ];
  assert.equal(nearest(rows, new Float64Array([0.9, 0.8])), 1);
});

test("canonical JSON ignores key order; claim hashes are distinct", () => {
  assert.equal(canonical({ b: 1, a: [2, { d: 1, c: 2 }] }), '{"a":[2,{"c":2,"d":1}],"b":1}');
  assert.equal(hashOf({ a: 1, b: 2 }), hashOf({ b: 2, a: 1 }));
  assert.equal(new Set(CLAIMS.map(claimHash)).size, CLAIMS.length);
  assert.equal(claimRecord(CLAIMS[0]).claimed, "82.7");
});

test("a fresh rerun reproduces every committed reference report hash", async () => {
  const rows = parseSonar(bytes.toString("utf8"));
  for (const c of CLAIMS.filter((x) => x.plan)) {
    const saved = JSON.parse(readFileSync(new URL(`../../../public/reports/${c.slug}.json`, import.meta.url), "utf8")) as { hash: string };
    const { hash, report } = await rerunClaim(c, rows, DATASET.sha256);
    assert.equal(hash, saved.hash, c.slug);
    assert.equal(report.claim.hash, claimHash(c));
  }
  const nn = claimBySlug("sonar-nearest-neighbour");
  assert.ok(nn?.plan);
});
