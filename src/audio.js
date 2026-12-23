let ac,
  master,
  filter,
  buffers = {},
  loops = {},
  birdAt = 0,
  carAt = 76;
async function unlock() {
  if (ac) {
    if (ac.state === "suspended") ac.resume();
    return;
  }
  ac = new AudioContext();
  master = ac.createGain();
  filter = ac.createBiquadFilter();
  filter.frequency.value = 19500;
  filter.connect(master);
  master.connect(ac.destination);
  master.gain.value = settings.volume;
  await Promise.all(
    Object.entries(AUDIO).map(async ([k, v]) => {
      let data = Uint8Array.from(atob(v), (c) => c.charCodeAt(0));
      try {
        buffers[k] = await ac.decodeAudioData(data.buffer);
      } catch (e) {
        console.warn("Audio", k);
      }
    }),
  );
}
function sound(key, level = 0.55, where = null, channel = "actions", loop = false) {
  if (!ac) return;
  let name = buffers[key] ? key : choose(Object.keys(buffers).filter((k) => k.startsWith(key + ".")));
  if (!buffers[name]) return;
  let s = ac.createBufferSource(),
    vol = ac.createGain();
  s.buffer = buffers[name];
  s.loop = loop;
  s.playbackRate.value = loop ? 1 : 0.91 + Math.random() * 0.18;
  vol.gain.value = level * settings[channel];
  s.connect(vol);
  if (where) {
    let pan = ac.createPanner();
    pan.panningModel = "HRTF";
    pan.distanceModel = "inverse";
    pan.refDistance = 3.5;
    pan.rolloffFactor = 0.75;
    pan.setPosition(where.x, where.y ?? elevation(where.x, where.z) + 1, where.z);
    vol.connect(pan);
    pan.connect(filter);
  } else vol.connect(filter);
  s.start();
  return { s, vol };
}
function ambience() {
  if (!ac || !buffers.park) return;
  let p = player,
    t = ac.currentTime,
    day = daylight(),
    w = world,
    quiet = 1 - shelter * 0.76;
  master.gain.setTargetAtTime(dead ? 0 : settings.volume, t, 0.15);
  filter.frequency.setTargetAtTime(
    underwater
      ? 450
      : p.hp < 25
        ? 1180
        : world.niva?.inside
          ? world.niva.cam
            ? 18500
            : 1900 + vent(world.niva) * 14500
          : roofed
            ? 4300
            : 18500,
    t,
    0.12,
  );
  ac.listener.setPosition(p.x, p.y + 1.6, p.z);
  ac.listener.setOrientation(sin(p.yaw), 0, -cos(p.yaw), 0, 1, 0);
  function bed(k, v, channel = "nature") {
    let l = (loops[k] ??= sound(k, 0, null, channel, true));
    if (l) l.vol.gain.setTargetAtTime(max(0, v) * settings[channel], t, 0.29);
  }
  let deep = ditch(p.x, p.z) < 17 ? 0.42 : 1;
  bed("park", day * (w.season === 3 ? 0.07 : w.season === 0 ? 0.46 : 0.33) * quiet * (1 - w.rain));
  bed("wind", (0.14 + w.wind * 0.45) * quiet * deep);
  bed("cricket", (w.season === 3 ? 0 : 1) * (0.04 + 0.32 * (1 - day)) * quiet * (1 - w.rain));
  bed("snowdrift_rain", w.rain * (w.season === 3 ? 0.065 : 0.76) * quiet);
  bed(
    "breath",
    clamp(coldFactor() * (0.78 + 0.22 * sin(now * 24)) + clamp((47 - p.st) / 53) + (p.hp < 40 ? 0.35 : 0)) *
      0.69,
    "actions",
  );
  bed("heartbeat", trial ? 0.75 : clamp((54 - p.hp) / 52) * 0.86, "actions");
  bed("scuba", underwater ? 0.45 : 0);
  bed("fire_small", fireVolume * 0.59);
  bed("water.1", clamp(1 - ditch(p.x, p.z) / 10) * 0.23 * quiet);
  if (now > birdAt) {
    let a = Math.random() * tau,
      x = p.x + sin(a) * 12,
      z = p.z + cos(a) * 12;
    sound(
      region(p.x, p.z) === 8
        ? "wooden_frog"
        : day > 0.44
          ? choose(["robin", "bird1", "bird2", "craw", "mobs_bee"])
          : choose(["hornedowl", "wooden_frog"]),
      0.4 * quiet,
      { x, z },
      "fauna",
    );
    birdAt = now + 3 + Math.random() * 13;
  }
  if (now > carAt) {
    sound("car", 0.19, { x: p.x + 12, z: p.z - 24 }, "nature");
    carAt = now + 79 + Math.random() * 140;
  }
}
