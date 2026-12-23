// Disposable profile only. Exercises road bounds, travel, deliveries and car upgrades.
(() => {
  const checks = [];
  function ok(v, label) {
    if (!v) throw Error(label + " " + $("#toast").textContent);
    checks.push(label);
  }
  startGame(1, { story: 0, seed: 7681, title: "Машинный двор" });
  let p = player,
    c = world.niva;
  const go = (x, z, pitch = -0.16) => {
    Object.assign(p, { x, z, y: elevation(x, z), yaw: 0, pitch });
    stream(true);
    viewpoint(0.02);
    protection();
  };
  const finish = () => {
    if (!task) throw Error("Missing task");
    let done = task.done;
    task = null;
    done();
  };
  const use = (t) => useItem(p.inv.findIndex((o) => o?.t === t));
  const openShop = () => {
    go(1000, 183.7);
    market(2);
  };
  // Check the complete footprint, including rotated rails and posts.
  let inspected = 0;
  for (let o of sceneryWalls) {
    let ground = elevation(o.x, o.z);
    if (o.y + o.h < ground || o.y - o.h > ground + 1.6) continue;
    inspected++;
    if (roadMargin(o.x, o.z) > hypot(o.w, o.d) + 0.03) continue;
    let nx = Math.ceil(o.w * 40),
      nz = Math.ceil(o.d * 40);
    for (let i = -nx; i <= nx; i++)
      for (let j = -nz; j <= nz; j++) {
        let x = (o.w * i) / nx,
          z = (o.d * j) / nz;
        if (roadMargin(o.x + x * cos(o.a) + z * sin(o.a), o.z + z * cos(o.a) - x * sin(o.a)) < 0)
          throw Error("Road blocked near " + o.x + " / " + o.z);
      }
  }
  ok(inspected > 100, "scenery");
  let stop = staticSeats[0];
  Object.assign(c, { x: stop.x, z: stop.z, y: stop.y });
  ok(nivaCrash(c, { x: c.x, z: c.z }), "occupied car position");
  checkPlacement();
  ok(!nivaCrash(c, { x: c.x, z: c.z }) && dist(c, stop) < 10, "safe recovery");
  let savedPosition = { x: c.x, z: c.z };
  checkPlacement();
  ok(dist(c, savedPosition) === 0, "no drift");
  go(802, 684);
  keys.up = true;
  for (let i = 0; i < 490 && p.z > 665; i++) movement(1 / 60);
  keys.up = false;
  velocity.setScalar(0);
  ok(inMine(p) && p.z < 666, "walk through mine");
  openShop();
  ok(world.shop.stock.pick3 === 0, "new player economy");
  let cash = world.wallet;
  orderAction("survey");
  resume();
  go(tower.x, tower.z + 3.6);
  let up = interactTarget();
  ok(up?.text.includes("Подняться"), "ladder prompt");
  up.act();
  viewpoint(0.03);
  fieldJourney();
  ok(world.shop.checked && world.flags.tower && p.y === ladderTop, "tower and survey");
  player.yaw = PI;
  viewpoint(0.03);
  let down = interactTarget();
  ok(down?.text.includes("Спуститься"), "descent prompt");
  down.act();
  ok(!blocked(p.x, p.z, p.y), "safe landing");
  openShop();
  orderAction("survey");
  ok(world.wallet === cash + 7, "paid once");
  orderAction("survey");
  ok(world.wallet === cash + 7, "no double payment");
  orderAction("freight");
  ok(count("parcel") === 1, "parcel");
  resume();
  storage = c.trunk;
  selected = p.inv.findIndex((o) => o?.t === "parcel");
  stash();
  resume();
  go(depots[0].x, depots[0].z + 5);
  fieldJourney();
  ok(!world.shop.checked, "no delivery on foot");
  Object.assign(c, { x: p.x, z: p.z, y: p.y });
  fieldJourney();
  ok(world.shop.checked && !c.trunk.store.some((o) => o?.t === "parcel"), "delivery in car");
  openShop();
  orderAction("freight");
  ok(world.wallet === cash + 22, "freight paid");
  trade("fuel", 1);
  trade("jerry", 1);
  resume();
  go(c.x + 2, c.z);
  c.fuel = 41;
  use("fuel");
  ok(!task && count("fuel") === 1, "no fuel lost when full");
  use("jerry");
  finish();
  use("fuel");
  finish();
  ok(c.fuel === 42 && c.can === 14 && c.canMax === 20, "reserve fuel");
  give(stack("winterKit"));
  use("winterKit");
  finish();
  ok(c.winterKit, "chains");
  world.rain = 1;
  serviceTick(c, 1);
  ok(c.wetGlass > 0.1, "rain");
  let shelter = { t: "carport", x: c.x, z: c.z, a: 0, y: c.y, store: [], hp: 100, on: true, id: id() };
  world.builds.push(shelter);
  c.wetGlass = 0;
  serviceTick(c, 1);
  ok(!c.wetGlass, "parked under cover");
  world.rain = 0;
  go(995, 176);
  ok(fallenTree({ x: 995, z: 174 }), "windfall generated");
  let b = world.windfall[0];
  ok(blocked(b.x, b.z, b.y), "trunk collision");
  save();
  ok(validSave(saved), "valid save");
  continueGame();
  c = world.niva;
  p = player;
  ok(
    c.can === 14 &&
      c.canMax === 20 &&
      c.winterKit &&
      world.windfall.length === 1 &&
      world.shop.completed.freight,
    "restore",
  );
  give(stack("axe0"));
  use("axe0");
  clearWindfall(world.windfall[0]);
  finish();
  ok(
    !world.windfall.length &&
      !blocked(b.x, b.z, b.y) &&
      world.drops.filter((o) => o.t === "log").length === 2,
    "clear obstruction",
  );
  world.level = 3;
  c.wear = 0.7;
  c.damage = 0.2;
  c.fuel = 1;
  p.injury = "Ушиб";
  serviceTick(c, 0.1);
  passTime(0.1, 1, false);
  ok(c.fuel === 42 && !c.wear && !c.damage && !p.injury, "creative");
  pause();
  return { checks: checks.length, inspected };
})();
