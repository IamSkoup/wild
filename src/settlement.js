let busStop,
  seatMotion = null;
const roadObjects = [],
  staticSeats = [],
  abandoned = [];
function verge(x, z, w, d, a = 0, face = true) {
  // The signed margin is bounded by the road distance. Test the entire circumscribed disk first.
  const r = hypot(w, d) + 0.19;
  let best,
    score = Infinity;
  for (let i = 0; i <= 30; i += 0.5) {
    for (let j = 0; j < 32; j++) {
      let u = x + i * sin((j * PI) / 16),
        v = z + i * cos((j * PI) / 16);
      if (
        roadMargin(u, v) < r ||
        waterAt(u, v) ||
        !inside(u, v) ||
        slope(u, v) > 0.48 ||
        roadObjects.some((o) => dist(o, { x: u, z: v }) < o.r + r)
      )
        continue;
      let value = i + abs(roadMargin(u, v) - r) * 0.36 + slope(u, v) * 3;
      if (value >= score) continue;
      let dir = Math.atan2(road(u - 0.6, v) - road(u + 0.6, v), road(u, v - 0.6) - road(u, v + 0.6));
      best = { x: u, z: v, a: face ? dir : a, r, w, d, y: elevation(u, v) };
      score = value;
    }
    if (best && i > score) break;
  }
  if (!best) throw Error("Нет свободной обочины " + x + " / " + z);
  roadObjects.push(best);
  return best;
}
function roadSign(text, x, z, stop = false) {
  let q = verge(x, z, stop ? 1.91 : 1.04, stop ? 1.52 : 0.23);
  let g = groupAt(q.x, q.z, q.y);
  g.rotation.y = q.a;
  function part(m, x, y, z, w, h, d) {
    box(g, m, x, y, z, w, h, d);
    let a = q.a;
    sceneryWalls.push({
      x: q.x + x * cos(a) + z * sin(a),
      z: q.z + z * cos(a) - x * sin(a),
      y: q.y + y,
      w: w / 2,
      h: h / 2,
      d: d / 2,
      a,
      b: g,
    });
  }
  let y = stop ? 2.05 : 1.63;
  for (let s of stop ? [-1.29, 1.29] : [0]) part(stop ? "steel" : "bark", s, 1, -0.15, 0.13, 2.52, 0.13);
  part("plank", 0, y, -0.15, stop ? 2.82 : 1.91, 0.56, 0.13);
  let paint = labelMaterial(text, stop ? "#214451" : "#254735", "#fff2c9");
  for (let side of [-1, 1])
    box(g, paint, 0, y, -0.15 + side * 0.071, stop ? 2.79 : 1.86, 0.51, 0.018).rotation.y =
      side < 0 ? PI : 0;
  if (stop) {
    busStop = q;
    box(g, "rock", 0, -0.1, 0.18, 3.56, 0.28, 2.45);
    box(g, enamel, 0, 2.45, 0.11, 3.29, 0.135, 1.96).rotation.x = -0.09;
    for (let i = 0; i < 6; i++) part("plank", 0, 0.29 + 0.246 * i, -0.24, 2.56, 0.226, 0.088);
    staticSeats.push({
      t: "seat",
      x: q.x + 0.37 * sin(q.a),
      z: q.z + 0.37 * cos(q.a),
      y: q.y + 0.04,
      a: q.a,
    });
  }
}
function inMine(p) {
  return abs(p.x - mine.x) < 3.05 && p.z > 663 && p.z < 680 && p.y < 25.7;
}
function fieldSites() {
  for (let [x, z] of [
    [380, 722],
    [867, 224],
    [666, 698],
    [1115, 527],
  ]) {
    let b = verge(x, z, 1.27, 0.84);
    staticSeats.push({ ...b, t: "seat" });
    box(groupAt(b.x, b.z, b.y), "rock", 0, -0.09, 0, 2.38, 0.19, 1.58).rotation.y = b.a;
  }
  let g = groupAt(trader.x, trader.z);
  solid(g, 0, 1.25, -1.65, 5.1, 2.7, 0.21);
  for (let s of [-1, 1]) {
    solid(g, 2.43 * s, 1.25, 0, 0.2, 2.69, 3.5);
    solid(g, s * 1.96, 1.3, 1.67, 1.05, 2.6, 0.2);
    box(g, enamel, 1.34 * s, 3.01, 0, 2.95, 0.15, 4.45).rotation.z = -s * 0.27;
  }
  solid(g, 0, 0.49, 1.62, 3, 0.98, 0.46, "darkwood");
  box(g, labelMaterial("ЛАВКА   •   КАПАНИ", "#29514b", "#ffebc3"), 0, 2.36, 1.81, 4.61, 0.62, 0.1);
  for (let i = 0; i < 6; i++) {
    let m = models[["tin", "fuel", "berry", "water", "lamp", "tin"][i]].clone();
    m.position.set(i * 0.43 - 1, 0.99, 1.64);
    g.add(m);
  }
  let store = groupAt(1160, 580);
  for (let x of [-3, 3]) solid(store, x, 1.44, 0, 0.21, 3.1, 6, "steel");
  solid(store, 0, 1.44, -3, 6, 3.1, 0.17, "steel");
  box(store, "darkwood", 0, 3, 0, 6.8, 0.18, 6.65);
  for (let i = 0; i < 3; i++) solid(store, -1.9 + i * 1.5, 0.53, -1.7, 1.28, 1.12, 1.21);
  abandoned.push({ x: 1160, z: 578.9 });
  // The gallery follows the lowered terrain. The roof is walkable from the ridge.
  let gallery = groupAt(802, 675, 0);
  for (let z = 664; z <= 680; z++) {
    let y = elevation(802, z);
    for (let s of [-1, 1]) {
      solid(gallery, s * 3.04, y + 2, z - 675, 0.72, 5.5, 1.16, "rock");
      oval(gallery, "rock", s * 3.1, y + 1.61, z - 675, 0.74, 2.59, 1.03);
      if (z % 4 === 0) solid(gallery, s * 2.3, y + 1.45, z - 675, 0.26, 3.16, 0.26, "bark");
    }
    box(gallery, "rock", 0, y + 4.37, z - 675, 6.4, 2.38, 1.32);
    walkways.push({ x: 802, z, w: 6.4, d: 1.08, y: y + 5.56 });
    if (z % 4 === 0) solid(gallery, 0, y + 3.02, z - 675, 5.6, 0.26, 0.3, "bark");
  }
  solid(gallery, 0, elevation(802, 664) + 2, -11, 6, 5, 0.38, "rock");
  box(
    gallery,
    labelMaterial("ШТОЛЬНЯ  № 4", "#48372a", "#f7dfb3"),
    0,
    elevation(802, 680) + 3.6,
    5.74,
    3,
    0.61,
    0.12,
  );
}
function checkPlacement(onLoad = true) {
  // Recheck all fixed roadside bounds when a save is loaded. Leave player-built barricades intact.
  for (let o of roadObjects) if (roadMargin(o.x, o.z) < o.r - 0.001) throw Error("Проверка обочины");
  let p = player,
    c = world.niva;
  if (
    !p.flying &&
    !p.perch &&
    abs(p.x - 736.7) < 2.45 &&
    abs(p.z - 404) < 2.45 &&
    abs(p.y - (elevation(736.7, 404) + 11)) < 0.6 &&
    floorAt(p.x, p.z, p.y) < p.y - 5
  ) {
    Object.assign(p, { x: tower.x, y: ladderTop, z: tower.z + 1 });
  }
  // Relocate only a stationary vehicle overlapping a new solid after loading an old world.
  if (onLoad && playing && c.park && !c.run && abs(c.v) < 0.01 && nivaCrash(c, { x: c.x, z: c.z })) {
    search: for (let r = 0.45; r < 10; r += 0.45)
      for (let a = 0; a < tau; a += PI / 12) {
        let x = c.x + r * sin(a),
          z = c.z + r * cos(a),
          y = floorAt(x, z, c.y);
        if (
          !inside(x, z) ||
          abs(y - c.y) > 1.1 ||
          slope(x, z) > 0.35 ||
          waterAt(x, z) ||
          nivaCrash({ ...c, y }, { x, z })
        )
          continue;
        Object.assign(c, { x, z, y });
        if (c.inside) Object.assign(p, { x, z, y });
        niva.update(c, 0);
        break search;
      }
  }
  if (world.niva.inside || p.flying || p.perch || (world.story === 1 && world.arrival < 18)) return;
  if (!blocked(p.x, p.z, p.y) && !inNiva(p.x, p.z, p.y, 0.21)) return;
  for (let r = 0.36; r < 8; r += 0.29)
    for (let a = 0; a < tau; a += PI / 12) {
      let x = p.x + r * sin(a),
        z = p.z + r * cos(a),
        y = floorAt(x, z, p.y);
      if (
        inside(x, z) &&
        !blocked(x, z, y) &&
        !inNiva(x, z, y, 0.22) &&
        abs(y - p.y) < 1 &&
        !waterAt(x, z)
      ) {
        Object.assign(p, { x, z, y });
        return;
      }
    }
}
function sitAt(b) {
  if (seatMotion || player.load || swim) return toast("Освободите руки и встаньте на землю");
  let p = player,
    a = b.a || 0,
    off = b.t === "chair" ? 0.03 : 0.065;
  let [u] = localXZ(b, p.x, p.z),
    side = b.t === "chair" ? 0 : clamp(u, -0.55, 0.55);
  let x = b.x + sin(a) * off + cos(a) * side,
    z = b.z + cos(a) * off - sin(a) * side;
  if (blocked(x, z, b.y, b) || inNiva(x, z, b.y, 0.22)) return toast("Место занято");
  let yaw = PI - a - p.yaw;
  seatMotion = {
    b,
    from: { x: p.x, y: p.y, z: p.z, yaw: p.yaw },
    to: { x, y: b.y, z },
    t: 0,
    delta: Math.atan2(sin(yaw), cos(yaw)),
    height: b.t === "chair" ? 1.23 : 1.265,
  };
  velocity.setScalar(0);
  running = crouch = false;
  sitting = true;
  if (dist(b, bench) < 2) world.flags.sat = true;
  toast("Встать · " + keyLabel("use") + " или движение");
}
function standUp() {
  let s = seatMotion;
  if (!s || s.out) return;
  s.out = true;
  s.t = 1;
  s.to = { x: player.x, y: player.y, z: player.z };
}
function seatTick(dt) {
  let s = seatMotion;
  if (keys.up || keys.back || keys.left || keys.right) standUp();
  let before = smooth(0, 1, s.t);
  s.t = clamp(s.t + (s.out ? -1 : 1) * dt * 1.85);
  let a = smooth(0, 1, s.t);
  for (let k of ["x", "y", "z"]) player[k] = mix(s.from[k], s.to[k], a);
  if (!s.out) player.yaw += (a - before) * s.delta;
  eye = mix(1.63, s.height, a);
  if (s.out && !s.t) {
    seatMotion = null;
    sitting = false;
    checkPlacement(false);
  } else if (!s.out) player.st = min(STAMINA, player.st + dt * (15 + shelter * 5) * thermalRegen());
  return false;
}
