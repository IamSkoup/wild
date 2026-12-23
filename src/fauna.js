const species = {
  deer: ["Косуля", 3, 6.6, 0x946241, 1],
  boar: ["Кабан", 5, 4.6, 0x48372a, 0.88],
  fox: ["Лиса", 2, 6.1, 0xab5223, 0.55],
  hare: ["Заяц", 1, 5.7, 0x877862, 0.34],
  wolf: ["Волк", 4, 6.3, 0x62615d, 0.89],
  bird: ["Птица", 1, 5, 0x46372c, 0.19],
  crow: ["Ворона", 1, 6, 0x202327, 0.26],
};
const fauna = new Map();
species.frog = ["Травяная лягушка", 1, 1, 0, 1];
species.squirrel = ["Белка", 1, 3, 0, 1];
species.duck = ["Кряква", 1, 3, 0, 1];
species.eagle = ["Хищная птица", 1, 10, 0, 1];
const wildRig = {
  squirrel: ["squirrel", 1.14],
  frog: ["frog", 1.6],
  duck: ["mallard", 0.69],
  hare: ["mountain_hare", 1],
  boar: ["wild_boar", 1],
  deer: ["deer", 0.302],
  wolf: ["Wolf", 0.335],
  fox: ["fox", 0.196],
  bird: ["bird", 0.00038],
  crow: ["bird", 0.00078],
  eagle: ["Eagle", 0.0021],
};
function animalModel(o) {
  let [name, s] = wildRig[o.t];
  return rig(
    name,
    s * (0.91 + (o.id % 13) * 0.014),
    o.t === "crow" ? 0x363741 : o.id % 3 ? 0xfff2dd : 0xd5d0c3,
  );
}
function wildlife() {
  for (let m of fauna.values()) recycleRig(m);
  fauna.clear();
  if (world.animals.length) return;
  let r = rng(world.seed);
  function spawn(t, x, z) {
    world.animals.push({
      id: id(),
      homeX: x,
      homeZ: z,
      t,
      x,
      z,
      a: r() * tau,
      next: r() * 6,
      hp: species[t][1],
      state: "rest",
      cool: 0,
      flight: 0,
      step: 0,
    });
  }
  for (let i = 0; i < 290 * world.population; i++) {
    let x = (220 + r() * 1230) * S,
      z = (115 + r() * 755) * S;
    if (!inside(x / S, z / S) || waterAt(x, z)) continue;
    let t = choose(
      region(x, z) === 2
        ? ["deer", "bird", "deer", "fox", "crow", "hare", "hare"]
        : ["deer", "bird", "bird", "boar", "fox", "wolf", "hare", "crow"],
      r,
    );
    spawn(t, x, z);
    if (t === "deer" && r() < 0.73) spawn(t, x + 2, z + 2);
  }
  for (let i = 0; i < 9; i++) spawn("duck", 852 + r() * 37, 177 + r() * 27);
  for (let j = 0; j < 11; j++) spawn("frog", 861 + j * 1.9, 219 + sin(j) * 1.8);
  for (let j = 0; j < 32; j++) spawn("squirrel", 1030 + r() * 42, 395 + r() * 63);
  spawn("hare", 1028, 194);
  spawn("boar", 566, 390);
  for (let [t, x, z] of [
    ["deer", 1038, 201],
    ["deer", 1041, 202],
    ["fox", 1084, 256],
    ["crow", 1018, 192],
    ["wolf", 752, 478],
    ["eagle", 783, 711],
    ["eagle", 733, 405],
    ["bird", 868, 218],
    ["fox", 1033, 413],
    ["deer", 1100, 527],
    ["crow", 1186, 550],
  ]) {
    spawn(t, x, z);
  }
  for (let [, x, z] of places)
    for (let j = 0; j < 4 * world.population; j++)
      spawn(choose(["bird", "fox", "deer", "crow"], r), x + r() * 56 - 28, z + r() * 50 - 25);
}
function track(x, z, a, animal = false) {
  world.tracks.unshift({ x, z, a, y: elevation(x, z), animal });
  world.tracks.length = min(64, world.tracks.length);
}
function animals(dt, skip = false) {
  let p = player;
  for (let o of world.animals) {
    let d = dist(o, p),
      t = o.t,
      m = fauna.get(o.id),
      bird = ["bird", "crow", "eagle"].includes(t);
    if (t === "frog") {
      if (d > 25 || world.season === 3) {
        if (m) {
          recycleRig(m);
          fauna.delete(o.id);
        }
        continue;
      }
      if (!m) {
        m = animalModel(o);
        fauna.set(o.id, m);
      }
      o.next -= dt;
      if (o.next <= 0) {
        o.a =
          d < 2
            ? Math.atan2(o.x - p.x, o.z - p.z)
            : Math.atan2(o.homeX - o.x, o.homeZ - o.z) + Math.random() - 0.5;
        o.next = 2 + Math.random() * 8;
        o.flight = 0.48;
        if (Math.random() < 0.3) sound("wooden_frog", 0.24, o, "fauna");
      }
      o.flight = max(0, o.flight - dt);
      if (o.flight) {
        o.x += sin(o.a) * dt;
        o.z += cos(o.a) * dt;
      }
      m.position.set(o.x, max(11, elevation(o.x, o.z)) + 0.22 * sin((o.flight * PI) / 0.48), o.z);
      m.rotation.y = o.a;
      animateRig(m, o.flight ? "run" : "idle", dt);
      if (d < 6 && inFrame(m.position, 0.036, 0.8)) discover("animals", t, species[t][0]);
      continue;
    }
    if (t === "duck") {
      if (d > 92 || world.season === 3) {
        if (m) {
          recycleRig(m);
          fauna.delete(o.id);
        }
        continue;
      }
      if (!m) {
        m = animalModel(o);
        fauna.set(o.id, m);
      }
      o.next -= dt;
      if (o.next < 0) {
        o.a += Math.random() * 1.4 - 0.7;
        o.next = 2 + Math.random() * 4;
      }
      if (d < 5) o.a = Math.atan2(o.x - p.x, o.z - p.z);
      if (pondR(ponds[0], o.x, o.z) > 0.8) o.a = Math.atan2(870 - o.x, 181 - o.z);
      o.state = d < 5 ? "flee" : daylight() < 0.2 ? "sleep" : "swim";
      let v = o.state === "sleep" ? 0 : d < 5 ? 1.45 : 0.53;
      o.x += sin(o.a) * v * dt;
      o.z += cos(o.a) * v * dt;
      m.position.set(o.x, 10.9 + sin(now * 2 + o.id) * 0.017, o.z);
      m.rotation.y = o.a;
      animateRig(m, o.state === "sleep" ? "sleep" : "idle", dt);
      if (d < 37 && m.userData.mixer && inFrame(m.position, 0.22, 0.81))
        discover("animals", t, species[t][0]);
      continue;
    }
    if (d > 71) {
      if (m) {
        recycleRig(m);
        fauna.delete(o.id);
      }
      if (frame % 120 === 0 || skip) {
        let x = o.x + sin(o.a) * 3,
          z = o.z + cos(o.a) * 3;
        if (inside(x / S, z / S) && !waterAt(x, z) && hypot(x - o.homeX, z - o.homeZ) < 44) {
          o.x = x;
          o.z = z;
        } else o.a += 2;
      }
      continue;
    }
    if (!m) {
      m = animalModel(o);
      fauna.set(o.id, m);
    }
    o.next -= dt;
    o.cool -= dt;
    if (t === "squirrel" && d < 12) {
      let tr = null,
        range = 8;
      for (let c of colliders) {
        let r = dist(c, o);
        if (r < range) {
          tr = c;
          range = r;
        }
      }
      if (tr) {
        let a = Math.atan2(tr.x - o.x, tr.z - o.z),
          move = clamp(range - 0.38, 0, dt * 2.38);
        o.x += sin(a) * move;
        o.z += cos(a) * move;
        o.flight = mix(o.flight, range < 0.46 ? 2.32 : 0, min(1, dt * 3));
        m.position.set(o.x, elevation(o.x, o.z) + o.flight, o.z);
        m.rotation.set(o.flight > 0 ? -0.98 : 0, a, 0, "YXZ");
        animateRig(m, move ? "run" : "idle", dt);
        if (inFrame(m.position, 0.12, 0.75)) discover("animals", t, species[t][0]);
        continue;
      }
    }
    if (t === "squirrel") {
      o.flight = max(0, o.flight - dt * 2);
      m.rotation.x = 0;
    }
    let panic =
      d <
      (world.niva?.inside && world.niva.run ? 17 : bird ? 5 : t === "boar" ? 4 : 10) *
        (running ? 1.65 : crouch ? 0.63 : 1);
    o.stagger = max(0, (o.stagger || 0) - dt);
    let danger = pursuit(o, d, dt, skip);
    if (!bird && t !== "wolf" && frame % 15 === 0) {
      let predator = world.animals.find((a) => a.t === "wolf" && dist(o, a) < 13);
      if (predator) {
        o.a = Math.atan2(o.x - predator.x, o.z - predator.z);
        o.next = 2;
        o.state = "flee";
      }
    }
    if (danger || panic) {
      if (o.state !== "flee" && o.state !== "charge" && o.cool <= 0) {
        let soundName = bird ? "craw" : t === "boar" ? "mobs_pig_angry" : t === "wolf" ? "wolves" : "grass";
        sound(soundName, 0.47, o, "fauna");
      }
      o.state = danger ? "charge" : "flee";
      o.a = Math.atan2(o.x - p.x, o.z - p.z) + (danger ? PI : 0);
      o.next = 2.6;
    } else if (o.next <= 0) {
      o.a = Math.atan2(o.homeX - o.x, o.homeZ - o.z) + (Math.random() - 0.5) * 2.8;
      if (t === "deer") {
        let friend = world.animals.find((a) => a !== o && a.t === t && dist(a, o) < 26 && dist(a, o) > 7);
        if (friend) o.a = Math.atan2(friend.x - o.x, friend.z - o.z);
      }
      o.state =
        Math.random() <
        ((daylight() < 0.35 && t !== "wolf") || world.rain > 0.4 || world.season === 3 ? 0.71 : 0.24)
          ? "rest"
          : choose(["walk", "graze"]);
      o.next = 2 + Math.random() * 9;
    }
    if (danger && d < 1.3 && abs(yForAnimal(o) - p.y) < 1.2 && o.warning > 0.85 && o.cool <= 0 && !skip) {
      hurt(t === "wolf" ? 17 : t === "boar" ? 13 : 6, "Столкновение · " + species[t][0], true);
      o.cool = 4;
      o.warning = 0;
      o.state = "flee";
      o.a += PI;
    }
    let sprint = o.state === "flee" || o.state === "charge",
      v = sprint ? species[t][2] : o.state === "walk" ? 0.69 : o.state === "graze" ? 0.158 : 0;
    if (o.stagger > 0 || (danger && (o.warning < 0.78 || d < 1.08))) v = 0;
    if (t === "eagle") {
      v = 5;
      o.a += dt * 0.25;
    }
    if (bird) o.flight = mix(o.flight, t === "eagle" ? 16 : sprint ? 6 : 0, min(dt * 1.86, 1));
    let x = o.x + sin(o.a) * v * dt,
      z = o.z + cos(o.a) * v * dt;
    if (o.flight > 2 || (inside(x / S, z / S) && !waterAt(x, z) && !blocked(x, z, elevation(x, z)))) {
      o.x = x;
      o.z = z;
    } else o.a += PI;
    if (!bird && v && world.elapsed > o.step && d < 29) {
      track(o.x, o.z, o.a, true);
      o.step = world.elapsed + 2.4;
    }
    m.position.set(o.x, floorAt(o.x, o.z, 100) + o.flight + (t === "eagle" ? 0.52 : bird ? 0.06 : 0), o.z);
    m.rotation.y = o.a + (t === "bird" || t === "crow" ? PI : 0);
    animateRig(
      m,
      t === "squirrel" || t === "hare" || t === "boar"
        ? sprint
          ? "run"
          : v > 0.2
            ? "walk"
            : o.state === "graze"
              ? "eat"
              : daylight() < 0.2
                ? "sleep"
                : "idle"
        : bird
          ? t === "eagle"
            ? "Flying"
            : "ArmatureAction"
          : sprint
            ? "Gallop"
            : v > 0.2
              ? "Walk"
              : o.state === "graze"
                ? "Idle_2"
                : "Idle",
      dt,
      bird && o.flight < 0.08 ? 0.1 : sprint ? 1.42 : v ? 0.95 : 0.8,
    );
    if (d < 36 && m.userData.mixer && inFrame(m.position, 0.4, 0.7)) discover("animals", t, species[t][0]);
  }
}
function yForAnimal(o) {
  return floorAt(o.x, o.z, player.y);
}
function encounter(o, punched = false) {
  if (!world.animals.includes(o) || occluded(o.x, yForAnimal(o) + 0.6, o.z)) return;
  if (!punched && player.st < 16) return toast("Мало выносливости");
  if (!creative() && !punched) player.st -= 16;
  reach = 1;
  o.hp--;
  sound("grass", 0.55, o);
  o.state = "flee";
  o.next = 2.5;
  if (o.hp > 0) {
    toast(species[o.t][0] + " · " + o.hp + " / " + species[o.t][1]);
    return;
  }
  stats.hunt[o.t] = (stats.hunt[o.t] || 0) + 1;
  if (fauna.has(o.id)) recycleRig(fauna.get(o.id));
  fauna.delete(o.id);
  world.animals.splice(world.animals.indexOf(o), 1);
  give(stack("meat", o.t === "hare" ? 1 : 3), true);
  toast("Мясо добавлено в припасы");
}
