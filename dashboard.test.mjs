import test from "node:test";
import assert from "node:assert/strict";
import {
  cases,
  seed,
  upgrade,
  bookingError,
  withFollowUps,
  add,
  relative,
} from "./app/data.ts";
const today = "2026-12-30";
test("all students appear once, urgent first", () => {
  const list = cases(seed(today), today);
  assert.equal(new Set(list.map((s) => s.id)).size, 36);
  assert.deepEqual(
    [0, 1, 2].map((n) => list.filter((s) => s.level === n).length),
    [3, 15, 18],
  );
  assert.deepEqual(
    list.slice(0, 3).map((s) => s.deadline.date),
    [1, 2, 3].map((n) => add(today, n)),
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
  prior.tasks = prior.tasks.slice(0, 36);
  prior.tasks.forEach((t) => {
    t.done = true;
  });
  const updated = withFollowUps(prior, today);
  assert.deepEqual(updated.tasks.slice(0, -3), prior.tasks);
  assert.deepEqual(
    updated.tasks.filter((t) => !t.done).map((t) => t.id),
    [8, 10, 11],
  );
  updated.tasks.at(-1).done = true;
  assert.equal(withFollowUps(updated, add(today, 1)), updated);
});
test("unresolved deadlines survive rollover until resolved", () => {
  const data = seed(today);
  data.tasks.filter((t) => t.id === 0).forEach((t) => (t.done = true));
  const elena = () => cases(data, add(today, 2)).find((s) => s.id === 0);
  assert.equal(elena().level, 0);
  data.milestones[0].resolved = true;
  assert.equal(elena().level, 2);
});
test("migration populates both queues once, retaining edits", () => {
  const prior = seed(today);
  delete prior.demoVersion;
  prior.tasks.splice(-6);
  prior.tasks.forEach((t) => (t.done = true));
  prior.reviewed = [1, 4];
  const d = upgrade(prior, today);
  assert.deepEqual(d.reviewed, [1, 4]);
  assert.equal(d.tasks.filter((t) => !t.done && t.review).length, 4);
  assert.equal(d.tasks.filter((t) => !t.done && t.due < today).length, 3);
  assert.equal(upgrade(d, add(today, 1)), d);
});
test("missing school requires confirmation even without a task", () => {
  const d = seed(today);
  d.tasks = [];
  const student = () => cases(d, today).find((s) => s.id === 12);
  assert.equal(student().level, 1);
  d.profiles = { 12: { School: "UC Irvine" } };
  assert.equal(student().school, "UC Irvine");
  assert.equal(student().level, 2);
});
test("session validation covers past, overlaps, adjacent starts, cancellations and edits", () => {
  const s = { date: today, time: "10:00", duration: 45 };
  const now = new Date(today + "T09:00").getTime();
  const error = (t) => bookingError([s], { ...s, time: t }, undefined, now);
  assert.match(error("08:00"), /future/);
  assert.match(error("10:30"), /overlap/);
  assert.match(error("09:30"), /overlap/);
  assert.equal(error("10:45"), "");
  assert.equal(bookingError([s], s, s, now), "");
  assert.equal(
    bookingError([{ ...s, cancelled: true }], s, undefined, now),
    "",
  );
});
