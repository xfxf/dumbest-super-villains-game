const levels = ["Intern", "Henchman", "Psychopath"];
let screen = "home",
  mode = "cpu",
  level = 1,
  chaos = true,
  selected = [0, 5],
  turn = 0,
  folder = 0,
  back = "home",
  stage = 0,
  score = 0,
  wins = [0, 0],
  round = 1,
  team = [],
  mods = [],
  choices = [],
  arenaId = 0,
  battle,
  phase = 0,
  high = 0,
  resume = "",
  lastFight = false,
  focus = 0,
  streak = [0, 0],
  continues = 0;
try {
  high = Number(localStorage.villainBest) || 0;
} catch {}
let targets = [],
  mouse = { x: -1, y: -1 },
  held = new Set(),
  pressed = new Set();
let ac,
  muted = false,
  nextBeat = 0,
  beat = 0;
function tone(
  freq,
  duration = 0.1,
  wave = "square",
  vol = 0.06,
  to = freq,
  delay = 0,
) {
  if (!ac || muted) return;
  let osc = ac.createOscillator(),
    amp = ac.createGain(),
    t = ac.currentTime + delay;
  osc.type = wave;
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + duration);
  amp.gain.setValueAtTime(vol, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.start(t);
  osc.stop(t + duration);
}
function sound(e) {
  if (e === "hit" || e === "jab" || e === "block") {
    tone(e === "hit" ? 185 : 320, 0.21, "triangle", 0.5, 34);
    for (let j = 0; j < 6; j++)
      tone(220 + rand(1200), e === "hit" ? 0.17 : 0.08, "sawtooth", 0.025, 60);
  } else if (e === "power" || e === "parry" || e === "drop") {
    for (let j = 0; j < 5; j++)
      tone(
        (e === "power" ? 170 : 425) * 1.26 ** j,
        0.22,
        "square",
        0.053,
        260 + j * 120,
        j * 0.035,
      );
  } else if (e === "swing") tone(480, 0.09, "sawtooth", 0.032, 65);
  else if (e === "jump") tone(160, 0.22, "triangle", 0.17, 655);
  else if (e === "ko") {
    tone(180, 0.91, "sawtooth", 0.22, 24);
    tone(90, 1.1, "square", 0.1, 40);
  } else if (e === "move") tone(490, 0.07, "square", 0.045, 630);
  else {
    tone(515);
    tone(790, 0.2, "square", 0.07, 820, 0.08);
  }
}
function music() {
  if (!ac || muted || screen === "pause" || screen === "help") return;
  if (nextBeat < ac.currentTime) nextBeat = ac.currentTime;
  while (nextBeat < ac.currentTime + 0.08) {
    let d = nextBeat - ac.currentTime,
      fight = screen === "fight",
      i = beat % 16;
    let root = [55, 55, 41.2, 49, 55, 65.4, 49, 41.2][
      Math.floor(beat / 16) % 8
    ];
    if ([0, 3, 6, 8, 10, 13].includes(i))
      tone(
        root * (i === 3 || i === 13 ? 2 : 1),
        0.2,
        "sawtooth",
        0.057,
        root,
        d,
      );
    if (i % 4 === 0) tone(168, 0.19, "sine", 0.27, 37, d);
    if (i % 8 === 4) tone(205, 0.13, "square", 0.044, 75, d);
    if (i % 2) tone(5500, 0.042, "square", 0.008, 2300, d);
    if ([2, 5, 7, 10, 14].includes(i)) {
      let note = root * [4, 6, 8, 12, 4, 6, 8, 9, 12, 8, 6, 8, 4, 6, 9, 8][i];
      tone(
        note,
        0.25,
        fight ? "square" : "triangle",
        fight ? 0.023 : 0.06,
        note,
        d,
      );
    }
    beat++;
    nextBeat += fight ? 0.109 : 0.134;
  }
}
function unlock() {
  if (!ac && window.AudioContext) ac = new AudioContext();
  if (ac?.state === "suspended") ac.resume();
}
function change(next) {
  screen = next;
  phase = 0;
  focus = 0;
  pressed.clear();
  targets = [];
  mouse.x = -1;
}
function remember() {
  high = Math.max(high, score);
  try {
    localStorage.villainBest = high;
  } catch {}
}
function start(which) {
  mode = which;
  turn = 0;
  stage = score = continues = 0;
  mods = [];
  streak = [0, 0];
  change("select");
}
function select(id) {
  selected[turn] = id;
  if (mode === "versus" && !turn) {
    turn = 1;
    return;
  }
  if (mode === "cpu") {
    team = Array.from({ length: 5 }, (_, i) => i + (id < 5 ? 5 : 0));
    for (let j = 4; j > 0; j--) {
      let k = rand(j + 1);
      [team[j], team[k]] = [team[k], team[j]];
    }
  }
  match();
}
function match() {
  if (mode === "cpu") selected[1] = team[stage];
  arenaId = mode === "cpu" ? stage % 2 : rand(2);
  wins = [0, 0];
  round = 1;
  nextRound();
}
// Preserve the last four seconds as display snapshots. Playback never calls
// the simulation, consumes inputs, or changes scores and perk rolls.
let tape = [],
  replayReturn = "";
function capture() {
  const b = battle;
  tape.push({
    p: b.p.map((p) => ({ ...p, attack: p.attack && { ...p.attack } })),
    fx: b.fx.map((e) => ({ ...e })),
    shots: b.shots.map((s) => ({ ...s })),
    drop: b.drop && { ...b.drop },
    shake: b.shake,
    t: b.t,
    cutin: b.cutin,
    freeze: b.freeze,
    banner: b.banner,
    score: b.score,
  });
  if (tape.length > 240) tape.shift();
}
function replay() {
  if (!tape.length) return;
  replayReturn = screen;
  change("replay");
}
function nextRound() {
  tape = [];
  battle = new Battle(
    selected,
    mods,
    mode === "cpu" && stage === 4,
    chaos,
    sound,
  );
  change("intro");
  sound("power");
}
function finish() {
  let who = battle.winner;
  if (who >= 0) wins[who]++;
  battle.p.forEach((p) => {
    p.attack = null;
    p.flash = p.guard = p.rant = p.walk = p.dash = 0;
  });
  battle.drop = null;
  battle.shots = [];
  if (mode === "cpu") {
    score += battle.score + (who === 0 ? 1000 + battle.p[0].hp * 20 : 0);
    remember();
  }
  lastFight = wins.includes(2);
  if (lastFight) streak[who]++;
  sound("ko");
  change("ko");
}
function results() {
  if (!lastFight) {
    round++;
    nextRound();
    return;
  }
  if (mode === "versus" || battle.winner || stage === 4) {
    change("result");
    return;
  }
  choices = [];
  while (choices.length < 3) {
    let i = rand(perks.length);
    if (!choices.includes(i) && !mods.includes(i)) choices.push(i);
  }
  change("loot");
}
function again() {
  if (mode === "cpu" && battle.winner === 0) start("cpu");
  else {
    if (mode === "cpu") {
      score = 0;
      continues++;
    }
    match();
  }
}
function upgrade(i) {
  mods.push(choices[i]);
  stage++;
  match();
}
function suspend() {
  if (["fight", "intro"].includes(screen)) {
    resume = screen;
    screen = "pause";
    targets = [];
    held.clear();
    pressed.clear();
  } else if (screen === "pause") {
    screen = resume;
    targets = [];
  }
}
function help() {
  if (screen === "help") {
    screen = back;
    targets = [];
    return;
  }
  if (["fight", "intro"].includes(screen)) suspend();
  if (["home", "pause", "select"].includes(screen)) {
    back = screen;
    screen = "help";
    targets = [];
  }
}
function dossier(id) {
  back = screen;
  folder = id;
  change("dossier");
}
function interact(key) {
  if (key === "KeyM") {
    muted = !muted;
    return;
  }
  if (key === "KeyF") {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
    return;
  }
  if (key === "KeyH") {
    help();
    return;
  }
  let ok = ["Enter", "Space", "NumpadEnter"].includes(key),
    esc = key === "Escape",
    dx = ["KeyA", "ArrowLeft"].includes(key)
      ? -1
      : ["KeyD", "ArrowRight"].includes(key)
        ? 1
        : 0,
    dy = ["KeyW", "ArrowUp"].includes(key)
      ? -1
      : ["KeyS", "ArrowDown"].includes(key)
        ? 1
        : 0;
  if (screen === "home") {
    if (key.startsWith("Arrow")) {
      focus = 1 - focus;
      sound("move");
    }
    if (ok || key === "Digit1" || key === "Digit2" || key === "KeyV")
      start(
        key === "Digit2" || key === "KeyV" || (ok && focus) ? "versus" : "cpu",
      );
    if (key === "KeyD" || key === "KeyR") dossier(0);
  } else if (screen === "select") {
    let n = selected[turn];
    if (dx || dy) {
      selected[turn] = (n + dx + dy * 5 + 10) % 10;
      sound("move");
    }
    if (esc) {
      if (turn) turn = 0;
      else change("home");
    }
    if (key === "KeyC") chaos = !chaos;
    if (key === "KeyT") level = (level + 1) % 3;
    if (key === "KeyR") dossier(n);
    if (ok || key === "KeyJ" || key === "Numpad1") select(n);
  } else if (screen === "dossier") {
    if (esc || ok || key === "KeyR") change(back);
    else {
      folder = (folder + dx + dy * 5 + 10) % 10;
      sound("move");
    }
  } else if (screen === "help") {
    if (esc || ok) help();
  } else if (["intro", "fight", "pause"].includes(screen)) {
    if (esc || key === "KeyP" || (ok && screen === "pause")) suspend();
    else if (screen === "pause" && key === "KeyQ") change("home");
    else if (screen === "intro" && ok) phase = 80;
  } else if (screen === "replay") {
    if (ok || esc || key === "KeyI") change(replayReturn);
  } else if ((screen === "loot" || screen === "result") && key === "KeyI") {
    replay();
  } else if (screen === "loot") {
    if (dx || dy) focus = (focus + dx + dy + 3) % 3;
    if (ok) upgrade(focus);
    if (/^Digit[123]$/.test(key)) upgrade(+key.at(-1) - 1);
  } else if (screen === "result") {
    if (ok) again();
    if (esc) change("home");
    if (key === "KeyR") start(mode);
  } else if (screen === "ko" && ok && phase > 35) results();
  if (ok) sound("go");
}
function pointer(e) {
  let r = canvas.getBoundingClientRect();
  mouse = {
    x: ((e.clientX - r.left) * 1280) / r.width,
    y: ((e.clientY - r.top) * 720) / r.height,
  };
}
canvas.onpointermove = pointer;
canvas.onpointerleave = () => (mouse.x = -1);
canvas.onpointerdown = (e) => {
  unlock();
  pointer(e);
  let item = targets.find((t) => inside(t));
  if (item) {
    item.run();
    sound("go");
  }
};
const sourceLink = document.getElementById("source");
window.onkeydown = (e) => {
  if (e.target === sourceLink && e.key === "Enter") return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  let key = aliases[e.code] || e.code;
  if (["Space", "Slash", "Enter"].includes(e.code) || key.startsWith("Arrow"))
    e.preventDefault();
  if (e.repeat) return;
  unlock();
  held.add(key);
  pressed.add(key);
  interact(key);
};
window.onkeyup = (e) => held.delete(aliases[e.code] || e.code);
window.onblur = () => {
  held.clear();
  pressed.clear();
  if (screen === "fight" || screen === "intro") suspend();
};
function controls(i) {
  let [l, r, j, b, a, k, s] = bindings[i],
    tap = (v) => pressed.has(v),
    down = (v) => held.has(v);
  return {
    move: +down(r) - down(l),
    tap: +tap(r) - tap(l),
    jump: tap(j),
    block: down(b),
    hit:
      tap(i ? "Numpad0" : "KeyU") || (i && tap("ShiftRight"))
        ? 5
        : tap(s)
          ? 3
          : (tap(a) && down(k)) || (tap(k) && down(a))
            ? 4
            : tap(a)
              ? 1
              : tap(k)
                ? 2
                : 0,
  };
}
function tick() {
  clock++;
  if (!["pause", "help"].includes(screen)) phase++;
  if (screen === "intro" && phase >= 92) {
    change("fight");
    sound("hit");
  } else if (screen === "fight") {
    if (!battle.freeze) {
      let cpu =
        mode === "cpu" ? battle.cpu(1, level + 0.15 * stage) : controls(1);
      battle.tick([controls(0), cpu]);
      pressed.clear();
      if (battle.winner !== undefined) {
        capture();
        finish();
      }
    } else battle.tick([]);
    if (screen === "fight") capture();
  } else if (screen === "replay") {
    if (phase >= tape.length * 2 + 55) change(replayReturn);
  } else if (screen === "ko") {
    battle.particles();
    if (phase % 2 === 0) battle.p.forEach((p) => battle.physics(p));
    if (phase > 127) results();
  }
}
function inside({ x, y, w, h }) {
  return mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;
}
function hot(x, y, w, h, run) {
  let t = { x: x - w / 2, y: y - h / 2, w, h, run };
  targets.push(t);
  return inside(t);
}
function button(label, x, y, w, fn, active = false, col = gold, h = 58) {
  let hover = hot(x, y, w, h, fn),
    on = active || hover;
  c.save();
  c.translate(x, y - (hover ? 3 : 0));
  c.transform(1, 0, -0.15, 1, 0, 0);
  rect(-w / 2 - 5, -h / 2 - 5, w + 10, h + 15, ink);
  rect(-w / 2, -h / 2 + 6, w, h, col === gold ? "#c44816" : "#433176");
  rect(
    -w / 2,
    -h / 2,
    w,
    h,
    on
      ? gradient(
          -h / 2,
          h,
          col === gold ? "#fff282" : "#cbffff",
          col,
          col === gold ? "#ff9915" : col,
        )
      : "#181544",
  );
  rect(-w / 2, -h / 2, w, 3, on ? white : col);
  if (!on) {
    rect(-w / 2, h / 2 - 3, w, 3, col);
    rect(-w / 2, -h / 2, 3, h, col);
    rect(w / 2 - 3, -h / 2, 3, h, col);
  }
  c.restore();
  txt(
    label,
    x,
    y - (hover ? 3 : 0),
    h * 0.71,
    on ? ink : white,
    "Block",
    w - 24,
  );
}
function link(label, key, x, y, w, run) {
  const col = hot(x, y, w, 40, run) ? gold : white;
  rect(x - w / 2 + 5, y - 15, 31, 29, col);
  rect(x - w / 2 + 7, y - 13, 27, 24, ink);
  txt(key, x - w / 2 + 20, y, 18, col);
  txt(label, x - w / 2 + 46, y, 20, col, "Tech", w - 48, "left", 4);
}
function icons() {
  for (let i = 0; i < 2; i++) {
    let x = 1170 + i * 64,
      y = 42,
      col = hot(x, y, 53, 48, () => interact(i ? "KeyF" : "KeyM"))
        ? gold
        : white;
    rect(x - 24, y - 22, 48, 44, "#060326ce");
    if (!i) {
      poly(
        [
          x - 14,
          y - 5,
          x - 8,
          y - 5,
          x,
          y - 12,
          x,
          y + 12,
          x - 8,
          y + 5,
          x - 14,
          y + 5,
        ],
        col,
      );
      if (muted) txt("x", x + 9, y, 19, pink);
      else
        for (let j = 1; j <= 2; j++) rect(x + j * 5, y - j * 4, 3, j * 8, col);
    } else
      for (let a of [-1, 1])
        for (let b of [-1, 1]) {
          rect(x + 12 * a, y + 11 * b, -8 * a, -3 * b, col);
          rect(x + 12 * a, y + 11 * b, -3 * a, -8 * b, col);
        }
  }
}
function home() {
  c.drawImage(art.title, 0, 0, 1280, 720);
  embers();
  rect(0, 0, 1280, 79, gradient(0, 79, "#080324bc", "transparent"));
  pixel("1UP", 27, 34, 16, cyan, 120, "left");
  pixel("000000", 94, 34, 16, white, 140, "left");
  pixel("HI-SCORE", 566, 34, 16, gold);
  pixel(String(high).padStart(6, "0"), 715, 34, 16);
  icons();
  rect(320, 555, 640, 165, gradient(555, 165, "#09052100", "#090521aa"));
  button("1P   ARCADE", 495, 603, 258, () => start("cpu"), !focus, gold, 67);
  button(
    "2P   VERSUS",
    784,
    603,
    258,
    () => start("versus"),
    !!focus,
    cyan,
    67,
  );
  link("HOW TO PLAY", "H", 531, 683, 190, help);
  link("DOSSIERS", "D", 776, 683, 167, () => dossier(0));
}
function backdrop() {
  arena(1);
  rect(0, 0, 1280, 720, "#0c052ad9");
  for (let i = 0; i < 13; i++)
    poly(
      [
        0,
        240 + i * 18,
        1280,
        130 + i * 18,
        1280,
        136 + i * 18,
        0,
        247 + i * 18,
      ],
      "#a066ff11",
    );
  embers();
}
function strip(y, current, fn, size = 78) {
  for (let i = 0; i < 10; i++)
    tile(i, 640 + (i - 4.5) * (size + 12), y, size, current, fn);
}
function tile(i, x, y, w, current, fn) {
  let over = hot(x, y, w, w, () => fn(i)),
    sel = current === i,
    color = i < 5 ? cyan : pink;
  rect(x - w / 2 - 4, y - w / 2 - 4, w + 8, w + 8, ink);
  rect(x - w / 2, y - w / 2, w, w, over ? white : sel ? gold : color);
  rect(
    x - w / 2 + 3,
    y - w / 2 + 3,
    w - 6,
    w - 6,
    gradient(
      y - w / 2,
      w,
      sel ? "#d86214" : "#1d154c",
      sel ? gold : i < 5 ? "#297db7" : "#ab2856",
    ),
  );
  head(i, x, y, w - 8);
  if (screen === "select" && turn && i === selected[0])
    pixel("1P", x, y + w * 0.36, 13, cyan);
}
function rosterScreen() {
  backdrop();
  let id = selected[turn];
  pixel(
    mode === "cpu"
      ? "ARCADE    /    FIVE-BOUT LADDER"
      : "LOCAL VERSUS    /    FIRST TO TWO",
    640,
    35,
    16,
    cyan,
  );
  title("PICK YOUR VILLAIN", 640, 99, 80);
  pixel("PLAYER " + (turn + 1) + " SELECT", 640, 166, 17, turn ? pink : gold);
  for (let side = 0; side < 2; side++) {
    let ix = selected[side],
      v = roster[ix],
      x = side ? 1090 : 190,
      unknown = mode === "cpu" && side,
      co = side ? pink : cyan;
    if (unknown) ix = id < 5 ? 5 : 0;
    txt(
      unknown ? "CPU LADDER" : side ? "PLAYER 2" : "PLAYER 1",
      x,
      180,
      27,
      co,
    );
    body(fighter(ix, side), x, 455, 0.88);
    txt(
      unknown ? "FIVE RIVALS" : v.name.toUpperCase(),
      x,
      497,
      40,
      white,
      "Block",
      335,
      "center",
      6,
    );
    txt(
      unknown
        ? id < 5
          ? "USA'S DUMBEST"
          : "THE OLD GUARD"
        : v.move.toUpperCase(),
      x,
      534,
      19,
      co,
      "Tech",
      330,
    );
    txt(
      unknown ? "Beat them all to win" : v.hint,
      x,
      560,
      17,
      white,
      "Tech",
      330,
    );
  }
  for (let i = 0; i < 10; i++) {
    if (i % 5 === 0)
      pixel(
        i ? "USA'S DUMBEST" : "THE OLD GUARD",
        640,
        i ? 371 : 208,
        14,
        i ? pink : cyan,
      );
    tile(i, 640 + ((i % 5) - 2) * 106, i < 5 ? 280 : 444, 94, id, select);
  }
  if (mode === "cpu")
    button(
      "T   /   " + levels[level].toUpperCase(),
      512,
      544,
      238,
      () => (level = (level + 1) % 3),
      false,
      cyan,
      44,
    );
  button(
    "C   /   CHAOS " + (chaos ? "ON" : "OFF"),
    mode === "cpu" ? 767 : 640,
    544,
    230,
    () => (chaos = !chaos),
    false,
    pink,
    44,
  );
  button(
    turn || mode === "cpu" ? "ENTER    FIGHT!" : "ENTER    LOCK IN",
    640,
    630,
    327,
    () => select(id),
    true,
  );
  link("DOSSIER", "R", 211, 628, 168, () => dossier(id));
  link("CONTROLS", "H", 1076, 628, 175, help);
  pixel("ARROWS TO CHOOSE    /    ESC TO GO BACK", 640, 699, 12, dim);
}
function wrap(str, x, y, w, size = 21, h = 28, col = white) {
  c.font = size + "px Tech";
  let line = "";
  for (let word of str.split(" ")) {
    if (c.measureText(line + word).width > w) {
      txt(line, x, y, size, col, "Tech", w, "left");
      line = "";
      y += h;
    }
    line += word + " ";
  }
  txt(line, x, y, size, col, "Tech", w, "left");
}
function dossiers() {
  backdrop();
  let v = roster[folder],
    color = folder < 5 ? cyan : pink;
  pixel(
    "VILLAIN DOSSIERS   /   " +
      (folder < 5 ? "THE OLD GUARD" : "USA'S DUMBEST"),
    640,
    37,
    16,
    color,
  );
  strip(109, folder, (id) => (folder = id));
  title(v.name.toUpperCase(), 640, 211, 71, gold);
  head(folder, 226, 390, 240);
  txt(v.move.toUpperCase(), 226, 540, 36, color, "Block", 343);
  txt(v.hint, 226, 573, 19);
  wrap(v.bio, 416, 280, 790, 22, 28);
  v.fields.forEach((str, i) => {
    let y = 385 + i * 41;
    txt(
      [
        "SUPERPOWER",
        "WEAPON",
        "VEHICLE",
        "SECRET BASE",
        "WEAKNESS",
        "KNOWN FOR",
      ][i],
      416,
      y,
      19,
      color,
      "Tech",
      135,
      "left",
    );
    wrap(str, 576, y, 632, 19, 23);
  });
  button("BACK", 640, 672, 170, () => change(back), true, gold, 43);
  button(
    "<   PREV",
    407,
    672,
    166,
    () => interact("ArrowLeft"),
    false,
    cyan,
    43,
  );
  button(
    "NEXT   >",
    873,
    672,
    166,
    () => interact("ArrowRight"),
    false,
    cyan,
    43,
  );
}
function manual() {
  backdrop();
  title("HOW TO PLAY", 640, 67, 78);
  pixel(
    "FIRST TO TWO ROUNDS   /   60 SECONDS   /   MOST HP WINS ON TIME",
    640,
    127,
    13,
    cyan,
  );
  const rows = [
    [
      "A  /  D",
      "MOVE",
      "LEFT  /  RIGHT",
      "Double-tap a direction to dash through danger.",
    ],
    ["W", "JUMP", "UP", "Sail over shots. Kick on the way down."],
    [
      "S",
      "GUARD",
      "DOWN",
      "Tap just before impact to parry. Throws beat guard.",
    ],
    ["J", "JAB", "1  or  ,", "Fast opener. On hit, cancel into kick."],
    ["K", "KICK", "2  or  .", "Launch your rival. Chain into special on hit."],
    [
      "L",
      "SPECIAL",
      "3  or  /",
      "Full hype? Next special becomes a super, even on cooldown.",
    ],
    [
      "J + K",
      "THROW",
      "1 + 2  or  , + .",
      "Press together up close. Enjoy the wall bounce.",
    ],
    [
      "U",
      "RANT",
      "0  or  R-SHIFT",
      "Finish for 40 hype. Get hit during it and take 70% extra.",
    ],
  ];
  ["P1", "ACTION", "P2   NUMPAD", "FIELD NOTES"].forEach((s, i) =>
    pixel(s, [127, 295, 480, 865][i], 184, 14, gold),
  );
  rows.forEach(([p1, action, p2, note], i) => {
    let y = 222 + i * 43;
    rect(45, y - 21, 1190, 43, i % 2 ? "#2c2054" : "#171133");
    txt(p1, 127, y, 21, cyan);
    txt(action, 295, y, 20);
    txt(p2, 480, y, 21, pink);
    txt(note, 609, y, 19, white, "Tech", 608, "left");
  });
  txt(
    "CHAOS DROPS    /    Gruel heals. Bailouts add hype. Big heads hit harder. Red tape slows the other idiot.",
    640,
    570,
    21,
    gold,
    "Tech",
    1170,
  );
  pixel("ESC  PAUSE     /     M  SOUND     /     F  FULLSCREEN", 640, 616, 14);
  button("BACK", 640, 670, 203, help, true, gold, 45);
}

function loot() {
  backdrop();
  pixel(
    "BOUT " + (stage + 1) + " WON    /    SCORE " + score,
    640,
    58,
    18,
    cyan,
  );
  title("PICK A PERK", 640, 145, 100);
  txt(
    "A little corruption goes a long way. Keep it for the rest of this run.",
    640,
    225,
    26,
  );
  choices.forEach((j, i) => {
    let x = 243 + i * 397,
      over = hot(x, 410, 368, 237, () => upgrade(i)),
      col = over || focus === i ? gold : cyan;
    rect(x - 184, 291, 368, 237, col);
    rect(x - 179, 296, 358, 227, "#19153b");
    pixel("0" + (i + 1), x, 340, 21, col);
    txt(perks[j][0].toUpperCase(), x, 393, 42, col, "Block", 327);
    wrap(perks[j][1], x - 148, 450, 296, 21);
  });
  pixel("PRESS 1, 2 OR 3 TO CHOOSE", 640, 590, 18);
  txt(
    "NEXT UP     /     " + roster[team[stage + 1]].name.toUpperCase(),
    640,
    656,
    36,
    pink,
    "Block",
  );
}
function result() {
  backdrop();
  let i = battle.winner,
    v = battle.p[i].def,
    won = mode === "cpu" && !i;
  pixel(
    mode === "cpu"
      ? "ARCADE   /   " + score + " PTS   /   " + continues + " CONTINUES"
      : "P1   " + streak[0] + "     SET WINS     " + streak[1] + "   P2",
    640,
    45,
    16,
    cyan,
    750,
  );
  title(
    mode === "cpu"
      ? won
        ? "LADDER CLEARED!"
        : "YOU GOT COOKED"
      : "PLAYER " + (i + 1) + " WINS!",
    640,
    131,
    91,
  );
  body(fighter(v.id, 0), 640, 445, 0.88, "win");
  txt(
    v.name.toUpperCase() + "   " + wins[i] + " - " + wins[1 - i],
    640,
    482,
    39,
    gold,
    "Block",
  );
  txt("“" + v.quote + "”", 640, 530, 28, white, "Tech", 1130);
  button(
    won ? "NEW RUN" : mode === "cpu" ? "CONTINUE" : "REMATCH",
    640,
    609,
    261,
    again,
    true,
  );
  button("HOME", 337, 609, 205, () => change("home"), false, cyan);
  button("RESELECT", 943, 609, 205, () => start(mode), false, cyan);
  pixel(
    mode === "cpu" && !won
      ? "ENTER TO RETRY   /   KEEP PERKS, RESET SCORE"
      : "ENTER TO PLAY AGAIN   /   R TO RESELECT",
    640,
    691,
    13,
  );
}
function playback() {
  const frame = tape[Math.min(tape.length - 1, Math.floor(phase / 2))];
  drawBattle(frame, round, wins, arenaId, false);
  rect(0, 648, 1280, 72, ink);
  rect(0, 648, 1280 * Math.min(1, phase / (tape.length * 2)), 5, gold);
  pixel("INSTANT REGRET   /   0.5x", 30, 686, 17, pink, 600, "left");
  pixel("ENTER TO RETURN", 1250, 686, 15, white, 430, "right");
  if (phase >= tape.length * 2) title("THAT'S GOTTA HURT", 640, 247, 82);
  hot(640, 360, 1280, 720, () => change(replayReturn));
}
function render() {
  if (sourceLink.hidden !== (screen !== "home"))
    sourceLink.hidden = screen !== "home";
  targets = [];
  if (screen === "home") home();
  else if (screen === "select") rosterScreen();
  else if (screen === "help") manual();
  else if (screen === "dossier") dossiers();
  else if (screen === "replay") playback();
  else if (screen === "loot" || screen === "result") {
    if (screen === "loot") loot();
    else result();
    link("KO REPLAY", "I", 1150, 48, 173, replay);
  } else {
    drawBattle(battle, round, wins, arenaId, screen === "ko" && phase > 45);
    if (screen === "intro") {
      title(
        phase < 57
          ? battle.p[1].boss
            ? "FINAL BOSS"
            : "ROUND " + round
          : "BRAWL!",
        640,
        288,
        107,
      );
      pixel(arenaId ? "CASTLE FORECLOSURE" : "CAPITOL OFFENCE", 640, 365, 17);
    } else if (
      screen === "fight" &&
      phase < 23 &&
      !battle.banner &&
      !battle.cutin
    )
      title("BRAWL!", 640, 275, 105 - phase * 2);
    else if (screen === "ko") {
      title(
        battle.winner < 0
          ? "DRAW!"
          : phase < 50
            ? battle.t >= 3600
              ? "TIME!"
              : "K.O.!"
            : battle.p[battle.winner].def.name.toUpperCase() + " WINS",
        640,
        268,
        89,
        gold,
        1070,
      );
    } else if (screen === "pause") {
      rect(0, 0, 1280, 720, "#090321d9");
      title("PAUSED", 640, 158, 104);
      button("RESUME", 640, 286, 316, suspend, true);
      button("CONTROLS", 640, 376, 316, help, false, cyan);
      button("QUIT TO TITLE", 640, 466, 316, () => change("home"), false, pink);
      pixel(
        "M   SOUND " + (muted ? "OFF" : "ON") + "    /    F   FULLSCREEN",
        640,
        568,
        15,
      );
      if (mods.length)
        txt(
          "PERKS   /   " + mods.map((m) => perks[m][0]).join("    +    "),
          640,
          630,
          23,
          gold,
        );
      icons();
    }
  }
  canvas.style.cursor = targets.some(inside) ? "pointer" : "default";
}
let prev = 0,
  carry = 0;
function loop(now) {
  carry += Math.min(100, now - prev);
  prev = now;
  while (carry >= 1000 / 60) {
    tick();
    carry -= 1000 / 60;
  }
  music();
  render();
  requestAnimationFrame(loop);
}
Promise.all([
  ...["title", "arenas", "heads"].map(async (key) => {
    let img = (art[key] = new Image());
    img.src = key + ".png";
    await img.decode();
  }),
  ...["Pixel", "Block", "Tech"].map((name) =>
    document.fonts.load("20px " + name),
  ),
])
  .then(() => {
    document.querySelector("span").remove();
    requestAnimationFrame(loop);
  })
  .catch((err) => {
    document.querySelector("span").textContent =
      "CABINET OFFLINE — Reload to retry";
    console.error(err);
  });
