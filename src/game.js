let dragging = false,
  lockTime = 0,
  saveAt = 0,
  quickTo = 0;
function resetScene() {
  for (let a of chips) a.m.removeFromParent();
  chips.length = falling.length = 0;
  equippedTool = null;
  swing = null;
  fists.visible = false;
  hitFlash = 0;
  rangeFactor = 1;
  photoMode = null;
  post.exposure.value = 1;
  post.aperture.value = 0;
  fishing = null;
  clearFolk();
  settings.day = world.day;
  focusObj = null;
  doorAngle = world.door ? PI / 2 : 0;
  hangPhoto();
  clearChunks();
  rebuild();
  refreshDrops();
  wildlife();
  stream(true);
  velocity.setScalar(0);
  vy = 0;
  landed = true;
  eye = 1.61;
  seatMotion = null;
  sitting = false;
  running = false;
  swim = false;
  underwater = false;
  exhausted = false;
  crouch = false;
  sleeping = 0;
  trialDelay = 0;
  lastHeld = "-";
  stride = stepAt = reach = 0;
  hiddenHUD = false;
  resetNiva();
  checkPlacement();
  protection();
  viewpoint(0.01);
}
function startGame(level, opts = {}) {
  let w = makeWorld(level);
  Object.assign(
    w,
    { slot: newSlot(), title: difficulties[level] + " · " + (saves.size + 1), story: level === 3 ? 0 : 1 },
    opts,
  );
  initFurniture(w);
  initFolk(w);
  w.minutes = w.story ? 987 : 509;
  w.changeAt = w.minutes + 185;
  if (w.story) Object.assign(w.player, { x: 954, z: 188, y: 13.25, yaw: 1.95 });
  for (let [t, n] of [
    ["compass", 1],
    ["torch", 1],
    ["battery", 1],
    ["water", 2],
    ["bread", 2],
    ["stick", 4],
    ["fiber", 3],
    ["coat", 1],
  ])
    insert(w.player.inv, stack(t, n), 18);
  if (!w.story) insert(w.player.inv, stack("map"), 18);
  if (w.season === 3) w.player.gear.coat = 1;
  activate(w);
  playing = true;
  resetScene();
  if (world.story === 1) arrive(0.001);
  siteTick();
  lighting(0);
  persist(world);
  resume();
  saveAt = now + 12;
}
function continueGame() {
  if (!saved) return;
  activate(structuredClone(saved));
  playing = true;
  resetScene();
  resume();
  saveAt = now + 12;
}
function lock() {
  lockTime = performance.now();
  if (!document.pointerLockElement) {
    try {
      canvas.requestPointerLock()?.catch(() => {});
    } catch {}
  }
}
function resume() {
  if (dead) return;
  if (storage) sound("chest_close");
  storage = null;
  bindKey = "";
  screenSet("game", "", "live");
  canvas.focus();
  lock();
  $("#hud").hidden = hiddenHUD;
}
function occluded(x, y, z) {
  let dx = x - player.x,
    dz = z - player.z;
  for (let q of walls) {
    if (abs(q.x - x) > 11 || abs(q.z - z) > 11) continue;
    let [u, v] = localXZ(q, player.x, player.z),
      [endU, endV] = localXZ(q, x, z);
    let a = endU - u || 0.00001,
      b = endV - v || 0.00001;
    let l = (-q.w - u) / a,
      r = (q.w - u) / a,
      t = (-q.d - v) / b,
      h = (q.d - v) / b;
    let start = max(0.01, min(l, r), min(t, h)),
      end = min(0.997, max(l, r), max(t, h));
    if (start <= end && abs(mix(camera.position.y, y, (start + end) * 0.5) - q.y) <= q.h) return true;
  }
  return false;
}
function interactTarget() {
  if (photoMode || player.perch || player.flying || trial?.tree) return null;
  if (seatMotion) return { text: "Встать", act: standUp };
  let autoTarget = nivaTarget();
  if (world.niva.inside || autoTarget) return autoTarget;
  if (fishing || shoreSpot()) return { text: fishing ? "Подсечь" : "Рыбачить · забросить", act: castLine };
  if (["map", "paper", "binocular"].includes(activeItem) && !player.load) return null;
  let p = player,
    dir = camera.getWorldDirection(V()),
    best = 9,
    chosen = null;
  function consider(x, y, z, range, label, act, manage = null, cone = 0.74) {
    let diff = V(x, y, z).sub(camera.position),
      d = diff.length();
    if (d > range) return;
    if (manage && occluded(x, y, z) && d > 2.7) return;
    let dot = dir.dot(diff.normalize()),
      score = (1 - dot) * 3.1 + d * 0.16;
    if ((dot < cone && d > 1.15) || score >= best) return;
    best = score;
    chosen = { text: label, act, manage };
  }
  interactJourney(consider);
  fieldTargets(consider);
  mineTargets(consider);
  for (let set of [harvest, drops])
    for (let o of set)
      if (
        abs(o.x - p.x) < 3.8 &&
        abs(o.z - p.z) < 3.8 &&
        (!o.key || !world.gone[o.key]) &&
        !occluded(o.x, o.y + 0.16, o.z)
      ) {
        consider(
          o.x,
          o.y + 0.16,
          o.z,
          3.57,
          (o.fruit ? "Собрать · " : "Поднять · ") + items[o.t].name,
          () => pickup(o),
          null,
          0.84,
        );
      }
  if (landed && !swim && !player.flying)
    for (let tree of colliders) {
      const d = dist(p, tree);
      if (d > 2.65 || abs(tree.y - p.y) > 1.4 || occluded(tree.x, tree.y + 1.5, tree.z)) continue;
      const aim = (sin(p.yaw) * (tree.x - p.x) - cos(p.yaw) * (tree.z - p.z)) / max(0.01, d);
      if (world.gone[tree.key]) continue;
      let chopping = ["axe", "saw"].includes(heldTool()?.kind);
      if (aim > 0.81 && p.pitch > -0.38)
        consider(
          tree.x,
          camera.position.y + clamp(Math.tan(p.pitch) * d, -0.75, 2),
          tree.z,
          3.6,
          chopping
            ? "Срубить дерево · " + items[activeItem].name
            : "Залезть на дерево · рубка топором или пилой",
          () => (chopping ? extract(tree) : startClimb(tree)),
          null,
          0.61,
        );
    }
  for (let s of structures) {
    let b = s.b,
      t = b.t;
    if (dist(b, p) > 4) continue;
    let label =
      {
        window: b.open ? "Закрыть окно" : "Открыть окно",
        radiator: b.on ? "Отключить радиатор" : "Включить радиатор",
        tent: "Отдохнуть",
        chair: "Сесть",
        seat: sitting ? "Встать" : "Сесть",
        door: b.open ? "Закрыть дверь" : "Открыть дверь",
        gate: b.open ? "Закрыть ворота" : "Открыть ворота",
        bed: "Спать",
        chest: "Открыть ящик",
        shelf: "Открыть полку",
        rack: "Дровница",
        fire: "Очаг · топливо и готовка",
        campfire: "Костёр · топливо и готовка",
        stove: "Печь · топливо и плавка",
        light: b.on ? "Выключить свет" : "Включить свет",
        table: "Работать за столом",
      }[t] || plans[t][0];
    consider(
      b.x,
      b.y + (bases.includes(t) ? 0.04 : cover.includes(t) ? 2.63 : barrier.includes(t) ? 1.21 : 0.64),
      b.z,
      3.78,
      label,
      () => operate(s),
      s.permanent ? null : b,
      0.73,
    );
  }
  for (let o of world.animals)
    if (!["bird", "crow", "eagle", "duck", "frog", "squirrel"].includes(o.t) && dist(o, p) < 2.62)
      consider(o.x, elevation(o.x, o.z) + 0.63, o.z, 2.92, "Охота · " + species[o.t][0], () =>
        encounter(o),
      );
  if (!chosen && ponds.some((q) => pondR(q, p.x, p.z) < 1.26))
    chosen = { text: "Набрать воду", act: () => fillWater() };
  return chosen;
}
function keypress(a) {
  if (world.story === 1 && world.arrival < 18) {
    if (a === "use") arrive(18);
    return;
  }
  if (photoMode) return photoKey(a);
  if (a === "strike") return punch();
  if (fishing) {
    if (a === "snapShot" || a === "use") return castLine();
    if (a === "drop") {
      fishing = null;
      return;
    }
    if (!["hud", "lamp", "map", "journal"].includes(a)) return;
  }

  if (trial) {
    if (trial.tree) return treeKey(a);
    if (a === "jump" && ++trial.count >= trial.need) resolveTrial(true);
    return;
  }
  if (task || sleeping) return;
  if (seatMotion && !["map", "journal", "hud"].includes(a)) {
    if (a === "use" || a === "jump") standUp();
    return;
  }
  if (ghost) {
    if (a === "fly" && creative()) toggleFlight();
    if (a === "rotate") ghost.b.a = (ghost.b.a + PI / 2) % tau;
    if (a === "snap") autoSnap = !autoSnap;
    if (a === "use") construct();
    if (a === "build") cancelGhost();
    return;
  }
  if (a === "catalog" && creative()) return resourceMenu();
  if (a === "fly" && creative()) return toggleFlight();
  if (player.perch) {
    if (a === "use") return descendTree();
    if (["jump", "build", "rest", "craft", "manage"].includes(a))
      return toast(keyLabel("use") + " · Спуститься с дерева");
  }
  if (a === "rest" && player.flying) return toast("Сначала приземлитесь");
  switch (a) {
    case "map":
      mapPanel();
      break;
    case "journal":
      journal();
      break;
    case "jump":
      if (landed && player.st >= 11 && !swim && !player.flying) {
        vy = 5.19;
        landed = false;
        if (!creative()) player.st -= 11;
      }
      break;
    case "use":
      if (focusObj) focusObj.act();
      else if (activeItem) activeItem = "";
      break;
    case "drop":
      if (player.load) {
        selected = -1;
        toss();
      } else activeItem = "";
      break;
    case "lamp":
      lightSwitch();
      break;
    case "manage":
      if (focusObj?.manage) manage(focusObj.manage);
      break;
    case "bag":
      inventory();
      break;
    case "build":
      buildMenu();
      break;
    case "craft":
      recipeMenu();
      break;
    case "rest":
      restMenu();
      break;
    case "hud":
      hiddenHUD = !hiddenHUD;
      break;
    case "photo":
      toggleCamera();
      break;
    default:
      if (a.startsWith("slot")) {
        let t = player.belt[+a.slice(4) - 1],
          i = player.inv.findIndex((o) => o?.t === t);
        if (t && i !== -1) useItem(i);
        $("#quick").innerHTML = beltHTML();
        $("#quick").classList.add("lit");
        clearTimeout(quickTo);
        quickTo = setTimeout(() => $("#quick").classList.remove("lit"), 2350);
      }
  }
}
function escapeKey() {
  if (bindKey) {
    bindKey = "";
    options(1);
    return;
  }
  if (screenMode === "options" && document.activeElement?.type === "number") document.activeElement.blur();
  if (screenMode === "game") {
    if (photoMode) return toggleCamera();
    if (sleeping) {
      sleeping = 0;
      return;
    }
    if (ghost) {
      cancelGhost();
      return;
    }
    pause();
  } else if (
    [
      "shop",
      "facility",
      "carHelp",
      "journal",
      "dialog",
      "map",
      "letter",
      "climate",
      "bag",
      "rest",
      "manage",
      "craft",
      "build",
      "pause",
      "catalog",
    ].includes(screenMode)
  )
    resume();
  else if (!["home", "death", "loading"].includes(screenMode)) backMenu();
}
function codeOf(e) {
  return (
    e.code ||
    { Control: "ControlLeft", Shift: "ShiftLeft", " ": "Space" }[e.key] ||
    (/^[a-z]$/i.test(e.key) ? "Key" + e.key.toUpperCase() : /^[0-9]$/.test(e.key) ? "Digit" + e.key : e.key)
  );
}
document.addEventListener("keydown", (e) => {
  if (e.repeat) {
    if (screenMode === "game" && world.niva.inside) e.preventDefault();
    if (screenMode === "game" && e.code === "Tab") e.preventDefault();
    return;
  }
  if (e.metaKey || e.altKey || (e.ctrlKey && world.niva?.inside)) return;
  if (e.code === "Escape") {
    e.preventDefault();
    escapeKey();
    return;
  }
  if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) && !bindKey && screenMode !== "game")
    return;
  if (bindKey) {
    e.preventDefault();
    let obj = settings.keys,
      old = Object.keys(obj).find((k) => obj[k] === codeOf(e));
    if (old) obj[old] = obj[bindKey];
    obj[bindKey] = codeOf(e);
    bindKey = "";
    saveSettings();
    let s = $(".scroll").scrollTop;
    options(1);
    $(".scroll").scrollTop = s;
    return;
  }
  if (screenMode === "game" && world.niva.inside) return driveKey(e);
  if (screenMode === "game" && codeOf(e) === "F1" && !trial && !task && !sleeping && !ghost && !photoMode) {
    e.preventDefault();
    return nivaHelp();
  }
  let a = Object.keys(settings.keys).find((k) => settings.keys[k] === codeOf(e));
  if (screenMode === "dialog" && /^Digit[1-9]/.test(e.code))
    return document.querySelectorAll(".reply")[+e.code.slice(-1) - 1]?.click();
  if (!a) return;
  if (
    ((screenMode === "journal" && a === "journal") || (screenMode === "map" && a === "map")) &&
    !["INPUT", "TEXTAREA"].includes(e.target.tagName)
  )
    return resume();
  if (screenMode === "catalog") {
    if (a === "catalog" && e.target.tagName !== "INPUT") resume();
    return;
  }
  if (screenMode === "game") {
    e.preventDefault();
    keys[a] = true;
    keypress(a);
  } else if (["bag", "craft", "build", "rest"].includes(screenMode)) {
    e.preventDefault();
    if (screenMode === a) resume();
    else if (a === "bag") inventory();
    else if (player.perch || (player.flying && a === "rest")) return;
    else if (a === "craft") recipeMenu();
    else if (a === "build") buildMenu();
    else if (a.startsWith("slot") && screenMode === "bag") bindSlot(+a.slice(4) - 1);
  }
});
document.addEventListener("keyup", (e) => {
  releaseDrive(codeOf(e));
  for (let [k, c] of Object.entries(settings.keys)) if (c === codeOf(e)) keys[k] = false;
});
document.addEventListener("pointerdown", unlock, { capture: true });
document.addEventListener("keydown", unlock, { capture: true });
canvas.onmousedown = (e) => {
  if (screenMode === "game") {
    if (
      focusObj?.car &&
      !ghost &&
      !task &&
      !trial &&
      !sleeping &&
      (world.story !== 1 || world.arrival >= 18)
    )
      carAction(focusObj.car, e.button === 2 ? -1 : 1);
    else if (e.button === 0 && readyToPunch() && !ghost) {
      keys.fists = true;
      punch();
    }
    if (screenMode !== "game") return;
    dragging = true;
    lock();
  }
};
document.onmouseup = () => {
  dragging = false;
  keys.fists = false;
  releaseDrive("Mouse");
};
document.onmousemove = (e) => {
  if (trial?.tree && trial.type !== "balance") return;
  if (screenMode !== "game" || (!dragging && !document.pointerLockElement) || sleeping) return;
  let f = 0.0021 * settings.mouse * (activeItem === "binocular" ? 0.32 : 1);
  if (keys.dragSteer != null) {
    keys.dragSteer = clamp(keys.dragSteer + e.movementX * 0.01, -1, 1);
    return;
  }
  player.yaw += clamp(e.movementX, -380, 380) * f;
  player.pitch = clamp(player.pitch - clamp(e.movementY, -380, 380) * f, -1.49, 1.47);
};
document.onpointerlockchange = () => {
  if (document.pointerLockElement) {
    lockTime = performance.now();
    if (screenMode !== "game") document.exitPointerLock();
  } else if (screenMode === "game" && performance.now() - lockTime > 100) {
    if (ghost) cancelGhost();
    else if (sleeping) sleeping = 0;
    else pause();
  }
};
window.addEventListener("blur", () => {
  keys = {};
  if (screenMode === "game") pause();
});
window.addEventListener("pagehide", () => {
  if (playing && !trial) {
    refund();
    save();
  }
});
let prev = 0,
  lastFrame = 0,
  lastHud = 0;
function loop(timestamp) {
  requestAnimationFrame(loop);
  let interval = 1000 / (screenMode === "game" ? settings.fps : min(30, settings.fps));
  if (timestamp - prev < interval - 0.5) return;
  let dt = min(0.1, (timestamp - lastFrame) * 0.001);
  lastFrame = timestamp;
  prev = timestamp - min(interval * 0.45, max(0, timestamp - prev - interval));
  frame++;
  now += dt;
  if (dead || screenMode === "loading") return;
  if (screenMode === "game") {
    if (photoMode) photoTick(dt);
    else simulate(dt);
    if (dead) return;
    if (!photoMode && now > saveAt && !task && !trial && !sleeping) {
      save();
      saveAt = now + 15;
    }
    if (now - lastHud > 0.069 || trial) {
      hud();
      lastHud = now;
    }
  }
  if (!playing && settings.liveForest) {
    let shower = smooth(0.52, 0.98, sin(now * 0.023 - 0.8));
    world.minutes = 525 + 180 * (1 - cos(now * 0.008));
    world.cloud = 0.23 + 0.18 * sin(now * 0.052) + shower * 0.49;
    world.rain = shower * 0.41;
    world.mist = shower * 0.24;
    world.wind = 0.24 + 0.37 * shower;
    animals(dt);
  }
  if (
    playing
      ? screenMode === "game" || frame % 3 === 0
      : settings.liveForest || !loop.frozen || screenMode !== "home"
  ) {
    loop.frozen = !playing && !settings.liveForest && screenMode === "home";
    siteTick();
    niva.update(world.niva, screenMode === "game" ? dt : 0);
    viewpoint(dt);
    lighting(dt);
    particles(dt);
    lampUpdate();
    nivaMirrors(world.niva);
    reflections();
    draw();
  }
  if (frame % 5 === 0) {
    ambience();
    scoreTick();
  }
  engineAudio(world.niva);
  diagnostics(timestamp);
}
async function init() {
  await openDB();
  await Promise.all([...loading, document.fonts.load("700 26px Oswald")]);
  treesInit();
  itemModels();
  natureInit();
  renderIcons(
    Object.fromEntries(
      Object.keys(plans).map((t) => [
        "plan-" + t,
        modelBuild({ t, x: 0, y: 0, z: 0, on: true, store: [] }, true),
      ]),
    ),
  );
  littleThings();
  outposts();
  vehicleModels();
  prepareVista();
  resetScene();
  home();
  requestAnimationFrame(loop);
}
init().catch((e) => {
  console.error(e);
  screenEl.textContent = "Ошибка запуска · " + e.message;
});
