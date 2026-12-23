// Run on index.html in a disposable profile after the main menu loads.
(() => {
  let checks = [];
  function ok(v, k) {
    if (!v) throw Error(k);
    checks.push(k);
  }
  startGame(1, { story: 0, seed: 7681, title: "Проверка столкновений" });
  let p = player;
  function go(x, z, yaw = 0, pitch = 0) {
    Object.assign(p, { x, z, y: elevation(x, z), yaw, pitch });
    stream(true);
    viewpoint(0.05);
    protection();
  }
  go(996, 189, PI / 2, -0.42);
  let wolf = world.animals.find((o) => o.t === "wolf");
  Object.assign(wolf, { x: 1004, z: 189, cool: 0 });
  animals(0.05);
  ok(wolf.state === "charge", "wolf pursues");
  for (let i = 0; i < 38; i++) animals(0.06);
  ok(p.hp < 100 && wolf.cool > 0, "attack and retreat");
  let hp = p.hp;
  world.niva.inside = true;
  wolf.x = p.x + 1;
  wolf.cool = 0;
  animals(0.1);
  ok(hp === p.hp && wolf.state !== "charge", "vehicle protection");
  world.niva.inside = false;
  world.level = 3;
  wolf.x = p.x + 1;
  animals(0.1);
  ok(hp === p.hp && wolf.state !== "charge", "creative protection");
  world.level = 1;
  wolf.x = 997.53;
  wolf.z = 189;
  wolf.cool = 0;
  animals(0.01);
  punch();
  punchTick(0.19);
  fistPose();
  ok(swing.hit && fists.visible && wolf.hp === 3, "fist contact");
  punchTick(0.1);
  ok(wolf.hp === 3, "one impact per swing");
  punchTick(0.3);
  wolf.x = 1016;
  let n = world.folk[0];
  Object.assign(n, { x: 997.5, z: 189, trust: 2 });
  moveFolk(0.01);
  viewpoint(0.1);
  resolvePunch();
  ok(n.trust === 1 && n.recoil > 0, "NPC reacts");
  let b = { t: "wall", a: PI / 2, x: 996.75, y: p.y, z: 189, hp: 100, on: true, store: [], id: id() };
  world.builds.push(b);
  rebuild();
  resolvePunch();
  ok(b.hp === 96 && n.trust === 1, "wall blocks punch");
  ok(blocked(b.x, b.z, b.y), "player blocked by wall");
  ok(nivaCrash({ ...world.niva, a: PI / 2, y: p.y }, { x: b.x - 1.45, z: b.z }), "car blocked by wall");
  world.builds = [];
  rebuild();
  go(busStop.x, busStop.z - 2);
  let seat = staticSeats[0];
  sitAt(seat);
  ok(seatMotion, "stop seat");
  for (let i = 0; i < 15; i++) seatTick(0.05);
  ok(sitting && dist(p, seat) < 0.6 && eye > 1.2, "seat height");
  standUp();
  for (let i = 0; i < 15 && seatMotion; i++) seatTick(0.05);
  ok(!sitting && !blocked(p.x, p.z, p.y), "stand up");
  go(870, 211);
  castLine();
  ok(fishing, "cast");
  fishing.t = fishing.bite;
  keypress("snapShot");
  ok(count("pike") + count("fish") + count("bream") === 1, "catch");
  go(910, 227);
  let tr = colliders.find((t) => dist(p, t) < 10 && t.type < 5);
  give(stack("axe0"));
  useItem(p.inv.findIndex((o) => o?.t === "axe0"));
  go(tr.x, tr.z + 1.6);
  extract(tr);
  task.left = 1;
  impactTick(0.1);
  ok(world.damageMap[tr.key], "tree scar");
  let done = task.done;
  task = null;
  done();
  for (let i = 0; i < 16; i++) impactTick(0.1);
  ok(!colliders.some((t) => t.key === tr.key) && world.drops.some((o) => o.t === "log"), "tree falls");
  go(1008, 177);
  let plot = {
    t: "plot",
    x: 1008,
    y: p.y,
    z: 175,
    hp: 100,
    store: [],
    a: 0,
    planted: true,
    growth: 0,
    water: 360,
  };
  let barrel = { ...plot, t: "barrel", x: 1010, water: 0 },
    fire = { ...plot, t: "campfire", x: 1009, on: true, fuel: 110 };
  world.builds = [plot, barrel, fire];
  rebuild();
  protection();
  lampUpdate();
  ok(heated && flameSets.length, "campfire warmth");
  world.rain = 0.9;
  homestead(150);
  ok(!fire.on && barrel.water >= 1 && plot.growth > 0, "burnout, rainfall, plants");
  world.season = 3;
  world.minutes = 126;
  world.wind = 0.95;
  world.rain = 0.3;
  for (let i = 0; i < 90; i++) temperature(1, false);
  ok(p.air < 0 && p.temp < 35, "cold");
  world.season = 1;
  world.minutes = 850;
  world.wind = 0.1;
  world.rain = 0;
  p.gear.parka = 1;
  for (let i = 0; i < 235; i++) temperature(1, true);
  ok(p.temp > 38.5, "heat");
  world.level = 3;
  for (let t of Object.keys(plans)) {
    design(t, false);
    cancelGhost();
  }
  passTime(0.1, 1, false);
  ok(p.temp === 36.6 && p.wet === 0 && p.hp === 100, "creative reset");
  ok(
    Object.keys(items).every((t) => models[t].children.length > 0 && icons[t]),
    "models",
  );
  ok(
    roadObjects.every((b) => roadMargin(b.x, b.z) >= b.r),
    "road margins",
  );
  pause();
  return { checks: checks.length, items: Object.keys(items).length, plans: Object.keys(plans).length };
})();
