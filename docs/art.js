const canvas = document.querySelector("canvas"),
  c = canvas.getContext("2d");
const ink = "#090621",
  gold = "#ffdb3a",
  cyan = "#53edff",
  pink = "#ff507d",
  white = "#fff",
  dim = "#c1bfdc";
const art = {};
let clock = 0;
function rect(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function poly(points, color, stroke = 0, edge = ink) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (stroke) {
    c.strokeStyle = edge;
    c.lineWidth = stroke;
    c.stroke();
  }
}
function oval(x, y, w, h, color) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}
function gradient(y, h, ...colors) {
  let g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function txt(
  s,
  x,
  y,
  size = 20,
  color = white,
  font = "Tech",
  width = 1240,
  align = "center",
  edge = 0,
) {
  c.save();
  c.translate(x, y);
  if (font === "Block") {
    c.transform(1, 0, -0.13, 1, 0, 0);
    c.translate(0, size * 0.09);
  }
  c.textBaseline = "middle";
  c.font = size + "px " + font;
  c.textAlign = align;
  if (edge) {
    c.strokeStyle = ink;
    c.lineWidth = edge;
    c.lineJoin = "round";
    c.strokeText(s, 0, 0, width);
  }
  c.fillStyle = color;
  c.fillText(s, 0, 0, width);
  c.restore();
}
function pixel(s, x, y, size = 14, color = white, w = 1200, align = "center") {
  txt(s, x, y, size, color, "Pixel", w, align, 4);
}
function title(s, x, y, size = 80, color = gold, w = 1200) {
  txt(s, x - 2, y + 5, size, "#ae2840", "Block", w, "center", 11);
  txt(s, x, y, size, color, "Block", w, "center", 3);
}
function head(id, x, y, w, dir = 1, angle = 0) {
  let img = art.heads,
    W = img.width / 5,
    H = img.height / 2;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(dir, 1);
  c.drawImage(
    img,
    (id % 5) * W + 3,
    Math.floor(id / 5) * H + 4,
    W - 7,
    H - 9,
    -w / 2,
    -w / 2,
    w,
    w,
  );
  c.restore();
}
function arena(n) {
  const img = art.arenas;
  c.drawImage(
    img,
    0,
    n ? 665 : 1,
    img.width,
    n ? img.height - 666 : 656,
    0,
    0,
    1280,
    720,
  );
}
function embers(snow = false) {
  for (let i = 0; i < 70; i++) {
    let x = (i * 413 + clock * (0.2 + (i % 4) * 0.25)) % 1290,
      y = 720 - ((i * 171 + clock * (0.6 + (i % 5) * 0.21)) % 730);
    c.globalAlpha = 0.65 + 0.33 * Math.sin(i + clock * 0.08);
    rect(
      x,
      y,
      2 + (i % 4),
      2 + (i % 3),
      snow ? "#acecff" : i % 2 ? gold : "#ff6233",
    );
  }
  c.globalAlpha = 1;
}
// Jointed, beveled limb segments. Use the same pose space for previews and fights.
function limb(x, y, u, v, w, color) {
  let len = Math.hypot(u - x, v - y),
    h = w / 2;
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(v - y, u - x));
  poly(
    [
      -5,
      -h * 0.62,
      6,
      -h,
      len * 0.7,
      -h * 0.86,
      len + 4,
      -h * 0.64,
      len + 4,
      h * 0.65,
      len * 0.6,
      h,
      3,
      h,
      -6,
      h * 0.45,
    ],
    color,
    6,
  );
  poly(
    [
      -3,
      0,
      len * 0.6,
      h * 0.45,
      len + 2,
      0,
      len + 2,
      h * 0.55,
      len * 0.6,
      h,
      3,
      h,
      -4,
      h * 0.45,
    ],
    "#08072289",
  );
  poly(
    [
      4,
      -h * 0.7,
      13,
      -h * 0.92,
      len * 0.86,
      -h * 0.68,
      len * 0.72,
      -h * 0.43,
      10,
      -h * 0.32,
    ],
    "#ffffff57",
  );
  c.restore();
}
function glove(x, y, color, scale) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  poly(
    [-29, 15, -31, -13, -17, -27, 13, -28, 31, -15, 31, 10, 19, 26, -16, 26],
    color,
    7,
  );
  poly([-28, 0, 13, 12, 29, 3, 28, 11, 18, 24, -15, 24, -28, 15], "#08032275");
  poly([-24, -13, -13, -24, 12, -25, 21, -18, -12, -15], "#ffffff99");
  for (let i = 0; i < 3; i++) rect(5 + i * 10, -12, 3, 12, ink);
  poly([-15, 8, -11, -5, 8, -4, 16, 9, 9, 17, -10, 15], color, 3);
  c.restore();
}
function body(p, x = p.x, y = 596, scale = 1, pose = "") {
  const { id, dir, z, def } = p,
    usa = id >= 5,
    coat = def.coat,
    trim = usa ? def.color : gold;
  const suit = id === 5,
    boot = usa ? "#c3c7df" : "#353755",
    dark = "#20203e";
  let f = p.attack?.frame || 0,
    k = p.attack?.kind || 0;
  let swing = f
    ? Math.sin(
        Math.PI * clamp((f - (k === 1 ? 0 : 4)) / (k === 1 ? 13 : 24), 0, 1),
      )
    : 0;
  let punch = k === 1 || k === 4 || (k === 3 && id !== 8),
    kick = k === 2 || (k === 3 && id === 8);
  let bob = Math.sin(clock * 0.105 + id) * 4,
    walk = p.walk ? Math.sin(p.step) : 0;
  let bend = p.guard ? 26 : p.stun ? 13 : 0,
    lean = p.stun ? -31 : p.guard ? -9 : swing * 26;
  let chest = -153 + bob + bend,
    hip = -85 + bend * 0.6;
  c.save();
  c.translate(x, y);
  c.scale(dir * scale, scale);
  oval(0, 0, 116 - z * 0.19, 14, "#05011499");
  c.translate(0, -z);
  if (pose === "lose") {
    c.translate(0, -39);
    c.rotate(-Math.PI * 0.49);
    c.scale(0.91, 0.91);
  }
  if (p.flash % 2) c.filter = "brightness(3)";
  if (p.dash) c.rotate(0.13);
  if (!usa || id === 9) {
    let bottom = 16 * Math.sin(clock * 0.11);
    poly(
      [
        lean - 32,
        chest - 23,
        -79,
        chest + 9,
        -116 + bottom,
        -26,
        -87,
        -43,
        -68,
        -21,
        -55,
        -46,
        -19,
        -32,
        15,
        chest + 34,
      ],
      id === 1 ? "#8a0d44" : id === 9 ? "#c4884d" : "#281a5d",
      5,
    );
    poly(
      [
        lean - 37,
        chest - 17,
        -78,
        chest + 11,
        -106 + bottom,
        -47,
        -67,
        chest + 50,
      ],
      id === 9 ? gold : def.color,
    );
  }
  function leg(side) {
    let kicking = side > 0 && kick,
      tx = kicking ? 55 + 120 * swing : side * (56 + walk * 30),
      ty = kicking
        ? -21 - 129 * swing
        : z
          ? -42 + side * 14
          : -19 - Math.max(0, side * walk) * 22;
    let knee = side * 42 + 17 + (kicking ? 48 * swing : 0),
      ky = kicking ? ty - 38 : ty - 40 + bend * 0.48;
    limb(side * 16, hip, knee, ky, usa ? 40 : 50, coat);
    limb(knee, ky, tx - 7, ty, usa ? 31 : 40, boot);
    limb(tx - 17, ty + 3, tx + 23, ty + 4, 31, boot);
    rect(tx - 20, ty + 14, 49, 5, ink);
    rect(tx + 1, ty - 6, 15, 4, trim);
  }
  leg(-1);
  leg(1);
  function arm(far) {
    let s = far ? 1 : -1,
      ax = lean + s * 43,
      ay = chest + 3;
    let ext = punch && (far || k === 4) ? swing : 0;
    let handX = far ? 82 : 1,
      handY = chest + (far ? 0 : 28) + s * bob * 1.6;
    if (p.guard) {
      handX = far ? 64 : 34;
      handY = chest - 26 + s * 31;
    }
    if (p.rant) {
      handY -= 63 + Math.sin(clock * 0.6) * 24;
      handX = s * 89;
    }
    if (pose === "win") {
      handY -= 105;
      handX = s * 81;
    }
    if (p.stun) {
      handX -= 42;
      handY += 42;
    }
    handX += ext * 75;
    handY -= ext * 10;
    let ex = (ax + handX) / 2 - 11,
      ey = (ay + handY) / 2 + (pose === "win" ? 2 : 49 * (1 - ext));
    limb(ax, ay, ex, ey, usa ? 35 : 49, coat);
    limb(ex, ey, handX, handY, usa ? 31 : 41, coat);
    limb(
      ex * 0.25 + handX * 0.75,
      ey * 0.25 + handY * 0.75,
      handX,
      handY,
      usa ? 37 : 46,
      trim,
    );
    glove(
      handX,
      handY,
      id === 5
        ? "#fa98b6"
        : id === 0
          ? "#c8d8ff"
          : id === 9
            ? "#c58955"
            : def.color,
      usa ? 0.74 : 1,
    );
    if (!usa) {
      limb(ax - 20, ay - 12, ax + 20, ay - 12, 24, gold);
      for (let j = -15; j <= 15; j += 10)
        rect(ax + j, ay - 6, 5, 15, "#ffa216");
    }
  }
  arm(true);
  let w = usa ? 46 : 61;
  poly(
    [
      lean - w,
      chest - 14,
      lean - 23,
      chest - 31,
      lean + 36,
      chest - 28,
      lean + w,
      chest + 9,
      41,
      hip + 13,
      -41,
      hip + 13,
    ],
    coat,
    7,
  );
  poly(
    [
      lean - w + 4,
      chest - 10,
      lean - 15,
      chest + 33,
      33,
      hip - 7,
      37,
      hip + 9,
      -39,
      hip + 10,
    ],
    "#08041d80",
  );
  poly(
    [lean - 27, chest - 17, lean + 31, chest - 19, 14, hip - 6],
    suit ? white : dark,
    3,
  );
  if (suit || !usa) {
    poly(
      [
        lean - 6,
        chest - 15,
        lean + 18,
        chest - 15,
        lean + 10,
        chest + 4,
        29,
        hip + 18,
        19,
        hip + 27,
        6,
        hip + 15,
        lean + 4,
        chest + 5,
      ],
      suit ? "#fc2539" : trim,
      3,
    );
  } else {
    oval(lean + 9, chest + 24, 21, 21, ink);
    txt(["X", "$", "?", "↑"][id - 6], lean + 9, chest + 25, 33, trim);
  }
  rect(-39, hip - 8, 81, 14, ink);
  rect(2, hip - 8, 23, 13, trim);
  head(
    id,
    lean + 9,
    chest - 60,
    (usa ? 124 : 135) * (p.big ? 1.52 : 1),
    1,
    p.stun ? -0.33 : usa ? 0.13 + Math.sin(clock * 0.13) * 0.07 : 0.025 * bob,
  );
  arm(false);
  if (p.guard) {
    c.strokeStyle = cyan;
    c.lineWidth = 6;
    c.beginPath();
    c.arc(13, chest + 8, 109, -1.05, 1.05);
    c.stroke();
  }
  c.restore();
}

function projectile(s) {
  let { owner: p, x, z, delay, superhit } = s;
  if (delay > 0) {
    if (p.id === 1) pixel("!!!", x, 578, 19, pink);
    return;
  }
  c.save();
  c.translate(x, 595 - z);
  let size = superhit ? 1.55 : 1;
  c.scale(size * (s.dx < 0 ? -1 : 1), size);
  if (superhit) oval(0, 0, 54, 54, "#ffbc3266");
  switch (p.id) {
    case 1:
      poly([-14, 72, -14, 0, 0, -55, 15, 0, 15, 72], "#c46a39", 5);
      poly([-10, -3, 0, -46, 9, -3], gold);
      break;
    case 2:
      c.rotate(1);
      poly(
        [
          -49, -19, -28, -4, -8, -5, 2, -40, 11, -40, 15, -7, 46, 0, 11, 10, 7,
          44, -8, 40, -10, 9, -45, 7,
        ],
        "#9aa17c",
        4,
      );
      break;
    case 3:
      oval(0, 0, 28, 24, "#52ec57");
      oval(9, -6, 12, 9, white);
      break;
    case 4:
      oval(0, 0, 31, 31, ink);
      oval(6, -8, 16, 12, "#72728c");
      pixel("!", -30, -22, 22, gold);
      break;
    case 5:
      c.rotate(0.15);
      rect(-36, -21, 72, 42, ink);
      rect(-32, -17, 64, 34, "#63ed78");
      txt("$", 0, 0, 31, ink);
      break;
    case 7:
      oval(0, 0, 23, 23, "#a44410");
      oval(0, -4, 22, 22, gold);
      txt("$", 0, -5, 29, "#a44410");
      break;
    case 9:
      c.rotate(clock * 0.08);
      rect(-34, -34, 68, 68, ink);
      rect(-30, -30, 60, 60, "#db8a3c");
      rect(-7, -29, 14, 21, "#ffe299");
      txt("UP", 0, 10, 24, ink);
  }
  c.restore();
}
function drawBattle(b, round, wins, arenaId, end) {
  c.save();
  let sh = b.shake;
  c.translate(Math.sin(clock * 3) * sh, Math.cos(clock * 4) * sh * 0.6);
  arena(arenaId);
  embers(arenaId);
  if (b.drop) {
    const { x, z, type } = b.drop,
      y = 595 - z + Math.sin(clock * 0.11) * 5;
    oval(x, 594, 48, 7, "#0e062b99");
    oval(x, y, 44, 44, "#ffce5177");
    oval(x, y, 32, 32, ink);
    txt(["+", "$", "XL", "!"][type], x, y, 40, gold);
    pixel(drops[type][0], x, y - 49, 12);
  }
  for (let p of b.p) {
    let pose = end
      ? b.winner === p.side
        ? "win"
        : b.winner >= 0
          ? "lose"
          : ""
      : "";
    if (
      p.attack?.kind === 3 &&
      p.attack.frame >= 10 &&
      p.attack.frame <= 27 &&
      [0, 6].includes(p.id)
    ) {
      for (let j = 0; j < 12; j++) {
        let x = p.x - p.dir * 55,
          y = 389 - p.z + j * 16;
        poly(
          [
            x,
            y - 7,
            x,
            y + 13,
            x - p.dir * (100 + Math.sin(j + clock) * 64),
            y,
          ],
          j % 2 ? p.def.color : white,
        );
      }
    }
    body(p, p.x, 596, 1, pose);
    if (p.rant) {
      let line = [
        "I RIDE MYSELF!",
        "NICE ARTERIES!",
        "WHERE'S MY ARMY?",
        "KISS MY ASP!",
        "MEOW, PEASANT!",
        "I WON THIS ROUND!",
        "IT'S A FEATURE!",
        "EAT THE TOKENS!",
        "ACCEPT COOKIES!",
        "NO PISS BREAKS!",
      ][p.id];
      let x = clamp(p.x, 155, 1125);
      rect(x - 148, 237, 296, 52, ink);
      rect(x - 144, 241, 288, 44, white);
      poly([x - 15, 284, x + 16, 284, x - 2, 302], white);
      txt(line, x, 265, 24, ink);
    }
    if (p.slow || p.big)
      pixel(p.slow ? "SLOW" : "BIG HEAD", p.x, 264 - p.z, 13, gold);
  }
  b.shots.forEach(projectile);
  for (let e of b.fx) {
    if (e.text)
      txt(
        e.text,
        clamp(e.x, 100, 1180),
        Math.max(165, e.y),
        36,
        e.color,
        "Block",
        375,
        "center",
        6,
      );
    else rect(e.x, e.y, e.life * 0.72, e.life * 0.42, e.color);
  }
  c.restore();
  rect(
    0,
    0,
    1280,
    162,
    gradient(0, 162, "#050218fa", "#07032199", "#07032100"),
  );
  for (let p of b.p) {
    let i = p.side,
      col = i ? pink : cyan,
      align = i ? "right" : "left";
    c.save();
    if (i) {
      c.translate(1280, 0);
      c.scale(-1, 1);
    }
    poly(
      [14, 16, 550, 16, 576, 55, 554, 97, 88, 97, 77, 109, 14, 109],
      ink,
      4,
      col,
    );
    head(p.id, 63, 63, 88);
    rect(112, 54, 438, 28, "#39142b");
    rect(112, 54, (438 * p.trail) / p.max, 28, pink);
    rect(
      112,
      54,
      (438 * p.hp) / p.max,
      28,
      gradient(54, 28, "#fffacc", gold, "#fc8520"),
    );
    for (let j = 1; j < 10; j++) rect(112 + 43.8 * j, 54, 2, 28, "#30103f55");
    for (let j = 0; j < 2; j++)
      oval(532 - j * 24, 35, 9, 9, j < wins[i] ? gold : "#504771");
    rect(108, 103, 304, 17, ink);
    rect(
      111,
      106,
      (298 * Math.min(p.hype, 100)) / 100,
      11,
      p.hype >= 100 ? gold : col,
    );
    c.restore();
    txt(
      (i ? (mode === "cpu" ? "CPU" : "P2") : "P1") +
        "   " +
        p.def.name.toUpperCase(),
      i ? 1168 : 112,
      36,
      33,
      col,
      "Block",
      372,
      align,
    );
    pixel(
      p.hype >= 100
        ? "SUPER READY"
        : p.cd
          ? "SPECIAL " + (p.cd / 60).toFixed(1)
          : p.def.move.toUpperCase(),
      i ? 1170 : 110,
      137,
      12,
      p.cd && p.hype < 100 ? dim : white,
      355,
      align,
    );
    if (p.chain && p.combo > 1)
      title(p.combo + " HITS!", i ? 1095 : 185, 203, 58, col);
  }
  poly([564, 4, 716, 4, 698, 95, 582, 95], ink, 4, gold);
  txt(
    String(Math.max(0, 60 - Math.floor(b.t / 60))).padStart(2, "0"),
    640,
    52,
    86,
    b.t > 3000 ? pink : white,
    "Block",
  );
  pixel("ROUND " + round, 640, 119, 14, gold);
  if (b.banner && !b.cutin)
    title(b.banner.text, 640, 194, 57, b.banner.color, 610);
  rect(0, 648, 1280, 72, "#090522eb");
  pixel("J  K  L  U", 32, 672, 15, cyan, 250, "left");
  txt(
    "JAB   /   KICK   /   SPECIAL   /   RANT",
    32,
    699,
    16,
    white,
    "Tech",
    360,
    "left",
  );
  pixel(
    mode === "cpu"
      ? "BOUT " +
          (stage + 1) +
          "/5     " +
          String(score + (screen === "ko" ? 0 : b.score)).padStart(6, "0")
      : "LOCAL VERSUS",
    640,
    673,
    15,
    gold,
  );
  txt("ESC   PAUSE     •     H   CONTROLS", 640, 700, 16, dim);
  pixel(
    mode === "cpu" ? levels[level].toUpperCase() : "1  2  3  0",
    1248,
    672,
    15,
    pink,
    295,
    "right",
  );
  txt(
    mode === "cpu"
      ? b.p[1].boss
        ? "FINAL BOSS"
        : "CPU RIVAL"
      : "JAB   /   KICK   /   SPECIAL   /   RANT",
    1248,
    699,
    16,
    white,
    "Tech",
    340,
    "right",
  );
  if (b.cutin) {
    let p = b.cutin,
      side = p.side,
      x = side ? 995 : 285,
      color = p.def.color;
    rect(0, 0, 1280, 720, "#07032199");
    poly([0, 255, 1280, 154, 1280, 485, 0, 580], ink, 13, color);
    for (let j = 0; j < 46; j++) {
      let tx = ((j * 147 + clock * 34) % 1500) - 90,
        ty = 290 + j * 5 - 0.08 * tx;
      poly([tx, ty, tx + 200, ty - 21, tx + 165, ty - 9], color + "88");
    }
    head(p.id, x, 369, 385 + Math.sin(b.freeze * 0.1) * 60, p.side ? -1 : 1);
    title("SUPER!", side ? 407 : 873, 288, 88, white);
    title(p.def.move.toUpperCase(), side ? 407 : 873, 390, 104, color, 685);
  }
}
