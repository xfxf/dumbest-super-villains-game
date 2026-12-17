// Run with node --test tests/combat.cjs. No browser or packages required.
const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  vm = require("node:vm"),
  fs = require("node:fs"),
  path = require("node:path");
let seed = 629;
const math = Object.create(Math);
math.random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
const Battle = vm.runInNewContext(
  ["roster", "fight"]
    .map((name) =>
      fs.readFileSync(path.join(__dirname, "..", "docs", name + ".js"), "utf8"),
    )
    .join("\n") + "\nBattle",
  { Math: math },
);
function make(id = 0, perks = [], dist = 130) {
  const b = new Battle([id, 5], perks, false, false);
  b.p[1].x = b.p[0].x + dist;
  return b;
}
function run(b, frames, one = {}, two = {}) {
  for (let i = 0; i < frames; i++) b.tick([i ? {} : one, two]);
}
test("Every special hits at mid range and gains damage as a super", () => {
  for (let id = 0; id < 10; id++) {
    let damage = [];
    for (let hype of [0, 100]) {
      const b = make(id, [], 335);
      b.p[0].hype = hype;
      run(b, 140, { hit: 3 });
      damage.push(b.p[1].max - b.p[1].hp);
    }
    assert.ok(damage[0] > 0 && damage[1] > damage[0], id + " dealt " + damage);
  }
});
test("Guard, timed parry, throw and rant", () => {
  let b = make();
  run(b, 6, { hit: 1 }, { block: true });
  assert.ok(b.p[0].stun > 0);
  b = make();
  run(b, 8, {}, { block: true });
  run(b, 15, { hit: 2 }, { block: true });
  assert.equal(b.p[1].hp, b.p[1].max - 2);
  b = make();
  run(b, 10, { hit: 4 }, { block: true });
  assert.equal(b.p[1].hp, b.p[1].max - 18);
  b = make();
  run(b, 60, { hit: 5 });
  assert.equal(b.p[0].hype, 65);
  b = make();
  b.tick([{ hit: 1 }, { hit: 5 }]);
  run(b, 9);
  assert.equal(b.p[1].hp, b.p[1].max - 12);
});
test("Jab can cancel into launcher and special", () => {
  const b = make();
  run(b, 9, { hit: 1 });
  run(b, 17, { hit: 2 });
  run(b, 30, { hit: 3 });
  assert.equal(b.best, 3);
});
test("Perks and timeout resolution", () => {
  const b = make(0, [0, 1, 5]);
  const [a, q] = b.p;
  assert.equal(a.max, q.max + 25);
  assert.equal(a.hype, 75);
  b.strike(q, a, 300, 0, 0, 1);
  assert.equal(a.hp, 1);
  assert.equal(a.save, false);
  run(b, 3700);
  assert.equal(b.winner, 1);
});
test("100 CPU matchups terminate with legal health, position and a winner or draw", () => {
  for (let i = 0; i < 100; i++) {
    const b = new Battle([i % 10, Math.floor(i / 10)], [], false, true);
    for (let frame = 0; frame < 6000 && b.winner === undefined; frame++) {
      b.tick(b.freeze ? [] : [b.cpu(0, 1), b.cpu(1, 1)]);
      for (let p of b.p)
        assert.ok(
          p.x >= 68 && p.x <= 1212 && p.z >= 0 && p.hp >= 0 && p.hp <= p.max,
        );
    }
    assert.ok([-1, 0, 1].includes(b.winner));
  }
});
