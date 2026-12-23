// Run in a disposable browser profile on index.html, after the main menu appears.
// Creates a test slot. Accelerates travel and timers. All materials come from the world.
// The actions themselves use the same functions and inventory transactions as the interactive game.
(() => {
  const checks = [];
  function ok(test, label) {
    if (!test) throw Error(label + " · " + $("#toast").textContent);
    checks.push(label);
  }
  startGame(1, { story: 0, seed: 7681, title: "Проверка промысла" });
  let p = player;
  const go = (x, z, yaw = 0, pitch = -0.38) => {
    Object.assign(p, { x, z, y: elevation(x, z), yaw, pitch });
    stream(true);
    viewpoint(0.017);
    protection();
  };
  function finish() {
    let guard = 0;
    while (task && guard++ < 16) {
      let q = task;
      q.left = q.time * 0.4;
      impactTick(0.08);
      passTime(0.1, (q.time * 24) / world.day, false);
      task = null;
      q.done();
    }
    if (task) throw Error("Queue did not drain");
  }
  function make(t, n = 1, ingredient) {
    let i = recipes.findIndex((r, j) => r[0] === t && (!ingredient || r[2][ingredient]) && !canCraft(j));
    ok(i >= 0, "recipe " + t);
    craft(i, n);
    finish();
    ok(count(t) >= n, "crafted " + t);
  }
  const use = (t) => useItem(p.inv.findIndex((o) => o?.t === t));
  function mineNode(x, z, t) {
    go(x, z + 1.8);
    let o = nodes.find((a) => a.x === x && a.z === z);
    ok(o?.t === t, "node " + t);
    extract(o);
    ok(task?.node === o, "mining " + t);
    finish();
    ok(world.gone[o.key] && count(t), "dug " + t);
  }
  let c = world.niva;
  function gather(t, need) {
    go(1006, 184);
    while (count(t) < need) {
      let a =
        drops.find((o) => o.t === t) ||
        harvest.find((o) => o.t === t && !world.gone[o.key] && dist(o, start) < 33);
      ok(a, "available " + t);
      go(a.x, a.z + 1);
      let prev = count(t);
      pickup(a);
      ok(count(t) > prev, "picked " + t);
    }
  }
  function boot(leave, collect = []) {
    go(c.x, c.z + 2);
    storage = c.trunk;
    for (let t of leave) {
      selected = p.inv.findIndex((o) => o?.t === t);
      ok(selected >= 0, "own " + t);
      stash();
      ok(!count(t), "stashed " + t);
    }
    for (let t of collect) {
      takeStored(storage.store.findIndex((o) => o?.t === t));
      ok(count(t), "unloaded " + t);
    }
    resume();
  }
  function loadLog() {
    let log = drops.find((o) => o.t === "log");
    ok(log, "log drop");
    go(log.x, log.z + 1);
    pickup(log);
    ok(p.load?.t === "log", "log carried");
  }
  function build(t, x, z, a = 0) {
    go(x, z + 2.6, 0, (2.6 - 3.7) / 2.7);
    design(t, false);
    ghost.b.a = a;
    aimBuild();
    ok(ghost.ok, t + " at " + x + "," + z + " " + ghost.reason);
    construct();
    finish();
    let b = world.builds.at(-1);
    ok(b.t === t, "built " + t);
    return b;
  }
  make("pick0");
  use("pick0");
  mineNode(990, 182, "stone");
  ok(count("flint") === 2 && toolStack().q < 100, "durability");
  boot(["bread", "water", "bandage", "coat", "map", "compass", "watch"], ["metal", "kit"]);
  make("spade0");
  use("spade0");
  mineNode(991, 194, "clay");
  gather("stick", 9);
  make("slat");
  make("rope");
  build("table", 1007, 180);
  make("pick1");
  build("stove", 1011, 180);
  boot(["pick0", "spade0", "kit", "metal", "cloth"]);
  gather("stick", 1);
  use("pick1");
  for (let t of ["copperOre", "ironOre", "coal"]) {
    go(734, 417);
    let q = nodes.find((a) => a.t === t);
    ok(q, "geology " + t);
    mineNode(q.x, q.z, t);
  }
  go(1010.5, 181.2);
  make("copper");
  make("iron", 2);
  go(1007, 181.7);
  make("pick2");
  use("pick2");
  boot(["pick1", "copperOre", "coal"]);
  lightSwitch();
  mineNode(801, 672, "crystal");
  mineNode(803, 667, "crystal");
  mineNode(801, 668, "gem");
  ok(inMine(p) && p.light, "lit gallery");
  go(1000, 183.7);
  ok(interactTarget()?.text.includes("Лавка"), "shop prompt");
  market(1);
  for (let t of ["crystal", "gem"])
    trade(
      t,
      count(t),
      true,
      p.inv.findIndex((o) => o?.t === t),
    );
  let cash = world.wallet;
  trade("fuel", 1);
  trade("repairKit", 1);
  ok(cash >= 20 && world.wallet === cash - 20 && count("fuel") === 1 && count("repairKit") === 1, "trade");
  for (let level = 0; level < 4; level++) {
    world.level = level;
    ok(
      Object.keys(prices).every((t) => offerPrice(t, true) < offerPrice(t)),
      "prices " + level,
    );
  }
  world.level = 1;
  // Accelerate travel to the counter and collide with it using a real physics step.
  Object.assign(c, { x: 1000, z: 183.81, y: elevation(1000, 183.81), a: 0, v: 9, park: false });
  driveStep(c, { gas: 0, brake: 0, steer: 0, clutch: 0 }, 1 / 60);
  ok(c.damage > 0 && c.damage < 0.6, "impact");
  Object.assign(c, { x: 1020, z: 187.9, y: elevation(1020, 187.9), v: 0, park: true });
  go(1021, 190);
  use("fuel");
  finish();
  use("repairKit");
  finish();
  ok(c.fuel === 37 && c.damage === 0, "vehicle");
  boot(["pick2"], ["metal", "kit", "cloth"]);
  gather("stick", 2);
  gather("stone", 4);
  gather("fiber", 6);
  make("axe0");
  use("axe0");
  for (let j = 0; j < 2; j++) {
    go(910, 227);
    let tree = colliders.find((t) => dist(t, p) < 12 && t.type < 5 && !world.gone[t.key]);
    go(tree.x, tree.z + 1.4);
    extract(tree);
    finish();
    for (let i = 0; i < 16; i++) impactTick(0.1);
  }
  let bark = drops.find((o) => o.t === "bark");
  go(bark.x, bark.z + 1);
  pickup(bark);
  loadLog();
  go(c.x, c.z + 2);
  storage = c.trunk;
  selected = -1;
  stash();
  ok(c.trunk.store.some((o) => o?.t === "log") && !p.load, "log in trunk");
  resume();
  go(1007, 181.5);
  make("lining");
  gather("stick", 4);
  let base = build("base", 1008, 171);
  for (let i = 0; i < 2; i++) {
    loadLog();
    go(1007, 181.5);
    make("slat", 1, "log");
  }
  let wall = build("wall", 1008, 169.535);
  for (let x of [1006.535, 1009.465]) build("wall", x, 171);
  let door = build("door", 1008, 172.465);
  build("roof", 1008, 171);
  go(1008, 171);
  p.y = base.y;
  let prev = roomAt(p).seal;
  insulate(wall);
  resume();
  ok(wall.lined && roomAt(p).seal > prev, "insulation");
  door.open = true;
  ok(roomAt(p).seal < prev, "ventilation");
  door.open = false;
  let stove = world.builds.find((b) => b.t === "stove");
  homestead(10);
  ok(stove.fuel < 120, "fuel tick");
  let wallet = world.wallet;
  save();
  ok(validSave(saved), "valid V2");
  continueGame();
  ok(
    world.wallet === wallet &&
      world.niva.fuel === 37 &&
      world.niva.trunk.store.some((o) => o?.t === "log") &&
      world.builds.some((b) => b.lined) &&
      world.gone["vein:0"],
    "restored",
  );
  let legacy = structuredClone(world);
  for (let k of ["wallet", "skills", "shop", "damageMap", "awards", "pin", "caches"]) delete legacy[k];
  delete legacy.player.air;
  delete legacy.player.comfort;
  delete legacy.book.minerals;
  ok(validSave(legacy), "legacy V2");
  activate(legacy);
  ok(world.wallet === 0 && world.shop.day === -1 && player.comfort === 0, "migration");
  activate(structuredClone(saved));
  resetScene();
  pause();
  return {
    checks: checks.length,
    wallet,
    builds: world.builds.length,
    fuel: world.niva.fuel,
    retained: world.gone["vein:0"],
  };
})();
