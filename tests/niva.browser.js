// Run in a disposable browser profile. Use the actual door transforms, input and saved world.
(() => {
  startGame(1, { story: 0, seed: 7681, title: "Нива · две двери" });
  const c = world.niva;
  let checks = 0;
  function ok(v, msg) {
    if (!v) throw Error(msg);
    checks++;
  }
  function press(code) {
    for (const type of ["keydown", "keyup"]) document.dispatchEvent(new KeyboardEvent(type, { code }));
  }
  function look(id) {
    niva.update(c, 1);
    const q = niva.targets.find((t) => t.out && t.id === id);
    camera.lookAt(q.p.clone().applyMatrix4(q.g.matrixWorld));
    focusObj = interactTarget();
    return focusObj?.car;
  }
  function approach(side) {
    const p = carPoint(c, side * 1.94, 0.63);
    Object.assign(player, p, { y: floorAt(p.x, p.z, c.y) });
    viewpoint(0.05);
  }
  for (const side of [1, -1]) {
    const door = side > 0 ? "right" : "left",
      seat = side > 0 ? "seatRight" : "seat";
    approach(side);
    ok(look(seat) !== seat, "closed door");
    ok(look(door) === door, "aim at " + door);
    press("KeyE");
    ok(c[door], "open " + door);
    approach(-side);
    ok(look(seat) !== seat, "wrong side");
    approach(side);
    ok(look(seat) === seat, "aim at " + seat);
    press("KeyE");
    ok(c.inside && !c[door] && c.cam === 0 && player.yaw === c.a, "driving from " + seat);
    if (side > 0) {
      press("KeyF");
      ok(!c.inside, "exit");
      if (c.left) carAction("left");
    }
  }
  const nearEdge = { x: 1313.89, z: 250, a: PI / 2 };
  ok(atMapEdge(nearEdge) && atMapEdge({ ...nearEdge, a: -PI / 2 }), "both bumpers");
  ok(!atMapEdge({ ...nearEdge, x: 1313 }) && !atMapEdge({ ...nearEdge, a: 0 }), "positive clearance");
  ok(atMapEdge({ ...nearEdge, x: 1314.3, a: 0 }), "side contact");
  const startPos = { ...c };
  press("KeyQ");
  ok(dist(startPos, c) === 0, "no shortcut from spawn");
  pause();
  const button = () =>
    [...document.querySelectorAll("button")].find((b) => b.textContent === "Вернуть Ниву на дорогу");
  ok(!button(), "no button inland");
  resume();
  function collision() {
    Object.assign(c, nearEdge, { y: elevation(nearEdge.x, nearEdge.z), park: false, v: 7 });
    Object.assign(player, { x: c.x, y: c.y, z: c.z, yaw: c.a });
    stream(true);
    driveTick(1 / 60);
    hud();
    ok(abs(c.v) < 0.01 && inside(c.x, c.z) && atMapEdge(c), "edge stops the car");
    ok($("#readout").textContent.includes("Граница карты"), "edge prompt");
  }
  collision();
  const before = structuredClone(c);
  press("KeyQ");
  // Closest segment runs from (1280,221) to (1274,302).
  const t = ((before.x - 1280) * -6 + (before.z - 221) * 81) / (6 ** 2 + 81 ** 2);
  const nearest = { x: 1280 - 6 * t, z: 221 + 81 * t };
  ok(dist(c, nearest) < 0.001 && road(c.x, c.z) < 0.6, "nearest road");
  ok(!atMapEdge(c) && c.inside && c.park && !c.gear && !c.v && !c.lateral && !c.yawRate, "stationary");
  ok(dist(c, player) === 0 && player.yaw === c.a && c.y === player.y, "driver moved too");
  ok(!nivaCrash(c, { x: c.x, z: c.z }) && !waterAt(c.x, c.z), "clear road");
  ok(
    c.fuel === before.fuel &&
      c.damage === before.damage &&
      c.odo === before.odo &&
      JSON.stringify(c.trunk) === JSON.stringify(before.trunk),
    "cargo, mileage and condition",
  );
  ok(validSave(saved) && dist(saved.niva, c) === 0, "autosaved");
  ok(!$("#readout").textContent.includes("Граница карты"), "prompt clears");
  collision();
  // Simulate a pre-existing obstruction at the closest point.
  walls.push({ ...nearest, y: elevation(nearest.x, nearest.z), w: 1, h: 2, d: 1, a: 0 });
  pause();
  ok(button(), "pause button available");
  button().click();
  ok(
    screenMode === "game" &&
      dist(c, nearest) > 2 &&
      dist(c, nearest) < 5 &&
      !nivaCrash(c, { x: c.x, z: c.z }),
    "safe alternative",
  );
  walls.pop();
  const dest = { ...c };
  continueGame();
  ok(world.niva.inside && dist(dest, world.niva) === 0 && world.niva.park, "reload");
  pause();
  return { checks };
})();
