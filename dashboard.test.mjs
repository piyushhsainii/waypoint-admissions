import test from "node:test";
import assert from "node:assert/strict";
import { cases, seed, withFollowUps, add, relative } from "./app/data.ts";
const today = "2026-12-30";
test("all students appear once, urgent first", () => {
  const list = cases(seed(today), today);
  assert.equal(new Set(list.map((s) => s.id)).size, 36);
  assert.deepEqual(
    [0, 1, 2].map((n) => list.filter((s) => s.level === n).length),
    [3, 8, 25],
  );
  assert.deepEqual(
    list.slice(0, 3).map((s) => s.deadline.days),
    [1, 2, 3],
  );
});
test("review is separate from open work and deadlines", () => {
  const data = seed(today);
  data.reviewed = [0, 4];
  data.tasks[0].done = true;
  assert.equal(cases(data, today).find((s) => s.id === 0).level, 0);
  assert.equal(cases(data, today).find((s) => s.id === 4).level, 1);
  data.tasks[4].done = true;
  assert.equal(cases(data, today).find((s) => s.id === 4).level, 2);
});
test("calendar dates handle year and daylight-saving boundaries", () => {
  assert.equal(add(today, 2), "2027-01-01");
  assert.equal(relative("2026-03-07", "2026-03-09"), "2d overdue");
  assert.equal(relative(today, today), "Today");
});

test("existing demos gain three follow-ups once and keep completed work", () => {
  const prior = seed(today);
  delete prior.followUpsAdded;
  prior.tasks.splice(-3);
  prior.tasks.forEach((t) => {
    t.done = true;
  });
  const updated = withFollowUps(prior, today);
  assert.deepEqual(updated.tasks.slice(0, -3), prior.tasks);
  assert.equal(cases(updated, today).filter((s) => s.level === 1).length, 3);
  updated.tasks.at(-1).done = true;
  assert.equal(withFollowUps(updated, add(today, 1)), updated);
});
