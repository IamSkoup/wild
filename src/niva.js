let niva,
  roadFX,
  engineAudio = motorAudio(),
  viewDistance = 5.9;
function resetNiva() {
  world.niva ??= makeNiva();
  world.niva.canMax ??= 10;
  world.niva.winterKit ??= false;
  if (!playing)
    Object.assign(world.niva, {
      x: 912,
      z: 227,
      y: elevation(912, 227) + 0.025,
      a: 4.47,
      lights: 2,
      key: true,
    });
  world.ruts ??= {};
  world.rutQueue ??= [];
  niva ??= nivaModel();
  roadFX ??= offroadFX();
  if (world.niva.inside) sitting = true;
  niva.update(world.niva, 2);
  roadFX(world.niva, 0);
}
function driveTick(dt) {
  let c = world.niva,
    driver = c.inside;
  let controls = driver
    ? {
        gas: +!!(keys.up || keys.gas),
        brake: +!!(keys.back || keys.brake),
        steer: keys.dragSteer ?? +!!keys.right - +!!keys.left,
        clutch: +!!keys.clutch,
      }
    : { gas: 0, brake: 0, steer: 0, clutch: 0 };
  serviceTick(c, dt);
  if (driver || c.run || c.start || c.rpm > 0 || !c.park || abs(c.v) > 0.01) {
    let n = Math.ceil(dt * [60, 90, 120, 180][settings.physics]),
      angle = c.a;
    for (let i = 0; i < n; i++) driveStep(c, controls, dt / n);
    if (driver) {
      player.yaw += c.a - angle;
      Object.assign(player, { x: c.x, z: c.z, y: c.y, st: min(STAMINA, player.st + dt * 4) });
      world.visited[floor(c.x / 20) + "_" + floor(c.z / 20)] = 1;
      stats.max = max(stats.max, dist(player, start));
    }
  }
  roadFX(c, dt);
}
function nivaView(c) {
  let p = player,
    look = p.yaw - c.a;
  hand.visible = false;
  let vibration =
    settings.shake *
    settings.bob *
    (0.0035 * sin(world.elapsed * c.rpm * 0.08) * c.run + 0.009 * clamp(c.vy, -1, 1));
  if (c.cam === 0 || c.cam === 3) {
    camera.position
      .copy(c.cam === 0 ? V(-0.36, 1.352 + vibration, 0.262) : V(0, 1.247 + vibration, -1.43))
      .applyMatrix4(niva.root.matrixWorld);
    camera.quaternion
      .copy(niva.root.quaternion)
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(p.pitch, -look, 0, "YXZ")));
    camera.fov = c.cam === 0 ? max(settings.fov, 78) : settings.fov;
  } else {
    let free = c.cam === 2,
      a = free ? p.yaw : c.a,
      range = free ? viewDistance : 5.65,
      pitch = free ? clamp(-p.pitch, -0.13, 1.43) : 0.311;
    let x = c.x - sin(a) * range * cos(pitch),
      z = c.z + cos(a) * range * cos(pitch);
    camera.position.set(x, max(floorAt(x, z, c.y) + 0.39, c.y + 1 + range * sin(pitch)), z);
    camera.lookAt(c.x, c.y + 0.91, c.z);
    camera.fov = 65;
  }
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}
function changeView() {
  let c = world.niva;
  c.cam = (c.cam + 1) % 4;
  player.pitch = c.cam === 0 ? -0.176 : c.cam === 3 ? -0.062 : -0.27;
  player.yaw = c.a;
  toast(["Салон", "За машиной", "Осмотр · колесо мыши — расстояние", "Капот"][c.cam]);
}
const carLabels = {
  left: "Дверь водителя",
  right: "Правая дверь",
  seat: "Сесть за руль",
  seatRight: "Сесть за руль через правую дверь",
  hood: "Капот",
  hatch: "Задняя дверь",
  trunk: "Багажник",
  fuel: "Залить бензин из канистры",
  wash: "Вымыть машину",
  oil: "Масляный щуп",
  battery: "Аккумулятор",
  coolant: "Долить охлаждающую жидкость",
  repair: "Ремонт двигателя",
  spare: "Запасное колесо",
  lamp: "Плафон",
  glove: "Бардачок",
  box: "Заглянуть в бардачок",
  visorL: "Козырёк",
  visorR: "Козырёк",
  horn: "Сигнал",
  steer: "Руль · тяните мышью",
  turn: "Указатель поворота",
  wipe: "Дворники",
  key: "Зажигание",
  clutch: "Сцепление",
  gas: "Газ",
  brake: "Тормоз",
  gear: "КПП · ЛКМ выше / ПКМ ниже",
  low: "Понижающая",
  lock: "Блокировка центра",
  park: "Ручник",
  lights: "Свет",
  hazard: "Аварийка",
  dash: "Подсветка приборов",
  defrost: "Обогрев заднего стекла",
  heat: "Температура",
  fan: "Вентилятор",
  radio: "Магнитола",
  washGlass: "Омыватель",
};
function nivaTarget() {
  let c = world.niva;
  if (
    dist(c, player) > 4.8 ||
    (c.inside && c.cam) ||
    ghost ||
    task ||
    sleeping ||
    fishing ||
    trial ||
    player.load
  )
    return null;
  let dir = camera.getWorldDirection(V()),
    best = Infinity,
    chosen;
  for (let q of niva.targets) {
    if (c.inside === q.out || !q.when(c)) continue;
    let point = q.p.clone().applyMatrix4(q.g.matrixWorld),
      v = point.clone().sub(camera.position),
      d = v.length(),
      proj = v.dot(dir);
    if (proj < 0 || d > (q.out ? 2.62 : 1.86)) continue;
    let miss = sqrt(max(0, d * d - proj * proj)) / (q.r + d * 0.011);
    if (miss > 1) continue;
    if (q.out) {
      let [u, z] = carLocal(c, player.x, player.z),
        [x, b] = carLocal(c, point.x, point.z);
      if (
        (abs(x) > 0.56 && u * x < -0.12) ||
        b * z < -0.84 ||
        (q.id === "seat" && u > -0.4) ||
        (q.id === "seatRight" && u < 0.4) ||
        occluded(point.x, point.y, point.z)
      )
        continue;
    }
    let score = miss + d * 0.24 + (q.id === "steer" ? 0.11 : 0);
    if (score < best) {
      best = score;
      chosen = q.id;
    }
  }
  if (!chosen) return null;
  let id = chosen,
    i = +id.at(-1),
    pct = (v) => Math.round(100 * v) + "%";
  let text =
    carLabels[id] ??
    (id.startsWith("mirror")
      ? "Настроить зеркало"
      : id.startsWith("window")
        ? "Стеклоподъёмник"
        : "Шина " + pct(c.wheels[i].health) + " · Заменить");
  if (id === "key") text += c.run ? " · выключить" : c.key ? " · стартер" : " · вставить ключ";
  if (id === "battery") text += " · " + pct(c.battery) + " · Подзарядить";
  if (id === "coolant") text += " · " + pct(c.coolant);
  if (id === "repair") text += " · " + pct(clamp(1 - c.damage - c.wear));
  if (id === "fuel") text += " · " + c.can.toFixed(1) + " / " + c.canMax + " л";
  const modes = {
    lights: ["Выкл.", "Габариты", "Ближний", "Дальний"],
    wipe: ["Выкл.", "Медленно", "Средне", "Быстро"],
    turn: ["Влево", "Выкл.", "Вправо"],
  };
  if (modes[id]) text += " · " + modes[id][c[id] + (id === "turn" ? 1 : 0)];
  if (["gas", "brake", "clutch"].includes(id)) text += " · " + pct(c[id]);
  if (["heat", "fan"].includes(id)) text += " · " + c[id] + "/3";
  return { text, car: id, act: () => carAction(id) };
}
function leaveNiva(c) {
  if (abs(c.v) > 0.32) return toast("Остановитесь");
  for (let x of [-1.53, 1.53, -1.96, 1.96]) {
    let p = carPoint(c, x, 0.69),
      h = floorAt(p.x, p.z, c.y);
    if (!inside(p.x, p.z) || blocked(p.x, p.z, h) || abs(h - c.y) > 1.18) continue;
    c.inside = false;
    c[x < 0 ? "left" : "right"] = true;
    Object.assign(player, p, { y: h, yaw: c.a - (Math.sign(x) * PI) / 2, pitch: -0.34 });
    sitting = false;
    keys = {};
    velocity.setScalar(0);
    focusObj = null;
    protection();
    save();
    return;
  }
  toast("Выход перекрыт");
}
function changeGear(c, gear) {
  if (c.manual && !keys.clutch && c.clutch < 0.84) return toast("Выжмите сцепление · Shift");
  if ((gear === -1 && c.v > 0.37) || (gear > 0 && c.v < -0.37)) return toast("Сначала остановитесь");
  c.gear = gear;
  c.shift = c.manual ? 0 : 0.24;
}
function carAction(id, dir = 1) {
  let c = world.niva,
    i = +id.at(-1),
    pct = (v) => Math.round(v * 100) + "%";
  let garage =
    world.level === 0 && (dist(c, start) < 19 || dist(c, house) < 18 || dist(c, xy(places[10])) < 28);
  let serviced = world.builds.some((b) => b.t === "garage" && dist(b, c) < 4.5);
  let wrench = heldTool()?.kind === "wrench";
  function spend(type) {
    if (creative() || garage) return true;
    if (count(type)) return pay({ [type]: 1 });
    let item = c.trunk.store.findIndex((o) => o?.t === type);
    if (item === -1) {
      toast("Нужно взять в дорогу · " + items[type].name);
      return false;
    }
    if (--c.trunk.store[item].n === 0) c.trunk.store[item] = null;
    return true;
  }
  if (["left", "right", "hood", "hatch"].includes(id)) sound(c[id] ? "chest_close" : "chest_open", 0.54);
  else if (ac) {
    let osc = ac.createOscillator(),
      amp = ac.createGain(),
      t = ac.currentTime;
    osc.type = "square";
    osc.frequency.value = 320 + [...id].reduce((a, b) => a + b.charCodeAt(0), 0);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.034);
    amp.gain.value = 0.056 * settings.actions;
    amp.gain.exponentialRampToValueAtTime(0.00001, t + 0.053);
    osc.connect(amp);
    amp.connect(master);
    osc.start();
    osc.stop(t + 0.055);
  }
  if (id.startsWith("window")) return (c.windows[i] = (c.windows[i] + (dir > 0 ? 0.5 : 1)) % 1.5);
  if (id.startsWith("mirror")) return (c.mirrors[i] = ((c.mirrors[i] + dir + 7) % 5) - 2);
  if (id.startsWith("wheel")) {
    if (c.spare <= c.wheels[i].health)
      return toast("Запаска · " + pct(c.spare) + " · Замена не улучшит состояние");
    if (!c.park || abs(c.v) > 0.15) return toast("Поставьте на ручник");
    if (
      !garage &&
      !serviced &&
      !wrench &&
      !creative() &&
      !count("kit") &&
      !c.trunk.store.some((o) => o?.t === "kit")
    )
      return toast("Нужен набор инструментов");
    [c.spare, c.wheels[i].health] = [c.wheels[i].health, c.spare];
    learn("mechanics");
    if (wrench) wearTool(toolStack());
    return toast("Установлена запаска");
  }
  switch (id) {
    case "seat":
    case "seatRight": {
      const side = id === "seatRight" ? "right" : "left";
      if (!c[side] || c.inside || abs(c.v) > 0.5 || player.load) return;
      c.inside = true;
      c.cam = 0;
      sitting = true;
      c[side] = false;
      activeItem = "";
      keys = {};
      running = swim = crouch = false;
      landed = true;
      vy = 0;
      velocity.setScalar(0);
      Object.assign(player, { yaw: c.a, pitch: -0.176, x: c.x, y: c.y, z: c.z });
      focusObj = null;
      toast("I · пуск   Пробел · ручник   F1 · управление");
      break;
    }
    case "exit":
      return leaveNiva(c);
    case "trunk":
    case "box":
      storage = c[id];
      selected = 0;
      inventory();
      break;
    case "key":
      if (c.run || dir < 0 || c.start) {
        c.run = c.key = false;
        c.start = 0;
        break;
      }
      if (!c.key) {
        c.key = true;
        if (c.manual) return toast("Зажигание включено · ещё раз для запуска");
      }
      if (c.battery < 0.04) return toast("Аккумулятор разряжен");
      if (c.gear && c.manual && !keys.clutch && c.clutch < 0.8) return toast("Выжмите сцепление");
      if (!c.fuel || !c.oil || c.damage + c.wear >= 1 || c.temp >= 118)
        return toast("Проверьте топливо и двигатель");
      c.start = 0.76;
      break;
    case "gear":
      return changeGear(c, clamp(c.gear + dir, -1, 5));
    case "lock":
    case "low":
      if (abs(c.v) > 0.8 || (c.manual && !keys.clutch && c.clutch < 0.8))
        return toast("Остановитесь и выжмите сцепление");
      c[id] = !c[id];
      break;
    case "manual":
      if (abs(c.v) > 0.4) return toast("Сначала остановитесь");
      c.manual = !c.manual;
      break;
    case "clutch":
    case "gas":
    case "brake":
      keys[id] = true;
      keys.pedal = id;
      break;
    case "steer":
      keys.dragSteer = c.steer / 0.57;
      break;
    case "horn":
      c.horn = world.elapsed + 0.51;
      break;
    case "lights":
    case "wipe":
    case "heat":
    case "fan":
      c[id] = (c[id] + dir + 4) % 4;
      break;
    case "turn":
      c.turn = ((c.turn + dir + 4) % 3) - 1;
      break;
    case "washGlass":
      if (!power(c) || c.fluid < 0.04) return toast("Проверьте питание и жидкость омывателя");
      c.washer = 1.6;
      c.fluid -= 0.04;
      break;
    case "fuel":
      if (c.run) return toast("Выключите двигатель");
      if (garage || creative()) {
        c.fuel = 42;
        c.can = c.canMax;
      } else {
        let l = min(c.can, 42 - c.fuel);
        c.can -= l;
        c.fuel += l;
        if (!l && c.fuel < 37.01 && count("fuel"))
          return serviceItem(player.inv.findIndex((o) => o?.t === "fuel"));
      }
      toast("Бак · " + c.fuel.toFixed(1) + " л   Канистра · " + c.can.toFixed(1) + " л");
      break;
    case "spare":
      if (garage) c.spare = 1;
      toast("Запаска · " + pct(c.spare));
      break;
    case "oil":
      if (garage && !c.run) c.oil = 1;
      toast("Уровень масла · " + pct(c.oil));
      break;
    case "battery":
      if (c.battery < 0.95 && spend("battery")) c.battery = 1;
      toast("Заряд · " + pct(c.battery));
      break;
    case "coolant":
      if (c.temp > 60) return toast("Дайте двигателю остыть");
      if (spend("water")) {
        c.coolant = 1;
        c.fluid = 2;
        toast("Жидкости долиты");
      }
      break;
    case "repair":
      if (c.run) return toast("Выключите двигатель");
      if (
        !garage &&
        !serviced &&
        !wrench &&
        !creative() &&
        !count("kit") &&
        !c.trunk.store.some((o) => o?.t === "kit")
      )
        return toast("Нужны инструменты");
      if (!c.damage && !c.wear) return toast("Ремонт не требуется");
      if (spend("metal")) {
        learn("mechanics");
        if (wrench) wearTool(toolStack());
        c.damage = max(0, c.damage - 0.48 - (serviced ? 0.22 : 0) - 0.024 * rank("mechanics"));
        c.wear = max(0, c.wear - 0.28);
        toast("Ремонт завершён");
      }
      break;
    case "wash":
      if (spend("water")) {
        c.dirt = c.glass = 0;
        for (let w of c.wheels) w.dirt = 0;
        sound("water", 0.54);
      }
      break;
    default:
      if (typeof c[id] === "boolean") c[id] = !c[id];
  }
}
function nearestRoadParking(c) {
  // Include the exact projection onto every road, then nearby points in case it is occupied.
  const candidates = [];
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        dx = path[i][0] - x,
        dz = path[i][1] - z;
      const length = hypot(dx, dz);
      if (!length) continue;
      let a = Math.atan2(dx, -dz);
      if (cos(a - c.a) < 0) a += PI;
      function addPoint(t) {
        const pt = { x: x + dx * t, z: z + dz * t, a };
        pt.distance = dist(c, pt);
        candidates.push(pt);
      }
      addPoint(clamp(((c.x - x) * dx + (c.z - z) * dz) / (length * length)));
      for (let step = 0; step <= length; step++) addPoint(step / length);
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);
  let streamed = false;
  for (const p of candidates) {
    const { x, z } = p;
    if (!inside(x, z) || atMapEdge(p) || waterAt(x, z) || slope(x, z) > 0.36) continue;
    if (world.folk.some((n) => dist(n, p) < 2.6) || world.animals.some((o) => dist(o, p) < 2.6)) continue;
    const y = floorAt(x, z, elevation(x, z));
    const wheels = axlePoints.map(([u, v]) => {
      const q = carPoint(p, u, v);
      return contact(q.x, q.z, y);
    });
    if (wheels.some((w) => w.depth > 0.15 || abs(w.h - y) > 0.48)) continue;
    p.y = wheels.reduce((sum, w) => sum + w.h, 0) / 4;
    if (nivaCrash(p, { x, z })) continue;
    // A distant road may not yet have its trees and mineral colliders loaded.
    if (!lastStream || dist(lastStream, p) > 8) {
      stream(true, p);
      streamed = true;
      if (nivaCrash(p, { x, z })) continue;
    }
    return { ...p, wheels };
  }
  if (streamed) stream(true);
  return null;
}
function returnNivaToRoad() {
  const c = world.niva;
  if (!playing || dead || !["game", "pause"].includes(screenMode) || !c.inside || !atMapEdge(c)) return;
  const spot = nearestRoadParking(c);
  if (!spot) return toast("Свободного участка дороги не найдено");
  const { x, y, z, a, wheels } = spot;
  const pitch = Math.atan((wheels[0].h + wheels[1].h - wheels[2].h - wheels[3].h) / 4.4);
  const roll = Math.atan((wheels[1].h + wheels[3].h - wheels[0].h - wheels[2].h) / 2.83);
  Object.assign(c, {
    x,
    y,
    z,
    a,
    pitch,
    roll,
    park: true,
    gear: 0,
    shift: 0,
    v: 0,
    vy: 0,
    lateral: 0,
    yawRate: 0,
    gas: 0,
    brake: 0,
    clutch: 0,
    steer: 0,
    impact: 0,
  });
  c.wheels.forEach((w, i) => {
    const [u, v] = axlePoints[i];
    Object.assign(w, {
      ground: wheels[i],
      spin: 0,
      slip: 0,
      shock: 0,
      travel: clamp(wheels[i].h - y + v * pitch - u * roll, -0.155, 0.135),
    });
  });
  Object.assign(player, { x, y, z, yaw: a });
  safePoint = { x, z };
  keys = {};
  focusObj = null;
  velocity.setScalar(0);
  vy = 0;
  niva.update(c, 0);
  protection();
  viewpoint(0);
  if (screenMode === "pause") resume();
  hud();
  save();
  toast("Нива на дороге · нейтраль · ручник включён");
}
function driveKey(e) {
  let c = world.niva,
    code = codeOf(e);
  e.preventDefault();
  if (code === "F1") return nivaHelp();
  if (code === "KeyQ") return returnNivaToRoad();
  if (code === "KeyM") return mapPanel();
  if (code === "KeyC") return changeView();
  if (code === "KeyE") return focusObj?.act();
  if (code === "KeyH") {
    hiddenHUD = !hiddenHUD;
    return;
  }
  let hold = {
    KeyW: "up",
    KeyS: "back",
    KeyA: "left",
    KeyD: "right",
    ShiftLeft: "clutch",
    ShiftRight: "clutch",
    KeyG: "horn",
  }[code];
  if (hold) {
    keys[hold] = true;
    return;
  }
  if (/^Digit[0-5]$/.test(code)) return changeGear(c, +code.at(-1));
  if (code === "KeyR") return changeGear(c, -1);
  if (code === "KeyN") return changeGear(c, 0);
  if (code === "KeyZ" || code === "KeyX") {
    let side = code === "KeyZ" ? -1 : 1;
    c.turn = c.turn === side ? 0 : side;
    return;
  }
  let id = {
    KeyI: "key",
    KeyF: "exit",
    Space: "park",
    KeyT: "manual",
    KeyL: "low",
    KeyK: "lock",
    KeyJ: "lights",
    KeyV: "wipe",
    KeyB: "washGlass",
    KeyU: "hazard",
    KeyO: "left",
    KeyP: "dash",
    KeyY: "radio",
    Equal: "gear",
    Minus: "gear",
  }[code];
  if (id) carAction(id, code === "Minus" ? -1 : 1);
}
function releaseDrive(code) {
  if (!world.niva?.inside) return;
  let hold = {
    KeyW: "up",
    KeyS: "back",
    KeyA: "left",
    KeyD: "right",
    ShiftLeft: "clutch",
    ShiftRight: "clutch",
    KeyG: "horn",
  }[code];
  if (hold) keys[hold] = false;
  if (code === "Mouse" || code === "KeyE") {
    if (keys.pedal) keys[keys.pedal] = false;
    delete keys.pedal;
    delete keys.dragSteer;
  }
}
canvas.addEventListener("wheel", (e) => {
  if (screenMode === "game" && world.niva?.inside && world.niva.cam === 2)
    viewDistance = clamp(viewDistance + e.deltaY * 0.006, 2.6, 14);
});
canvas.addEventListener("contextmenu", (e) => {
  if (world.niva?.inside) e.preventDefault();
});
function nivaHelp() {
  panel(
    "carHelp",
    "НИВА 2121",
    '<div class="scroll">' +
      [
        "С любой стороны откройте переднюю дверь и наведитесь на сиденье. Нажмите E или ЛКМ, чтобы сесть за руль.",
        "Q · вернуть Ниву на ближайший свободный участок дороги. Доступно за рулём, только когда машина упирается в границу карты.",
        "W / S · газ и тормоз. A / D · руль. I · зажигание и стартер. Пробел · ручник. F · выйти.",
        "T · сменить режим на стоянке. В упрощённом режиме нажмите I, отпустите ручник и дайте газ. Для заднего хода остановитесь и нажмите R.",
        "Механика · нажмите I дважды на нейтрали. Удерживайте Shift для сцепления. Включите 1, снимите ручник, подайте газ и отпустите Shift.",
        "1–5 / N / R · передачи. На месте со сцеплением L · пониженная, K · блокировка. C · камера. В режиме осмотра используйте мышь и колесо.",
        "Наведите точку на элемент и нажмите ЛКМ или E. ПКМ меняет настройку в обратную сторону. Педали удерживайте, руль тяните мышью.",
        "J · свет. P · шкалы. Z / X · повороты. U · аварийка. G · сигнал. V · дворники. B · омыватель. Y · радио. H · скрыть интерфейс.",
        "Бензин и детали продаются в лавке. Используйте их из рюкзака у припаркованной Нивы с выключенным мотором. Канистра наливает 5 л.",
        "Крышка бака справа, табличка мойки слева. Инструменты в багажнике. Бесплатное обслуживание у остановки, кордона и деревни доступно в режиме «Исследователь».",
      ]
        .map((t) => "<p>" + t + "</p>")
        .join("") +
      "</div>" +
      btn("Продолжить", "resume()", true),
    false,
    "resume()",
  );
}
function driveHud(c) {
  if (!c.inside) {
    if (
      dist(c, player) < 12 &&
      !trial &&
      !ghost &&
      !task &&
      !focusObj &&
      (world.story !== 1 || world.arrival >= 18)
    )
      $("#readout").innerHTML += "<br>Нива · подойдите к любой передней двери";
    return;
  }
  let surface = c.wheels.reduce((a, b) => (a.ground?.mud > b.ground?.mud ? a : b)).ground;
  $("#readout").innerHTML = [
    (c.manual ? "МКПП" : "Авто") +
      " · " +
      (c.gear === -1 ? "R" : c.gear || "N") +
      (c.low ? " 4L" : " 4H") +
      (c.lock ? " БЛОК" : "") +
      (c.park ? " РУЧНИК" : ""),
    Math.round(abs(c.v) * 3.6) +
      " км/ч · " +
      (c.start ? "Стартер" : c.run ? Math.round(c.rpm) + " об/мин" : c.key ? "Зажигание" : "Мотор выкл."),
    (surface ? roadKinds[surface.type] + " · " : "") +
      c.fuel.toFixed(1) +
      " л · " +
      Math.round(c.temp) +
      " °C",
    "Двигатель " +
      Math.round(100 * clamp(1 - c.damage - c.wear)) +
      "% · Шины " +
      Math.round(min(...c.wheels.map((w) => w.health)) * 100) +
      "%" +
      (world.season === 3 && c.winterKit ? " · Цепи" : ""),
    atMapEdge(c) ? "<kbd>Q</kbd> Граница карты · вернуть на дорогу" : "F1 Управление · C Вид · F Выйти",
  ].join("<br>");
  if (!focusObj) $("#prompt").textContent = "";
}
