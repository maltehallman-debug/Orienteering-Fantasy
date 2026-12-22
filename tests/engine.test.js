// The scoring rules, on a small made-up season: 12 runners, 3 rounds with one race each.
//   node --test tests/engine.test.js
const test = require("node:test"),
  assert = require("node:assert/strict");
const { makeEngine } = require("../src/engine.js");

const N = 12,
  SQUAD = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
// every runner scores (index + 1) * 10 tenths in every race; a result row is [runner, kind, place, time, gap, points]
function game(change = {}) {
  const rows = Array.from({ length: N }, (_, i) => [i, 0, N - i, 1000, 0, (i + 1) * 10]);
  return {
    runners: Array.from({ length: N }, (_, i) => ({ n: "R" + i, c: "Klubb " + (i % 6), p: 1, k: i === 9 ? "H16" : "H21", id: "r" + i })),
    events: ["01", "08", "15"].map((d) => ({ name: "Lopp", date: `2027-03-${d}`, c: "H21" })),
    rounds: ["01", "08", "15"].map((d, i) => ({ start: `2027-03-${d}`, end: `2027-03-${d}`, ev: [i], final: 1 })),
    res: [rows, rows, rows],
    prices: [0, 1, 2].map(() => Array(N).fill(100)),
    ...{ budget: 1000, squad: 10, aSize: 5, clubMax: 3, freeTransfers: 2, penalty: 80 },
    ...change,
  };
}
const plan = (more) => ({ squad: SQUAD, captain: 0, chip: null, ...more });
const score = (more, D = game()) => makeEngine(D).play(makeEngine(D).newState(), plan(more)).result.total;
const A = 10 + 20 + 30 + 40 + 50,
  B = 60 + 70 + 80 + 90 + 100;

test("the A team counts double and the boosted runner once more", () => {
  assert.equal(score(), 2 * A + B + 2 * 10);
  assert.equal(score({ captain: 9 }), 2 * A + B + 100);
});
test("chips: 3x boost, A double, B like A, youth double", () => {
  assert.equal(score({ chip: "tc" }), 2 * A + B + 2 * 2 * 10);
  assert.equal(score({ chip: "ax" }), 4 * A + B + 4 * 10);
  assert.equal(score({ chip: "bb" }), 2 * A + 2 * B + 2 * 10);
  assert.equal(score({ chip: "yo" }), 2 * A + B + 100 + 2 * 10);
});
test("a boosted runner who does not race gives nothing extra", () => {
  const D = game();
  D.res[0] = D.res[0].slice(1);
  assert.equal(score({}, D), 2 * (A - 10) + B);
});
test("transfers beyond the free ones cost points, not with a wildcard or in a skipped week", () => {
  const next = { squad: [10, 11, 2, 3, 4, 5, 6, 7, 8, 9], captain: 2 },
    three = { squad: [10, 11, 3, 4, 5, 6, 7, 8, 9, 0], captain: 3 };
  const run = (p, D = game({ freeTransfers: 1 })) => {
    const E = makeEngine(D);
    return E.play(E.play(E.newState(), plan()).state, plan(p)).result.penalty;
  };
  assert.equal(run(next), 80);
  assert.equal(run(next, game()), 0);
  assert.equal(run(three), 80);
  assert.equal(run({ ...next, chip: "wc" }), 0);
  const D = game({ freeTransfers: 1 });
  D.rounds[1].skip = 1;
  assert.equal(run(next, D), 0);
});
test("squad rules: size, duplicates, club limit, budget, used chips", () => {
  const E = makeEngine(game()),
    st = E.newState(),
    errors = (more, s = st) => E.planErrors(s, plan(more));
  assert.deepEqual(errors(), []);
  assert.equal(errors({ squad: SQUAD.slice(1), captain: 1 }).length, 1);
  assert.ok(errors({ squad: [...SQUAD.slice(1), 1], captain: 1 }).includes("Samma löpare två gånger"));
  assert.ok(errors({ chip: "wc" }).length, "a wildcard cannot be used on the first squad");
  const used = E.play(st, plan({ chip: "tc" })).state;
  assert.ok(errors({ chip: "tc" }, used).includes("Chipet är redan använt"));
  assert.ok(
    makeEngine(game({ budget: 999 }))
      .planErrors({ ...st, bank: 999 }, plan())
      .includes("Över budget"),
  );
  const D = game();
  D.runners.slice(0, 4).forEach((r) => (r.c = "Samma"));
  assert.ok(makeEngine(D).errors(SQUAD, 0).includes("Högst 3 löpare från Samma"));
});
test("a season: the last squad carries over, and a late starter joins when they have a squad", () => {
  const E = makeEngine(game()),
    s = E.season({ 1: plan({ chip: "tc" }) }, 0, 2);
  assert.deepEqual(
    s.rounds.map((r) => [r.round, r.carried, r.chip]),
    [
      [1, false, "tc"],
      [2, true, null],
    ],
  );
  assert.equal(s.state.total, s.rounds[0].total + s.rounds[1].total);
});
test("a squad that became too expensive after it was locked still counts", () => {
  const D = game();
  D.prices[1] = Array(N).fill(200);
  assert.equal(makeEngine(D).season({ 0: plan(), 1: plan({ captain: 1 }) }, 0, 1).rounds[1].carried, false);
});
