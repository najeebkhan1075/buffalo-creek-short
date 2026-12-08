// Buffalo Creek Flood (1972). Timed to words.json (220 words, 64.817 s). Respectful: 125 died, stated plainly, no bodies.
export const FPS = 30;
export const TOTAL = 1945;
export const D0 = 0.0;
export const PARK: V3 = [150, D0, -150];
export const POND_AT: V3 = [150, D0, -150];
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const EXPLODE = 26.36; // Dam Three falls (gentle kick)
export const HIT = 36.12; // black wave (gentle kick)
export const FLAK = 40.70; // hatch
export const PATCH = 30.27;
export const KETTLE = 42.92;
export type Light = "day" | "golden";
export type Crowd = "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 95, light: "day", crowd: "none", tau: (t) => t },
  { id: 2, a: 95, b: 301, light: "day", crowd: "none", tau: (t) => t },
  { id: 3, a: 301, b: 445, light: "day", crowd: "none", tau: (t) => t },
  { id: 4, a: 445, b: 629, light: "day", crowd: "none", tau: (t) => t },
  { id: 5, a: 629, b: 791, light: "day", crowd: "none", tau: (t) => t },
  { id: 6, a: 791, b: 908, light: "day", crowd: "none", tau: (t) => t },
  { id: 7, a: 908, b: 1084, light: "day", crowd: "none", tau: (t) => t },
  { id: 8, a: 1084, b: 1178, light: "day", crowd: "none", tau: (t) => t },
  { id: 9, a: 1178, b: 1338, light: "day", crowd: "none", tau: (t) => t },
  { id: 10, a: 1338, b: 1453, light: "day", crowd: "none", tau: (t) => t },
  { id: 11, a: 1453, b: 1549, light: "day", crowd: "none", tau: (t) => t },
  { id: 12, a: 1549, b: 1655, light: "day", crowd: "none", tau: (t) => t },
  { id: 13, a: 1655, b: 1755, light: "golden", crowd: "none", tau: (t) => t },
  { id: 14, a: 1755, b: 1843, light: "golden", crowd: "none", tau: (t) => t },
  { id: 15, a: 1843, b: 1945, light: "golden", crowd: "none", tau: (t) => t },
];
export const XFADE: Record<number, number> = { 3: 8, 5: 8, 7: 8, 9: 8, 10: 8, 11: 8, 14: 8, 15: 8 };
export const FLASH_AT = 95;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const S1a=(f:number)=>dolly([8.85, 6.90, 22.96],[0.6, 3.20, 0.0],pushK(f,0,0.0017),{fov:45,roll:0});
const S1b=(f:number)=>dolly([-7.32, 6.70, 21.64],[0.6, 3.10, 0.0],pushK(f,47,0.0017),{fov:43,roll:0.035});
const S2a=(f:number)=>dolly([-10.03, 8.10, 24.28],[0.0, 2.40, 0.0],pushK(f,95,0.0017),{fov:45,roll:0});
const S2b=(f:number)=>dolly([8.26, 7.70, 22.30],[0.0, 2.30, 0.0],pushK(f,198,0.0017),{fov:43,roll:-0.035});
const S3a=(f:number)=>dolly([10.03, 8.10, 24.28],[0.0, 2.40, 0.0],pushK(f,301,0.0017),{fov:45,roll:0});
const S3b=(f:number)=>dolly([-8.26, 7.70, 22.30],[0.0, 2.30, 0.0],pushK(f,373,0.0017),{fov:43,roll:0.035});
const S4a=(f:number)=>dolly([-4.25, 6.50, 19.00],[0.0, 2.40, 0.0],pushK(f,445,0.0017),{fov:45,roll:0});
const S4b=(f:number)=>dolly([4.01, 6.20, 17.68],[0.0, 2.30, 0.0],pushK(f,537,0.0017),{fov:43,roll:-0.035});
const S5a=(f:number)=>dolly([4.25, 6.50, 19.00],[0.0, 2.40, 0.0],pushK(f,629,0.0017),{fov:45,roll:0});
const S5b=(f:number)=>dolly([-4.01, 6.20, 17.68],[0.0, 2.30, 0.0],pushK(f,710,0.0017),{fov:43,roll:0.035});
const S6a=(f:number)=>dolly([-10.03, 8.10, 24.28],[0.0, 2.40, 0.0],pushK(f,791,0.0017),{fov:45,roll:0});
const S6b=(f:number)=>dolly([8.26, 7.70, 22.30],[0.0, 2.30, 0.0],pushK(f,849,0.0017),{fov:43,roll:-0.035});
const S7a=(f:number)=>dolly([8.02, 7.30, 20.98],[0.0, 2.60, 0.0],pushK(f,908,0.0017),{fov:45,roll:0});
const S7b=(f:number)=>dolly([-6.84, 7.00, 19.66],[0.0, 2.50, 0.0],pushK(f,996,0.0017),{fov:43,roll:0.035});
const S8a=(f:number)=>dolly([-8.02, 7.70, 21.64],[0.0, 3.00, 0.0],pushK(f,1084,0.0017),{fov:45,roll:0});
const S8b=(f:number)=>dolly([6.84, 7.30, 20.32],[0.0, 2.90, 0.0],pushK(f,1131,0.0017),{fov:43,roll:-0.035});
const S9a=(f:number)=>dolly([8.85, 6.90, 22.96],[0.6, 3.20, 0.0],pushK(f,1178,0.0017),{fov:45,roll:0});
const S9b=(f:number)=>dolly([-7.32, 6.70, 21.64],[0.6, 3.10, 0.0],pushK(f,1258,0.0017),{fov:43,roll:0.035});
const S10a=(f:number)=>dolly([-5.2, 5.9, 13.5],[0, 3.2, 0],pushK(f,1338,0.0017),{fov:45,roll:0});
const S10b=(f:number)=>dolly([4.6, 5.6, 12.5],[0, 3.1, 0],pushK(f,1395,0.0017),{fov:43,roll:-0.035});
const S11a=(f:number)=>dolly([8.5, 6.0, 17.5],[0, 1.9, 0],pushK(f,1453,0.0017),{fov:45,roll:0});
const S11b=(f:number)=>dolly([-7.25, 5.7, 16.25],[0, 1.7999999999999998, 0],pushK(f,1501,0.0017),{fov:43,roll:0.035});
const S12a=(f:number)=>dolly([-8.02, 7.70, 21.64],[0.0, 3.00, 0.0],pushK(f,1549,0.0017),{fov:45,roll:0});
const S12b=(f:number)=>dolly([6.84, 7.30, 20.32],[0.0, 2.90, 0.0],pushK(f,1602,0.0017),{fov:43,roll:-0.035});
const S13a=(f:number)=>dolly([8.02, 7.30, 20.98],[0.0, 2.60, 0.0],pushK(f,1655,0.0017),{fov:45,roll:0});
const S13b=(f:number)=>dolly([-6.84, 7.00, 19.66],[0.0, 2.50, 0.0],pushK(f,1705,0.0017),{fov:43,roll:0.035});
const S14a=(f:number)=>dolly([-6.8, 4.7, 14],[0, 2.3, 0],pushK(f,1755,0.0017),{fov:45,roll:0});
const S14b=(f:number)=>dolly([5.8, 4.5, 13],[0, 2.2, 0],pushK(f,1799,0.0017),{fov:43,roll:-0.035});
const S15a=(f:number)=>dolly([10.03, 8.10, 24.28],[0.0, 2.50, 0.0],pushK(f,1843,0.0017),{fov:45,roll:0});
const S15b=(f:number)=>dolly([-8.26, 7.70, 22.30],[0.0, 2.40, 0.0],pushK(f,1894,0.0017),{fov:43,roll:0.035});
const CAMS: Record<number, Key[]> = {
 1:[{f:0,s:S1a},{f:47,dur:26,s:S1b}],
 2:[{f:95,s:S2a},{f:198,dur:26,s:S2b}],
 3:[{f:301,s:S3a},{f:373,dur:26,s:S3b}],
 4:[{f:445,s:S4a},{f:537,dur:26,s:S4b}],
 5:[{f:629,s:S5a},{f:710,dur:26,s:S5b}],
 6:[{f:791,s:S6a},{f:849,dur:26,s:S6b}],
 7:[{f:908,s:S7a},{f:996,dur:26,s:S7b}],
 8:[{f:1084,s:S8a},{f:1131,dur:26,s:S8b}],
 9:[{f:1178,s:S9a},{f:1258,dur:26,s:S9b}],
 10:[{f:1338,s:S10a},{f:1395,dur:26,s:S10b}],
 11:[{f:1453,s:S11a},{f:1501,dur:26,s:S11b}],
 12:[{f:1549,s:S12a},{f:1602,dur:26,s:S12b}],
 13:[{f:1655,s:S13a},{f:1705,dur:26,s:S13b}],
 14:[{f:1755,s:S14a},{f:1799,dur:26,s:S14b}],
 15:[{f:1843,s:S15a},{f:1894,dur:26,s:S15b}],
};
const KICKS: [number, number][] = [[HIT, 0.45], [EXPLODE, 0.7]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(SHOTS[id - 1].tau(T(f)));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
{f:0,cInf:7,focus:()=>[0,2.0,0]}, {f:95,cInf:5,focus:()=>[0,2.0,0]}, {f:301,cInf:0,focus:()=>[0,2.0,0]}, {f:445,cInf:6,focus:()=>[0,2.0,0]}, {f:629,cInf:8,focus:()=>[0,2.0,0]}, {f:791,cInf:5,focus:()=>[0,2.0,0]}, {f:908,cInf:7,focus:()=>[0,2.0,0]}, {f:1084,cInf:5,focus:()=>[0,2.0,0]}, {f:1178,cInf:8,focus:()=>[0,2.0,0]}, {f:1338,cInf:7,focus:()=>[0,2.0,0]}, {f:1453,cInf:6,focus:()=>[0,2.0,0]}, {f:1549,cInf:7,focus:()=>[0,2.0,0]}, {f:1655,cInf:6,focus:()=>[0,2.0,0]}, {f:1755,cInf:6,focus:()=>[0,2.0,0]}, {f:1843,cInf:6,focus:()=>[0,2.0,0]},
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
