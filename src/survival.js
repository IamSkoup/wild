let sleeping = 0,
  napTotal = 0,
  onBed = false,
  running = false,
  crouch = false,
  swim = false,
  submerged = 0,
  velocity = V(),
  vy = 0,
  landed = true,
  stride = 0,
  stepAt = 0,
  trialDelay = 0,
  eye = 1.61;
function hurt(hp, reason, injure = false) {
  if (creative()) return;
  if (dead) return;
  let p = player;
  p.hp = max(0, p.hp - hp * [0.68, 1, 1.34][world.level]);
  if (injure) {
    p.injury = choose(["Ушиб", "Растяжение", "Травма ноги"]);
    p.injuryTime = 180 + Math.random() * 190;
    toast(p.injury);
  }
  if (!p.hp) die(reason);
}
function die(reason) {
  if (creative()) return;
  if (dead) return;
  dead = true;
  playing = false;
  screenMode = "death";
  sleeping = 0;
  task = trial = null;
  cancelGhost();
  keys = {};
  document.exitPointerLock?.();
  $("#screen").innerHTML = "";
  $("#screen").className = "death";
  $("#hud").hidden = true;
  $("#toast").style.opacity = 0;
  $("#save").classList.remove("lit");
  if (master) master.gain.value = 0;
  let record = {
    ...stats,
    time: world.elapsed,
    days: floor((world.minutes - 456) / 1440),
    area: Object.keys(world.visited).length,
    level: world.level,
    reason,
  };
  records.push(record);
  records.sort((a, b) => b.time - a.time);
  records = records.slice(0, 12);
  localStorage.setItem("wk2-records", JSON.stringify(records));
  persist(null);
  setTimeout(() => deathPanel(record), 3000);
}
function climate(dt) {
  let w = world;
  if (w.minutes > w.changeAt) {
    w.changeAt = w.minutes + 65 + Math.random() * 200;
    w.weather = choose(
      [
        [0, 0, 1, 1, 2, 3, 7, 8],
        [0, 1, 1, 2, 3, 4, 5, 6, 7, 8],
        [0, 1, 2, 3, 4, 4, 5, 6, 7, 8, 6],
      ][creative() ? 1 : w.level],
    );
  }
  if (w.story === 3)
    w.weather =
      w.flags.patrol && !w.flags.photoWalk
        ? (w.flags.negatives || 0) > 1
          ? 2
          : 1
        : dist(player, house) < 133
          ? 4
          : player.z > 267
            ? 3
            : 2;
  if (w.story === 4) w.weather = 4;
  if (w.story === 5) w.weather = 1;
  if (w.season === 3 && w.weather < 9)
    w.weather =
      weatherList[w.weather][1] > 0.65
        ? 10
        : weatherList[w.weather][1] > 0
          ? 9
          : w.weather === 7
            ? 11
            : w.weather;
  if (w.autoSeason && w.minutes >= w.nextSeason) setSeason((w.season + 1) % 4);
  let a = weatherList[w.weather];
  for (let [i, k] of ["cloud", "rain", "wind", "mist"].entries()) w[k] = mix(w[k], a[i], 1 - exp(-dt / 7.6));
  w.wet = clamp(w.wet + dt * ((w.season === 3 ? 0 : w.rain * 0.025) - 0.0008 - 0.0027 * daylight()));
  if (w.weather === 6 && Math.random() < 0.046 * dt && !sleeping) {
    flash = 3;
    setTimeout(() => sound("lightning_thunder", 0.72, null, "nature"), 550);
  }
}
function organism(dt, minutes, active) {
  let p = player,
    w = world,
    day = daylight(),
    burden = weight() / limit(),
    coef = [0.19, 0.78, 1.34][w.level] * (w.pressure || 1);
  let strain = active
    ? (running ? 2.34 : swim ? 2.06 : 1.22) + burden * 0.58 + (slowGround ? 0.53 : 0)
    : sleeping
      ? 0.53
      : 0.94;
  let air = [6, 11, 4, -5][w.season] + day * (w.season === 3 ? 6 : 14) - w.rain * 7 - w.wind * 4;
  p.wet = clamp(
    p.wet +
      minutes *
        (swim
          ? 22
          : w.rain && !roofed
            ? w.rain * (p.gear.coat ? 0.39 : 1.2)
            : heated
              ? -2.3
              : -0.23 - day * 0.28),
    0,
    100,
  );
  let comfort =
    36.64 +
    min(0, air - (roofed ? 4 : 14)) * 0.089 -
    (p.wet / 100) * 1.96 -
    w.wind * (1 - shelter) * 0.46 +
    (heated ? 1 : 0) +
    (p.gear.coat ? 1.16 : 0) +
    (running ? 0.53 : 0) +
    (day > 0.96 && p.gear.coat ? 0.9 : 0);
  p.temp = mix(p.temp, clamp(comfort, 32, 39.8), 1 - exp(-minutes / 57));
  p.food = max(0, p.food - minutes * 0.054 * strain * coef);
  p.water = max(0, p.water - minutes * (0.066 + max(0, air - 19) * 0.0027) * strain * coef);
  let rest =
    (onBed ? 1.24 : count("mat") ? 0.94 : 0.67) *
    (roofed ? 1 : 0.77) *
    (p.temp < 35 || p.food < 18 ? 0.52 : 1);
  p.tired = clamp(
    p.tired +
      minutes *
        (sleeping ? -0.18 * rest : sitting ? -0.094 : crouch && !active ? -0.042 : 0.055 * strain * coef),
    0,
    100,
  );
  if (p.injuryTime > 0) {
    p.injuryTime -= minutes * (sleeping ? 2 : 1);
    if (p.injuryTime <= 0) p.injury = "";
  }
  if (!p.water) hurt(minutes * 0.56, "Обезвоживание");
  else if (!p.food) hurt(minutes * 0.31, "Истощение");
  else if (p.temp < 34.55) hurt(minutes * 0.43, "Переохлаждение");
  else if (p.temp > 38.6) hurt(minutes * 0.21, "Перегрев");
  else if (p.food > 44 && p.water > 34) p.hp = min(100, p.hp + minutes * (sleeping ? 0.082 : 0.018));
  if (p.light) {
    p.charge = max(0, p.charge - dt);
    if (p.charge === 0) {
      p.light = false;
      toast("Фонарь разрядился");
    }
  }
  if (sleeping) p.st = STAMINA;
}
function passTime(dt, mins, active) {
  let w = world,
    old = w.minutes;
  w.minutes += mins;
  if (floor(old / 1440) < floor(w.minutes / 1440)) stats.nights++;
  climate(sleeping ? mins * 0.24 : dt);
  if (creative()) {
    Object.assign(player, {
      hp: 100,
      st: STAMINA,
      food: 100,
      water: 100,
      temp: 36.6,
      tired: 0,
      wet: 0,
      charge: 720,
    });
    return;
  }
  organism(dt, mins, active);
  spoil(mins);
  for (let b of w.builds) b.hp = max(0, b.hp - mins * (0.003 + w.rain * 0.008));
  let broken = w.builds.filter((b) => b.hp <= 0);
  if (broken.length) {
    for (let a of broken) for (let o of a.store) if (o) dropAt(o, a.x, a.z);
    w.builds = w.builds.filter((b) => b.hp > 0);
    for (let b of w.builds) if (b.parent && broken.some((o) => o.id === b.parent)) b.hp = 0;
    rebuild();
    toast("Изношенная постройка разрушена");
  }
}
function beginTask(name, time, done, cost) {
  if (creative()) {
    done();
    sound("place_node");
    return;
  }
  task = { name, time, left: time, done, cost };
  sound("dig_choppy", 0.55);
}
function refund() {
  if (task) {
    for (let [t, n] of Object.entries(task.cost)) give(stack(t, n), true);
    task = null;
  }
}
function sleepFor(h) {
  onBed = !!nearBuild("bed");
  sleeping = napTotal = h * 60;
  player.light = false;
  resume();
  keys = {};
}
function danger(type) {
  if (creative()) return;
  if (type === "swamp" && waterAt(safePoint.x, safePoint.z)) {
    let p = ponds[1];
    safePoint = { x: p.x - 25, z: p.z };
  }
  trial = { type, left: type === "swamp" ? 6 : 1.85, count: 0, need: type === "swamp" ? 9 : 1 };
  trialDelay = now + 6;
  sound("big_splash", type === "swamp" ? 0.62 : 0.12);
}
function resolveTrial(ok) {
  let p = player,
    t = trial.type;
  trial = null;
  if (t === "swamp") {
    if (!ok) return die("Затянуло в трясину");
    p.x = safePoint.x;
    p.z = safePoint.z;
    p.y = elevation(p.x, p.z);
    p.wet = 100;
    p.st = 15;
    toast("Удалось выбраться на берег");
  } else if (!ok) {
    p.y += 1.24;
    vy = -5.4;
    landed = false;
    hurt(24, "Падение со скал", true);
  } else toast("Равновесие восстановлено");
}
let slowGround = false,
  exhausted = false;
function movement(dt) {
  if (trial?.tree || player.perch) return tickTree(dt);
  if (creative() && player.flying) return flyMove(dt);
  let p = player,
    x = p.x,
    z = p.z,
    h = floorAt(x, z),
    d = road(x, z),
    k = region(x, z),
    pool = waterAt(x, z),
    depth = pool ? max(0, pool.y - h) : 0;
  let marsh = pool === ponds[1];
  if (!pool || pondR(pool, x, z) > 1.045) safePoint = { x, z };
  if (marsh && depth > 0.84 && !trial) danger("swamp");
  if (depth > 1.23 && !marsh && !swim) sound("big_splash", 0.55);
  swim = depth > 1.23 && !marsh;
  crouch = !!keys.duck;
  let side = (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
    forward = (keys.up ? 1 : 0) - (keys.back ? 1 : 0),
    move = !!(side || forward);
  if (move) sitting = false;
  if (p.st <= 1) exhausted = true;
  else if (p.st > 21) exhausted = false;
  running = !!(move && keys.run && !crouch && !exhausted && !swim && !p.load);
  let bush = bushes.some((b) => abs(x - b.x) < 1.6 && abs(z - b.z) < 1.6 && dist(b, p) < b.r);
  let rough = d < 2 ? 1 : bush ? 0.52 : k === 9 ? 0.45 : k === 3 ? 0.74 : k === 4 ? 0.82 : 0.89;
  let footing = contact(x, z, h, true);
  rough *= 1 - 0.31 * footing.mud - min(0.21, footing.depth);
  let steep = slope(x, z);
  slowGround = rough < 0.8;
  let injury = p.injury === "Ушиб" ? 0.9 : p.injury === "Растяжение" ? 0.77 : p.injury ? 0.58 : 1;
  let speed =
    (swim ? 1.74 : 1.15 * (running ? 6.65 : crouch ? 1.27 : 3.18)) *
    (p.load ? 0.58 : 1) *
    (swim ? 1 : depth > 0.1 ? 0.54 : rough) *
    (1 - 0.16 * world.wet) *
    (1 - (0.22 * weight()) / limit()) *
    (1 - (0.26 * p.tired) / 100) *
    injury *
    (0.46 + 0.54 * clamp(p.hp / 49));
  let wish = V(
    sin(p.yaw) * forward + cos(p.yaw) * side,
    0,
    -cos(p.yaw) * forward + sin(p.yaw) * side,
  ).normalize();
  let climb = max(0, elevation(x + wish.x, z + wish.z) - elevation(x, z));
  if (world.ride) {
    speed = ridingSpeed(speed, dt, climb);
    wish.set(sin(p.yaw), 0, -cos(p.yaw));
    running = false;
  }
  if (!swim) speed /= 1 + climb * 1.6;
  let expense =
    (world.ride ? climb * 4 : 0) +
    (running ? 7.46 : 0) +
    (swim ? 5.4 : 0) +
    (move ? (slowGround ? 1.36 : 0) + min(4, climb * 4.6) + (p.load ? 1.4 : 0) : 0);
  let regen =
    (running || swim ? 0 : move ? 3.1 : 9) *
    (p.food < 20 || p.water < 20 ? 0.34 : 1) *
    (1 - p.tired * 0.0069);
  p.st = creative()
    ? STAMINA
    : clamp(p.st + dt * (regen - expense * [0.7, 1, 1.25][world.level]), 0, STAMINA);
  if (swim && p.st <= 0) hurt(11 * dt, "Не хватило сил доплыть");
  velocity.lerp(wish.multiplyScalar(speed), 1 - exp(-dt * 11));
  if (task || trial) velocity.setScalar(0);
  let nx = x + velocity.x * dt,
    nz = z + velocity.z * dt;
  const freeStep = (x, z) =>
    !inNiva(x, z, p.y, 0.2) &&
    !world.folk.some((n) => hypot(x - n.x, z - n.z) < 0.49 && abs(floorAt(n.x, n.z, 99) - p.y) < 2);
  if (inside(nx / S, z / S) && freeStep(nx, z) && !blocked(nx, z, p.y)) p.x = nx;
  if (inside(p.x / S, nz / S) && freeStep(p.x, nz) && !blocked(p.x, nz, p.y)) p.z = nz;
  let travelled = hypot(p.x - x, p.z - z);
  stride += travelled;
  stats.distance += travelled;
  stats.max = max(stats.max, dist(p, start));
  world.visited[floor(p.x / 20) + "_" + floor(p.z / 20)] = 1;
  if (steep > 1.03 && k === 1 && travelled > 0 && now > trialDelay && !crouch && !trial) danger("cliff");
  h = floorAt(p.x, p.z);
  if (swim) {
    p.y = max(h - 0.26, pool.y - (crouch ? 2.21 : 1.32));
    vy = 0;
    landed = false;
  } else {
    vy -= dt * 14;
    p.y += vy * dt;
    if (p.y <= h || (landed && p.y - h < 0.28)) {
      if (vy < -9.5) hurt((-vy - 9) * 6, "Падение с высоты", true);
      p.y = h;
      vy = 0;
      landed = true;
    } else landed = false;
  }
  if (stride > stepAt && (landed || swim)) {
    let foot = contact(p.x, p.z, p.y, true);
    let material =
      swim || depth > 0.045 || foot.depth > 0.02 || foot.type === 4
        ? "water"
        : p.y - elevation(p.x, p.z) > 0.105
          ? "wood"
          : foot.type === 3
            ? "gravel"
            : foot.type === 1
              ? "dirt"
              : foot.type === 2
                ? "grass"
                : k === 1 || foot.type === 0
                  ? "hard"
                  : world.wet > 0.45
                    ? "gravel"
                    : d < 2
                      ? "dirt"
                      : "grass";
    if (world.ride) {
      sound(d < 2 ? "gravel" : "grass", 0.24);
      if (Math.random() < 0.15) sound("dug_metal", 0.09);
    } else sound(material, crouch ? 0.19 : running ? 0.74 : 0.48);
    stepAt = stride + (world.ride ? 1.6 : 0) + (swim ? 1.44 : running ? 1.86 : crouch ? 0.83 : 1.43);
    if ((world.season === 3 || world.wet > 0.33) && landed) track(p.x, p.z, -p.yaw);
  }
  if (trial) {
    trial.left -= dt;
    if (trial.left <= 0) resolveTrial(false);
  }
  return travelled > 0.002;
}
function viewpoint(dt) {
  let p = player,
    home = !playing;
  eye = mix(eye, sitting || player.perch ? 1.12 : crouch ? 1.02 : 1.63, 1 - exp(-dt * 15));
  let bob = home || !landed ? 0 : settings.bob * sin(stride * 4.25) * min(0.079, velocity.length() * 0.017);
  let shake = trial ? settings.fx * (trial.tree ? 0.008 : 0.032) : 0;
  camera.position.set(p.x, p.y + (home ? 1.59 : eye) + bob + shake * sin(now * 47), p.z);
  camera.rotation.set(
    home ? -0.115 : p.pitch + shake * sin(now * 41),
    home ? 0.06 + 0.13 * sin(now * 0.092) : -p.yaw,
    bob * 0.18 + shake * cos(now * 38),
    "YXZ",
  );
  let f = home
    ? 61
    : activeItem === "binocular" && !p.load
      ? settings.fov / 4
      : settings.fov + (running && settings.sprintZoom ? 4 : 0);
  camera.fov = mix(camera.fov, f, home ? 1 : 1 - exp(-dt * 12));
  extraView(dt);
  camera.updateProjectionMatrix();
  let pool = waterAt(p.x, p.z);
  underwater = !!pool && camera.position.y < pool.y;
  hands(dt, bob);
  if (photoMode || world.ride) hand.visible = false;
  if (playing && world.niva.inside) nivaView(world.niva);
}
function simulate(dt) {
  world.elapsed += dt;
  protection();
  if (world.story === 1 && world.arrival < 18) {
    arrive(dt);
    stream();
    return;
  }
  if (sleeping) {
    let delta = min(sleeping, dt * 72);
    serviceTick(world.niva, delta * 0.24);
    passTime(dt, delta, false);
    sleeping -= delta;
    if (frame % 10 === 0) animals(1, true);
    if (!sleeping) {
      morning();
      toast("Вы проснулись · " + clockString());
      save();
    }
    return;
  }
  driveTick(dt);
  let active = world.niva.inside ? false : movement(dt);
  if (dead) return;
  passTime(dt, (dt * 24) / world.day, active);
  animals(dt);
  if (task) {
    let prev = task.left;
    task.left -= dt;
    if (floor(prev) !== floor(task.left)) sound("dig_choppy", 0.41);
    if (task.left <= 0) {
      let done = task.done;
      task = null;
      done();
      sound("place_node");
    }
  }
  stream();
  journey(dt);
  focusObj = interactTarget();
  if (ghost) aimBuild();
}
