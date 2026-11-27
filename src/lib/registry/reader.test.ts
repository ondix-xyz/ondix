import { strict as assert } from "node:assert";
import { test } from "node:test";
import { choose, readClaim } from "./reader";

test("reads the nearest-neighbour sentence: one percent, metric, exact band", () => {
  const d = readClaim("Gorman and Sejnowski further report that a nearest neighbor classifier on the same data gave an 82.7% probability of correct classification.");
  assert.equal(d.chosen?.value, 82.7);
  assert.equal(d.metric, "accuracy %");
  assert.equal(d.exactBand, 0.05);
  assert.deepEqual(d.questions, []);
});

test("keeps the spread apart and skips table numbers", () => {
  const d = readClaim("Table 2: 0 hidden units, 77.1% right on the test set (std. dev. 8.3).");
  assert.equal(d.chosen?.value, 77.1);
  assert.equal(d.spread, 8.3);
});

test("asks instead of guessing when several numbers compete", () => {
  const d = readClaim("Training accuracy 89.4% and test accuracy 77.1%.");
  assert.equal(d.chosen, null);
  assert.equal(d.questions.length, 1);
  const c = choose(d, 1);
  assert.equal(c.chosen?.value, 77.1);
  assert.equal(c.questions.length, 0);
});

test("asks for the metric and flags fractions", () => {
  const d = readClaim("The model reaches 0.913 on the held-out split.");
  assert.equal(d.chosen?.unit, "fraction");
  assert.equal(d.exactBand, 0.0005);
  assert.ok(d.questions.some((q) => q.includes("metric")));
  assert.ok(d.questions.some((q) => q.includes("fraction")));
  assert.equal(readClaim("nothing here").questions[0].startsWith("Which metric") || readClaim("nothing here").questions.some((q) => q.startsWith("No number")), true);
});
