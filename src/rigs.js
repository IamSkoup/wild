// One shared immutable source per species. Instances own their skeletons and mixers.
const rigCache = new Map(),
  localModels = new Map(),
  rigPool = new Map();
function registerModel(name, bytes) {
  localModels.get(name)?.(Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)).buffer);
  localModels.delete(name);
}
function modelBytes(name) {
  if (location.protocol !== "file:")
    return fetch("assets/" + name + ".glb").then((r) => {
      if (!r.ok) throw Error(name);
      return r.arrayBuffer();
    });
  return new Promise((resolve, reject) => {
    let s = document.createElement("script");
    s.src = "assets/" + name + ".js";
    localModels.set(name, resolve);
    s.onerror = reject;
    s.onload = () => s.remove();
    document.head.append(s);
  });
}
function loadRig(name) {
  if (!rigCache.has(name))
    rigCache.set(
      name,
      modelBytes(name)
        .then((bytes) => new RigTools.GLTFLoader().parseAsync(bytes, ""))
        .then((asset) => {
          asset.scene.traverse((mesh) => {
            if (!mesh.isMesh) return;
            mesh.castShadow = mesh.receiveShadow = true;
            if (mesh.isSkinnedMesh) mesh.frustumCulled = false;
            const mat = mesh.material;
            if (mat.isMeshStandardMaterial) {
              mat.roughness = 0.91;
              mat.metalness = 0.015;
              mat.color.offsetHSL(0, -0.07, -0.035);
              if (
                /Green|Purple|Blue|Yellow|Orange|White|Worker|Grey|Brown/.test(mat.name) &&
                mesh.geometry.attributes.uv
              ) {
                mat.map = fabricTexture();
                mat.color.multiplyScalar(1.12);
              }
            }
          });
          return asset;
        }),
    );
  return rigCache.get(name);
}
let woven;
function fabricTexture() {
  if (woven) return woven;
  let a = new Uint8Array(64 * 64 * 4),
    r = rng(666);
  for (let i = 0; i < 4096; i++) {
    let v = 205 + r() * 40 + 12 * sin((i * PI) / 2) * cos((floor(i / 64) * PI) / 2);
    a.set([v, v, v, 255], i * 4);
  }
  woven = new T.DataTexture(a, 64, 64);
  woven.wrapS = woven.wrapT = T.RepeatWrapping;
  woven.repeat.set(13, 13);
  woven.generateMipmaps = true;
  woven.minFilter = T.LinearMipmapLinearFilter;
  woven.needsUpdate = true;
  return woven;
}
function rig(name, scale = 1, tint = 0xffffff) {
  let key = name + tint,
    g = rigPool.get(key)?.pop() || new T.Group();
  g.userData.key = key;
  g.scale.setScalar(scale);
  scene.add(g);
  if (!g.userData.mixer && !g.userData.loading) {
    g.userData.loading = true;
    loadRig(name)
      .then((a) => {
        let obj = RigTools.clone(a.scene);
        g.add(obj);
        if (tint !== 0xffffff)
          obj.traverse((o) => {
            if (o.isMesh && !/Skin|Eye/.test(o.material.name)) {
              o.material = o.material.clone();
              o.material.color.multiply(new T.Color(tint));
            }
          });
        let mixer = new T.AnimationMixer(obj);
        g.userData.mixer = mixer;
        g.userData.clips = Object.fromEntries(a.animations.map((c) => [c.name, mixer.clipAction(c)]));
      })
      .catch((e) => {
        console.error("Модель", name, e);
        toast("Не удалось загрузить модель · " + name);
      });
  }
  return g;
}
function recycleRig(g) {
  if (!g) return;
  g.removeFromParent();
  g.userData.mixer?.stopAllAction();
  g.userData.current = null;
  let k = g.userData.key;
  if (!rigPool.has(k)) rigPool.set(k, []);
  rigPool.get(k).push(g);
}
function animateRig(g, clip, dt, rate = 1) {
  let d = g.userData;
  if (!d.mixer) return;
  let action = d.clips[clip] || d.clips.Idle || Object.values(d.clips)[0];
  if (action !== d.current) {
    d.current?.fadeOut(0.23);
    action.reset().fadeIn(0.23).play();
    d.current = action;
  }
  d.mixer.update(dt * rate);
}
