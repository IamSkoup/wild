// Fast-forward travel and sleep in a throwaway profile. Use real dialogue callbacks.
(() => {
  let steps = 0;
  function ok(v, label) {
    if (!v) throw Error(label + " · " + storyHint() + " · " + $("#toast").textContent);
    steps++;
  }
  function warp(x, z, yaw = 0, pitch = -0.04) {
    Object.assign(player, { x, z, y: floorAt(x, z, 99), yaw, pitch });
    stream(true);
    viewpoint(0.02);
    protection();
  }
  function reply(i) {
    let b = screenEl.querySelector('[data-reply="' + i + '"]');
    ok(b, "dialogue " + i);
    b.click();
  }
  function finish() {
    ok(task, "missing task");
    let q = task;
    task = null;
    q.done();
  }
  startGame(1, { seed: 7681, story: 1, title: "Пролог" });
  keypress("use");
  ok(world.arrival === 18, "bus");
  warp(1013, 191, Math.atan2(busStop.x - 1013, 191 - busStop.z));
  focusObj = interactTarget();
  ok(focusObj?.text === "Расписание", "schedule");
  keypress("use");
  keys.up = keys.run = true;
  for (let i = 0; i < 6; i++) movement(0.08);
  journey(0.06);
  keys = {};
  inventory();
  resume();
  journey(0.05);
  ok(world.story === 2, "departure");
  talk(world.folk[0]);
  reply(0);
  reply(0);
  ok(world.story === 3 && screenMode === "map" && world.route.length === 3, "route");
  resume();
  warp(1090, 294);
  journey(0.05);
  ok(world.flags.bridge, "bridge");
  warp(1099.7, 515, PI / 2);
  operate(structures.find((s) => s.permanent && s.b.t === "door"));
  ok(world.door, "door");
  warp(1104, 515);
  journey(0.05);
  ok(world.story === 4, "lodge");
  operate(structures.find((s) => s.permanent && s.b.t === "chest"));
  takeStored(0);
  resume();
  keypress("slot1");
  keypress("slot2");
  lightSwitch();
  craft(0);
  finish();
  warp(1094, 517, 0, (2.6 - 3.7) / 2.7);
  design("seat", false);
  aimBuild();
  ok(ghost.ok, "bench blueprint " + ghost.reason);
  construct();
  finish();
  ok(nightReady(), "tutorial");
  warp(1106, 515);
  sleepFor(((1860 - (world.minutes % 1440)) % 1440 || 1440) / 60);
  for (let i = 0; i < 110 && sleeping; i++) simulate(0.1);
  ok(!dead && world.story === 5, "morning");
  talk(world.folk[0]);
  reply(2);
  ok(!world.story && world.flags.finished && saved.flags.finished, "free travel");
  pause();
  return { steps, completed: world.flags.finished, health: player.hp };
})();
