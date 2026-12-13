const species = {
  deer: ["Косуля", 3, 6.6, 0x946241, 1],
  boar: ["Кабан", 5, 4.6, 0x48372a, 0.88],
  fox: ["Лиса", 2, 6.1, 0xab5223, 0.55],
  hare: ["Заяц", 1, 5.7, 0x877862, 0.34],
  wolf: ["Волк", 4, 6.3, 0x62615d, 0.89],
  bird: ["Птица", 1, 5, 0x46372c, 0.19],
  crow: ["Ворона", 1, 6, 0x202327, 0.26],
};
const fauna = new Map(),
  fur = {};
function animalModel(t) {
  let g = new T.Group(),
    [, , , color, scale] = species[t],
    m = (fur[t] ??= std(color)),
    deer = t === "deer",
    boar = t === "boar",
    bird = ["crow", "bird"].includes(t),
    hare = t === "hare";
  let h = deer ? 0.93 : boar ? 0.61 : hare ? 0.48 : 0.69;
  oval(g, m, 0, h, 0, 0.249, boar ? 0.38 : 0.294, 0.57);
  oval(g, boar ? m : "white", 0, h - 0.137, 0.14, 0.19, 0.17, 0.34);
  g.userData.legs = [];
  if (bird) {
    for (let s of [-1, 1]) g.userData.legs.push(oval(g, "black", s * 0.33, h, 0.02, 0.49, 0.051, 0.22));
    oval(g, m, 0, h + 0.21, 0.43, 0.216, 0.225, 0.23);
    oval(g, t === "crow" ? "black" : tan, 0, h + 0.2, 0.66, 0.07, 0.076, 0.166);
  } else {
    let y = h + (deer ? 0.58 : boar ? 0.088 : 0.24);
    oval(g, m, 0, (h + y) * 0.5, 0.39, 0.192, 0.201 + (y - h) * 0.51, 0.242).rotation.x = 0.34;
    oval(g, m, 0, y, 0.58, 0.185, 0.194, 0.214);
    oval(g, m, 0, y - 0.059, 0.758, boar ? 0.152 : 0.116, 0.121, hare ? 0.076 : 0.182);
    oval(g, "black", 0, y - 0.082, hare ? 0.825 : 0.912, 0.078, 0.06, 0.052);
    for (let s of [-1, 1]) {
      oval(g, "black", s * 0.153, y + 0.042, 0.696, 0.031);
      oval(g, m, s * 0.122, y + 0.227, 0.54, 0.058, hare ? 0.32 : deer ? 0.155 : 0.113, 0.081).rotation.z =
        -s * 0.43;
      for (let j of [-1, 1]) {
        let leg = new T.Group();
        leg.position.set(s * 0.144, h - 0.09, j * 0.315);
        g.add(leg);
        g.userData.legs.push(leg);
        oval(leg, m, 0, -h * 0.16, 0, boar ? 0.09 : 0.061, h * 0.292, 0.091);
        oval(leg, "darkwood", 0, -h * 0.58, 0, 0.038, h * 0.249, 0.05);
      }
    }
    oval(
      g,
      t === "fox" ? orange : m,
      0,
      h - 0.087,
      -0.599,
      0.099,
      0.095,
      ["wolf", "fox"].includes(t) ? 0.369 : 0.124,
    ).rotation.x = -0.45;
  }
  g.scale.setScalar(scale);
  scene.add(g);
  return g;
}
function wildlife() {
  for (let m of fauna.values()) m.removeFromParent();
  fauna.clear();
  if (world.animals.length) return;
  let r = rng(world.seed);
  function spawn(t, x, z) {
    world.animals.push({
      id: id(),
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
  for (let i = 0; i < 550; i++) {
    let x = (220 + r() * 1230) * S,
      z = (115 + r() * 755) * S;
    if (!inside(x / S, z / S) || waterAt(x, z)) continue;
    let t = choose(
      ["deer", "deer", "boar", "hare", "hare", "hare", "fox", "bird", "bird", "bird", "crow", "bird"],
      r,
    );
    spawn(t, x, z);
    if (t === "boar" && r() < 0.46) spawn(t, x + 2, z + 2);
  }
  spawn("wolf", 1060 * S, 244 * S);
  spawn("wolf", 592 * S, 491 * S);
  spawn("deer", start.x + 20, start.z + 2.6);
  spawn("crow", start.x + 9, start.z + 0.71);
  for (let i = 0; i < 25; i++)
    spawn(
      choose(["hare", "deer", "bird", "fox", "crow"], r),
      start.x + r() * 160 - 80,
      start.z + r() * 88 - 26,
    );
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
      bird = t === "bird" || t === "crow";
    if (d > 71) {
      if (m) {
        m.removeFromParent();
        fauna.delete(o.id);
      }
      if (frame % 120 === 0 || skip) {
        let x = o.x + sin(o.a) * 3,
          z = o.z + cos(o.a) * 3;
        if (inside(x / S, z / S) && !waterAt(x, z)) {
          o.x = x;
          o.z = z;
        } else o.a += 2;
      }
      continue;
    }
    if (!m) {
      m = animalModel(t);
      fauna.set(o.id, m);
    }
    o.next -= dt;
    o.cool -= dt;
    let panic = d < (bird ? 5 : t === "boar" ? 4 : 10) * (running ? 1.65 : crouch ? 0.63 : 1);
    let danger =
      !creative() &&
      !p.perch &&
      !trial?.tree &&
      (t === "boar" || t === "wolf") &&
      d < 4.6 &&
      (o.hp < species[t][1] || (d < 2.65 && o.cool <= 0));
    if (danger || panic) {
      if (o.state !== "flee" && o.state !== "charge" && o.cool <= 0) {
        let soundName = bird ? "craw" : t === "boar" ? "mobs_pig_angry" : t === "wolf" ? "wolves" : "grass";
        sound(soundName, 0.47, o, "fauna");
      }
      o.state = danger ? "charge" : "flee";
      o.a = Math.atan2(o.x - p.x, o.z - p.z) + (danger ? PI : 0);
      o.next = 2.6;
    } else if (o.next <= 0) {
      o.a += Math.random() * 3 - 1.5;
      o.state =
        Math.random() < (daylight() < 0.35 && t !== "wolf" ? 0.6 : 0.24) ? "rest" : choose(["walk", "graze"]);
      o.next = 2 + Math.random() * 9;
    }
    if (danger && d < 1.22 && o.cool < 0 && !skip) {
      hurt(t === "wolf" ? 17 : 13, "Столкновение · " + species[t][0], true);
      o.cool = 5;
      o.state = "flee";
      o.a += PI;
    }
    let sprint = o.state === "flee" || o.state === "charge",
      v = sprint ? species[t][2] : o.state === "walk" ? 0.69 : o.state === "graze" ? 0.158 : 0;
    if (bird) o.flight = mix(o.flight, sprint ? 6 : 0, min(dt * 1.86, 1));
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
    m.position.set(o.x, elevation(o.x, o.z) + o.flight + (sprint ? 0.052 * abs(sin(now * 12)) : 0), o.z);
    m.rotation.y = o.a;
    m.rotation.x = o.state === "graze" ? 0.24 : 0;
    for (let [i, l] of m.userData.legs.entries()) {
      let swing = sin(now * (sprint ? 15 : 6)) * (sprint ? 0.64 : v ? 0.26 : 0.025);
      if (bird) l.rotation.z = (i ? 1 : -1) * (o.flight > 0 ? swing : 1.17);
      else l.rotation.x = i === 0 || i === 3 ? swing : -swing;
    }
  }
}
function encounter(o) {
  if (player.st < 16) return toast("Мало выносливости");
  if (!creative()) player.st -= 16;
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
  fauna.get(o.id)?.removeFromParent();
  fauna.delete(o.id);
  world.animals.splice(world.animals.indexOf(o), 1);
  give(stack("meat", o.t === "hare" ? 1 : 3), true);
  toast("Мясо добавлено в припасы");
}
