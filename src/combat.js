// First-person strikes are resolved at the contact frame, independently of the E interaction target.
const fists = new T.Group();
const sleeves = [],
  armAxis = V(0, 1, 0);
camera.add(fists);
for (let s of [-1, 1]) {
  let f = new T.Group();
  fists.add(f);
  tube(f, "rubber", 0, 0.005, 0.075, 0.078, 0.061).rotation.x = PI / 2;
  tube(f, tan, 0, 0.005, 0.058, 0.079, 0.005).rotation.x = PI / 2;
  oval(f, "darkwood", 0, 0, -0.012, 0.077, 0.068, 0.097);
  for (let i = 0; i < 4; i++) {
    oval(f, "darkwood", s * (i - 1.5) * 0.033, 0.019, -0.077, 0.023, 0.046, 0.043);
    oval(f, "rubber", s * (i - 1.5) * 0.033, -0.009, -0.082, 0.021, 0.028, 0.039);
  }
  oval(f, "darkwood", -0.058 * s, -0.008, -0.043, 0.034, 0.031, 0.063).rotation.y = 0.64 * s;
}
for (let s of [-1, 1]) {
  let sleeve = tube(fists, "green", 0, 0, 0, 0.079, 1);
  sleeves.push({ sleeve, shoulder: V(0.31 * s, -0.46, 0.07), wrist: V() });
}
fists.visible = false;
let swing = null,
  leftPunch = false,
  hitFlash = 0;
function readyToPunch() {
  return (
    screenMode === "game" &&
    !dead &&
    !photoMode &&
    !world.niva.inside &&
    !sleeping &&
    !trial &&
    !(world.story === 1 && world.arrival < 18)
  );
}
function punch() {
  if (!readyToPunch() || swing) return;
  if (task) refund();
  if (fishing) fishing = null;
  leftPunch = !leftPunch;
  swing = { age: 0, hit: false, duration: player.st < 6 ? 0.68 : 0.43 };
  if (!creative()) player.st = max(0, player.st - 4.5);
  sound("dig_snappy", 0.17);
}
function punchTick(dt) {
  if (!readyToPunch()) {
    swing = null;
    fists.visible = false;
    return;
  }
  if (!swing && (keys.strike || keys.fists)) punch();
  hitFlash = max(0, hitFlash - dt);
  $("#aim").classList.toggle("impact", hitFlash > 0);
  if (!swing) return;
  swing.age += dt;
  let f = swing.age / swing.duration;
  if (!swing.hit && f >= 0.39) {
    swing.hit = true;
    resolvePunch();
  }
  if (f >= 1) swing = null;
}
function fistPose() {
  fists.visible = !!swing && readyToPunch();
  if (!fists.visible) return;
  hand.visible = false;
  let u = swing.age / swing.duration,
    hit = smooth(0, 0.44, u) * (1 - smooth(0.44, 1, u));
  for (let i = 0; i < 2; i++) {
    let s = i ? 1 : -1,
      f = fists.children[i],
      a = (i === 0) === leftPunch ? hit : 0;
    f.position.set(s * (0.215 - 0.18 * a), -0.263 + 0.078 * hit + 0.131 * a, -0.386 - 0.4 * a);
    f.rotation.set(-0.26 + 0.18 * a, 0.38 * s * a, -s * (0.29 + 0.58 * a), "YXZ");
    const { sleeve, shoulder, wrist } = sleeves[i];
    wrist.set(0, 0.005, 0.067).applyQuaternion(f.quaternion).add(f.position);
    sleeve.position.lerpVectors(shoulder, wrist, 0.5);
    sleeve.scale.y = wrist.distanceTo(shoulder);
    sleeve.quaternion.setFromUnitVectors(armAxis, wrist.sub(shoulder).normalize());
  }
}
function resolvePunch() {
  let origin = camera.position,
    dir = camera.getWorldDirection(V()),
    ray = new T.Ray(origin, dir);
  let closest = 2.18,
    hit = null;
  function test(type, target, x, y, z, w, h, d, a = 0) {
    let local = new T.Ray(
      origin
        .clone()
        .sub(V(x, y, z))
        .applyAxisAngle(V(0, 1, 0), -a),
      dir.clone().applyAxisAngle(V(0, 1, 0), -a),
    );
    let at = local.intersectBox(new T.Box3(V(-w, -h, -d), V(w, h, d)), V());
    if (!at) return;
    let r = local.origin.distanceTo(at);
    if (r < closest) {
      hit = { type, target };
      closest = r;
    }
  }
  for (let q of walls)
    if (abs(q.x - player.x) < q.w + q.d + 3 && abs(q.z - player.z) < q.d + q.w + 3)
      test("wall", q.b, q.x, q.y, q.z, q.w, q.h, q.d, q.a);
  for (let t of colliders)
    if (dist(t, player) < 3 && !world.gone[t.key]) test("tree", t, t.x, t.y + 2, t.z, t.r, 2, t.r);
  for (let o of nodes)
    if (dist(o, player) < 3 && !world.gone[o.key]) test("rock", o, o.x, o.y + 0.31, o.z, 0.61, 0.36, 0.57);
  for (let o of world.animals) {
    if (dist(o, player) > 3 || !fauna.has(o.id)) continue;
    let q = fauna.get(o.id).position,
      r = ["boar", "wolf", "deer"].includes(o.t) ? 0.49 : 0.26;
    test("animal", o, q.x, q.y + r, q.z, r, r + 0.11, r * 1.5, o.a);
  }
  for (let n of world.folk)
    if (dist(n, player) < 3 && people.has(n.i))
      test("folk", n, n.x, floorAt(n.x, n.z, 99) + 0.94, n.z, 0.31, 0.94, 0.31);
  for (let list of [harvest, drops])
    for (let o of list)
      if (dist(o, player) < 3 && (!o.key || !world.gone[o.key]))
        test("loose", o, o.x, o.y + 0.12, o.z, bulky.includes(o.t) ? 1 : 0.21, 0.22, 0.23, o.m.rotation.y);
  let c = world.niva;
  if (dist(c, player) < 5) test("car", c, c.x, c.y + 0.89, c.z, 0.84, 0.79, 1.86, -c.a);
  for (let s of structures)
    if ((bases.includes(s.b.t) || cover.includes(s.b.t)) && dist(s.b, player) < 5) {
      let b = s.b;
      test("wall", b, b.x, b.y + (cover.includes(b.t) ? 2.66 : -0.08), b.z, 1.52, 0.085, 1.52);
    }
  if (!hit) {
    let point = ray.at(closest, V());
    if (point.y > floorAt(point.x, point.z, player.y)) return;
    hit = { type: "ground", target: point };
  }
  let { type, target: o } = hit;
  hitFlash = 0.14;
  sound(
    type === "car" || type === "rock"
      ? "dug_metal"
      : type === "ground"
        ? "dirt"
        : type === "animal" || type === "folk"
          ? "grass"
          : "wood",
    0.54,
  );
  if (type === "animal") {
    o.stagger = 0.5;
    o.provoked = world.elapsed + 14;
    encounter(o, true);
  } else if (type === "folk") {
    o.trust = max(-3, (o.trust || 0) - 1);
    o.pause = 3;
    o.recoil = 0.55;
    world.line = o.name + " · Эй! Полегче.";
    world.lineTo = world.elapsed + 2;
  } else if (type === "car") {
    if (!creative()) c.damage = clamp(c.damage + 0.003);
  } else if (type === "wall" && world.builds.includes(o)) {
    o.hp = max(1, o.hp - 4);
    toast(plans[o.t][0] + " · " + Math.ceil(o.hp) + " ед.");
  } else if (type === "loose" && !o.fruit) {
    let x = o.x + dir.x * 0.77,
      z = o.z + dir.z * 0.77;
    if (!inside(x, z) || blocked(x, z, o.y) || inNiva(x, z, o.y, 0.19)) return;
    if (o.key) {
      world.gone[o.key] = 1;
      o.m.removeFromParent();
      dropAt(stack(o.t, o.n, o.q), x, z);
    } else {
      let b = world.drops.find((a) => a.id === o.id);
      if (b) {
        Object.assign(b, { x, z, y: floorAt(x, z, o.y) });
        refreshDrops();
      }
    }
  } else if (type === "rock" || type === "tree") toast(needFor(o));
  let at = ray.at(closest, V());
  if (type !== "animal" && type !== "folk")
    for (let i = 0; i < 5; i++) {
      let m = faceted(scene, type === "rock" ? "rock" : tan, at.x, at.y, at.z, 0.024, 0.016, 0.021);
      chips.push({ m, v: V(Math.random() - 0.5, Math.random() * 1.4, Math.random() - 0.5), age: 0 });
    }
}
function pursuit(o, d, dt, skip) {
  if (!["wolf", "boar", "fox"].includes(o.t)) return false;
  let p = player,
    provoked = o.provoked > world.elapsed,
    wolf = o.t === "wolf",
    boar = o.t === "boar";
  let range = provoked ? 21 : wolf ? (daylight() < 0.4 ? 24 : 15) : boar ? 6 : 0;
  if (o.state === "charge" && range) range += 6;
  let y = floorAt(o.x, o.z, p.y);
  if (
    !playing ||
    creative() ||
    world.niva.inside ||
    p.perch ||
    p.flying ||
    trial?.tree ||
    sleeping ||
    skip ||
    world.story === 1 ||
    o.cool > 0 ||
    o.stagger > 0 ||
    d > range * [0.72, 1, 1.22][world.level] ||
    abs(y - p.y) > 2.3 ||
    occluded(o.x, y + 0.76, o.z) ||
    (!provoked && heated && fireVolume > 0.45)
  ) {
    o.warning = 0;
    if (o.state === "charge") {
      o.state = "flee";
      o.a += PI;
      o.next = 1;
    }
    return false;
  }
  if (!o.warning) {
    sound(wolf ? "wolves" : boar ? "mobs_pig_angry" : "grass", 0.65, o, "fauna");
    toast(species[o.t][0] + " · рядом!");
  }
  o.warning = (o.warning || 0) + dt;
  return true;
}
