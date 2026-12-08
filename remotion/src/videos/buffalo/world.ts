// Buffalo Creek Flood (1972): coal-waste dams built on slurry above
// sixteen mining towns, rain, cracks, domino failure, 132M gallons,
// 125 died (stated plainly, never shown), "act of God" rejected,
// sand-wall-on-jelly analogy, inspections/engineering, memorial.
// update(id,f,camera) poses all (pure). Bridge look values unchanged.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, prop, Kit, kitClone } from "./build";
import { beam, ctex, planksHD, grassHD, cloudHD, roofHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, splashFx, sparkFx } from "./cast";
import { FPS, D0, SHOTS, camAt, smooth, clamp01, FOREGROUND, ShotDef } from "./story";

const KENNEY = ["tree_oak", "tree_default", "tree_fat", "tree_cone", "tree-high-round", "plant_bushLarge",
  "plant_bush", "hedge", "flower_redA", "flower_yellowA", "flower_purpleA", "grass_large", "grass"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  1: { az: 162 }, 2: { az: 162 }, 3: { az: 162 }, 4: { az: 162 }, 5: { az: 162 },
  6: { az: 162 }, 7: { az: 162 }, 8: { az: 162 }, 9: { az: 162 }, 10: { az: 162 },
  11: { az: 162 }, 12: { az: 162 }, 13: { az: 165, el: 20 }, 14: { az: 165, el: 18 }, 15: { az: 165, el: 18 },
};
function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) {
  const y = D0 + dy, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};
const bx = (mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0), mat);
const sph = (mat: THREE.Material, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
  const m = mesh(new THREE.SphereGeometry(r, 18, 14), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
const cyl = (mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 16) =>
  mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z);

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private valley = new THREE.Group(); private dams = new THREE.Group();
  private dam1 = new THREE.Group(); private dam2 = new THREE.Group(); private dam3 = new THREE.Group();
  private pond = new THREE.Group(); private wave = new THREE.Group(); private mud = new THREE.Group();
  private houses = new THREE.Group(); private rain = new THREE.Group(); private cracks = new THREE.Group();
  private truck = new THREE.Group(); private truckBed = new THREE.Group();
  private board = new THREE.Group(); private home = new THREE.Group();
  private jelly = new THREE.Group(); private sandWall = new THREE.Group(); private tub = new THREE.Group();
  private concrete = new THREE.Group(); private memorial = new THREE.Group();
  private houseList: THREE.Group[] = []; private rainDrops: THREE.Mesh[] = []; private foam: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph2 = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const M = (key: string, color: string) => lam(key, () => ({ color }));
    const cream = M("cream", "#f2e3c2"), white = M("white", "#f7f2e4"), stone = M("stoneGrey", "#b8ab94");
    const steelD = M("steelDark", "#3d444c"), black = M("nearBlack", "#23262e");
    const wood = lam("woodBeam", () => ({ map: beam() }));
    const planks = lam("planksHD", () => ({ map: planksHD() }));
    const glassSolid = M("glassSolid", "#7fb6c9");
    const red = M("signalRed", "#c0353a"), yellow = M("ochre", "#e8b93a");
    const refuse = M("coalRefuse", "#8a6f52"), refuse2 = M("coalRefuse2", "#9c7f5e"), refuse3 = M("coalRefuse3", "#6e5844");
    const slurry = M("slurryBlack", "#1e2226"), slurryTop = M("slurryTop", "#2e3a42");
    const hillA = M("hillA", "#4a7a3e"), hillB = M("hillB", "#3e6b38"), hillC = M("hillC", "#56854a");
    const creekM = M("creek", "#3e7d9c"), mudM = M("mud", "#4a3a2c"), sandM = M("sand", "#d9b878");

    // ---------- Appalachian hollow: ground, creek, road, hills, trees ----------
    {
      const G = this.valley, b = new Batch();
      b.add(quadUp(-70, 70, -60, 40, 46, 33, -0.06), M("valleyGrass", "#6f9e54"));
      b.add(quadUp(-0.9, 0.9, -30, 18, 2, 30, 0.0), creekM);            // Buffalo Creek
      b.build(G, false);
      // steep green hills both sides + far ridge
      const hills: [number, number, number, number, THREE.Material][] = [
        [-40, -20, 23, 16, hillA], [40, -20, 23, 17, hillB], [-42, 4, 24, 14, hillB], [42, 4, 24, 15, hillA],
        [0, -58, 38, 19, hillB], [-46, -42, 26, 17, hillA], [46, -42, 26, 18, hillA]];
      for (const [x, z, r, h, m] of hills) { const s = sph(m, r, x, -r + h, z, 1, 1, 0.8); s.castShadow = false; G.add(s); }
      const tb = new Batch();
      for (let i = 0; i < 26; i++) {
        const side = i % 2 ? 1 : -1, x = side * (16 + ((i * 37) % 12)), z = -26 + ((i * 53) % 34);
        prop(tb, kit, i % 3 ? "tree_cone" : "tree_oak", x, 2.5 + ((i * 29) % 50) / 10, z, 5.5 + (i % 4));
      }
      for (let i = 0; i < 8; i++) prop(tb, kit, i % 2 ? "tree_oak" : "tree_fat", -18 + i * 5, 0, -24 - (i % 3) * 3, 6 + (i % 3));
      tb.build(G, false);
      // coal tipple silhouette far side (mine plant) + power poles along road
      const tip = new THREE.Group(); tip.position.set(-14.5, 0, -5);
      tip.add(bx(steelD, -2.2, 0, -1.6, 2.2, 5.2, 1.6));
      const troof = mesh(new THREE.ConeGeometry(3.4, 1.8, 4), red, 0, 6.1, 0); troof.rotation.y = Math.PI / 4; tip.add(troof);
      tip.add(bx(black, -0.7, 5.2, -0.7, 0.7, 8.4, 0.7)); // stack
      const chute = bx(steelD, 1.8, 2.6, -0.5, 5.4, 3.3, 0.5); chute.rotation.z = -0.32; tip.add(chute);
      G.add(tip);
      for (let i = 0; i < 5; i++) {
        const pz = -8 + i * 4;
        G.add(cyl(wood, 0.11, 0.13, 5.4, 7.6, 2.7, pz, 8));
        G.add(bx(wood, 6.7, 4.9, pz - 0.09, 8.5, 5.08, pz + 0.09));
      }
      R.add(G);
    }
    // ---------- mining town houses (both sides of creek) ----------
    {
      const cols = ["#e8d9b8", "#d9b48f", "#c9d4dc", "#e3c2a8", "#d8cfae", "#cdb49a"];
      const spots: [number, number, number][] = [[-7.6, -2.0, 0.25], [7.8, -1.0, -0.25], [-8.0, 1.8, 0.2], [8.2, 2.8, -0.2],
        [-8.6, 0.6, 0.3], [8.8, 1.0, -0.3], [-9.4, -5.5, 0.35], [9.6, -4.5, -0.35]];
      spots.forEach(([x, z, yaw], i) => {
        const hg = new THREE.Group(); hg.position.set(x, 0, z); hg.rotation.y = yaw;
        const h = 3.4 + ((i * 41) % 3) * 0.55;
        hg.add(bx(M("house" + (i % 6), cols[i % 6]), -1.9, 0, -1.7, 1.9, h, 1.7));
        const rf = mesh(new THREE.ConeGeometry(2.9, 1.7, 4), lam("houseRoof" + (i % 2), () => ({ map: roofHD(i % 2 ? "#8f97a8" : "#a34a3a", i % 2 === 1) })), 0, h + 0.85, 0);
        rf.rotation.y = Math.PI / 4; rf.scale.set(1.05, 1, 0.9); hg.add(rf);
        hg.add(bx(wood, -0.42, 0, 1.7, 0.42, 1.7, 1.82)); // door
        for (const wx of [-1.15, 1.15]) {
          hg.add(bx(new THREE.MeshBasicMaterial({ color: "#ffd98a" }), wx - 0.42, h * 0.45, 1.7, wx + 0.42, h * 0.45 + 0.95, 1.8));
          hg.add(bx(white, wx - 0.5, h * 0.45 - 0.1, 1.68, wx + 0.5, h * 0.45, 1.82));
        }
        hg.add(bx(stone, 1.0, h + 0.5, -0.9, 1.55, h + 1.7, -0.35)); // chimney
        hg.add(bx(planks, -2.1, 0, 1.7, 2.1, 0.22, 2.7)); // porch deck
        this.houses.add(hg); this.houseList.push(hg);
      });
      // church + store for town read
      const ch = new THREE.Group(); ch.position.set(-10.5, 0, 3.5); ch.rotation.y = 0.4;
      ch.add(bx(white, -1.8, 0, -2.4, 1.8, 3.8, 2.4));
      const crf = mesh(new THREE.ConeGeometry(2.8, 2.0, 4), steelD, 0, 4.8, 0); crf.rotation.y = Math.PI / 4; ch.add(crf);
      ch.add(bx(white, -0.55, 3.8, 1.7, 0.55, 6.6, 2.4));
      const sp = mesh(new THREE.ConeGeometry(0.85, 1.7, 4), steelD, 0, 7.45, 2.05); sp.rotation.y = Math.PI / 4; ch.add(sp);
      ch.add(bx(glassSolid, -0.5, 1.6, 2.4, 0.5, 3.1, 2.5));
      this.houses.add(ch); this.houseList.push(ch);
      this.houses.traverse((o) => { o.castShadow = false; });
      R.add(this.houses);
    }
    // ---------- three coal-refuse dams (stepped, strata stripes) + black pond ----------
    const makeDam = (G: THREE.Group, z: number, h: number, w: number) => {
      G.position.set(0, 0, z);
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        const y0 = (h / steps) * i, y1 = (h / steps) * (i + 1), inset = i * 0.85;
        G.add(bx(i % 2 ? refuse2 : refuse, -w / 2 + inset * 0.4, y0, -1.9 + inset, w / 2 - inset * 0.4, y1, 1.9 - inset * 0.35));
        G.add(bx(refuse3, -w / 2 + inset * 0.4, y1 - 0.14, 1.55 - inset * 0.35, w / 2 - inset * 0.4, y1, 1.92 - inset * 0.35)); // strata line
      }
      G.add(bx(refuse3, -w / 2 + 1.2, h, -0.7, w / 2 - 1.2, h + 0.28, 0.9)); // crest
      for (let i = 0; i < 10; i++) // refuse rocks on face, low and flat
        G.add(sph(i % 2 ? refuse3 : refuse2, 0.2 + ((i * 37) % 10) / 45, -w / 2 + 2 + ((i * 61) % Math.max(4, w - 4)), 0.35 + ((i * 43) % Math.max(2, h * 7)) / 10, 1.88, 1.25, 0.55, 0.4));
      // small spillway pipe (the only outlet)
      const pipe = cyl(steelD, 0.3, 0.3, 2.6, w * 0.28, h * 0.55, 1.9, 12); pipe.rotation.x = Math.PI / 2.4; G.add(pipe);
      this.dams.add(G);
    };
    makeDam(this.dam1, -3, 1.8, 15);
    makeDam(this.dam2, -6.5, 2.7, 16);
    makeDam(this.dam3, -10, 3.7, 17);
    this.dams.traverse((o) => { o.castShadow = false; });
    R.add(this.dams);
    {
      const P = this.pond;
      const lake = bx(slurry, -9, 3.05, -21, 9, 3.5, -11.1); lake.castShadow = false; P.add(lake);
      const sheen = bx(slurryTop, -9, 3.5, -21, 9, 3.58, -11.1); sheen.castShadow = false; P.add(sheen);
      P.add(bx(slurry, -8, 2.05, -8.9, 8, 2.4, -7.6)); // pond behind Dam 2
      P.add(bx(slurry, -7.5, 1.25, -5.4, 7.5, 1.55, -4.1));      // pond behind Dam 1
      for (let i = 0; i < 10; i++) { const gl = sph(slurryTop, 1, -8 + ((i * 53) % 160) / 10, 3.6, -12 - ((i * 29) % 70) / 10, 1.7, 0.08, 0.6); gl.castShadow = false; P.add(gl); }
      R.add(P);
    }
    // cracks on Dam 3 face (shot 5)
    {
      const C = this.cracks; C.position.set(0, 0, -8.05); C.scale.y = 0.68;
      const crackM = M("crack", "#14100c");
      const pts: [number, number, number][] = [[-3.5, 5.2, 0.5], [-2.8, 4.4, -0.4], [-3.4, 3.6, 0.45], [1.5, 5.3, -0.5], [2.2, 4.5, 0.4], [1.6, 3.7, -0.45], [5.5, 4.9, 0.4], [6.1, 4.1, -0.4]];
      for (const [x, y, rz] of pts) { const c = bx(crackM, x - 0.09, y - 0.55, 0, x + 0.09, y + 0.55, 0.12); c.rotation.z = rz; C.add(c); }
      // seepage streaks
      for (const x of [-3.1, 1.9, 5.8]) C.add(bx(slurry, x - 0.3, 1.2, 0.02, x + 0.3, 3.8, 0.1));
      R.add(C);
    }
    // ---------- black wave (no people) + mud aftermath ----------
    {
      const W = this.wave;
      const body = bx(slurry, -7.5, 0, -2.2, 7.5, 2.9, 1.2); W.add(body);
      const crest = cyl(slurry, 1.55, 1.55, 15, 0, 2.9, 0.9, 20); crest.rotation.z = Math.PI / 2; W.add(crest);
      W.add(bx(slurryTop, -7.5, 1.7, 1.18, 7.5, 2.35, 1.34));
      for (let i = 0; i < 16; i++) {
        const f = sph(i % 3 ? cream : slurryTop, 0.4 + ((i * 37) % 10) / 30, -7 + i * 0.93, 3.75 + ((i * 29) % 10) / 22, 1.15);
        f.castShadow = false; this.foam.push(f); W.add(f);
      }
      for (let i = 0; i < 7; i++) { // debris planks + a car, carried (empty)
        const p = bx(planks, -1.3, -0.09, -0.28, 1.3, 0.09, 0.28);
        p.position.set(-6 + i * 2.0, 3.5 + ((i * 31) % 10) / 18, 1.5); p.rotation.set(0.3, i * 0.7, 0.25); W.add(p);
      }
      const car = new THREE.Group(); car.position.set(3.6, 3.65, 1.7); car.rotation.set(0.2, 0.6, 0.35);
      car.add(bx(red, -1.25, 0, -0.55, 1.25, 0.55, 0.55));
      car.add(bx(glassSolid, -0.65, 0.55, -0.48, 0.65, 1.05, 0.48));
      for (const [wx, wz] of [[-0.85, 0.55], [0.85, 0.55], [-0.85, -0.55], [0.85, -0.55]] as const) {
        const wh = cyl(black, 0.3, 0.3, 0.18, wx, -0.05, wz, 12); wh.rotation.x = Math.PI / 2; car.add(wh);
      }
      W.add(car);
      W.traverse((o) => { o.frustumCulled = false; });
      R.add(W);
      const MD = this.mud;
      const sheet = bx(mudM, -8.5, 0.02, -14, 8.5, 0.3, 9); sheet.castShadow = false; MD.add(sheet);
      for (let i = 0; i < 12; i++) MD.add(sph(mudM, 0.7 + ((i * 37) % 10) / 12, -7 + ((i * 61) % 140) / 10, 0.32, -10 + ((i * 47) % 170) / 10, 1.4, 0.35, 1));
      for (let i = 0; i < 6; i++) { const p = bx(planks, -1.2, -0.08, -0.25, 1.2, 0.08, 0.25); p.position.set(-6 + i * 2.4, 0.45, -6 + i * 2.2); p.rotation.y = i * 0.9; MD.add(p); }
      // empty foundations where homes stood
      for (const [x, z] of [[-7.6, -2.0], [7.8, -1.0]] as const) MD.add(bx(stone, x - 2.0, 0.3, z - 1.8, x + 2.0, 0.75, z + 1.8));
      R.add(MD);
    }
    // ---------- rain ----------
    {
      const rainM = new THREE.MeshBasicMaterial({ color: "#bcd8ea", transparent: true, opacity: 0.55 });
      for (let i = 0; i < 90; i++) {
        const d = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.85, 5), rainM,
          -11 + ((i * 67) % 220) / 10, ((i * 41) % 90) / 10, -14 + ((i * 53) % 240) / 10);
        d.rotation.z = 0.18; d.castShadow = false; d.layers.set(NOINK);
        this.rainDrops.push(d); this.rain.add(d);
      }
      R.add(this.rain);
    }
    // ---------- dump truck (loose waste) ----------
    {
      const T = this.truck; T.position.set(-0.6, 0, 2.6); T.rotation.y = 0.45; T.scale.setScalar(0.88);
      T.add(bx(yellow, 1.5, 0.75, -1.0, 3.3, 2.5, 1.0)); // cab
      T.add(bx(glassSolid, 2.5, 1.65, -0.9, 3.32, 2.35, 0.9));
      T.add(bx(steelD, -3.2, 0.55, -1.05, 3.3, 0.85, 1.05)); // chassis
      const bed = this.truckBed; bed.position.set(1.35, 0.95, 0);
      bed.add(bx(M("truckBed", "#c96a2e"), -4.6, 0, -1.25, 0, 1.35, 1.25));
      bed.add(sph(refuse3, 1.5, -2.4, 1.45, 0, 1.5, 0.55, 0.8)); // coal refuse load
      bed.add(sph(black, 1.1, -3.6, 1.35, 0.3, 1.2, 0.5, 0.7));
      T.add(bed);
      for (const [wx, wz] of [[2.4, 1.05], [2.4, -1.05], [-2.2, 1.05], [-2.2, -1.05], [-0.9, 1.05], [-0.9, -1.05]] as const) {
        const wh = cyl(black, 0.62, 0.62, 0.35, wx, 0.62, wz, 16); wh.rotation.x = Math.PI / 2; T.add(wh);
        const hub = cyl(stone, 0.26, 0.26, 0.38, wx, 0.62, wz, 12); hub.rotation.x = Math.PI / 2; T.add(hub);
      }
      // refuse pile it dumps onto
      T.add(sph(refuse, 2.0, -6.4, 0.1, 0, 1.5, 0.62, 1.1));
      T.add(sph(refuse3, 1.4, -5.2, 0.1, 1.2, 1.2, 0.5, 0.9));
      R.add(T);
    }
    // ---------- investigation board (map, no readable text) ----------
    {
      const B = this.board; B.position.set(0, 0, -6.8); B.scale.setScalar(0.88);
      B.add(bx(wood, -4.6, 1.1, -0.25, 4.6, 5.6, 0.05));
      B.add(bx(cream, -4.25, 1.45, 0.05, 4.25, 5.25, 0.16));
      for (const lx of [-4.2, 4.2]) B.add(bx(wood, lx - 0.16, 0, -0.2, lx + 0.16, 1.3, 0.2));
      // creek line down the map + dam bars + town dots + red pins
      for (let i = 0; i < 9; i++) B.add(bx(creekM, -0.28 + Math.sin(i * 1.2) * 0.7, 1.7 + i * 0.4, 0.16, 0.28 + Math.sin(i * 1.2) * 0.7, 2.05 + i * 0.4, 0.24));
      for (const y of [4.55, 4.85, 5.15]) B.add(bx(refuse3, -1.9, y, 0.16, 1.9, y + 0.2, 0.26));
      for (let i = 0; i < 12; i++) B.add(sph(i % 3 ? steelD : red, 0.17, -3.4 + ((i * 53) % 68) / 10, 1.9 + ((i * 37) % 26) / 10, 0.3));
      B.add(bx(red, -4.25, 5.25, 0.16, 4.25, 5.5, 0.24)); // header bar, blank
      // desk with papers + lamp
      B.add(bx(planks, -3.4, 1.05, 2.6, 3.4, 1.3, 4.3));
      for (const lx of [-3.1, 3.1]) B.add(bx(wood, lx - 0.15, 0, 2.9, lx + 0.15, 1.1, 4.0));
      for (let i = 0; i < 5; i++) { const pp = bx(white, -0.75, 0, -0.5, 0.75, 0.04, 0.5); pp.position.set(-2.2 + i * 1.15, 1.34, 3.45); pp.rotation.y = i * 0.35; B.add(pp); }
      R.add(B);
    }
    // ---------- home analogy: sand wall on jelly, bathtub behind ----------
    {
      const G = this.home;
      G.add(bx(M("homeFloor", "#b98d5f"), -16, -0.35, -8, 16, 0, 10));
      G.add(bx(M("homeWall", "#f2dfc0"), -16, 0, -8.2, 16, 10.5, -7.6));
      G.add(bx(glassSolid, -11, 3.8, -7.65, -6, 8.2, -7.5));
      G.add(bx(white, -8.65, 3.8, -7.58, -8.35, 8.2, -7.46));
      G.add(bx(M("curtainRed", "#b54a52"), -11.7, 3.6, -7.55, -10.7, 8.5, -7.35));
      G.add(bx(M("curtainRed2", "#b54a52"), -6.3, 3.6, -7.55, -5.3, 8.5, -7.35));
      G.add(bx(wood, 6.2, 5.4, -7.62, 10.4, 8.2, -7.48));
      G.add(bx(M("pictureHill", "#7fae5e"), 6.5, 5.7, -7.5, 10.1, 7.9, -7.42));
      G.add(sph(M("pictureSun", "#e8b93a"), 0.55, 9.3, 7.3, -7.38, 1, 1, 0.25));
      // table
      G.add(bx(planks, -5.2, 1.95, -3.2, 5.2, 2.3, 2.6));
      for (const [lx, lz] of [[-4.7, -2.7], [4.7, -2.7], [-4.7, 2.1], [4.7, 2.1]] as const)
        G.add(bx(wood, lx - 0.22, 0, lz - 0.22, lx + 0.22, 1.95, lz + 0.22));
      // jelly mound (wobbles) on a plate
      const J = this.jelly; J.position.set(0, 2.3, 0.6);
      const plate = cyl(white, 2.45, 1.95, 0.28, 0, 0.14, 0, 26); J.add(plate);
      const jellyM = twoTone(new THREE.MeshPhongMaterial({ color: "#c23a5e", specular: "#ffffff", shininess: 90, transparent: true, opacity: 0.88 }), 0.1);
      J.add(sph(jellyM, 1.95, 0, 0.3, 0, 1, 0.58, 1));
      J.add(sph(jellyM, 1.25, 0, 1.05, 0, 1, 0.55, 1));
      G.add(J);
      // sand wall across the jelly
      const SW = this.sandWall; SW.position.set(0, 2.3, 0.6);
      for (let i = 0; i < 3; i++) SW.add(bx(sandM, -2.3 + i * 0.42, 0.85 + i * 0.5, -0.5 + i * 0.13, 2.3 - i * 0.42, 1.36 + i * 0.5, 0.5 - i * 0.13));
      for (let i = 0; i < 8; i++) SW.add(sph(sandM, 0.3, -2.0 + i * 0.57, 2.42, 0, 1, 0.8, 1));
      G.add(SW);
      // bathtub behind, filled, tipping toward the wall
      const TB = this.tub; TB.position.set(-2.4, 2.55, -3.1);
      TB.add(bx(white, -3.1, 0.45, -1.25, 3.1, 1.85, 1.25));
      TB.add(bx(M("tubRim", "#dfe8ee"), -3.35, 1.85, -1.45, 3.35, 2.08, 1.45));
      const tubWater = bx(creekM, -2.85, 1.7, -1.05, 2.85, 1.98, 1.05); tubWater.castShadow = false; TB.add(tubWater);
      for (const [lx, lz] of [[-2.7, -0.9], [2.7, -0.9], [-2.7, 0.9], [2.7, 0.9]] as const)
        TB.add(cyl(steelD, 0.14, 0.18, 0.5, lx, 0.22, lz, 10));
      const faucet = cyl(steelD, 0.11, 0.11, 1.5, -3.3, 2.6, 0, 10); TB.add(faucet);
      const spout = cyl(steelD, 0.1, 0.1, 1.1, -2.85, 3.3, 0, 10); spout.rotation.z = Math.PI / 2; TB.add(spout);
      G.add(TB);
      const rug = cyl(M("rug", "#2c6aa8"), 4.2, 4.2, 0.08, 0, 0.05, 3.6, 28); rug.scale.z = 0.66; G.add(rug);
      R.add(G);
    }
    // ---------- engineered concrete dam (inspection / safe) ----------
    {
      const C = this.concrete; C.position.set(0, 0, -5);
      const conc = M("concrete", "#c9c2b2"), conc2 = M("concrete2", "#b5ad9c");
      for (let i = 0; i < 4; i++) {
        const y0 = i * 1.35, inset = i * 0.8;
        C.add(bx(i % 2 ? conc2 : conc, -10 + inset * 0.3, y0, -2.2 + inset, 10 - inset * 0.3, y0 + 1.35, 2.2 - inset * 0.3));
      }
      C.add(bx(white, -8.6, 5.4, -0.4, 8.6, 5.85, 1.6)); // crest road
      for (let i = 0; i < 9; i++) C.add(bx(steelD, -8 + i * 2, 5.85, 1.35, -7.8 + i * 2, 6.6, 1.55)); // rail posts
      C.add(bx(steelD, -8.6, 6.45, 1.38, 8.6, 6.62, 1.52));
      const chute = bx(conc2, -1.5, 0.2, 2.0, 1.5, 5.2, 3.0); chute.rotation.x = 0.18; C.add(chute); // spillway
      const spill = bx(creekM, -1.05, 0.3, 2.95, 1.05, 4.9, 3.3); spill.rotation.x = 0.18; spill.castShadow = false; C.add(spill);
      const res = bx(creekM, -10, 4.6, -13, 10, 5.15, -2.6); res.castShadow = false; C.add(res); // blue reservoir
      for (let i = 0; i < 6; i++) { const gl = sph(white, 1, -7 + i * 2.8, 5.18, -6 - (i % 3) * 2, 1.5, 0.07, 0.55); gl.castShadow = false; C.add(gl); }
      // inspection crane + blueprint board side
      C.add(bx(yellow, 7.6, 5.85, -0.2, 8.3, 9.6, 0.5));
      C.add(bx(yellow, 3.4, 9.25, 0.02, 8.3, 9.6, 0.28));
      const cable = cyl(steelD, 0.035, 0.035, 3.4, 4.2, 7.6, 0.15, 6); C.add(cable);
      C.add(bx(steelD, 3.8, 5.7, -0.25, 4.6, 6.3, 0.55));
      R.add(C);
    }
    // ---------- memorial (granite slab, abstract name lines, flowers) ----------
    {
      const G = this.memorial; G.position.set(0, 0, -3.4);
      const b = new Batch();
      b.add(quadUp(-30, 30, -16, 12, 24, 12, 0.02), M("memGrass", "#6f9e54"));
      b.add(quadUp(-7, 7, -4.5, 6.5, 8, 6, 0.05), stone);
      for (let i = 0; i < 8; i++) prop(b, kit, i % 2 ? "tree_oak" : "tree_fat", -16 + i * 4.6, 0, -8 - (i % 3) * 2, 6 + (i % 3));
      for (let i = 0; i < 14; i++) prop(b, kit, ["flower_redA", "flower_yellowA", "flower_purpleA"][i % 3], -6 + i * 0.92, 0.05, 2.2 + (i % 2) * 0.7, 0.55);
      b.build(G, false);
      const granite = M("granite", "#4a4e5c"), granite2 = M("granite2", "#5c6070");
      G.add(bx(stone, -4.4, 0, -1.5, 4.4, 0.65, 1.5)); // plinth
      G.add(bx(granite, -3.9, 0.65, -0.55, 3.9, 5.6, 0.35)); // slab
      G.add(bx(granite2, -4.1, 5.6, -0.7, 4.1, 5.95, 0.5)); // cap
      const top = mesh(new THREE.ConeGeometry(4.6, 1.1, 4), granite2, 0, 6.5, -0.1);
      top.rotation.y = Math.PI / 4; top.scale.set(1.15, 1, 0.32); G.add(top);
      // rows of small pale lines = the names (abstract, no readable text)
      for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++)
        G.add(bx(cream, -3.35 + c * 1.78, 4.85 - r * 0.46, 0.36, -2.05 + c * 1.78, 4.98 - r * 0.46, 0.44));
      G.add(bx(yellow, -1.6, 5.22, 0.36, 1.6, 5.42, 0.44)); // header bar, blank
      // wreaths + lanterns
      for (const wx of [-3.0, 3.0]) {
        const wr = mesh(new THREE.TorusGeometry(0.62, 0.2, 10, 22), hillB, wx, 0.95, 1.15); G.add(wr);
        for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; G.add(sph(red, 0.15, wx + Math.cos(a) * 0.62, 0.95 + Math.sin(a) * 0.62, 1.32)); }
      }
      for (const lx of [-5.6, 5.6]) {
        G.add(cyl(steelD, 0.08, 0.1, 3.1, lx, 1.55, 2.6, 8));
        G.add(sph(new THREE.MeshBasicMaterial({ color: "#ffe2a8" }), 0.34, lx, 3.35, 2.6));
        G.add(mesh(new THREE.ConeGeometry(0.55, 0.55, 10), steelD, lx, 3.85, 2.6));
      }
      R.add(G);
    }
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      m.visible = id !== 11;
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // ---- sets per shot ----
    this.valley.visible = id !== 11;
    this.houses.visible = id !== 11 && id !== 14;
    this.dams.visible = id <= 9;
    this.pond.visible = id <= 6;
    this.cracks.visible = id === 5;
    this.wave.visible = id === 6 || id === 7 || id === 8;
    this.mud.visible = id === 8 || id === 9 || id === 10;
    this.rain.visible = id === 2 || id === 5 || id === 6;
    this.truck.visible = id === 4;
    this.board.visible = id === 10;
    this.home.visible = id === 11;
    this.concrete.visible = id === 12 || id === 13;
    this.memorial.visible = id === 14 || id === 15;
    if (id === 15) { this.memorial.position.set(0, 0, -6.5); this.memorial.scale.setScalar(0.82); }
    else { this.memorial.position.set(0, 0, -3.4); this.memorial.scale.setScalar(1); }

    // ---- hero posing (anchors from words.json) ----
    // dams: slump in sequence Dam3 (26.36) -> Dam2 (27.6) -> Dam1 (28.4)
    const slump3 = id >= 6 ? smooth((tau - 26.36) / 1.3) : id === 5 ? smooth((tau - 25.9) / 0.9) * 0.16 : 0;
    const slump2 = id >= 6 ? smooth((tau - 27.6) / 1.2) : 0;
    const slump1 = id >= 6 ? smooth((tau - 28.4) / 1.2) : 0;
    this.dam3.position.y = -slump3 * 1.8; this.dam3.rotation.x = slump3 * 0.3;
    this.dam2.position.y = -slump2 * 1.35; this.dam2.rotation.x = slump2 * 0.34;
    this.dam1.position.y = -slump1 * 0.95; this.dam1.rotation.x = slump1 * 0.38;
    // pond rises toward crest in shot 5, drains as dams fall
    const rise = id === 5 ? smooth((tau - 21.9) / 3.4) * 0.3 : 0;
    const drain = id >= 6 ? smooth((tau - 26.4) / 2.2) : 0;
    this.pond.position.y = rise - drain * 2.4;
    this.pond.scale.y = 1 - drain * 0.55;
    // wave travels down the hollow shots 6-8, growing then settling
    if (this.wave.visible) {
      const travel = smooth((tau - 26.8) / 11.5);
      this.wave.position.set(0, -0.15 + travel * 0.2, -7.5 + travel * 10);
      const grow = 0.58 + smooth((tau - 28.5) / 5) * 0.3;
      this.wave.scale.set(1, grow, 1);
      this.foam.forEach((fm, i) => { fm.position.y = 3.75 + ((i * 29) % 10) / 22 + Math.sin(t * 6 + i * 1.7) * 0.13; });
    }
    // houses: intact, then two tilt as wave passes (shot 8), foundations in mud (9-10)
    this.houseList.forEach((hg, i) => {
      const hit = id >= 8 ? smooth((tau - 36.4 - (i % 4) * 0.35) / 1.1) : 0;
      const gone = (id === 9 || id === 10) && i < 2;
      hg.visible = !gone;
      hg.rotation.z = hit * (i % 2 ? 0.16 : -0.13);
      hg.position.y = -hit * 0.35;
    });
    // rain falls
    if (this.rain.visible) this.rainDrops.forEach((d, i) => {
      d.position.y = 9.5 - ((t * 7.5 + i * 0.37) % 9.5);
    });
    // truck bed tips its load (shot 4, "dumped into place" ~17.6)
    this.truckBed.rotation.z = id === 4 ? -smooth((tau - 16.6) / 1.8) * 0.52 : 0;
    // analogy: jelly wobbles, tub tips, sand wall slumps at "jelly" 49.9
    if (id === 11) {
      const wob = Math.sin(t * 9) * 0.045 * (0.4 + smooth((tau - 49.4) / 1.2));
      this.jelly.scale.set(1 + wob, 1 - wob * 0.8, 1 + wob);
      const tip = smooth((tau - 49.7) / 1.3);
      this.tub.rotation.x = tip * 0.3;
      this.tub.position.y = 2.55 + tip * 0.35;
      const sl = smooth((tau - 50.2) / 1.1);
      this.sandWall.scale.y = 1 - sl * 0.55;
      this.sandWall.rotation.z = sl * 0.14;
      this.sandWall.position.y = 2.3 - sl * 0.25;
    }

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right }, 0);
    splashFx(tau, st); sparkFx(tau, st, 0);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
