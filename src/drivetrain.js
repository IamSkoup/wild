// Metres, seconds, radians. Positive heading turns east, local -Z points forward.
const axlePoints = [
  [-0.715, -1.1],
  [0.715, -1.1],
  [-0.7, 1.1],
  [0.7, 1.1],
];
function makeNiva() {
  return {
    x: 1020,
    z: 187.9,
    a: 1.9,
    y: elevation(1020, 187.9),
    v: 0,
    lateral: 0,
    yawRate: 0,
    vy: 0,
    pitch: 0,
    roll: 0,
    steer: 0,
    gas: 0,
    brake: 0,
    clutch: 0,
    gear: 0,
    low: false,
    lock: false,
    park: true,
    rpm: 0,
    run: false,
    key: false,
    start: 0,
    manual: false,
    shift: 0,
    odo: 0,
    damage: 0,
    wear: 0,
    fuel: 32,
    battery: 0.88,
    temp: 18,
    coolant: 0.9,
    oil: 0.94,
    spare: 1,
    can: 10,
    windows: [0, 0],
    left: false,
    right: false,
    hood: false,
    hatch: false,
    lights: 0,
    turn: 0,
    hazard: false,
    wipe: 0,
    washer: 0,
    fluid: 2,
    fan: 0,
    heat: 0,
    defrost: false,
    dash: false,
    radio: false,
    lamp: false,
    glove: false,
    visorL: false,
    visorR: false,
    mirrors: [0, 0, 0],
    dirt: 0,
    glass: 0,
    fog: 0,
    rearFog: 0,
    wetGlass: 0,
    wheels: axlePoints.map(() => ({ health: 1, spin: 0, travel: 0, angle: 0, slip: 0, dirt: 0 })),
    trunk: { t: "chest", store: [stack("kit"), stack("metal", 3), stack("water", 3), stack("battery")] },
    box: { t: "shelf", store: [stack("bandage")] },
    cam: 0,
    inside: false,
  };
}
const wheelRadius = 0.348,
  driveRatios = [-3.53, 0, 3.67, 2.1, 1.36, 1, 0.82];
function carPoint(c, u, z) {
  return { x: c.x + cos(c.a) * u - sin(c.a) * z, z: c.z + sin(c.a) * u + cos(c.a) * z };
}
function carLocal(c, x, z) {
  return [(x - c.x) * cos(c.a) + (z - c.z) * sin(c.a), -(x - c.x) * sin(c.a) + (z - c.z) * cos(c.a)];
}
// Use the same three contact discs for the edge prompt and the vehicle collision test.
const bodyOffsets = [-1.09, 0, 1.09],
  bodyRadius = 0.82;
function atMapEdge(c) {
  for (let offset of bodyOffsets) {
    const { x, z } = carPoint(c, 0, offset);
    for (let i = 0, j = border.length - 1; i < border.length; j = i++) {
      const [ax, az] = border[j],
        [bx, bz] = border[i];
      if (
        x < min(ax, bx) - bodyRadius ||
        x > max(ax, bx) + bodyRadius ||
        z < min(az, bz) - bodyRadius ||
        z > max(az, bz) + bodyRadius
      )
        continue;
      const dx = bx - ax,
        dz = bz - az;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
      if ((x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2 <= bodyRadius ** 2) return true;
    }
  }
  return false;
}
function inNiva(x, z, y, pad = 0) {
  let c = world.niva;
  if (!c || abs(x - c.x) > 3 || abs(z - c.z) > 3 || y > c.y + 1.64 || y < c.y - 1.7) return false;
  let [u, v] = carLocal(c, x, z);
  return abs(u) < 0.84 + pad && abs(v) < 1.87 + pad;
}
const rutKey = (x, z) => Math.round(x * 4) + Math.round(z * 4) * 8192;
const roadKinds = ["Асфальт", "Грунт", "Трава", "Песок", "Грязь", "Настил", "Лёд"];
function contact(x, z, y, foot = false) {
  const elevationY = elevation(x, z),
    h = foot ? y : floorAt(x, z, y);
  let water = waterAt(x, z),
    d = road(x, z),
    g = ditch(x, z),
    wet = world.wet,
    paved = sample(highwayGrid, x, z) < 2.48 && z < 490,
    lane = d < (sample(highwayGrid, x, z) < 4 ? 2.6 : 1.63),
    sand = !lane && (pondR(ponds[0], x, z) < 1.22 || g < 2),
    soft =
      0.46 +
      0.25 * sin(x * 0.31 + z * 0.27) +
      0.2 * cos(z * 0.61 - x * 0.18) +
      0.25 * (1 - smooth(2, 18, g)),
    rut = world.ruts?.[rutKey(x, z)],
    cut = rut ? rut[0] * exp(-max(0, world.elapsed - rut[1]) / 210) : 0,
    depth = water ? max(0, water.y - h) : 0,
    mud = clamp((wet - 0.24) * 1.35) * clamp(soft) * (lane ? 1 : sand ? 0.32 : 0.52),
    type =
      water && world.season === 3 ? 6 : h > elevationY + 0.095 ? 5 : paved ? 0 : sand ? 3 : lane ? 1 : 2;
  if ([0, 5, 6].includes(type)) mud = cut = 0;
  if (mud > 0.22) type = 4;
  let pool = poolAt(x, z);
  depth = max(depth, pool);
  let drag =
    [0.014, 0.034, 0.06, 0.101, 0.043, 0.022, 0.016][type] +
    0.18 * mud * mud +
    cut * 0.9 +
    min(0.35, depth * 0.7);
  let grip =
    [0.97, 0.72, 0.62, 0.49, 0.69, 0.73, 0.17][type] * (1 - wet * 0.22) - mud * 0.405 - depth * 0.34;
  if (world.season === 3) grip *= 0.64;
  return { x, z, type, depth, mud, cut, h: h - cut - mud * 0.055, drag, grip: max(0.09, grip) };
}
const roadPools = new Map();
function poolAt(x, z) {
  if (world.wet < 0.3 || world.season === 3) return 0;
  let a = roadPools.get(floor(x / 8) + floor(z / 8) * 256);
  if (!a) return 0;
  for (let p of a) {
    let q = ((x - p.x) / p.w) ** 2 + ((z - p.z) / p.h) ** 2;
    if (q < 1) return 0.115 * max(0, (world.wet - 0.3) / 0.7 - q);
  }
  return 0;
}
function digRut(w, s, c, dt) {
  if (s.mud < 0.05 || abs(c.v) + w.slip < 0.24) return;
  let key = rutKey(s.x, s.z),
    r = world.ruts;
  if (!r[key]) {
    if (world.rutQueue.length >= 1400) delete r[world.rutQueue.shift()];
    world.rutQueue.push(key);
  }
  r[key] = [
    min(0.137, s.cut + s.mud * dt * (0.22 + 0.045 * w.slip + 0.033 * abs(c.v))),
    world.elapsed,
    c.a,
  ];
}
function power(c) {
  return c.battery > 0.002 || c.run;
}
function vent(c) {
  return clamp((+c.left + +c.right + 0.6 * c.hatch + 0.55 * (c.windows[0] + c.windows[1])) * 0.74);
}
function warmth(c) {
  return power(c) ? (((c.heat / 3) * c.fan) / 3) * smooth(22, 75, c.temp) : 0;
}
function serviceTick(c, dt) {
  let roof = world.builds?.find((b) => {
    if (!["garage", "carport"].includes(b.t) || abs(b.y - c.y) > 2 || dist(b, c) > 4) return false;
    let [x, z] = localXZ(b, c.x, c.z);
    return abs(x) < 2.35 && abs(z) < 3.1;
  });
  let rain = roof ? 0 : world.rain;
  let draw =
    0.000003 +
    (c.key * 0.00013 +
      c.lights * 0.00021 +
      c.fan * 0.00012 +
      c.wipe * 0.000045 +
      c.defrost * 0.00057 +
      c.lamp * 0.0001 +
      c.radio * 0.00013 +
      c.hazard * 0.00014);
  c.battery = clamp(c.battery + dt * ((c.run ? 0.00196 : 0) - draw - (c.start > 0 ? 0.018 : 0)));
  let ambient = world.outside ?? [8, 18, 6, -4][world.season] - rain * 5;
  if (roof?.t === "garage") ambient = mix(ambient, 12, 0.28);
  if (c.start > 0 && ambient < 0) c.battery = clamp(c.battery - dt * 0.00055 * abs(ambient));
  let load = c.run ? 0.45 + (c.rpm / 5200) * (0.25 + c.gas) : 0;
  c.fuel = max(0, c.fuel - dt * load * (0.001 + 0.0014 * c.gas));
  c.temp +=
    dt *
    (load * 1.06 -
      (c.temp - ambient) *
        (0.003 + 0.001 * rain + 0.00027 * abs(c.v) + smooth(78, 94, c.temp) * c.coolant * 0.024));
  c.coolant = clamp(c.coolant - dt * (max(0, c.damage - 0.37) * 0.0007 + max(0, c.temp - 105) * 0.00003));
  c.oil = clamp(c.oil - dt * load * (0.00001 + 0.00045 * c.damage));
  c.wear = clamp(
    c.wear + dt * load * (0.000006 + 0.002 * max(0, 0.32 - c.oil) + max(0, c.temp - 107) * 0.00006),
  );
  if (world.level === 3) {
    Object.assign(c, {
      oil: 1,
      damage: 0,
      wear: 0,
      coolant: 1,
      fuel: 42,
      battery: 1,
      temp: min(95, c.temp),
    });
    for (let w of c.wheels) w.health = 1;
  }
  if (c.run && (!c.fuel || c.temp > 126 || c.damage + c.wear >= 1 || !c.oil)) c.run = false;
  let humid = (c.inside ? 0.0025 + player.wet * 0.00006 : 0) + rain * 0.017;
  let fogRate = humid - vent(c) * 0.052 - warmth(c) * 0.11 - 0.006 * c.fan * power(c) - 0.004;
  c.fog = clamp(c.fog + dt * fogRate);
  c.rearFog = clamp(c.rearFog + dt * (fogRate * 0.68 - 0.105 * (c.defrost && power(c))));
  c.washer = max(0, c.washer - dt);
  let wiping = power(c) && (c.wipe || c.washer);
  c.wetGlass = clamp(c.wetGlass + dt * (rain * 0.15 - 0.013 + (c.washer ? 0.8 : 0)));
  c.glass = clamp(
    c.glass - dt * (wiping ? (c.washer ? 0.42 : 0.013 * c.wetGlass * c.wipe) : 0.0007 * rain),
  );
}
function driveStep(c, input, dt) {
  const mass =
    1210 +
    (c.inside ? 75 : 0) +
    (c.winterKit ? 3.4 : 0) +
    c.can * 0.8 +
    c.trunk.store.reduce((s, o) => (o ? s + items[o.t].w * o.n : s), 0);
  const speed = abs(c.v);
  c.gas = mix(c.gas, input.gas, 1 - exp(-dt * 14));
  c.brake = mix(c.brake, input.brake, 1 - exp(-dt * 22));
  c.steer = mix(c.steer, (input.steer * 0.57) / (1 + speed * 0.046), 1 - exp(-dt * 6.8));
  c.shift = max(0, c.shift - dt);
  if (!c.manual && c.inside && c.run && !c.shift) {
    let next = c.gear;
    if (!next && c.gas > 0.05 && c.v > -0.4) next = 1;
    else if (next > 0 && next < 5 && speed * driveRatios[next + 1] * (c.low ? 229 : 128) > 3900) next++;
    else if (next > 1 && speed * driveRatios[next + 1] * (c.low ? 229 : 128) < 1540) next--;
    if (next !== c.gear) {
      c.gear = next;
      c.shift = 0.19;
    }
  }
  let pedal =
    c.manual || !c.inside
      ? input.clutch
      : max(
          input.clutch,
          c.shift ? 1 : 1 - clamp(speed * 0.55 + c.gas * 0.5 + max(0, c.rpm - 1150) * 0.00038),
        );
  c.clutch = mix(c.clutch, pedal, 1 - exp(-dt * (pedal > c.clutch ? 44 : c.manual ? 19 : 7)));
  const ratio = driveRatios[c.gear + 1] * 3.9 * (c.low ? 2.135 : 1.2);
  const wheels = c.wheels,
    mean = (a, b) => (wheels[a].spin + wheels[b].spin) * 0.5;
  let front = mean(0, 1),
    rear = mean(2, 3),
    shaft = (front + rear) * 0.5 * ratio;
  if (c.start > 0) {
    c.start = max(0, c.start - dt);
    c.rpm = mix(c.rpm, 720, 1 - exp(-dt * 6));
    if (!c.start && c.battery > 0.01 && c.fuel && c.temp < 118 && c.oil && c.damage + c.wear < 1 && c.key)
      c.run = true;
  }
  let torque = c.run
    ? (126 - 42 * ((c.rpm - 3300) / 3400) ** 2) *
      (1 - 0.65 * clamp(c.damage + c.wear)) *
      max(c.shift ? 0 : c.gas, clamp((950 - c.rpm) / 340, 0, c.manual ? 0.24 : 1)) *
      (1 - smooth(5550, 6030, c.rpm))
    : 0;
  let resistance = c.rpm > 0 ? 10 + 0.004 * c.rpm : 0;
  let capacity = 175 * (1 - c.clutch);
  let coupling = ratio
    ? clamp(
        ((c.rpm * PI) / 30 - shaft) * min(3, 0.7 / (dt * (4 + (ratio * ratio) / 6))),
        -capacity,
        capacity,
      )
    : 0;
  c.rpm = clamp(c.rpm + ((torque - resistance - coupling) * dt * 30) / (PI * 0.25), 0, 6700);
  if (c.run && c.rpm < 460) c.run = false;
  let drive = (coupling * ratio * 0.89) / 4;
  let center = c.lock ? clamp(((rear - front) * 0.55) / dt, -700, 700) : 0;
  let fx = 0,
    fy = 0,
    moment = 0,
    height = 0,
    grade = 0,
    bank = 0;
  for (let i = 0; i < 4; i++) {
    let w = wheels[i],
      [u, z] = axlePoints[i],
      p = carPoint(c, u, z),
      s = contact(p.x, p.z, c.y);
    w.ground = s;
    let sag = (1 - w.health) ** 3 * 0.098,
      roadY = s.h - sag;
    height += roadY * 0.25;
    grade -= (roadY * Math.sign(z)) / 4.4;
    bank += (roadY * Math.sign(u)) / 2.83;
    let compression = roadY - c.y + z * c.pitch - u * c.roll;
    let stroke = clamp(compression, -0.155, 0.135);
    let rate = (stroke - w.travel) / dt;
    w.travel = stroke;
    w.shock = max((w.shock || 0) * exp(-dt * 7), abs(rate));
    let normal = clamp(mass * 9.81 * 0.25 + stroke * 20300 + rate * 1180, 0, 8100);
    if (compression < -0.2) normal = 0;
    let steer = i < 2 ? c.steer : 0,
      cs = cos(steer),
      sn = sin(steer);
    let f = c.v - u * c.yawRate,
      r = c.lateral - z * c.yawRate;
    let forward = f * cs + r * sn,
      side = r * cs - f * sn;
    let radius = wheelRadius - sag;
    let axle = drive + (i < 2 ? center : -center);
    let brake = c.brake * (i < 2 ? 1000 : 710) + (i >= 2 && c.park ? 1550 : 0);
    let trialSpin = w.spin + (axle * dt) / 1.55;
    const slow = (v, step) => Math.sign(v) * max(0, abs(v) - step);
    trialSpin = slow(trialSpin, (brake * dt) / 1.55);
    let delta = trialSpin * radius - forward;
    let traction = normal * s.grip * (0.39 + 0.61 * w.health);
    if (c.winterKit && world.season === 3) traction *= s.type === 6 ? 1.65 : 1.23;
    let slip = abs(w.spin * radius - forward);
    w.slip = slip;
    let cap = traction * (1 - 0.24 * smooth(1, 6, slip));
    let longitudinal = clamp(
      delta * min(3000, 1.55 / (dt * radius ** 2 + (1.55 * dt * 4) / mass)),
      -cap,
      cap,
    );
    let limitSide = sqrt(max(0, traction ** 2 - longitudinal ** 2));
    let transverse = clamp(-side * min(4100, 38500 / (speed + 1)), -limitSide, limitSide);
    w.spin = clamp(
      slow(w.spin + ((axle - longitudinal * radius) * dt) / 1.55, (brake * dt) / 1.55),
      -145,
      145,
    );
    w.angle = (w.angle + w.spin * dt) % tau;
    longitudinal -= clamp(forward * 5, -1, 1) * normal * (s.drag + 0.12 * (1 - w.health));
    let along = longitudinal * cs - transverse * sn,
      across = longitudinal * sn + transverse * cs;
    fx += along;
    fy += across;
    moment += -z * across - u * along;
    digRut(w, s, c, dt);
    let grime = s.mud * (speed + min(12, slip)) * dt;
    w.dirt = clamp(w.dirt + grime * 0.019 - dt * s.depth * 0.12);
    c.dirt = clamp(c.dirt + grime * 0.0016 - dt * world.rain * 0.00011);
    c.glass = clamp(c.glass + grime * 0.0013);
    w.health = clamp(w.health - dt * (slip * 0.000039 + speed * 0.000004));
  }
  c.vy += clamp((height - c.y) * 290 - (c.vy - c.v * grade - c.lateral * bank) * 21, -9.81, 31) * dt;
  c.y += c.vy * dt;
  c.pitch = mix(c.pitch, Math.atan(grade) + (fx / mass) * 0.008, 1 - exp(-dt * 17));
  c.roll = mix(c.roll, Math.atan(bank) + (fy / mass) * 0.014, 1 - exp(-dt * 14));
  c.yawRate = clamp(c.yawRate + (moment / 1790) * dt, -2.6, 2.6) * exp(-dt * 0.55);
  let old = c.v;
  c.v += dt * (fx / mass - 9.81 * sin(Math.atan(grade)) + c.lateral * c.yawRate - 0.00059 * c.v * speed);
  c.lateral += dt * (fy / mass - 9.81 * sin(Math.atan(bank)) - old * c.yawRate);
  if (
    (c.park || c.brake > 0.75) &&
    speed < 0.32 &&
    abs(c.v) < 0.36 &&
    abs(c.lateral) < 0.24 &&
    abs(drive) < 350
  ) {
    c.v = c.yawRate = c.lateral = 0;
    for (let w of wheels) w.spin = 0;
  }
  let a = c.a;
  c.a += dt * c.yawRate;
  let p = carPoint(c, c.lateral * dt, -c.v * dt);
  if ((c.v || c.lateral || c.yawRate) && nivaCrash(c, p)) {
    // The invisible map limit should not bounce the vehicle away before the driver can respond.
    if (p.boundary) {
      c.a = a;
      c.v = c.lateral = c.yawRate = 0;
      for (const w of wheels) w.spin = 0;
      return;
    }
    let hit = hypot(c.v, c.lateral);
    if (hit > 1.6) {
      c.damage = clamp(c.damage + 0.00225 * hit ** 2);
      let w = wheels[(c.v < 0 ? 2 : 0) + (c.lateral > 0 ? 1 : 0)];
      w.health = clamp(w.health - hit * 0.023);
      c.impact = hit;
    }
    c.a = a;
    c.v *= -0.18;
    c.lateral *= -0.14;
    c.yawRate = 0;
  } else {
    c.odo += dist(c, p) / 1000;
    c.x = p.x;
    c.z = p.z;
  }
}
// Broad phase uses the same loaded chunks as the renderer. Narrow phase uses
// three overlapping discs, including the bumpers, against oriented walls.
function nivaCrash(c, p) {
  p.a = c.a;
  for (let z of bodyOffsets) {
    let q = carPoint(p, 0, z),
      { x, z: b } = q;
    if (!inside(x, b)) {
      p.boundary = true;
      return true;
    }
    if (typeof blockedNode === "function" && blockedNode(x, b, c.y, bodyRadius)) return true;
    let pool = waterAt(x, b);
    if (pool && world.season !== 3 && pool.y - floorAt(x, b, c.y) > 0.52) return true;
    for (let i = floor((x - 1.5) / C); i <= floor((x + 1.5) / C); i++)
      for (let j = floor((b - 1.5) / C); j <= floor((b + 1.5) / C); j++) {
        let trees = chunks.get(i + "_" + j)?.trunks;
        if (trees)
          for (let tree of trees)
            if (!world.gone?.[tree.key] && dist(q, tree) < bodyRadius + tree.r) return true;
      }
    for (let wall of walls) {
      if (
        abs(x - wall.x) > wall.w + wall.d + 1 ||
        abs(b - wall.z) > wall.w + wall.d + 1 ||
        wall.y + wall.h < c.y + 0.22 ||
        wall.y - wall.h > c.y + 1.59
      )
        continue;
      let [u, v] = localXZ(wall, x, b);
      if (hypot(max(0, abs(u) - wall.w), max(0, abs(v) - wall.d)) < 0.81) return true;
    }
    if (abs(x - bench.x) < 88 && abs(b - bench.z) < 48)
      for (let rock of rockTops) {
        let [u, v] = localXZ(rock, x, b);
        if (hypot(u / (rock.w + 0.65), v / (rock.d + 0.65)) < 0.84 && rock.y + rock.h > c.y + 0.32)
          return true;
      }
  }
  return false;
}
function validNiva(w, item) {
  const c = w.niva,
    base = makeNiva();
  const matches = (v, b) =>
    Object.keys(b).every(
      (k) =>
        typeof b[k] === "object" ||
        (typeof b[k] === "number" ? Number.isFinite(v[k]) : typeof b[k] === typeof v[k]),
    );
  return (
    matches(c, base) &&
    inside(c.x, c.z) &&
    [-1, 0, 1, 2, 3, 4, 5].includes(c.gear) &&
    [c.cam, c.lights, c.fan, c.heat, c.wipe].every((v) => [0, 1, 2, 3].includes(v)) &&
    Array.isArray(c.wheels) &&
    c.wheels.length === 4 &&
    c.wheels.every((v) => matches(v, base.wheels[0])) &&
    c.trunk.t === "chest" &&
    c.box.t === "shelf" &&
    c.trunk.store.every(item) &&
    c.box.store.every(item) &&
    c.windows.length === 2 &&
    c.windows.every(Number.isFinite) &&
    c.mirrors.length === 3 &&
    c.mirrors.every(Number.isFinite) &&
    (!c.needles || (c.needles.length === 4 && c.needles.every(Number.isFinite))) &&
    Array.isArray(w.rutQueue) &&
    w.rutQueue.length <= 1400 &&
    w.rutQueue.every(
      (k) => Number.isInteger(k) && w.ruts[k].length === 3 && w.ruts[k].every(Number.isFinite),
    )
  );
}
