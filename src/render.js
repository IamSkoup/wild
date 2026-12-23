const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(73, 1, 0.035, 900);
const canvas = $("#view"),
  renderer = new T.WebGLRenderer({ canvas, powerPreference: "high-performance", antialias: false });
scene.add(camera);
scene.fog = new T.FogExp2(0xcad0bc, 0.012);
const hemi = new T.HemisphereLight(0xc6dcff, 0xa48f69, 1.45),
  sun = new T.DirectionalLight(0xffedc0, 3.1),
  torch = new T.SpotLight(0xfff3cd, 0, 42, 0.43, 0.62, 1.42);
scene.add(hemi, sun, sun.target);
camera.add(torch, torch.target);
torch.target.position.z = -5;
torch.position.set(0.17, -0.16, -0.78);
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.enabled = true;
Object.assign(sun.shadow.camera, { left: -32, right: 32, bottom: -32, top: 32, near: 0.3, far: 158 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.00016;
sun.shadow.normalBias = 0.046;
const tex = {},
  mat = {},
  loading = [],
  animTime = { value: 0 },
  strength = { value: 0 },
  moisture = { value: 0 };
for (let [k, src] of Object.entries(PHOTO)) {
  let t = new T.Texture();
  tex[k.split(".")[0]] = t;
  if (!k.endsWith("_n.jpg")) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = settings.texture;
  loading.push(
    new Promise((res, rej) => {
      let img = new Image();
      img.onload = () => {
        t.image = img;
        t.needsUpdate = true;
        res();
      };
      img.onerror = rej;
      img.src = src;
    }),
  );
}
const std = (color, more = {}) => new T.MeshStandardMaterial({ color, roughness: 0.86, ...more });
function mapped(name, color = 0xffffff) {
  return std(color, {
    map: tex[name],
    normalMap: tex[name + "_n"] || null,
    normalScale: new T.Vector2(0.65, 0.65),
  });
}
Object.assign(mat, {
  bark: mapped("jolcham_oak_bark_01", 0xb6aba0),
  pale: mapped("bark_willow", 0xe2e0d7),
  rock: mapped("rock_face_03"),
  plank: mapped("weathered_planks", 0xd2af86),
  wall: mapped("damaged_plaster"),
  black: std(0x242522),
  steel: std(0x79796d, { metalness: 0.36 }),
  rubber: std(0x242322),
  white: std(0xded6b3),
  red: std(0xab2918),
  green: std(0x565f37),
  darkwood: std(0x493523),
});
function add(parent, geo, material, x = 0, y = 0, z = 0) {
  let o = new T.Mesh(geo, typeof material === "string" ? mat[material] : material);
  parent.add(o);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 12, 8),
  can = new T.CylinderGeometry(1, 1, 1, 12);
function box(g, m, x, y, z, w, h, d) {
  let o = add(g, cube, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function oval(g, m, x, y, z, w, h = w, d = w) {
  let o = add(g, ball, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function tube(g, m, x, y, z, r, h) {
  let o = add(g, can, m, x, y, z);
  o.scale.set(r, h, r);
  return o;
}
function beam(g, m, a, b, r) {
  let v = b.clone().sub(a),
    c = a.clone().lerp(b, 0.5),
    o = tube(g, m, c.x, c.y, c.z, r, v.length());
  o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
  return o;
}
const skyU = {
  sunV: { value: V() },
  sunlight: { value: 1 },
  cloud: { value: 0 },
  fogColor: { value: scene.fog.color },
  t: animTime,
};
const sky = new T.Mesh(
  new T.SphereGeometry(800, 48, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: skyU,
    vertexShader:
      "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 dir;uniform vec3 sunV,fogColor;uniform float t,sunlight,cloud;
 float hash(vec2 p){return fract(sin(dot(p,vec2(27.31,143.42)))*4231.31);}
 float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
 void main(){vec3 d=normalize(dir);float h=max(d.y,0.),s=max(0.,dot(d,sunV));vec2 p=d.xz/(h+.12)*2.+t*.004;
 float f=noise(p)*.51+noise(p*2.1)*.27+noise(p*4.3)*.13+noise(p*8.6)*.07+noise(p*17.)*.04;
 vec3 c=mix(fogColor,mix(vec3(.12,.34,.65)*sunlight+vec3(.002,.004,.012),fogColor*.64,cloud),smoothstep(-.02,.46,h));
 c=mix(c,vec3(.016+.99*sunlight)*(1.-cloud*.66),smoothstep(.58-cloud*.46,.81-cloud*.48,f)*smoothstep(.0,.12,h));
 c+=vec3(1.,.73,.39)*(pow(s,12.)*.62+pow(s,230.)*2.+smoothstep(.99983,.99998,s)*9.)*(1.-cloud)*sunlight;
 c+=smoothstep(.998,1.,hash(floor(d.xz/(h+.03)*480.)))*smoothstep(.08,.5,h)*(1.-sunlight)*(1.-cloud)*.6;
 c+=vec3(.52,.62,.8)*(smoothstep(.99970,.9998,-dot(d,sunV))+.09*pow(max(0.,-dot(d,sunV)),70.))*(1.-cloud);
 gl_FragColor=vec4(c,1.);}`,
  }),
);
sky.renderOrder = -5;
scene.add(sky);
const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType }),
  quadScene = new T.Scene(),
  ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
target.depthTexture = new T.DepthTexture(1, 1);
const post = {
  depth: { value: target.depthTexture },
  focus: { value: 6 },
  aperture: { value: 0 },
  exposure: { value: 1 },
  image: { value: target.texture },
  sunP: { value: new T.Vector2() },
  rays: { value: 0 },
  hurt: { value: 0 },
  blur: { value: 0 },
  cold: { value: 0 },
  heat: { value: 0 },
  pulse: { value: 1 },
  px: { value: new T.Vector2() },
  dive: { value: 0 },
  sleepy: { value: 0 },
  t: animTime,
};
quadScene.add(
  new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: post,
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `
 varying vec2 v; uniform vec2 sunP,px;uniform sampler2D image,depth;uniform float focus,aperture,exposure;uniform float rays,hurt,blur,cold,heat,pulse,dive,sleepy,t;
 void main(){
 vec2 uv=v+vec2(sin(42.*v.y+t*3.),cos(26.*v.x+t*2.))*.0018*dive;
 uv.x+=heat*.0018*sin(v.y*81.+t*3.+sin(v.x*37.));
 vec3 c=texture2D(image,uv).rgb;
 if(aperture>.1){float z=texture2D(depth,uv).r;float d=.035*900./(900.-z*(900.-.035));float radius=aperture*3.*clamp(abs(d-focus)/max(d,.5),0.,1.);
 for(int i=0;i<16;i++){float a=float(i)*2.399;c+=texture2D(image,uv+vec2(cos(a),sin(a))*px*radius*sqrt((float(i)+1.)/16.)).rgb;}c/=17.;}
 c*=exposure;
 if(blur>0.){vec2 d=px*blur*4.;c=(c+texture2D(image,uv+d).rgb+texture2D(image,uv-d).rgb+texture2D(image,uv+vec2(d.x,-d.y)).rgb+texture2D(image,uv+vec2(-d.x,d.y)).rgb)*.2;}
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
 if(rays>.005){vec2 delta=(sunP-v)*.021;vec2 p=v+delta*grain;float lum=0.;
 for(int i=0;i<34;i++){p+=delta;lum+=smoothstep(.34,.89,texture2D(image,p).g)*(1.-float(i)/39.);}
 c+=vec3(1.,.78,.42)*lum*.042*rays*max(0.,1.-length(v-sunP)*1.37);}
 c+=vec3(1.,.57,.2)*.19*rays*exp(-9.*length((uv-sunP)*vec2(1.8,1.)));
 c=mix(c,vec3(.013,.095,.087)+c*vec3(.12,.46,.43),dive);
 float edge=1.-min(min(v.x,1.-v.x),min(v.y,1.-v.y))*2.;
 float frost=abs(sin(73.*v.x+sin(v.y*36.)*4.)*cos(99.*v.y+sin(v.x*19.)*2.));
 c=mix(c,vec3(.54,.83,1.),cold*smoothstep(.94-.55*cold,1.,edge)*(.29+.6*frost));
 c+=vec3(.68,.15,.018)*heat*smoothstep(.47,1.,edge)*pulse;
 float r=dot(v-.5,v-.5)*1.85;
 c*=1.-.46*r;c=mix(c,vec3(.28,.01,.003),smoothstep(.11,.91,r)*hurt);
 c*=1.-smoothstep(.21,.52,abs(v.y-.5))*sleepy;
 c=max(vec3(0.),(c*(2.35*c+.10))/(c*(2.25*c+.78)+.16));
 gl_FragColor=vec4(pow(c,vec3(.476))+(grain-.5)*.013,1.);
 }`,
    }),
  ),
);
function resize() {
  let w = innerWidth,
    h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  let a = floor(w * settings.scale),
    b = floor(h * settings.scale);
  target.setSize(a, b);
  post.px.value.set(1 / a, 1 / b);
}
function quality() {
  sun.castShadow = settings.shadow > 0;
  let s = [0, 1024, 2048, 4096][settings.shadow];
  sun.shadow.mapSize.set(s, s);
  if (sun.shadow.map) {
    sun.shadow.map.dispose();
    sun.shadow.map = null;
  }
  for (let t of Object.values(tex)) {
    t.anisotropy = settings.texture;
    t.needsUpdate = true;
  }
  target.samples = settings.aa ? 4 : 0;
  target.dispose();
  resize();
}
quality();
addEventListener("resize", resize);
let flash = 0,
  underwater = false;
function lighting(dt) {
  let a = (world.minutes * PI) / 720 - PI / 2,
    day = daylight(),
    cloud = world.cloud,
    dir = skyU.sunV.value
      .set(cos(a), sin(a) * 0.86 + [0.08, 0.24, -0.05, -0.29][world.season], 0.29)
      .normalize();
  sky.position.copy(camera.position);
  animTime.value = now;
  strength.value = 0.36 + world.wind * 2.6;
  moisture.value = world.wet;
  mat.pale.roughness = mat.bark.roughness = 0.86 - 0.57 * world.wet;
  skyU.sunlight.value = day;
  skyU.cloud.value = cloud;
  let shade = region(player.x, player.z),
    deep = shade === 9 ? 0.58 : shade === 3 ? 0.78 : 1;
  hemi.intensity = (0.106 + day * (1.47 - 0.28 * cloud)) * deep * (roofed ? 0.87 : 1) + flash;
  sun.intensity = day * (1 - 0.92 * cloud) * 3.64 + flash * 3 + 0.11;
  sun.color.set(0xffb464).lerp(new T.Color(0xfff4df), smooth(0, 0.83, dir.y));
  if (day < 0.3) sun.color.set(0xaacbff);
  sun.target.position.copy(camera.position);
  sun.position.copy(camera.position).addScaledVector(dir, dir.y < 0 ? -76 : 76);
  scene.fog.color
    .set(0x182136)
    .lerp(new T.Color(0xffe8c4).lerp(new T.Color(0xc8ddf2), smooth(0.08, 0.8, dir.y)), day)
    .lerp(new T.Color(0x9aa2a6), cloud * day);
  scene.fog.density =
    (1.84 + 0.7 * (1 - smooth(0.0, 0.55, abs(dir.y)))) / effectiveRange() +
    world.mist * 0.044 +
    (shade === 9 || shade === 8 ? 0.009 : 0);
  if (!playing) scene.fog.density = 0.011;
  else if (shade === 10 || shade === 1) scene.fog.density *= 0.64;
  if (underwater) {
    scene.fog.color.set(0x285348);
    scene.fog.density = 0.19;
  }
  let p = camera.position.clone().addScaledVector(dir, 90).project(camera);
  post.sunP.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
  post.rays.value =
    p.z < 1 ? settings.rays * day * (1 - cloud) * (1 - smooth(0.84, 1.32, max(abs(p.x), abs(p.y)))) : 0;
  post.dive.value = underwater ? 1 : 0;
  post.hurt.value = (trial ? (trial.tree ? 0.36 : 1) : clamp((69 - player.hp) / 54)) * settings.fx;
  if (playing && inMine(player)) {
    hemi.intensity = 0.012;
    sun.intensity = 0;
    scene.fog.color.set(0x030609);
    scene.fog.density = 0.107;
  }
  post.heat.value = heatFactor() * settings.fx;
  post.pulse.value = settings.pulse ? 0.81 + 0.19 * sin(now * 3) : 1;
  post.blur.value =
    settings.blurFX *
    max(heatFactor(), clamp((28 - player.hp) / 25), clamp((player.tired - 87) / 19)) *
    settings.fx;
  post.sleepy.value =
    clamp((player.tired - 72) / 28) * (0.66 + settings.pulse * 0.34 * sin(now * 1.6)) * settings.fx;
  post.cold.value = coldFactor() * settings.fx;
  torch.intensity = player.light && player.charge > 0 ? 96 : 0;
  flash = max(0, flash - dt * 5);
}
function draw() {
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(quadScene, ortho);
}
