const plans = {
  base: ["Фундамент", { stone: 3, stick: 4 }, 6],
  floor: ["Настил", { slat: 3 }, 5],
  wall: ["Стена", { slat: 4 }, 6],
  door: ["Дверь с рамой", { slat: 4, metal: 1 }, 7],
  window: ["Окно", { slat: 3 }, 5],
  roof: ["Крыша", { slat: 4, fiber: 2 }, 6],
  divider: ["Перегородка", { stick: 5 }, 4],
  stairs: ["Лестница", { slat: 4 }, 6],
  canopy: ["Навес", { stick: 6, fiber: 4 }, 6],
  fence: ["Забор", { stick: 4 }, 3],
  gate: ["Ворота", { stick: 6, rope: 1 }, 5],
  seat: ["Лавка", { stick: 3 }, 3],
  table: ["Рабочий стол", { stick: 4, slat: 2 }, 6],
  bed: ["Кровать", { slat: 3, mat: 1 }, 5],
  shelf: ["Полка", { slat: 2 }, 4],
  chest: ["Ящик", { slat: 3 }, 5],
  rack: ["Дровница", { stick: 5 }, 4],
  light: ["Светильник", { lamp: 1, stick: 1 }, 3],
  fire: ["Очаг", { stone: 3, stick: 3 }, 4],
  tent: ["Палатка", { stick: 3, cloth: 3, rope: 1 }, 5],
  chair: ["Стул", { stick: 2, slat: 1 }, 3],
  porch: ["Веранда", { slat: 4, stick: 2 }, 5],
  sign: ["Указатель", { stick: 2, bark: 1 }, 3],
};
const barrier = ["wall", "door", "window", "divider", "fence", "gate"],
  bases = ["base", "floor", "porch"],
  cover = ["roof", "canopy"],
  stores = ["chest", "rack", "shelf"];
let structures = [],
  walls = [],
  slabs = [],
  lights = [],
  roofed = false,
  shelter = 0,
  heated = false,
  sitting = false,
  managing = null,
  autoSnap = true;
const fixed = new T.Group(),
  camp = new T.Group();
scene.add(camp, fixed);
const glow = std(0xffc465, { emissive: 0xff9d34, emissiveIntensity: 3 });
function localXZ(b, x, z) {
  let a = b.a || 0;
  return [(x - b.x) * cos(a) - (z - b.z) * sin(a), (x - b.x) * sin(a) + (z - b.z) * cos(a)];
}
function hitbox(b, x, y, z, w, h, d) {
  let a = b.a || 0;
  walls.push({
    x: b.x + x * cos(a) + z * sin(a),
    z: b.z + z * cos(a) - x * sin(a),
    y: b.y + y,
    w: w / 2,
    h: h / 2,
    d: d / 2,
    a,
    b,
  });
}
function blocked(x, z, y, skip = null) {
  if (blockedNode(x, z, y, 0.24)) return true;
  for (let t of colliders)
    if (
      t !== skip &&
      abs(x - t.x) < 1 &&
      abs(z - t.z) < 1 &&
      (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + 0.25) ** 2
    )
      return true;
  for (let q of walls)
    if (
      q.b !== skip &&
      abs(x - q.x) < 10 &&
      abs(z - q.z) < 10 &&
      y < q.y + q.h - 0.065 &&
      y + 1.58 > q.y - q.h
    ) {
      let [u, v] = localXZ(q, x, z);
      if (abs(u) < q.w + 0.24 && abs(v) < q.d + 0.24) return true;
    }
  return false;
}
function floorAt(x, z, y = player.y) {
  let h = elevation(x, z);
  if (abs(x - bench.x) < 84 && abs(z - bench.z) < 48)
    for (let b of rockTops) {
      if (abs(x - b.x) > 5 || abs(z - b.z) > 5) continue;
      let [u, v] = localXZ(b, x, z),
        q = 1 - (u / b.w) ** 2 - (v / b.d) ** 2;
      if (q > 0) h = max(h, b.y + b.h * 0.93 * sqrt(q));
    }
  for (let b of slabs) {
    let [u, v] = localXZ(b, x, z),
      stairs = b.t === "stairs",
      w = b.t === "ruin" ? 6 : stairs ? 0.74 : 1.52,
      d = b.t === "ruin" ? 4.6 : 1.54;
    if (abs(u) < w && abs(v) < d) {
      let a =
        b.y + (stairs ? clamp((1.5 - v) / 3) * 2.7 : b.t === "ruin" ? 0.16 : b.t === "roof" ? 2.75 : 0);
      if (a < y + 0.55) h = max(h, a);
    }
  }
  return locationFloor(x, z, h, y);
}
function nearBuild(t, r = 3.6) {
  return [...world.builds, ...world.furniture].find(
    (b) => b.t === t && dist(b, player) < r && abs(b.y - player.y) < 2.8 && b.on !== false,
  );
}
function sheltered(x, z, y) {
  if (abs(x - trader.x) < 2.6 && abs(z - trader.z) < 2.15 && y < elevation(trader.x, trader.z) + 3)
    return true;
  if (
    abandoned.some((b, i) => {
      let warehouse = i === abandoned.length - 1;
      return (
        abs(x - b.x - (warehouse ? 0 : 2)) < (warehouse ? 3 : 3.6) &&
        abs(z - b.z - 1) < (warehouse ? 3 : 2.7) &&
        y < elevation(b.x, b.z) + 3
      );
    })
  )
    return true;
  return (
    (abs(x - house.x) < 6 && abs(z - house.z) < 4.65 && y < 14.42) ||
    world.builds.some((b) => {
      if (y > b.y + 2.76 || y < b.y - 1) return false;
      if (["garage", "carport"].includes(b.t)) {
        let [u, v] = localXZ(b, x, z);
        return abs(u) < 2.35 && abs(v) < 3.1;
      }
      return (cover.includes(b.t) || b.t === "tent") && abs(b.x - x) < 1.64 && abs(b.z - z) < 1.64;
    })
  );
}
function modelBuild(b, preview = false) {
  let g = new T.Group(),
    t = b.t,
    m = b.reinforced ? "darkwood" : "plank";
  g.position.set(b.x, b.y, b.z);
  g.rotation.y = b.a || 0;
  function part(x, y, z, w, h, d, material = m, solid = false) {
    if (!preview && solid) hitbox(b, x, y, z, w, h, d);
    return box(g, material, x, y, z, w, h, d);
  }
  function post(x, z, h = 2.7, w = 0.14) {
    part(x, h / 2, z, w, h, w, "bark", true);
  }
  if (!preview && [...bases, "stairs", "roof"].includes(t)) slabs.push(b);
  if (bases.includes(t) || cover.includes(t)) {
    let top = cover.includes(t);
    for (let i = -4; i <= 4; i++) part(0, top ? 2.67 : -0.079, i / 3, 3.05, 0.16, 0.33);
    if (t === "base" || t === "canopy")
      for (let x of [-1.39, 1.39])
        for (let z of [-1.39, 1.39])
          if (top) post(x, z);
          else part(x, -0.54, z, 0.27, 1, 0.27, "rock");
  }
  if (barrier.includes(t)) {
    let h = ["fence", "gate"].includes(t) ? 1.27 : t === "divider" ? 2.2 : 2.63;
    post(-1.42, 0, h);
    post(1.42, 0, h);
    if (t === "window") {
      part(0, 0.51, 0, 2.8, 1.02, 0.15, m, true);
      part(0, 2.34, 0, 2.8, 0.58, 0.15, m, true);
      for (let a of [-1.06, 1.06]) part(a, 1.5, 0, 0.58, 1.1, 0.15, m, true);
    } else if (t === "door" || t === "gate") {
      if (t === "door") {
        part(0, 2.44, 0, 2.94, 0.38, 0.17, m, true);
        for (let a of [-1, 1]) part(a, 1.15, 0, 0.86, 2.3, 0.15, m, true);
      }
      let w = t === "door" ? 1.16 : 2.7;
      part(
        b.open ? -w * 0.5 : 0,
        (h - 0.21) / 2,
        b.open ? w * 0.5 : 0,
        b.open ? 0.1 : w,
        h - 0.2,
        b.open ? w : 0.095,
        "darkwood",
        true,
      );
      if (!b.open) part(0.32, 1, 0.06, 0.14, 0.08, 0.09, "steel");
    } else {
      for (let i = 0; i < 8; i++)
        part(0, ((i + 0.5) * h) / 8, 0, 2.88, h * (t === "fence" ? 0.061 : 0.123), 0.145);
      if (!preview) hitbox(b, 0, h / 2, 0, 2.9, h, 0.15);
    }
  }
  if (t === "stairs")
    for (let i = 0; i < 12; i++) part(0, (i + 1) * 0.225 - 0.067, 1.375 - i * 0.25, 1.47, 0.13, 0.255);
  if (["seat", "bed", "table"].includes(t)) {
    let h = t === "table" ? 0.89 : 0.48,
      w = t === "seat" ? 0.51 : 1;
    for (let x of [-0.78, 0.78]) for (let z of [w * 0.4, -w * 0.4]) post(x, z, h, 0.12);
    part(0, h, 0, 1.88, 0.14, w, m, true);
    if (t === "seat") for (let i of [0.71, 0.94]) part(0, i, -0.23, 1.9, 0.2, 0.087);
    if (t === "bed") {
      part(0, h + 0.15, 0, 1.82, 0.2, 0.95, "green");
      part(0.65, h + 0.26, 0, 0.42, 0.12, 0.87, "white");
    }
  }
  if (stores.includes(t) && t !== "cabinet") {
    for (let a of [-0.61, 0.61]) part(a, 0.56, 0, 0.11, 1.08, 0.65, m, true);
    for (let a of [0.09, 0.96]) part(0, a, 0, 1.3, 0.089, 0.7, m, true);
    if (t === "shelf") part(0, 0.5, 0, 1.34, 0.081, 0.62);
    if (t === "chest") {
      part(0, 0.49, 0, 1.18, 0.84, 0.61, m, true);
      part(0, 0.82, 0.325, 0.19, 0.19, 0.05, "steel");
    }
    if (t === "rack")
      for (let i = 0; i < min(b.store.filter(Boolean).length, 5); i++)
        tube(g, "bark", 0, 0.18 + i * 0.155, 0, 0.09, 1.18).rotation.z = PI / 2;
  }
  if (t === "tent") {
    for (let s of [-1, 1]) {
      part(s * 0.62, 0.89, 0, 0.055, 2.28, 3, "green").rotation.z = s * 0.596;
      part(s * 1.12, 0.47, 0, 0.14, 0.88, 3, "darkwood", true);
    }
    part(0, 0.071, 0, 2, 0.12, 2.96, "green");
    part(0, 1.8, 0, 0.07, 0.076, 3.1);
  }
  if (t === "porch") {
    for (let s of [-1, 1]) {
      post(s * 1.38, -1.36, 1);
      post(s * 1.38, 1.36, 1);
      part(s * 1.38, 1, 0, 0.1, 0.11, 2.9, m, true);
    }
  }
  if (t === "chair") {
    for (let x of [-0.21, 0.21]) for (let z of [-0.21, 0.21]) post(x, z, z < 0 ? 0.95 : 0.47, 0.075);
    part(0, 0.47, 0, 0.55, 0.09, 0.58, m, true);
    part(0, 0.83, -0.23, 0.54, 0.23, 0.08);
  }
  if (t === "sign") {
    post(0, 0, 1.92);
    part(0, 1.62, 0, 1.3, 0.3, 0.09);
    part(0, 1.62, 0.047, 1.29, 0.29, 0.01, signArrow);
  }
  if (t === "light") {
    post(0, 0, 2);
    tube(g, "black", 0, 2, 0, 0.19, 0.17);
    tube(g, b.on ? glow : "steel", 0, 1.75, 0, 0.12, 0.33);
  }
  if (["campfire", "fire"].includes(t)) {
    for (let i = 0; i < 11; i++)
      oval(g, "rock", 0.53 * cos(i * 0.571), 0.11, 0.53 * sin(i * 0.571), 0.185, 0.15, 0.16);
    for (let i = 0; i < 5; i++) {
      let wood = tube(g, b.on ? "bark" : "black", 0, 0.136, 0, 0.087, 1);
      wood.rotation.set(PI / 2, i * 1.27, 0);
      wood.name = "firewood";
    }
  }
  buildDetails(b, g, part, post, preview);
  if (!preview && b.on && [...burners, "light", "lantern"].includes(t))
    lights.push({
      b,
      y: b.y + (t === "light" ? 1.74 : t === "lantern" ? 3.1 : t === "stove" ? 0.94 : 0.65),
    });
  return g;
}
let signArrow, houseSign;
function ruins() {
  let b = { ...house, t: "ruin", y: 11, a: 0 },
    g = new T.Group();
  camp.add(g);
  g.position.set(b.x, b.y, b.z);
  slabs.push(b);
  lodge(g);
  const wall = (x, y, z, w, h, d, m = "plank", solid = true) => {
    box(g, m, x, y, z, w, h, d);
    if (solid) hitbox(b, x, y, z, w, h, d);
  };
  wall(0, 0, 0, 12, 0.32, 9, "rock", false);
  for (let j of [-1, 1]) {
    wall(0, 0.59, j * 4.5, 12, 1.15, 0.34);
    wall(0, 3.13, j * 4.5, 12, 0.68, 0.34);
    for (let i of [-5, -2, 1, 4, 5.6]) wall(i, 2, j * 4.5, 1.08, 1.88, 0.35);
    for (let i of [-3.5, -0.5, 2.5]) {
      wall(i, 1.14, j * 4.5, 2, 0.09, 0.46, "plank");
      wall(i, 2.52, j * 4.5, 0.07, 0.72, 0.1, "darkwood");
    }
  }
  wall(6, 1.72, 0, 0.38, 3.49, 9);
  for (let j of [-1, 1]) wall(-6, 1.75, 2.7 * j, 0.38, 3.52, 3.72);
  wall(-6, 3.03, 0, 0.38, 0.94, 2.05);
  hitbox(
    b,
    world.door ? -5.16 : -6,
    1.35,
    world.door ? -0.83 : 0,
    world.door ? 1.68 : 0.13,
    2.38,
    world.door ? 0.13 : 1.68,
  );
  let plaque = box(g, houseSign, -6.226, 3.03, 0, 1.75, 0.445, 0.05);
  plaque.rotation.y = -PI / 2;

  for (let i = -6; i <= 6; i++) wall(i, 3.51, 0, 0.16, 0.19, 9.6, "darkwood", false);
  for (let i = -4; i <= 4; i++)
    wall(i < -1 ? -2 : 0, 3.66, i, i < -1 ? 8.4 : 12.61, 0.15, 0.94, "plank", false);
  wall(2, 1.4, 2.87, 0.15, 2.8, 3.26, "wall");
  for (let j = 0; j < 16; j++) {
    let o = box(
      g,
      j % 2 ? "plank" : "rock",
      4 + sin(j * 29),
      0.23,
      2 + cos(j * 9),
      0.17,
      0.14,
      0.21 + j * 0.042,
    );
    o.rotation.y = j;
  }
  let seat = { ...bench, y: elevation(bench.x, bench.z), a: 0, t: "seat" };
  camp.add(modelBuild(seat));
  for (let b of staticSeats) {
    camp.add(modelBuild(b));
    structures.push({ b, permanent: true });
  }
  structures.push(
    { b: seat, permanent: true },
    { b: { x: b.x - 6, z: b.z, y: 11, t: "door", open: world.door }, permanent: true },
  );
}
const nightLamps = [
  new T.PointLight(0xffa050, 0, 12),
  new T.PointLight(0xffb465, 0, 12),
  new T.PointLight(0xffbc6a, 0, 12),
];
scene.add(...nightLamps);
function rebuild() {
  camp.clear();
  flameSets.length = 0;
  structures = [];
  slabs = [];
  walls = sceneryWalls.slice();
  lights = [];
  windfallModels();
  ruins();
  for (let b of world.builds) {
    let m = modelBuild(b);
    camp.add(m);
    structures.push({ b, m });
  }
}
function lampUpdate() {
  flameTick();
  lights.sort((a, b) => dist(a.b, player) - dist(b.b, player));
  nightLamps.forEach((p, i) => {
    let l = lights[i];
    if (!l || dist(l.b, player) > 24) {
      p.intensity = 0;
      return;
    }
    p.position.set(l.b.x, l.y, l.b.z);
    p.intensity = burners.includes(l.b.t) ? powerOf(l.b) * (17 + 3 * sin(now * 17) + sin(now * 23)) : 43;
  });
}
function costOf(t, reinforced) {
  let cost = { ...plans[t][1] };
  if (reinforced) cost.metal = (cost.metal || 0) + 1;
  return cost;
}
let previewMat = new T.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false });
function design(t, reinforced) {
  let b = {
    t,
    reinforced,
    x: 0,
    y: 0,
    z: 0,
    a: 0,
    open: false,
    store: [],
    on: true,
    fuel: burners.includes(t) ? 120 : undefined,
    hp: reinforced ? 180 : 100,
  };
  let m = modelBuild(b, true);
  m.traverse((o) => {
    if (o.isMesh) {
      o.material = previewMat;
      o.castShadow = false;
    }
  });
  scene.add(m);
  ghost = { b, m };
  resume();
}
function cancelGhost() {
  if (ghost) ghost.m.removeFromParent();
  ghost = null;
}
function aimBuild() {
  let b = ghost.b,
    p = player,
    d = clamp(3.7 + p.pitch * 2.7, 1.6, 5.3),
    t = b.t;
  b.x = p.x + sin(p.yaw) * d;
  b.z = p.z - cos(p.yaw) * d;
  b.y = elevation(b.x, b.z) + (bases.includes(t) ? 0.21 : 0);
  delete b.parent;
  let ok = true,
    reason = "",
    support;
  if (autoSnap) {
    let cand = [];
    for (let a of world.builds)
      if (bases.includes(a.t) && dist(a, b) < 5) {
        let step = bases.includes(t) ? 3 : barrier.includes(t) ? 1.465 : 0;
        if (step)
          for (let [u, v] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            cand.push({ x: a.x + u * step, z: a.z + v * step, a: u ? PI / 2 : 0, y: a.y, src: a });
        else if (dist(a, b) < 1.92)
          cand.push({
            x: cover.includes(t) ? a.x : b.x,
            z: cover.includes(t) ? a.z : b.z,
            a: b.a,
            y: a.y,
            src: a,
          });
      }
    let q = cand.sort((a, c) => dist(a, b) - dist(c, b))[0];
    if (q && dist(q, b) < 1.72) {
      b.x = q.x;
      b.z = q.z;
      b.y = q.y;
      if (barrier.includes(t)) b.a = q.a;
      support = q.src;
    }
  }
  if (t === "roof") {
    support = world.builds.find((o) => ["wall", "door", "window"].includes(o.t) && dist(o, b) < 1.84);
    if (!support) {
      ok = false;
      reason = "Нужна несущая стена";
    } else b.y = support.y;
  }
  if (support && !bases.includes(t)) b.parent = support.id;
  if (bases.includes(t)) {
    for (let u of [-1.45, 1.45])
      for (let v of [-1.45, 1.45]) {
        let rise = b.y - elevation(b.x + u, b.z + v);
        if (rise > 1.14 || rise < -0.08) {
          ok = false;
          reason = "Нет опоры под углом настила";
        }
      }
  }
  if (barrier.includes(t)) {
    let [u, v] = localXZ(b, p.x, p.z);
    if (abs(u) < 1.74 && abs(v) < 0.4) {
      ok = false;
      reason = "Отойдите от чертежа";
    }
  }
  if (
    waterAt(b.x, b.z) ||
    !inside(b.x / S, b.z / S) ||
    abs(b.y - elevation(b.x, b.z)) > 1.13 ||
    slope(b.x, b.z) > 0.52
  ) {
    ok = false;
    reason = "Неровная поверхность";
  }
  if (
    dist(b, house) < 8 ||
    blocked(b.x, b.z, b.y, ghost.original) ||
    dist(p, b) < 1.12 ||
    world.builds.some(
      (a) =>
        a !== ghost.original &&
        dist(a, b) < 0.81 &&
        (a.t === t ||
          (!bases.includes(a.t) && !cover.includes(a.t) && !cover.includes(t) && !bases.includes(t)) ||
          (bases.includes(a.t) && bases.includes(t))),
    )
  ) {
    ok = false;
    reason = "Место занято";
  }
  if (
    colliders.some((a) => {
      let [u, v] = localXZ(b, a.x, a.z);
      return (
        abs(u) < (bases.includes(t) || barrier.includes(t) || cover.includes(t) ? 1.72 : 0.84) &&
        abs(v) < (barrier.includes(t) ? 0.3 : bases.includes(t) || cover.includes(t) ? 1.7 : 0.79)
      );
    })
  ) {
    ok = false;
    reason = "Мешает дерево";
  }
  if (["garage", "carport"].includes(t)) {
    for (let u of [-2.3, 0, 2.3])
      for (let v of [-3, 0, 3]) {
        let x = b.x + u * cos(b.a) + v * sin(b.a),
          z = b.z + v * cos(b.a) - u * sin(b.a);
        if (
          roadMargin(x, z) < 0.4 ||
          blocked(x, z, b.y, ghost.original) ||
          abs(elevation(x, z) - b.y) > 0.6 ||
          inNiva(x, z, b.y, 0.24)
        ) {
          ok = false;
          reason = "Освободите ровную площадку 5 × 6 м";
        }
      }
  }
  ghost.m.position.set(b.x, b.y, b.z);
  ghost.m.rotation.y = b.a;
  ghost.ok = ok;
  ghost.reason = reason;
  previewMat.color.set(ok ? 0xc3d994 : 0xd45838);
}
function construct() {
  if (!ghost.ok) return toast(ghost.reason);
  let b = ghost.b,
    c = costOf(b.t, b.reinforced);
  if (ghost.original) {
    Object.assign(ghost.original, { x: b.x, y: b.y, z: b.z, a: b.a, parent: b.parent });
    cancelGhost();
    rebuild();
    save();
    return;
  }
  if (!creative() && !pay(c)) return toast("Не хватает материалов");
  cancelGhost();
  beginTask(
    plans[b.t][0],
    plans[b.t][2] /
      ((heldTool()?.kind === "hammer" ? 1.3 * heldTool().speed : 1) * (1 + rank("building") * 0.04)),
    () => {
      world.builds.push({ ...b, id: id() });
      stats.built++;
      learn("building");
      if (heldTool()?.kind === "hammer") wearTool(toolStack());
      world.flags.built = true;
      rebuild();
      save();
    },
    c,
  );
  if (task && heldTool()?.kind === "hammer") task.tool = activeItem;
}
function repair(b) {
  if (b.hp >= (b.reinforced ? 180 : 100) - 0.01) return toast("Ремонт не требуется");
  if (!creative() && !pay({ stick: 1 })) return toast("Нужна ветка");
  b.hp = b.reinforced ? 180 : 100;
  manage(b);
  sound("dig_choppy");
}
function dismantle(b) {
  if (b.store.some(Boolean)) return toast("Сначала опустошите хранилище");
  if (world.builds.some((a) => a.parent === b.id)) return toast("Сначала снимите опирающиеся детали");
  world.builds.splice(world.builds.indexOf(b), 1);
  rebuild();
  for (let [t, n] of Object.entries(costOf(b.t, b.reinforced)))
    if (!creative() && n >= 2) give(stack(t, floor(n * 0.55)), true);
  sound("dig_choppy");
  resume();
}
function operate(s) {
  let { b, permanent } = s,
    t = b.t;
  if (t === "seat" || t === "chair") return sitAt(b);
  if (t === "tent") return restMenu();
  if (burners.includes(t) || ["plot", "barrel"].includes(t)) return facility(b);
  if (t === "window") {
    b.open = !b.open;
    rebuild();
    return;
  }
  if (t === "workshop") return recipeMenu();
  if (t === "door" || t === "gate") {
    let [u, v] = localXZ(b, player.x, player.z);
    if (b.open && (permanent ? abs(u) < 0.35 && abs(v) < 1.03 : abs(v) < 0.35 && abs(u) < 1.47))
      return toast("Отойдите от проёма");
    if (permanent) {
      world.door = !world.door;
      reach = 1;
    } else b.open = !b.open;
    sound((permanent ? world.door : b.open) ? "doors_door_open" : "doors_door_close", 0.62, b);
    rebuild();
  } else if (stores.includes(t)) {
    storage = b;
    sound("chest_open");
    inventory();
  } else if (t === "bed") restMenu();
  else if (["light", "lantern", "radiator"].includes(t)) {
    b.on = !b.on;
    rebuild();
    sound("place_node");
  } else if (t === "table") recipeMenu();
  else if (!permanent) manage(b);
}

function moveStructure() {
  if (world.builds.some((a) => a.parent === managing.id))
    return toast("Сначала снимите опирающиеся детали");
  design(managing.t, managing.reinforced);
  ghost.original = managing;
  ghost.b.a = managing.a;
}
