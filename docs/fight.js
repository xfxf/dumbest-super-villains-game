// Simulation runs at 60 Hz. Distances are logical canvas pixels, z points up.
const clamp = (n, a, b) => Math.min(b, Math.max(a, n)),
  rand = (n) => Math.floor(Math.random() * n);
function fighter(id, side, bonuses = [], boss = false) {
  const max = 155 + 25 * bonuses.includes(0) + 30 * boss;
  return {
    id,
    side,
    def: roster[id],
    has: (i) => bonuses.includes(i),
    boss,
    max,
    hp: max,
    trail: max,
    x: side ? 942 : 338,
    z: 0,
    vz: 0,
    vx: 0,
    dir: side ? -1 : 1,
    hype: 25 + 50 * bonuses.includes(1) + 25 * boss,
    cd: 0,
    stun: 0,
    guard: 0,
    flash: 0,
    slow: 0,
    big: 0,
    dash: 0,
    rant: 0,
    repeat: 0,
    lastKind: 0,
    step: 0,
    walk: 0,
    inv: 0,
    chain: 0,
    combo: 0,
    save: bonuses.includes(5),
    lastTap: 0,
    tapped: 0,
    ai: 0,
    plan: {},
    attack: null,
    buffer: 0,
  };
}
class Battle {
  constructor(ids, bonuses, boss, chaos, sound = () => {}) {
    this.p = [fighter(ids[0], 0, bonuses), fighter(ids[1], 1, [], boss)];
    this.sound = sound;
    this.t = 0;
    this.freeze = 0;
    this.shake = 0;
    this.fx = [];
    this.shots = [];
    this.chaos = chaos;
    this.score = 0;
    this.best = 0;
  }
  cpu(i, difficulty) {
    let p = this.p[i],
      q = this.p[1 - i],
      d = Math.abs(p.x - q.x),
      dir = Math.sign(q.x - p.x),
      r = Math.random();
    // Repeated heavies are readable. Better opponents guard late and punish recovery.
    if (
      q.attack?.kind === 2 &&
      q.attack.frame === 6 &&
      d < 265 &&
      !p.stun &&
      !p.attack &&
      r <
        Math.min(
          0.95,
          0.02 + 0.08 * difficulty + q.repeat * (0.025 + 0.09 * difficulty),
        )
    ) {
      p.plan = { block: true };
      p.ai = 7;
    }
    if (p.guard && d < 230 && (q.stun || q.attack?.hit)) {
      p.ai = 1;
      p.plan = {};
    }
    if (--p.ai <= 0) {
      p.ai = Math.round(22 - difficulty * 5 + rand(8));
      let danger =
        (q.attack && d < 280) ||
        this.shots.some((s) => s.owner === q && Math.abs(s.x - p.x) < 190);
      let item =
        this.drop && this.drop.z < 210 && Math.abs(p.x - this.drop.x) < 410;
      let plan = { move: dir };
      if (d < 230 && (q.stun || q.attack?.hit)) plan = { hit: d < 168 ? 1 : 2 };
      else if (d > 450 && p.hype < 65 && p.cd && r < 0.13) plan = { hit: 5 };
      else if (danger && r < 0.22 + difficulty * 0.19) plan = { block: true };
      else if (!p.cd && d > 155 && r < 0.42 + difficulty * 0.11)
        plan = { hit: 3 };
      else if (item && d > 230) plan = { move: Math.sign(this.drop.x - p.x) };
      else if (d < 195) {
        plan = {
          move: d > 145 ? dir : 0,
          hit: d < 145 && q.guard && r < 0.65 ? 4 : r < 0.5 ? 1 : 2,
        };
        if (r > 0.8 + difficulty * 0.055) plan = { move: -dir };
      } else if (r > 0.83) plan.jump = true;
      else if (r < 0.24) plan.tap = dir;
      p.plan = plan;
    }
    let input = { ...p.plan };
    p.plan.hit = 0;
    p.plan.jump = false;
    p.plan.tap = 0;
    if (
      p.attack?.kind === 1 &&
      p.attack.hit &&
      p.attack.frame === 8 &&
      r < 0.4 + 0.22 * difficulty
    )
      input.hit = 2;
    return input;
  }
  effect(x, y, text, color = "#ffe335", life = 50) {
    this.fx.push({ x, y, text, color, life, total: life, dx: 0, dy: -1.2 });
  }
  burst(x, y, color, n) {
    for (let i = 0; i < n; i++)
      this.fx.push({
        x,
        y,
        dx: rand(30) - 15,
        dy: rand(23) - 15,
        color: i % 2 ? color : "#fff",
        life: 8 + rand(12),
        total: 20,
      });
  }
  particles() {
    this.shake *= 0.82;
    this.fx = this.fx.filter((e) => {
      e.x += e.dx;
      e.y += e.dy;
      if (!e.text) e.dy += 0.75;
      return --e.life > 0;
    });
  }
  strike(a, b, damage, push, lift, kind, superhit = false) {
    if (b.inv || b.hp <= 0) return false;
    let blocked = b.guard && kind !== 4,
      x = b.x - 40 * a.dir,
      y = 460 - b.z;
    if (blocked && b.guard <= 5) {
      if (kind !== 3 || Math.abs(a.x - b.x) < 245) {
        a.stun = 29;
        a.attack = null;
        a.vx = -a.dir * 10;
      }
      b.hype += 22;
      b.inv = 9;
      this.freeze = 6;
      this.effect(x, y - 85, "PARRY!", "#5bffff");
      this.sound("parry");
      this.burst(x, y, "#00bbff", 22);
      return true;
    }
    if (blocked) {
      b.vx = a.dir * push * 0.45;
      b.hp = Math.max(1, b.hp - (damage >= 10 ? 2 : 0));
      b.hype += 4;
      this.effect(x, y - 65, "BLOCK", "#83daff", 22);
      this.burst(x, y, "#65deff", 6);
      this.sound("block");
      return true;
    }
    let armor =
      b.attack?.kind === 3 &&
      (b.id === 0 || b.attack.superhit) &&
      b.attack.frame < 22 &&
      kind !== 4;
    if (b.rant) {
      b.rant = 0;
      damage *= 1.7;
      this.effect(b.x, 291 - b.z, "FACT CHECKED!", "#ff5577");
    }
    let dmg = Math.round(damage * (a.big ? 1.5 : 1) * (armor ? 0.55 : 1));
    b.hp = Math.max(0, b.hp - dmg);
    if (b.hp === 0 && b.save) {
      b.save = false;
      b.hp = 1;
      b.inv = 70;
      this.effect(b.x, 300, "GOLDEN PARACHUTE");
    }
    if (!armor || !b.hp) {
      b.stun = kind === 1 ? 16 : kind === 2 ? 24 : 20;
      b.attack = null;
      b.dash = 0;
      b.vx = Math.sign(b.x - a.x || a.dir) * push;
      b.vz = lift;
      if (!b.hp) {
        b.vz = 17;
        b.vx = a.dir * 19;
      }
    }
    if (kind === 2 && a.has(3)) a.hp = Math.min(a.max, a.hp + 3);
    if (kind === 3 && a.id === 3) b.hype = Math.max(0, b.hype - 38);
    b.flash = 6;
    b.hype += dmg * 0.9;
    if (!superhit) a.hype += kind === 1 ? 10 : 15;
    a.combo = a.chain ? a.combo + 1 : 1;
    a.chain = 42;
    b.chain = 0;
    if (!a.side) {
      this.score += dmg * 10 * a.combo;
      this.best = Math.max(this.best, a.combo);
    }
    this.freeze = superhit ? 9 : kind === 1 ? 3 : 6;
    this.shake = kind === 1 ? 5 : 13;
    this.effect(
      x,
      350 - b.z,
      armor ? "ARMOUR" : kind === 4 ? "YEET!" : "-" + dmg,
      superhit ? "#ff64af" : "#fff",
    );
    this.sound(kind === 1 ? "jab" : "hit");
    this.burst(x, y, a.def.color, kind === 1 ? 10 : 25);
    return true;
  }
  input(p, q, u) {
    for (let key of [
      "inv",
      "flash",
      "cd",
      "slow",
      "big",
      "dash",
      "stun",
      "chain",
      "buffer",
      "lastTap",
    ])
      if (p[key] > 0) p[key]--;
    p.trail = Math.max(p.hp, p.trail - 0.6);
    p.hype = Math.min(100, p.hype);
    if (u.hit) {
      p.buffer = 8;
      p.want = u.hit;
    }
    p.walk = 0;
    if (p.stun) {
      p.guard = 0;
      return;
    }
    if (p.rant) {
      if (!--p.rant) {
        p.hype = Math.min(100, p.hype + 40);
        this.effect(p.x, 285 - p.z, "+40 HYPE");
        this.sound("parry");
      }
      return;
    }
    if (p.want === 5 && p.buffer && !p.attack && !p.z) {
      p.rant = 53;
      p.guard = p.buffer = p.dash = 0;
      this.sound("move");
      return;
    }
    if (
      p.buffer &&
      p.want === 4 &&
      p.attack?.kind < 3 &&
      p.attack.frame <= 4 &&
      !p.attack.hit
    )
      p.attack = null;
    if (!p.attack) p.dir = Math.sign(q.x - p.x) || p.dir;
    const cancel =
      p.attack?.hit &&
      p.attack.frame >= 7 &&
      p.attack.kind < p.want &&
      p.want <= 3;
    if (
      p.buffer &&
      (!p.attack || cancel) &&
      !(p.want === 3 && p.cd && p.hype < 100)
    ) {
      let kind = p.want,
        superhit = kind === 3 && p.hype >= 100;
      p.repeat = p.lastKind === kind ? Math.min(5, p.repeat + 1) : 0;
      p.lastKind = kind;
      if (kind === 3) {
        p.cd = p.has(2) ? 105 : 162;
        if (superhit) {
          p.hype = 0;
          this.cutin = p;
          this.freeze = 28;
          this.shake = 10;
          p.inv = 18;
        }
        this.banner = {
          text: (superhit ? "SUPER! " : "") + p.def.move.toUpperCase(),
          life: 55,
          color: p.def.color,
        };
        this.sound("power");
      }
      this.sound("swing");
      p.attack = { kind, superhit, frame: 0, hit: false, air: p.z > 0 };
      p.buffer = p.dash = 0;
    }
    p.guard = !p.attack && !p.z && u.block ? p.guard + 1 : 0;
    if (!p.guard && !p.attack) {
      if (u.jump && !p.z) {
        p.vz = 19;
        this.sound("jump");
      }
      if (u.tap && p.lastTap && p.tapped === u.tap && !p.z) {
        p.dash = 10;
        p.inv = 5;
        p.lastTap = 0;
      } else if (u.tap) {
        p.lastTap = 14;
        p.tapped = u.tap;
      }
      p.walk =
        (p.dash ? p.tapped * 2.6 : u.move || 0) *
        p.def.speed *
        (p.has(4) ? 1.2 : 1) *
        (p.slow ? 0.5 : 1);
    } else p.dash = 0;
    p.step += p.walk * 0.038;
  }
  physics(p) {
    p.x = clamp(p.x + p.walk + p.vx, 68, 1212);
    p.vx *= 0.86;
    p.z = Math.max(0, p.z + p.vz);
    p.vz = p.z ? p.vz - 0.95 : 0;
    if ((p.x === 68 || p.x === 1212) && p.stun && Math.abs(p.vx) > 11) {
      p.vx *= -0.78;
      p.vz = 12;
      this.effect(p.x, 340 - p.z, "BONK!");
      this.sound("block");
    }
  }
  special(p, q, a) {
    const d = p.dir,
      s = a.superhit;
    const shoot = (x, z, dx, dz, damage, delay = 0, bounces = 0) => {
      this.shots.push({
        owner: p,
        x,
        z,
        dx,
        dz,
        damage,
        delay,
        bounces,
        superhit: s,
        life: 135,
      });
    };
    switch (p.id) {
      case 0:
      case 6:
        break;
      case 1:
        shoot(q.x, -45, 0, 23, 21, 12);
        break;
      case 2:
        shoot(q.x - 180 * d, 590, 9 * d, -22, 23);
        break;
      case 3:
        shoot(p.x + 60 * d, p.z + 124, 13 * d, 0, 19);
        break;
      case 4:
        shoot(p.x + 65 * d, p.z + 96, 14 * d, 0, 17, 0, 2);
        break;
      case 5:
        for (let j = -1; j <= 1; j++)
          shoot(q.x + j * 130, 570, 0, -22, 13, (j + 1) * 4);
        break;
      case 7:
        for (let j = 0; j < 3; j++)
          shoot(p.x + 65 * d, 112 + p.z, 15 * d, 0, 7, j * 9);
        break;
      case 8:
        p.x = clamp(q.x + d * 115, 68, 1212);
        p.dir = Math.sign(q.x - p.x) || -d;
        this.burst(p.x, 460, "#9aff62", 28);
        break;
      case 9:
        shoot(p.x + 70 * d, 164 + p.z, 11 * d, 5, 20, 0, 2);
        break;
    }
  }
  attack(p, q) {
    let a = p.attack;
    if (!a) return;
    let { kind: k, superhit: s } = a,
      t = ++a.frame;
    let start = [0, 4, 10, 12, 7][k],
      end = [0, 17, 31, 40, 34][k],
      rush = [0, 6, 8].includes(p.id);
    if (k === 3 && t === start) this.special(p, q, a);
    if (k === 3 && rush && p.id !== 8 && t >= start && t < 28 && !a.hit)
      p.x = clamp(p.x + 28 * p.dir, 68, 1212);
    if (k === 2 && t < 8) p.x = clamp(p.x + 3 * p.dir, 68, 1212);
    if (
      !a.hit &&
      t >= start &&
      t <= start + (k === 3 ? 16 : 5) &&
      (k !== 3 || rush)
    ) {
      let dx = (q.x - p.x) * p.dir,
        reach = [0, 180, 231, 184, 145][k];
      if (
        dx > -10 &&
        dx < reach &&
        Math.abs(q.z - p.z) < (k === 4 ? 60 : k === 2 ? 196 : 139)
      ) {
        let dmg = [
          0,
          p.has(7) ? 10 : 7,
          14,
          s ? 41 : p.id === 6 ? 24 : 21,
          p.has(6) ? 28 : 18,
        ][k];
        a.hit = this.strike(
          p,
          q,
          dmg,
          [0, 5, 14, 23, p.has(6) ? 38 : 27][k],
          [0, 2, 12, p.id === 6 ? 19 : 9, 16][k],
          k,
          s,
        );
      }
    }
    if (t >= end) p.attack = null;
  }

  projectile(s) {
    if (s.delay > 0) {
      s.delay--;
      return true;
    }
    let p = s.owner,
      q = this.p[1 - p.side];
    s.x += s.dx;
    s.z += s.dz;
    if (p.id === 9) {
      s.dz -= 0.86;
      if (s.z < 30 && s.bounces > 0) {
        s.dz = 16;
        s.bounces--;
        this.sound("block");
      }
    }
    if ((s.x < 30 || s.x > 1250) && p.id === 4 && s.bounces > 0) {
      s.dx *= -1;
      s.bounces--;
      this.sound("block");
    }
    if (
      Math.abs(s.x - q.x) < (s.superhit ? 110 : 82) &&
      s.z > q.z - 16 &&
      s.z < q.z + 235
    ) {
      if (
        this.strike(
          p,
          q,
          Math.round(s.damage * (s.superhit ? 1.85 : 1)),
          p.id === 7 ? 4 : 14,
          p.id === 7 ? 2 : 8,
          3,
          s.superhit,
        )
      )
        return false;
    }
    return --s.life > 0 && s.z > -70 && s.z < 690 && s.x > -55 && s.x < 1335;
  }
  tick(inputs) {
    this.particles();
    if (this.freeze > 0) {
      if (!--this.freeze) this.cutin = null;
      return;
    }
    this.t++;
    if (this.banner && !--this.banner.life) this.banner = null;
    let [a, b] = this.p;
    this.p.forEach((p, i) => {
      this.input(p, this.p[1 - i], inputs[i]);
      this.physics(p);
    });
    let dist = Math.abs(a.x - b.x);
    if (dist < 119 && Math.abs(a.z - b.z) < 155) {
      const dir = a.x <= b.x ? 1 : -1;
      let mid = clamp((a.x + b.x) / 2, 128, 1152);
      a.x = mid - dir * 59.5;
      b.x = mid + dir * 59.5;
    }
    // Alternate priority for simultaneous attacks.
    let j = this.t % 2;
    this.attack(this.p[j], this.p[1 - j]);
    this.attack(this.p[1 - j], this.p[j]);
    this.shots = this.shots.filter((s) => this.projectile(s));
    if (this.chaos && this.t % 540 === 360) {
      this.drop = { x: 300 + rand(680), z: 635, type: rand(4), life: 459 };
      this.sound("drop");
    }
    let d = this.drop;
    if (d) {
      d.z = Math.max(48, d.z - 5);
      if (--d.life <= 0) this.drop = null;
      for (let p of this.p) {
        if (
          p.hp &&
          Math.abs(p.x - d.x) < 73 &&
          d.z > p.z - 10 &&
          d.z < p.z + 215
        ) {
          if (!d.type) p.hp = Math.min(p.max, p.hp + 20);
          if (d.type === 1) p.hype = Math.min(100, p.hype + 50);
          if (d.type === 2) p.big = 300;
          if (d.type === 3) this.p[1 - p.side].slow = 240;
          this.effect(p.x, 302 - p.z, drops[d.type][1]);
          this.burst(d.x, 595 - d.z, "#ffdb35", 24);
          this.sound("parry");
          this.drop = null;
          break;
        }
      }
    }
    if (!a.hp || !b.hp || this.t >= 3600)
      this.winner = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
  }
}
