let coach,
  bicycle,
  bars,
  floatBob,
  rod,
  fishing = null,
  photoMode = null;
function vehicleModels() {
  coach = new T.Group();
  scene.add(coach);
  let g = coach,
    paint = std(0xdec99a),
    seat = std(0x476664),
    trim = std(0x355959);
  box(g, "rubber", 0, 0.64, 0, 9.6, 0.24, 2.49);
  box(g, paint, 0, 2.97, 0, 9.74, 0.19, 2.57);
  for (let s of [-1, 1]) {
    box(g, paint, 0, 0.98, s * 1.24, 9.6, 0.95, 0.117);
    box(g, trim, 0, 1.25, s * 1.31, 9.61, 0.15, 0.041);
    box(g, "darkwood", 0, 1.46, s * 1.24, 9.6, 0.095, 0.12);
    box(g, paint, s * 4.78, 0.92, 0, 0.12, 0.95, 2.48);
    box(g, "black", s * 4.86, 0.55, 0, 0.11, 0.16, 2.55);
    for (let j = -4; j < 6; j++) box(g, paint, j * 1.05 - 0.47, 2.14, s * 1.24, 0.078, 1.55, 0.11);
    for (let t of [-1, 1]) {
      tube(g, "black", s * 3.15, 0.51, t * 1.18, 0.5, 0.31).rotation.x = PI / 2;
      tube(g, "steel", s * 3.15, 0.51, t * 1.18, 0.28, 0.34).rotation.x = PI / 2;
      oval(g, s > 0 ? "white" : "red", s * 4.86, 0.93, t * 0.87, 0.05, 0.13, 0.16);
    }
    for (let j = -4; j <= 3; j++) {
      if (s > 0 && j >= 2) continue;
      box(g, seat, j, 1.17, s * 0.78, 0.56, 0.18, 0.72);
      box(g, seat, j - 0.29, 1.55, s * 0.78, 0.155, 0.88, 0.72).rotation.z = 0.11;
      tube(g, "steel", j, 1, s * 0.78, 0.048, 0.56);
      beam(g, "steel", V(j - 0.32, 1.92, s * 0.49), V(j - 0.32, 1.92, s * 1.04), 0.029);
    }
    beam(g, "steel", V(-4.5, 2.69, s * 0.33), V(4.54, 2.69, s * 0.33), 0.027);
  }
  box(g, labelMaterial("КАПАНИ", "#1b271e", "#ffffdf"), 4.61, 2.59, 0, 1.7, 0.35, 0.07).rotation.y = -PI / 2;
  box(g, "black", 4.38, 1.18, 0, 0.66, 0.68, 2.3);
  for (let x of [2.68, -3.65]) tube(g, orange, x, 1.76, 0, 0.033, 2.12);
  bicycle = new T.Group();
  scene.add(bicycle);
  let wheel = new T.TorusGeometry(0.332, 0.026, 10, 42),
    rim = new T.TorusGeometry(0.305, 0.011, 8, 42);
  for (let s of [-1, 1]) {
    let z = s * 0.57;
    let q = new T.Group();
    bicycle.add(q);
    q.position.set(0, 0.36, z);
    for (let [geo, m] of [
      [wheel, "rubber"],
      [rim, "steel"],
    ])
      add(q, geo, m).rotation.y = PI / 2;
    for (let i = 0; i < 12; i++)
      beam(q, "steel", V(), V(0, 0.305 * sin((i * tau) / 12), 0.305 * cos((i * tau) / 12)), 0.0024);
    tube(q, "black", 0, 0, 0, 0.038, 0.11).rotation.z = PI / 2;
  }
  const strut = (y, z, h, t, m = "green", r = 0.026, x = 0, u = 0) =>
    beam(bicycle, m, V(x, y, z), V(u, h, t), r);
  for (let s of [-1, 1]) {
    strut(0.36, 0.57, 0.32, 0, "green", 0.014, s * 0.047);
    strut(0.36, 0.57, 0.84, 0.18, "green", 0.014, s * 0.047);
    strut(0.36, -0.57, 0.86, -0.42, "steel", 0.017, s * 0.047);
  }
  strut(0.32, 0, 0.91, 0.195);
  strut(0.32, 0, 0.77, -0.45);
  strut(0.81, 0.16, 0.84, -0.43);
  strut(0.77, -0.45, 1.13, -0.38, "steel");
  strut(1.11, -0.38, 1.11, -0.38, "black", 0.022, -0.32, 0.32);
  oval(bicycle, "rubber", 0, 0.93, 0.2, 0.104, 0.042, 0.17);
  add(bicycle, new T.TorusGeometry(0.09, 0.009, 8, 24), "steel", 0.04, 0.32, 0).rotation.y = PI / 2;
  bars = new T.Group();
  camera.add(bars);
  for (let s of [-1, 1]) {
    beam(bars, "steel", V(0, -0.29, -0.57), V(s * 0.29, -0.22, -0.47), 0.014);
    beam(bars, "black", V(s * 0.23, -0.235, -0.49), V(s * 0.38, -0.196, -0.44), 0.023);
    beam(bars, "rubber", V(s * 0.21, -0.228, -0.49), V(0, -0.36, -0.62), 0.004);
  }
  tube(bars, "black", 0, -0.345, -0.56, 0.021, 0.17);
  oval(bars, "steel", 0.17, -0.215, -0.51, 0.032);
  floatBob = new T.Group();
  scene.add(floatBob);
  tube(floatBob, "red", 0, 0.09, 0, 0.04, 0.19);
  tube(floatBob, "white", 0, 0.03, 0, 0.05, 0.07);
  rod = new T.Group();
  camera.add(rod);
  beam(rod, "bark", V(0.4, -0.44, -0.23), V(0.16, 0.04, -1.35), 0.016);
}
function busLine() {
  let t = world.arrival;
  return t < 4
    ? "Водитель   —   Следующая Капани. Кому выходить, собирайтесь."
    : t < 10
      ? "Три дня без будильника. Даже телефон можно оставить на дне рюкзака."
      : t < 14
        ? "Водитель   —   Дальше лесом пойдёшь? Виктора спроси на развилке."
        : "Водитель   —   Счастливо! И дождевик не забудь.";
}
function arrive(dt) {
  let w = world,
    p = player;
  if (w.arrival === 0) sound("car", 0.43);
  w.arrival = min(18, w.arrival + dt);
  let t = w.arrival,
    f = 1 - (1 - clamp(t / 14)) ** 1.5;
  let x = mix(953, 1011, f),
    z = 188 + 0.018 * (x - 953);
  coach.position.set(x, elevation(x, z) + 0.015, z);
  if (t < 14) {
    Object.assign(p, { x: x + 1.05, z: z + 0.76, y: coach.position.y + 0.46 });
  } else {
    let r = smooth(14, 17.43, t);
    p.x = mix(1012.05, 1013, r);
    p.z = mix(z + 0.76, 191, r);
    p.y = mix(coach.position.y + 0.46, elevation(1013, 191), r);
  }
  if (t === 18) {
    Object.assign(p, start, { z: 191, y: elevation(start.x, 191) });
    w.depart = 0;
    sound("car", 0.45);
    save();
  }
}
function toggleBike() {
  if (player.load || swim || player.flying || player.perch || ghost || fishing)
    return toast("Освободите руки и встаньте на землю");
  let w = world;
  w.ride = !w.ride;
  activeItem = "";
  w.bike.speed = 0;
  if (!w.ride) {
    let x = player.x + cos(player.yaw) * 0.92,
      z = player.z + sin(player.yaw) * 0.92;
    if (blocked(x, z, player.y) || !inside(x, z)) {
      x = player.x;
      z = player.z;
    }
    Object.assign(w.bike, { x, z, a: player.yaw });
  }
  sound("dug_metal", 0.45);
  save();
}
function bikeTick(dt) {
  let w = world,
    p = player;
  if (w.depart != null && w.depart < 8) {
    w.depart += dt;
    let x = 1011 + w.depart ** 2 * 1.53,
      z = 189 + (x - 1011) * 0.32;
    coach.position.set(x, elevation(x, z), z);
    coach.rotation.y = -0.32;
  }
  if (!w.ride) return;
  Object.assign(w.bike, { x: p.x, z: p.z, a: p.yaw });
  if (swim) {
    w.ride = false;
    w.bike.speed = 0;
    toast("Велосипед остался у воды");
  }
}
function ridingSpeed(speed, dt, climb) {
  let b = world.bike;
  player.yaw += ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * dt * 1.62;
  let desired = keys.back ? 0 : keys.up ? (road(player.x, player.z) < 2 ? 11.2 : 5.1) / (1 + climb * 4) : 0;
  b.speed = mix(b.speed || 0, desired, 1 - exp(-dt * (keys.back ? 7 : keys.up ? 1.7 : 0.84)));
  return b.speed;
}
function extraView(dt) {
  let w = world,
    p = player,
    b = w.bike;
  coach.visible = w.story === 1 && (w.arrival < 18 || w.depart < 8);
  if (w.story === 1 && w.arrival < 18) {
    let t = w.arrival;
    camera.position.y = p.y + 1.62 + sin(now * 12) * 0.009;
    camera.rotation.y = -p.yaw - 0.26 * sin(t * 0.4);
    camera.rotation.z = 0.005 * cos(t * 3);
  }
  bicycle.visible = playing && !w.ride && dist(b, p) < 70;
  bars.visible = w.ride && !photoMode && screenMode === "game";
  bars.rotation.z = sin(stride * 2) * 0.017;
  bicycle.position.set(b.x, floorAt(b.x, b.z, 99), b.z);
  bicycle.rotation.set(0, -b.a, -0.092);
  rod.visible = floatBob.visible = !!fishing;
  if (photoMode) {
    camera.position.copy(photoMode.pos);
    camera.rotation.set(p.pitch, -p.yaw, 0, "YXZ");
    camera.fov = photoMode.fov;
  }
}
function castLine() {
  if (world.season === 3) return toast("Лёд до самого берега. Вернитесь после оттепели.");
  if (fishing) {
    if (fishing.t >= fishing.bite && fishing.t < fishing.bite + 1.8) {
      give(stack("fish"), true);
      world.flags.fish = true;
      sound("big_splash");
      toast("Окунь! Можно приготовить уху.");
    } else toast("Слишком рано. Рыба ушла.");
    fishing = null;
    return;
  }
  player.yaw = 0;
  player.pitch = -0.29;
  fishing = { t: 0, bite: 3 + Math.random() * 6 };
  sound("water");
}
function fishTick(dt) {
  if (!fishing) return;
  let f = fishing;
  f.t += dt;
  let l = clamp(f.t / 0.72);
  floatBob.position.set(
    870,
    11.05 + 0.82 * sin(l * PI) + 0.055 * sin(now * 5) - (f.t >= f.bite ? 0.21 : 0),
    210 - l * 5,
  );
  rod.rotation.x = sin(l * PI) * 0.42;
  if (f.t > f.bite + 1.8 || dist(pier, player) > 4) {
    toast("Сорвалась…");
    fishing = null;
  }
}
function fishLine() {
  return fishing.t > fishing.bite ? "Клюёт!  " + keyLabel("use") + "  Подсечь" : "Следите за поплавком";
}
function toggleCamera(free = false) {
  if (photoMode) {
    player.yaw = photoMode.a;
    player.pitch = photoMode.b;
    photoMode = null;
    hiddenHUD = false;
    post.exposure.value = 1;
    post.aperture.value = 0;
    return;
  }
  if (player.perch || swim || world.ride || fishing) return toast("Встаньте на твёрдую землю");
  photoMode = { free, pos: camera.position.clone(), a: player.yaw, b: player.pitch, fov: settings.fov };
  hiddenHUD = false;
}
function photoTick(dt) {
  let f = photoMode;
  if (!f.free) return;
  let v = camera.getWorldDirection(V()).multiplyScalar((+!!keys.up - +!!keys.back) * dt * 5);
  v.addScaledVector(V(cos(player.yaw), 0, sin(player.yaw)), (+!!keys.right - +!!keys.left) * dt * 5);
  v.y += (+!!keys.jump - +!!keys.duck) * dt * 4;
  let q = f.pos.clone().add(v);
  if (dist(q, player) < 25 && inside(q.x, q.z) && q.y < player.y + 17) f.pos.copy(q);
  f.pos.y = max(f.pos.y, elevation(f.pos.x, f.pos.z) + 0.25);
}
function photoHud() {
  $("#objective").innerHTML =
    tag(photoMode.free ? "Свободная камера" : "Фотоаппарат") +
    "Колесо · зум　 R / F · свет　 Q / E · фокус　 B · диафрагма<br>Enter · снять　 H · интерфейс　 P · выйти";
  $("#heading").textContent =
    Math.round((settings.fov / photoMode.fov) * 10) / 10 +
    "×   /   " +
    post.focus.value.toFixed(1) +
    " м   /   " +
    post.exposure.value.toFixed(1) +
    "× свет";
  $("#prompt").textContent = "";
  $("#subtitles").textContent = photoMode.free ? "WASD · движение   Пробел / Ctrl · высота" : "";
}
function picture(width = 1120, quality = 0.84) {
  let c = document.createElement("canvas");
  c.width = min(canvas.width, width);
  c.height = Math.round((c.width * canvas.height) / canvas.width);
  draw();
  c.getContext("2d").drawImage(canvas, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", quality);
}
function photoKey(a) {
  if (a === "photo") toggleCamera();
  if (a === "hud") hiddenHUD = !hiddenHUD;
  if (a === "lamp" || a === "rotate")
    post.exposure.value = clamp(post.exposure.value + (a === "rotate" ? 0.15 : -0.15), 0.25, 2.5);
  if (a === "snap" || a === "use")
    post.focus.value = clamp(post.focus.value * (a === "use" ? 1.35 : 0.74), 0.5, 85);
  if (a === "build") post.aperture.value = (post.aperture.value + 1) % 4;
  if (a !== "snapShot") return;
  let subject = world.animals.find(
    (o) =>
      fauna.get(o.id)?.userData.mixer &&
      dist(o, photoMode.pos) < 48 &&
      inFrame(fauna.get(o.id).position, o.flight ? 0.09 : 0.31, 0.45),
  );
  let name = closestPlace(photoMode.pos)[0];
  if (subject) {
    world.flags["photo_" + subject.t] = true;
    name += " · " + species[subject.t][0];
  }
  world.photos.unshift({
    img: picture(),
    caption:
      name +
      " · " +
      seasons[world.season] +
      " · день " +
      (1 + floor(world.minutes / 1440)) +
      " · " +
      clockString(),
  });
  patrolShot();
  sound("place_node", 0.4);
  toast("Кадр сохранён · " + name);
  save();
}
canvas.addEventListener("wheel", (e) => {
  if (photoMode) photoMode.fov = clamp(photoMode.fov + Math.sign(e.deltaY) * 4, 12, 100);
});
