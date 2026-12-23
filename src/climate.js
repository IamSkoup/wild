const burners = ["fire", "campfire", "stove"],
  flameSets = [];
Object.assign(plans, {
  table: ["Верстак", { stick: 4, slat: 2 }, 6],
  cabinet: ["Шкаф", { slat: 6, metal: 1 }, 8],
  workshop: ["Мастерская", { wood: 3, iron: 2, copper: 1, quartz: 2 }, 21],
  stove: ["Печь", { clay: 4, stone: 4, metal: 1 }, 11],
  radiator: ["Радиатор", { copper: 2, iron: 1 }, 9],
  campfire: ["Костёр", { stick: 4, bark: 1 }, 4],
  garage: ["Гараж", { wood: 6, metal: 3 }, 18],
  carport: ["Навес для Нивы", { slat: 8, stick: 4 }, 12],
  plot: ["Грядка", { soil: 3, stick: 4 }, 6],
  barrel: ["Дождевая бочка", { slat: 3, metal: 1 }, 6],
  lantern: ["Уличный фонарь", { pane: 1, metal: 1, lamp: 1 }, 7],
});
stores.push("cabinet");
const powerOf = (b) => (b.on ? clamp((b.fuel ?? 120) / 85) ** 0.6 : 0);
const coldFactor = () => (creative() ? 0 : clamp((36.15 - player.temp) / 1.95));
const heatFactor = () => (creative() ? 0 : clamp((player.temp - 37.2) / 1.85));
const thermalRegen = () => 1 - 0.68 * max(coldFactor(), heatFactor());
let ambientHeat = 0,
  fireVolume = 0;
function roomAt(p) {
  if (abs(p.x - house.x) < 6 && abs(p.z - house.z) < 4.6 && p.y < 14.5)
    return { roof: true, seal: 0.92 - 0.28 * world.door - 0.22 * world.shutter, lining: 0 };
  let roof = sheltered(p.x, p.z, p.y) || inMine(p),
    sides = new Set(),
    lining = 0;
  for (let b of world.builds) {
    let [x, z] = localXZ(b, p.x, p.z);
    if (abs(b.y - p.y) > 2) continue;
    if (["garage", "carport"].includes(b.t) && abs(x) < 2.35 && abs(z) < 3.1)
      return { roof: true, seal: b.t === "garage" ? 0.64 : 0.24, lining: 0 };
    if (b.t === "tent" && abs(x) < 1.15 && abs(z) < 1.5) return { roof: true, seal: 0.62, lining: 0 };
    if (!["wall", "window", "door"].includes(b.t) || b.open || abs(x) > 1.56 || abs(z) > 4.6) continue;
    sides.add((abs(sin(b.a)) > 0.5 ? "x" : "z") + Math.sign(z * cos(b.a) + z * sin(b.a)));
    if (b.lined) lining += 0.06;
  }
  return {
    roof,
    seal: inMine(p) ? 0.73 : roof ? min(1, 0.16 + 0.175 * sides.size + lining) : 0.06 * sides.size,
    lining,
  };
}
function sharedRoom(a, b) {
  if (!roomAt(a).roof || !roomAt(b).roof || abs(a.y - b.y) > 1.2) return false;
  for (let j = 1; j < 6; j++)
    if (!roomAt({ x: mix(a.x, b.x, j / 6), z: mix(a.z, b.z, j / 6), y: a.y }).roof) return false;
  return !occluded(b.x, b.y + 1.3, b.z);
}
function protection() {
  let p = player,
    c = world.niva;
  ambientHeat = fireVolume = 0;
  if (c?.inside) {
    roofed = true;
    shelter = 0.94 - 0.74 * vent(c);
    ambientHeat = warmth(c) * (1 - vent(c) * 0.88);
    heated = ambientHeat > 0.12;
    return;
  }
  let room = roomAt(p);
  roofed = room.roof;
  shelter = room.seal;
  for (let b of world.builds) {
    if (!burners.includes(b.t) || !b.on) continue;
    let d = dist(b, p),
      stove = b.t === "stove",
      outside = b.t === "campfire";
    if (d > 14) continue;
    let f = powerOf(b),
      heater =
        stove &&
        world.builds.find(
          (a) => a.t === "radiator" && a.on && dist(a, b) < 8 && dist(a, p) < 4 && sharedRoom(p, a),
        );
    fireVolume = max(fireVolume, f * clamp(1 - d / 9));
    if (outside) {
      if (d < 5 && !occluded(b.x, b.y + 0.69, b.z)) ambientHeat += f * clamp(1 - d / 5);
    } else if ((d < 8 || heater) && sharedRoom(p, b))
      ambientHeat += f * (stove ? 1.22 : 1) * (0.21 + 0.79 * shelter) * (heater ? 1.28 : 1 - d / 14);
    else if (d < 1.7 && !occluded(b.x, b.y + 1.32, b.z)) ambientHeat += 0.12 * f;
  }
  heated = ambientHeat > 0.12;
}
function temperature(minutes, active) {
  let p = player,
    w = world,
    c = w.niva,
    [lo, hi] = [
      [-3, 22],
      [12, 36],
      [-5, 18],
      [-25, 2],
    ][w.season];
  let daylightHeat = (1 + cos(((w.minutes - 850) * PI) / 720)) * 0.5;
  let shade = roofed || [3, 9, 10].includes(region(p.x, p.z)) || colliders.some((t) => dist(p, t) < 2.7);
  let target =
    mix(lo, hi, 0.19 + 0.73 * daylightHeat) - w.cloud * 3 - w.wind * 3 - w.rain * 4 - (p.y - 12) * 0.09;
  w.outside = mix(w.outside ?? target, clamp(target, lo, hi), 1 - exp(-minutes / 14));
  let sunHeat = daylight() * (1 - w.cloud) * (shade ? 0 : 4);
  let air = mix(w.outside + sunHeat, 16, shelter * 0.29) + ambientHeat * 28;
  if (inMine(p)) air = 8;
  else if (!ambientHeat && !c.inside) air = clamp(air, lo, hi);
  if (c.inside) air += daylightHeat * 7 * (1 - vent(c));
  p.air = mix(p.air ?? air, air, 1 - exp(-minutes / 1.5));
  if (creative()) {
    p.comfort = 0;
    return;
  }
  let rain = roofed ? 0 : max(0, w.rain - 0.01),
    coat = p.gear.parka ? 1.4 : p.gear.coat ? 1 : 0;
  p.wet = clamp(
    p.wet +
      minutes * (swim ? 24 : rain * (coat ? 0.58 : 1.95) - 0.14 - 0.13 * daylight() - ambientHeat * 3),
    0,
    100,
  );
  let feels =
    p.air +
    coat * 11 * (1 - 0.005 * p.wet) +
    (active ? (running ? 6 : 2) : 0) +
    (sleeping && shelter > 0.8 ? 5 : 0) -
    p.wet * 0.145 -
    w.wind * 6 * (1 - shelter) -
    (swim ? 19 : 0);
  let stress = clamp((min(0, feels - 12) + max(0, feels - 27)) / 20, -1.5, 1.4) * [0.48, 1, 1.23][w.level];
  p.comfort = mix(p.comfort, clamp(stress, -1, 1), 1 - exp(-minutes / 4));
  p.temp = mix(p.temp, clamp(36.6 + stress * 2.68, 32, 40), 1 - exp(-minutes / 39));
}
function homestead(mins) {
  let changed = false;
  for (let b of world.builds) {
    if (burners.includes(b.t) && b.on && !creative()) {
      b.fuel = max(0, (b.fuel ?? 120) - mins * (b.t === "campfire" ? 1.18 + world.rain : 0.76));
      if (!b.fuel) {
        b.on = false;
        changed = true;
      }
    }
    if (b.t === "barrel" && !sheltered(b.x, b.z, b.y) && world.season !== 3)
      b.water = min(12, (b.water || 0) + world.rain * mins * 0.12);
    if (b.t === "plot" && b.planted && world.season !== 3) {
      if (!sheltered(b.x, b.z, b.y)) b.water = min(360, (b.water || 0) + world.rain * mins * 4);
      let prev = b.growth;
      b.growth = min(420, b.growth + min(b.water, mins) * (0.43 + 0.57 * daylight()));
      b.water = max(0, b.water - mins);
      if (floor(prev / 105) !== floor(b.growth / 105)) changed = true;
    }
  }
  if (changed) rebuild();
}
let facilityTarget;
function facility(b) {
  facilityTarget = b;
  let name = plans[b.t][0],
    body = "",
    button = (label, k) => btn(label, "operateFacility('" + k + "')");
  if (burners.includes(b.t)) {
    body =
      metric("Топливо", Math.ceil(b.fuel ?? 120) + " / 720") +
      metric("Мощность", Math.round(powerOf(b) * 100) + "%") +
      '<div class="actions">' +
      button(b.on ? "Погасить" : "Разжечь", "toggle") +
      button("Ветка +45", "stick") +
      button("Бревно +300", "log") +
      button("Уголь +180", "coal") +
      btn("Рецепты", "recipeMenu()") +
      "</div>";
  } else if (b.t === "barrel")
    body = metric("Собрано", floor(b.water || 0) + " / 12") + button("Набрать в бутылку", "draw");
  else if (b.t === "plot")
    body =
      metric("Влажность", floor((b.water || 0) / 3.6) + "%") +
      metric("Зрелость", floor((b.growth || 0) / 4.2) + "%") +
      (b.planted
        ? b.growth >= 420
          ? button("Собрать овощи", "harvest")
          : button("Полить · 1 вода", "water")
        : button("Посадить семена", "plant")) +
      "<p>Дождь поливает грядку. Зимой рост приостанавливается.</p>";
  panel("facility", name, body, true, "resume()");
}
function operateFacility(k) {
  let b = facilityTarget;
  if (!world.builds.includes(b)) return resume();
  let spend = (t) => creative() || pay({ [t]: 1 });
  if (k === "toggle") {
    if (!b.fuel && !b.on) return toast("Добавьте топлива");
    b.on = !b.on;
  } else if (k === "draw") {
    if (!(b.water >= 1)) return toast("Мало воды");
    if (!spend("bottle")) return toast("Нужна бутылка");
    b.water--;
    give(stack("dirty"), true);
  } else if (k === "plant") {
    if (b.planted || !spend("seed")) return toast("Нужны семена");
    Object.assign(b, { planted: true, growth: 0, water: 0 });
  } else if (k === "water") {
    let t = count("dirty") ? "dirty" : "water";
    if (b.water >= 350 || !spend(t)) return toast("Проверьте запас воды и влажность");
    b.water = 360;
    give(stack("bottle"), true);
  } else if (k === "harvest") {
    if (!(b.growth >= 420)) return;
    give(stack("veg", 4), true);
    give(stack("seed", 2), true);
    learn("gather", 3);
    Object.assign(b, { planted: false, growth: 0, water: 0 });
  } else {
    if (b.fuel >= 720 || !spend(k)) return toast("Нет места или топлива");
    b.fuel = min(720, (b.fuel ?? 120) + { stick: 45, log: 300, coal: 180 }[k]);
    b.on = true;
  }
  sound("place_node");
  rebuild();
  facility(b);
}
function insulate(b) {
  if (!b || b.lined || !world.builds.includes(b)) return;
  if (!creative() && !pay({ lining: 1 })) return toast("Нужен утеплитель с верстака");
  b.lined = true;
  learn("building");
  rebuild();
  manage(b);
}

// The same mesh and materials serve every lit fire. Vary the phase with world position.
const plumeGeo = new T.SphereGeometry(1, 12, 14);
const flameMat = [0xe42f07, 0xff6d0b, 0xffd66b].map(
  (color, i) =>
    new T.ShaderMaterial({
      uniforms: { time: animTime, base: { value: new T.Color(color) }, layer: { value: i } },
      vertexShader: `
 uniform float time,layer;
 varying float height01;
 varying vec2 coord;
 void main(){
   vec3 p=position;
   float h=clamp(p.y*.5+.5,0.,1.);height01=h;coord=uv;
   float t=time*(5.+layer)+modelMatrix[3].x*4.+modelMatrix[3].z*6.;
   p.xz*=1.38-1.22*h;
   p.x+=h*h*(.57*sin(h*6.-t)+.37*cos(h*9.+t*.55));
   p.z+=h*.32*sin(h*7.+t*.72);
   p.y+=h*.15*sin(8.*h-t);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `
 uniform vec3 base;
 uniform float time;
 varying float height01;
 varying vec2 coord;
 void main(){
   float h=height01;
   float f=.55+.23*sin(10.*coord.x+time*9.+h*13.);
   vec3 core=mix(vec3(1.35,.72,.16),base,smoothstep(.02,.64,h));
   gl_FragColor=vec4(core,(1.-smoothstep(.28,1.,h))*f);
 }`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
);
const smokeMap = (() => {
  let c = document.createElement("canvas");
  c.width = c.height = 96;
  let ctx = c.getContext("2d"),
    r = rng(91);
  for (let i = 0; i < 36; i++) {
    let a = i * 2.4,
      x = 48 + cos(a) * r() * 22,
      y = 48 + sin(a) * r() * 22;
    let grad = ctx.createRadialGradient(x, y, 0, x, y, 17 + r() * 11);
    grad.addColorStop(0, "#ffffff36");
    grad.addColorStop(1, "#ffffff00");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 96, 96);
  }
  return new T.CanvasTexture(c);
})();
const smokeMat = Array.from(
  { length: 8 },
  (_, i) =>
    new T.SpriteMaterial({
      map: smokeMap,
      color: 0x878988,
      transparent: true,
      opacity: 0.28 * (1 - i / 8),
      depthWrite: false,
      rotation: i * 0.78,
    }),
);
function buildDetails(b, g, part, post, preview) {
  let t = b.t;
  if (b.lined) {
    if (t === "wall") part(0, 1.28, 0, 2.7, 2.52, 0.185, "pale");
    for (let s of [-1, 1]) part(s * 1.34, 1.3, 0, 0.12, 2.6, 0.24, "pale");
  }
  if (t === "window" && !b.open) {
    part(0, 1.56, 0, 0.056, 1.17, 0.18, "darkwood");
    part(0, 1.56, 0, 1.67, 0.056, 0.18, "darkwood");
    if (!preview) hitbox(b, 0, 1.54, 0, 1.53, 1.02, 0.06);
  }
  if (t === "shelf")
    b.store.forEach((o, i) => {
      if (!o) return;
      let m = models[o.t].clone(),
        s = new T.Box3().setFromObject(m),
        size = s.getSize(V());
      let scale = min(0.91, 0.32 / max(size.x, size.y, size.z));
      m.scale.setScalar(scale);
      m.position.set(((i % 3) - 1) * 0.365, 0.14 + 0.42 * floor(i / 3) - s.min.y * scale, 0);
      g.add(m);
    });
  if (t === "cabinet") {
    part(0, 1.04, 0, 1.32, 2.09, 0.65, "darkwood", true);
    for (let s of [-1, 1]) {
      part(0.33 * s, 1.08, 0.337, 0.64, 1.91, 0.077, "plank");
      part(0.108 * s, 1, 0.408, 0.054, 0.2, 0.052, brass);
    }
  }
  if (t === "workshop") {
    for (let s of [-1, 1]) {
      part(s * 0.88, 0.48, 0, 0.33, 0.96, 1, enamel, true);
      for (let j = 0; j < 3; j++) part(s * 0.88, 0.23 + j * 0.26, 0.52, 0.28, 0.18, 0.04, "steel");
    }
    part(0, 1, 0, 2.16, 0.17, 1.07, "darkwood", true);
    part(0, 1.49, -0.46, 2.15, 1.03, 0.088, "plank", true);
    for (let i = 0; i < 4; i++) {
      let m = models[["wrench2", "hammer2", "saw2", "axe2"][i]].clone();
      m.scale.setScalar(0.68);
      m.position.set(-0.75 + 0.5 * i, 1.26, -0.39);
      g.add(m);
    }
  }
  if (t === "lantern") {
    post(0, 0, 3.2);
    part(0, 3.06, 0, 0.32, 0.48, 0.32, b.on ? glow : "steel");
    part(0, 3.33, 0, 0.52, 0.08, 0.52, enamel);
  }
  if (["garage", "carport"].includes(t)) {
    for (let s of [-1, 1]) {
      for (let z of [-2.91, 2.91]) post(s * 2.27, z, 3, 0.19);
      part(1.17 * s, 3.26, 0, 2.64, 0.15, 6.39, enamel).rotation.z = -s * 0.24;
      if (t === "garage") part(2.29 * s, 1.47, 0, 0.13, 3, 6, "plank", true);
    }
    if (t === "garage") part(0, 1.44, -2.97, 4.52, 3.08, 0.17, "plank", true);
  }
  if (t === "radiator") {
    for (let i = -4; i < 5; i++)
      part(0.106 * i, 0.55, 0, 0.084, 0.84, 0.19, b.on ? "white" : "steel", true);
    for (let h of [0.22, 0.85]) part(0, h, 0, 1.14, 0.062, 0.08, "steel");
  }
  if (t === "plot") {
    part(0, 0.093, 0, 1.7, 0.185, 1.39, mineralPaint.soil);
    for (let s of [-1, 1]) {
      part(0.87 * s, 0.11, 0, 0.065, 0.25, 1.43);
      part(0, 0.11, 0.69 * s, 1.74, 0.25, 0.06);
    }
    if (b.planted)
      for (let i = 0; i < 12; i++) {
        let x = ((i % 4) - 1.5) * 0.39,
          z = (floor(i / 4) - 1) * 0.41;
        oval(g, "green", x, 0.22, z, 0.14, 0.065 + (0.31 * b.growth) / 420, 0.072).rotation.z =
          sin(i) * 0.53;
        if (b.growth >= 420) oval(g, orange, x + 0.06, 0.25, z, 0.099);
      }
  }
  if (t === "barrel") {
    tube(g, "plank", 0, 0.55, 0, 0.46, 1.1);
    for (let y of [0.17, 0.91]) tube(g, "steel", 0, y, 0, 0.47, 0.049);
    tube(g, b.water >= 1 ? blue : "darkwood", 0, 1.106, 0, 0.405, 0.02);
    if (!preview) hitbox(b, 0, 0.55, 0, 0.86, 1.1, 0.86);
  }
  if (t === "stove") {
    part(0, 0.56, 0, 1, 1.19, 0.9, "steel", true);
    part(0, 0.51, 0.46, 0.79, 0.77, 0.04, "black");
    tube(g, "black", 0, 1.86, -0.19, 0.115, 1.5);
    part(0, 1.18, 0, 1.07, 0.09, 1.05, "black");
  }
  if (!burners.includes(t) || preview) return;
  if (t !== "stove") hitbox(b, 0, 0.16, 0, 0.97, 0.32, 0.97);
  if (!b.on) return;
  let anchor = new T.Group();
  g.add(anchor);
  anchor.position.set(0, t === "stove" ? 0.28 : 0.21, t === "stove" ? 0.5 : 0);
  if (t === "stove") anchor.scale.set(0.68, 0.68, 0.37);
  let flames = [],
    sparks = [],
    smoke = [],
    coals = [];
  let n = settings.preset < 2 ? 5 : 10;
  for (let i = 0; i < n; i++) {
    let a = i * 2.4;
    let mesh = add(anchor, plumeGeo, flameMat[i % 3], 0.201 * sin(a), 0.21, 0.2 * cos(a));
    mesh.castShadow = false;
    flames.push(mesh);
    sparks.push(oval(anchor, glow, 0, 0, 0, 0.012));
    coals.push(faceted(anchor, glow, 0.3 * sin(a), 0.046, 0.27 * cos(a), 0.075, 0.04, 0.065));
    if (i < 7) {
      let m = new T.Sprite(smokeMat[i]);
      g.add(m);
      smoke.push(m);
    }
  }
  flameSets.push({
    b,
    anchor,
    flames,
    sparks,
    smoke,
    coals,
    logs: g.children.filter((o) => o.name === "firewood"),
  });
}
function flameTick() {
  for (let { b, anchor, flames, sparks, smoke, coals, logs } of flameSets) {
    let f = powerOf(b),
      d = dist(b, player);
    anchor.visible = d < 65;
    smoke.forEach((m) => (m.visible = d < 38));
    if (d >= 65) continue;
    logs.forEach((m, i) => {
      m.material = f < 0.16 * (i + 1) ? mat.black : f < 0.19 * (i + 1) ? mat.darkwood : mat.bark;
    });
    flames.forEach((m, i) => {
      let a = now * 7 + i * 13.7,
        h = f * (0.341 + 0.128 * sin(a) + 0.081 * cos(a * 0.44)) + 0.034;
      m.scale.set(0.096 + h * 0.18, h, 0.136);
      m.position.y = h * 0.77;
      m.rotation.z = 0.3 * sin(a * 0.67) - world.wind * 0.22;
      let j = (now * 0.79 + i * 0.317) % 1,
        s = sparks[i];
      s.position.set(0.33 * sin(i * 5) + world.wind * j * 0.52, 0.16 + j * 1.8 * f, 0.32 * cos(i * 4));
      s.scale.setScalar(0.016 * (1 - j) * f);
      coals[i].scale.y = 0.061 * f;
    });
    smoke.forEach((m, i) => {
      let j = (now * 0.28 + i / 7) % 1;
      m.position.set(
        0.077 * sin(i + now) + j * j * world.wind * 1.63,
        (b.t === "stove" ? 2.6 : 0.64) + j * 2.41,
        0.1 * cos(i + now),
      );
      m.material = smokeMat[floor(j * 8)];
      m.scale.setScalar((0.46 + j * 1.48) * f);
    });
  }
}
