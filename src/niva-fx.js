function drawInstruments(c, { ctx: g, map }) {
  let lit = power(c) && c.dash,
    ink = lit ? "#ffda8c" : "#ecead9";
  g.fillStyle = "#151617";
  g.fillRect(0, 0, 960, 336);
  g.textAlign = "center";
  let values = [abs(c.v) * 3.6, c.rpm / 1000, c.fuel, c.temp];
  c.needles ??= values.slice();
  function gauge(i, x, y, r, limit, name) {
    g.save();
    g.translate(x, y);
    g.fillStyle = "#0b0f11";
    g.strokeStyle = "#9e9d91";
    g.lineWidth = 6;
    g.beginPath();
    g.arc(0, 0, r, 0, tau);
    g.fill();
    g.stroke();
    g.fillStyle = ink;
    g.strokeStyle = ink;
    g.font = i < 2 ? "bold 21px Arial" : "bold 16px Arial";
    g.fillText(name, 0, r * 0.437);
    let steps = i < 2 ? 32 : 8;
    for (let j = 0; j <= steps; j++) {
      let a = 0.76 * PI + (j / steps) * PI * 1.48;
      g.lineWidth = j % 4 ? 1.8 : 4;
      g.beginPath();
      g.moveTo(cos(a) * r * 0.93, sin(a) * r * 0.93);
      g.lineTo(cos(a) * r * (j % 4 ? 0.86 : 0.794), sin(a) * r * (j % 4 ? 0.86 : 0.794));
      g.stroke();
      if (!(j % 4)) g.fillText(Math.round((limit * j) / steps), cos(a) * r * 0.68, sin(a) * r * 0.68 + 6);
    }
    c.needles[i] = mix(c.needles[i], values[i], 0.31);
    g.rotate(PI * (0.76 + 1.48 * clamp(c.needles[i] / limit)));
    g.fillStyle = "#ec582d";
    g.fillRect(-15, -3, r * 0.94, 6);
    g.fillStyle = ink;
    g.beginPath();
    g.arc(0, 0, 8, 0, tau);
    g.fill();
    g.restore();
  }
  gauge(0, 291, 163, 147, 160, "км/ч");
  gauge(1, 661, 163, 147, 8, "×1000");
  gauge(2, 73, 119, 68, 42, "л");
  gauge(3, 887, 119, 68, 140, "°C");
  g.fillStyle = ink;
  g.font = "bold 22px monospace";
  g.fillText(c.odo.toFixed(1).padStart(7, "0"), 291, 263);
  let blink = now % 1 < 0.5;
  for (let [i, [str, on, col]] of [
    ["←", blink && (c.hazard || c.turn === -1), "#81ef69"],
    ["→", blink && (c.hazard || c.turn === 1), "#81ef69"],
    ["АКБ", c.key && (!c.run || c.battery < 0.12)],
    ["МАСЛО", c.key && (!c.run || c.oil < 0.22 || c.rpm < 540)],
    ["(Р)", c.park],
    ["ФАРЫ", c.lights, c.lights === 3 ? "#79ceff" : "#85ee72"],
  ].entries()) {
    let x = [55, 908, 478, 478, 478, 478][i],
      y = [243, 243, 75, 143, 211, 279][i];
    g.fillStyle = on && power(c) ? col || "#ff5537" : "#443e36";
    g.font = i < 2 ? "bold 50px Arial" : "bold 20px Arial";
    g.fillText(str, x, y);
  }
  map.needsUpdate = true;
}
function weatherGlass(...panes) {
  let oldDirt,
    oldGlass,
    wasClear = false;
  let phase = 0,
    last = 0,
    t = 0,
    sets = panes.map(() => []),
    old;
  return (c, dt) => {
    if (old !== c) {
      wasClear = false;
      sets = panes.map(() => []);
      old = c;
      last = phase = t = 0;
      dt = 0.05;
    }
    if (power(c) && (c.wipe || c.washer || phase > 0)) {
      let step = dt * (c.washer ? 8 : [4, 3.6, 6.7, 10][c.wipe]);
      phase = phase + step >= tau ? 0 : phase + step;
    }
    let sweep = (1 - cos(phase)) * 0.88;
    t += dt;
    if (t < 1 / (settings.preset < 2 ? 16 : 30)) return sweep;
    if (
      !world.rain &&
      !c.washer &&
      !c.fog &&
      !c.rearFog &&
      !sets.some((a) => a.length) &&
      c.dirt === oldDirt &&
      c.glass === oldGlass &&
      wasClear
    ) {
      t = 0;
      return sweep;
    }
    wasClear = !c.fog && !c.rearFog;
    oldDirt = c.dirt;
    oldGlass = c.glass;
    for (let [i, { ctx: g, map }] of panes.entries()) {
      let { width: w, height: h } = g.canvas,
        drops = sets[i],
        mist = i === 2 ? c.rearFog : c.fog;
      g.clearRect(0, 0, w, h);
      g.fillStyle = "rgba(88,122,139,.085)";
      g.fillRect(0, 0, w, h);
      let amount = world.season === 3 ? 0 : world.rain;
      let n = (amount * 170 + (c.washer && !i ? 475 : 0)) * t * (i ? 0.46 : 1);
      for (let j = 0; j < floor(n + Math.random()) && drops.length < 480; j++)
        drops.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1 + Math.random() * 2.8,
          v: Math.random() ** 5 * 109,
          l: 2 + Math.random() * 7,
        });
      function cleared(x, y) {
        return [0.37, 0.83].some((p) => {
          let dx = w * p - x,
            dy = h * 0.96 - y,
            a = Math.atan2(dy, dx),
            r = hypot(dx, dy);
          return r > 68 && r < 275 && a > min(last, sweep) - 0.014 && a < max(last, sweep) + 0.14;
        });
      }
      for (let j = drops.length - 1; j >= 0; j--) {
        let o = drops[j];
        o.l -= t;
        o.y += o.v * t;
        o.x += (i ? c.v : sin(o.y * 0.12)) * o.v * t * 0.026;
        if (o.l <= 0 || o.y > h || (!i && cleared(o.x, o.y) && phase)) {
          drops[j] = drops.at(-1);
          drops.pop();
          continue;
        }
        g.fillStyle = "rgba(24,43,51,.31)";
        g.beginPath();
        g.ellipse(o.x, o.y, o.r, o.r + o.v * 0.072, 0, 0, tau);
        g.fill();
        g.fillStyle = "rgba(231,249,255,.67)";
        g.fillRect(o.x - o.r * 0.45, o.y, o.r, o.r * 0.54);
      }
      let r = rng(242 + i),
        soil = i ? c.dirt * 0.47 : c.glass;
      g.fillStyle = "rgba(69,44,26,.62)";
      for (let j = 0; j < soil * 580; j++) {
        let x = w * r(),
          y = h * (1 - r() ** 2),
          size = 1 + r() ** 4 * 14;
        g.beginPath();
        g.arc(x, y, size, 0, tau);
        g.fill();
      }
      let fog = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.48);
      fog.addColorStop(0, "rgba(184,193,195," + mist * 0.35 + ")");
      fog.addColorStop(1, "rgba(189,198,201," + mist * 0.93 + ")");
      g.fillStyle = fog;
      g.fillRect(0, 0, w, h);
      map.needsUpdate = true;
    }
    last = sweep;
    t = 0;
    return sweep;
  };
}
function nivaMirrors(c) {
  if (!playing || !c.inside || c.cam || screenMode !== "game") return;
  let cycle = settings.preset < 2 ? 6 : settings.preset === 4 ? 1 : 3;
  if (frame % cycle) return;
  let { g, rt, cam, i } = niva.mirrors[floor(frame / cycle) % 3],
    adj = c.mirrors[i] * 0.13;
  g.rotation.y = (i === 2 ? -0.18 : i ? -0.49 : 0.32) + adj * 0.5;
  g.getWorldPosition(cam.position);
  cam.rotation.set(c.pitch - 0.1, -c.a + PI + (i === 2 ? 0 : i === 0 ? -0.24 : 0.24) + adj, 0, "YXZ");
  niva.root.visible = false;
  sky.position.copy(cam.position);
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(rt);
  renderer.render(scene, cam);
  renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate = true;
  niva.root.visible = true;
  sky.position.copy(camera.position);
}
function offroadFX() {
  let marks = new T.InstancedMesh(
    cube,
    std(0x49301c, { roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -3 }),
    1400,
  );
  let spray = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), std(0xffffff), 240);
  marks.frustumCulled = spray.frustumCulled = false;
  marks.count = spray.count = 0;
  scene.add(marks, spray);
  let active = [],
    tmp = new T.Object3D(),
    pool = Array.from({ length: 240 }, () => ({})),
    cursor = 0,
    previous;
  return (c, dt) => {
    if (previous !== c) {
      active.length = 0;
      previous = c;
      marks.count = spray.count = 0;
    }
    if (frame % 3 === 0) {
      let i = 0;
      for (let k of world.rutQueue) {
        let [depth, time, a] = world.ruts[k],
          x = (k % 8192) / 4,
          z = floor(k / 8192) / 4;
        depth *= exp(-(world.elapsed - time) / 210);
        if (depth < 0.002 || hypot(x - player.x, z - player.z) > 44) continue;
        tmp.position.set(x, elevation(x, z) + 0.009, z);
        tmp.rotation.set(
          Math.atan((elevation(x, z - 0.2) - elevation(x, z + 0.2)) / 0.4),
          0,
          Math.atan((elevation(x + 0.2, z) - elevation(x - 0.2, z)) / 0.4),
        );
        tmp.rotateY(-a);
        tmp.scale.set(0.173 + depth, 0.012, 0.392);
        tmp.updateMatrix();
        marks.setMatrixAt(i++, tmp.matrix);
      }
      marks.count = i;
      marks.instanceMatrix.needsUpdate = true;
    }
    if (dist(c, player) < 25)
      for (let w of c.wheels) {
        let s = w.ground;
        if (!s) continue;
        let v = min(19, abs(c.v) + w.slip);
        let n = (s.depth * 13 + s.mud) * v * dt * (settings.preset < 2 ? 2 : 6);
        for (let j = 0; j < floor(n + Math.random()) && active.length < pool.length; j++) {
          let p = pool[cursor++ % 240];
          if (p.alive) continue;
          Object.assign(p, {
            x: s.x,
            z: s.z,
            y: s.h + 0.12,
            dx: Math.random() * 4 - 2 - c.v * sin(c.a) * 0.3,
            dz: Math.random() * 4 - 2 + c.v * cos(c.a) * 0.3,
            dy: Math.random() * sqrt(v) * 1.31,
            life: 0.51,
            alive: true,
            color: s.depth > 0.03 ? 0x99b5bf : 0x5b3921,
          });
          active.push(p);
        }
      }
    for (let j = active.length - 1; j >= 0; j--) {
      let p = active[j];
      p.life -= dt;
      p.x += dt * p.dx;
      p.z += dt * p.dz;
      p.y += dt * p.dy;
      p.dy -= dt * 9.81;
      if (p.life <= 0) {
        p.alive = false;
        active[j] = active.at(-1);
        active.pop();
      }
    }
    for (let [i, p] of active.entries()) {
      tmp.position.set(p.x, p.y, p.z);
      tmp.scale.set(0.022, 0.039, 0.021);
      tmp.updateMatrix();
      spray.setMatrixAt(i, tmp.matrix);
      spray.setColorAt(i, new T.Color(p.color));
    }
    spray.count = active.length;
    spray.instanceMatrix.needsUpdate = true;
    if (spray.instanceColor) spray.instanceColor.needsUpdate = true;
  };
}
// Combustion pulse train, driveline whine and filtered broadband tyre / fan / spray noise.
function motorAudio() {
  let nodes = {},
    noise,
    blink = false,
    previous = 0,
    thud = 0;
  return (c) => {
    if (!ac) return;
    let t = ac.currentTime,
      near = playing && screenMode === "game" ? settings.actions * clamp(3.5 / max(3.5, dist(player, c))) : 0;
    if (!near && !noise) return;
    if (!noise) {
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      let a = noise.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    }
    function voice(id, f, v, type = "noise", cut = 720) {
      if (!nodes[id]) {
        let src = type === "noise" ? ac.createBufferSource() : ac.createOscillator(),
          lp = ac.createBiquadFilter(),
          gain = ac.createGain();
        if (type === "noise") {
          src.buffer = noise;
          src.loop = true;
        } else src.type = type;
        gain.gain.value = 0;
        lp.type = type === "noise" ? "bandpass" : "lowpass";
        src.connect(lp);
        lp.connect(gain);
        gain.connect(master);
        src.start();
        nodes[id] = { src, lp, gain };
      }
      let { src, lp, gain } = nodes[id];
      if (src.frequency) src.frequency.setTargetAtTime(max(1, f), t, 0.031);
      lp.frequency.setTargetAtTime(type === "noise" ? f : cut, t, 0.05);
      gain.gain.setTargetAtTime(near * v, t, 0.036);
    }
    let cab = c.inside && !c.cam,
      sealed = cab ? 1 - vent(c) : 0,
      v = abs(c.v),
      rev = c.rpm / 30,
      load = c.run ? 0.085 + 0.074 * c.gas : 0,
      road = c.wheels[0].ground,
      slip = max(...c.wheels.map((w) => w.slip)),
      bump = max(...c.wheels.map((w) => w.shock || 0));
    voice("engine", rev, load * (1 - 0.45 * sealed), "sawtooth", 255 + c.gas * 530);
    voice("block", rev * 0.502, load * 0.69, "triangle");
    voice("starter", 132 + 22 * sin(t * 38), c.start ? 0.076 : 0, "square", 530);
    voice("transfer", v * (c.low ? 75 : 39) + 52, min(0.035, v * 0.0019) * (c.low ? 1.45 : 1), "sine", 1800);
    voice(
      "road",
      [560, 940, 310, 1290, 230, 410, 1600][road?.type || 0],
      min(0.23, v * 0.016) * (1 - sealed * 0.6),
    );
    voice("slip", road?.mud > 0.15 ? 195 : 1820, min(0.22, slip * 0.032));
    voice("fan", 430 + c.fan * 185, power(c) && cab ? 0.032 * c.fan : 0);
    voice("rain", 2460, cab ? world.rain * 0.121 : 0);
    voice("springs", 89 + 19 * sin(t * 22), bump > 0.32 ? min(0.032, bump * 0.009) : 0, "triangle", 380);
    voice(
      "body",
      183 + 32 * sin(t * 15),
      abs(c.roll) > 0.045 && v > 1 ? min(0.022, bump * 0.013) : 0,
      "sawtooth",
      320,
    );
    voice("rubber", 720, c.wipe && power(c) ? 0.041 * (0.63 + 0.37 * sin(t * c.wipe * 4)) : 0);
    voice("horn", 371, (keys.horn || c.horn > world.elapsed) && power(c) ? 0.14 : 0, "square", 1200);
    if (near && power(c) && (c.turn || c.hazard) && blink !== now % 1 < 0.5) {
      blink = !blink;
      sound("dug_metal", 0.072 * near);
    }
    if (near && c.gear !== previous) sound("dug_metal", 0.17 * near);
    previous = c.gear;
    if (near && t > thud) {
      if (c.impact || bump > 1.63) {
        sound("dug_metal", c.impact ? 0.74 : 0.18);
        sound("chest_close", 0.23);
        c.impact = 0;
        thud = t + 0.46;
      } else if (v > 1 && road && (road.mud > 0.2 || road.depth > 0.01)) {
        sound("water", 0.19);
        thud = t + 0.31;
      } else if (v > 4 && road?.type === 1 && Math.random() < 0.12) {
        sound("gravel", 0.11);
        thud = t + 0.23;
      }
    }
  };
}
