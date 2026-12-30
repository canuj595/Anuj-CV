import * as THREE from 'three';
import { sculpt, BONES, BI, PARENT } from './sculpt.js';
import { MOVES } from './roster.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180;

/* ---------- poses: hands and feet are placed in space, IK does the joints ----------
   forward = +z, left = +x. Written for a fighter facing right; mirrored when facing left. */
const IDLE = { p: [0, -.075, 0], pr: [5, -34, 0], c: [7, -8, 0], h: [-6, 24, 0], lh: [.09, 1.34, .42], rh: [-.13, 1.29, .19], lf: [.11, 0, .27], rf: [-.15, 0, -.27], fy: [4, -52], fp: [0, 8] };
const P = o => ({ ...IDLE, ...o });
export const POSES = {
  idle: IDLE,
  p1w: P({ c: [6, -26, 0], lh: [.14, 1.31, .24] }),
  p1: P({ p: [.0, -.1, .1], c: [9, 16, 0], h: [-4, 6, 0], lh: [.0, 1.44, .84], rh: [-.12, 1.38, .2] }),
  p2w: P({ p: [0, -.1, .02], c: [6, -34, 0], h: [-4, 40, 0], rh: [-.27, 1.26, -.02] }),
  p2: P({ p: [0, -.12, .17], pr: [8, 2, 0], c: [9, 38, 0], h: [-6, -34, 0], rh: [.0, 1.43, .92], lh: [.16, 1.33, .2], fy: [4, -18], fp: [0, 32] }),
  p3w: P({ p: [0, -.26, .06], pr: [16, -36, 0], c: [18, -24, 0], h: [-20, 38, 0], rh: [-.2, .88, .06], lh: [.12, 1.2, .34] }),
  p3: P({ p: [0, .05, .2], pr: [-6, 8, 0], c: [-14, 34, 0], h: [-6, -20, 0], rh: [.0, 1.95, .46], lh: [.19, 1.2, .14], fy: [4, -10], fp: [6, 44] }),
  kickw: P({ p: [0, -.05, .06], pr: [-2, -10, 0], c: [2, -6, 0], rf: [-.2, .5, .1], lh: [.16, 1.36, .32], rh: [-.2, 1.28, .22], fy: [40, 0], fp: [0, 0] }),
  kick: P({ p: [.05, -.01, .12], pr: [-24, 34, -10], c: [-10, -14, -8], h: [24, 0, 10], rf: [.0, 1.2, .93], lh: [.25, 1.3, .22], rh: [-.36, 1.02, .02], fy: [70, 0], fp: [18, 0] }),
  air: P({ p: [0, .02, .05], pr: [-18, 10, 0], c: [8, -10, 0], h: [6, 10, 0], rf: [-.02, .62, .86], lf: [.12, .42, -.08], lh: [.22, 1.3, .24], rh: [-.36, 1.12, -.05], fp: [30, 0] }),
  spw: P({ p: [0, -.2, -.1], pr: [2, -48, 0], c: [2, -24, 0], h: [-6, 58, 0], rh: [-.28, 1.62, -.3], lh: [.08, 1.36, .4], lf: [.12, 0, .36], rf: [-.17, 0, -.36] }),
  sp: P({ p: [0, -.2, .22], pr: [10, 6, 0], c: [10, 36, 0], h: [-10, -36, 0], rh: [.0, 1.3, 1.0], lh: [.3, 1.12, -.1], lf: [.12, 0, .44], rf: [-.17, 0, -.42], fy: [4, -20], fp: [0, 30] }),
  block: P({ p: [0, -.14, -.06], pr: [10, -26, 0], c: [14, 0, 0], h: [2, 20, 0], lh: [.05, 1.52, .3], rh: [-.1, 1.46, .27] }),
  hit: P({ p: [0, -.08, -.13], pr: [-13, -30, 4], c: [-20, -18, 6], h: [-26, 6, 12], lh: [.32, 1.2, .22], rh: [-.36, 1.12, .04], rf: [-.16, 0, -.4] }),
  hit2: P({ p: [0, -.13, -.1], pr: [16, -46, 0], c: [26, -30, -6], h: [22, 20, -14], lh: [.18, 1.02, .3], rh: [-.2, .98, .14], rf: [-.16, 0, -.38] }),
  jump: P({ p: [0, .0, 0], pr: [8, -28, 0], lf: [.11, .36, .16], rf: [-.13, .26, -.1], lh: [.24, 1.42, .3], rh: [-.32, 1.26, .08], fp: [26, 30] }),
  fly: P({ p: [0, -.1, 0], pr: [-62, -16, 0], c: [-16, 0, 0], h: [16, 0, 0], lh: [.48, 1.2, -.1], rh: [-.5, 1.24, -.18], lf: [.16, .62, .74], rf: [-.14, .42, .74], fp: [20, 20] }),
  down: P({ p: [0, -.82, 0], pr: [-86, -8, 0], c: [-3, 0, 0], h: [4, -14, 0], lh: [.46, .02, -.3], rh: [-.5, .02, -.52], lf: [.16, .02, .78], rf: [-.14, .26, .5], fy: [20, -10], fp: [-60, 0] }),
  up: P({ p: [0, -.42, 0], pr: [30, -40, 0], c: [16, 0, 0], h: [-24, 30, 0], lh: [.14, .72, .4], rh: [-.2, .3, .3], lf: [.12, 0, .26], rf: [-.14, .05, -.3], fp: [0, 48] }),
  win: P({ p: [0, -.01, 0], pr: [-3, -62, 0], c: [-6, -8, 0], h: [4, 0, 0], rh: [-.28, 1.98, .02], lh: [.29, 1.0, .1], lf: [.17, 0, .1], rf: [-.17, 0, -.1], fy: [-40, -90], fp: [0, 0] }),
  lose: P({ p: [0, -.45, 0], pr: [22, -40, 0], c: [24, 0, 0], h: [26, 10, 0], lh: [.16, .6, .36], rh: [-.24, .55, .14], lf: [.13, 0, .24], rf: [-.14, .05, -.36], fp: [0, 60] }),
  proud: P({ p: [0, -.02, 0], pr: [0, -52, 0], c: [-3, -8, 0], h: [0, 12, 0], lh: [.27, 1.02, .12], rh: [-.36, .84, .0], lf: [.15, 0, .12], rf: [-.16, 0, -.12], fy: [-24, -84], fp: [0, 0] }),
  run: P({ p: [0, -.13, .12], pr: [20, -20, 0], c: [12, 0, 0], h: [-24, 14, 0], lh: [.2, 1.22, .3], rh: [-.28, 1.1, -.16] })
};
const KEYS = Object.keys(IDLE), flat = p => KEYS.flatMap(k => p[k]);
const FP = Object.fromEntries(Object.entries(POSES).map(([k, p]) => [k, flat(p)]));
const OFF = {}; { let o = 0; for (const k of KEYS) { OFF[k] = o; o += IDLE[k].length; } }
const N = FP.idle.length, ez = t => t * t * (3 - 2 * t), mixp = (o, a, b, t) => { for (let i = 0; i < N; i++) o[i] = a[i] + (b[i] - a[i]) * t; };

/* ---------- materials ---------- */
const RIM = `
  vec3 rN = normalize(normal), rV = normalize(vViewPosition);
  float rF = pow(1. - clamp(dot(rN, rV), 0., 1.), uRimP);
  float rD = smoothstep(-.15, .75, abs(rN.x) * .75 + rN.y * .65);
  outgoingLight += uRim * rF * rD * uRimK + uFlashC * uFlashK * (.35 + rF);`;
const shared = () => ({ uRim: { value: new THREE.Color('#fff') }, uRimP: { value: 2.6 }, uRimK: { value: 1.15 }, uFlashC: { value: new THREE.Color('#fff') }, uFlashK: { value: 0 }, uSkin: { value: new THREE.Color() }, uTrim: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uPulse: { value: 1 }, uFace: { value: null } });
function patch(m, U, vert, col, mid, key) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAO, aE, aM; varying float vAO, vE, vM; varying vec3 vB, vBN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAO = aAO; vE = aE; vM = aM; vB = position; vBN = normal;' + (vert || ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vAO, vE, vM; varying vec3 vB, vBN; uniform vec3 uRim, uFlashC, uSkin, uTrim, uGlow; uniform float uRimP, uRimK, uFlashK, uPulse; uniform sampler2D uFace;
      float h3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + col)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (mid || ''))
      .replace('#include <opaque_fragment>', RIM + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => key; return m;
}
const ramp = (() => { const d = new Uint8Array([70, 70, 128, 205, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 8, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const toon = () => new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true });

function outline(w, col = '#07060c') {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uW: { value: w }, uC: { value: new THREE.Color(col) } },
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      uniform float uW; void main(){
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 mv = modelViewMatrix * vec4(transformed, 1.); vec3 n = normalize(normalMatrix * objectNormal);
      mv.xyz += n * uW * clamp(-mv.z, .8, 7.); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, 1.); }'
  });
}

/* ---------- hanging cloth and ponytail: small rope simulation ---------- */
class Ribbon {
  constructor(o) {
    this.o = o; const n = this.n = o.n; this.p = []; this.q = []; for (let i = 0; i < n; i++) { this.p.push(V(0, 1.4 - i * o.len / (n - 1), 0)); this.q.push(this.p[i].clone()); }
    this.R = o.tube ? 7 : 2; const g = this.g = new THREE.BufferGeometry(), I = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * this.R * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * this.R * 3), 3));
    for (let i = 0; i < n - 1; i++) { if (o.tube) for (let a = 0; a < 7; a++) { const b = (a + 1) % 7, x = i * 7; I.push(x + a, x + 7 + a, x + b, x + b, x + 7 + a, x + 7 + b); } else { const x = i * 2; I.push(x, x + 1, x + 2, x + 1, x + 3, x + 2); } }
    g.setIndex(I);
    const m = new THREE.MeshToonMaterial({ gradientMap: ramp, color: o.color, side: THREE.DoubleSide }); this.mesh = new THREE.Mesh(g, m); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.first = true;
  }
  step(dt, root, back, side, t, floor) {
    const { p, q, n, o } = this, seg = o.len / (n - 1);
    if (this.first || p[0].distanceTo(root) > 1.2) { for (let i = 0; i < n; i++) { p[i].copy(root).addScaledVector(back, i * seg * .5); p[i].y -= i * seg * .8; q[i].copy(p[i]); } this.first = false; }
    const k = Math.min(dt, .033), v = V();
    for (let i = 1; i < n; i++) {
      v.copy(p[i]).sub(q[i]).multiplyScalar(.93); q[i].copy(p[i]); p[i].add(v);
      const w = Math.sin(t * 3.1 - i * .55 + o.ph) * .6 + Math.sin(t * 5.3 - i * .8) * .3;
      p[i].y -= (o.g ?? 6) * k * k; p[i].addScaledVector(back, (o.wind + w * 5) * k * k); p[i].y += w * 7 * k * k * (o.front ? .1 : 1); p[i].z += w * 4 * k * k;
    }
    p[0].copy(root); p[1].copy(root).addScaledVector(back, seg * .8); p[1].y -= seg * (o.lift ?? .4);
    for (let i = 2; i < n - 1; i++) p[i].multiplyScalar(.9).addScaledVector(p[i - 1], .05).addScaledVector(p[i + 1], .05);
    for (let r = 0; r < 4; r++) for (let i = 1; i < n; i++) { v.copy(p[i]).sub(p[i - 1]); const l = v.length() || 1e-4; p[i].addScaledVector(v, (seg - l) / l * (i === 1 ? 1 : .9)); if (p[i].y < floor + .03) p[i].y = floor + .03; }
    const P = this.g.attributes.position.array, NN = this.g.attributes.normal.array, d = V(), s = V(), nn = V();
    for (let i = 0; i < n; i++) {
      d.copy(p[Math.min(n - 1, i + 1)]).sub(p[Math.max(0, i - 1)]).normalize(); const u = i / (n - 1);
      s.copy(side).addScaledVector(d, -side.dot(d)).normalize(); nn.copy(d).cross(s).normalize();
      if (o.tube) { const r = o.w * Math.sin(Math.PI * Math.min(1, .16 + u * .84)) ** .7 * (1 - u * .35) + .002; for (let a = 0; a < 7; a++) { const c = Math.cos(a / 7 * 6.2832), z = Math.sin(a / 7 * 6.2832), j = (i * 7 + a) * 3; const x = s.x * c + nn.x * z, y = s.y * c + nn.y * z, w = s.z * c + nn.z * z; P[j] = p[i].x + x * r; P[j + 1] = p[i].y + y * r; P[j + 2] = p[i].z + w * r; NN[j] = x; NN[j + 1] = y; NN[j + 2] = w; } }
      else { const w = o.w * (o.flare ? .55 + u * .6 : 1 - u * .25) * (i === n - 1 ? .82 : 1); for (let a = 0; a < 2; a++) { const e = a ? 1 : -1, j = (i * 2 + a) * 3; P[j] = p[i].x + s.x * w * e; P[j + 1] = p[i].y + s.y * w * e; P[j + 2] = p[i].z + s.z * w * e; NN[j] = nn.x; NN[j + 1] = nn.y; NN[j + 2] = nn.z; } }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}

/* ---------- the fighter ---------- */
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), t1 = V(), t2 = V(), t3 = V();
const basis = (m, d, pole) => { t1.copy(d).normalize(); t2.copy(pole).cross(t1); if (t2.lengthSq() < 1e-7) t2.set(1, 0, 0); t2.normalize(); t3.copy(t1).cross(t2); return m.makeBasis(t2, t3, t1); };
const euler = (o, a, i, m) => { eu.set(a[i] * D2R, a[i + 1] * D2R * m, a[i + 2] * D2R * m, 'YXZ'); return o.setFromEuler(eu); };

export class Fighter3D {
  constructor(spec, lod = 1) {
    this.spec = spec; const S = sculpt(spec); this.J = S.J; this.root = new THREE.Group(); this.extra = new THREE.Group(); this.scale = spec.fem ? .955 : spec.bulk > 1.1 ? 1.07 : 1; this.root.scale.setScalar(this.scale);
    const j = i => V(...(this.J[BONES[i]])); this.rest = BONES.map((_, i) => j(i));
    this.bones = BONES.map((n, i) => { const b = new THREE.Bone(); b.name = n; b.position.copy(this.rest[i]); if (i) b.position.sub(this.rest[PARENT[i]]); return b; });
    this.bones.forEach((b, i) => { if (i) this.bones[PARENT[i]].add(b); }); this.root.add(this.bones[0]);
    this.root.updateMatrixWorld(true); const skel = new THREE.Skeleton(this.bones); this.skel = skel;
    const U = this.U = shared(); U.uRim.value.set(spec.rim); U.uSkin.value.set(spec.skin); U.uTrim.value.set(spec.trim); U.uGlow.value.set(spec.glow); U.uFace.value = S.face;
    const UA = { ...U, uRimK: { value: 2.1 }, uRimP: { value: 3.2 } };
    const skinM = patch(toon(), U, '', `diffuseColor.rgb = mix(diffuseColor.rgb * (.86 + .28 * step(.5, fract(vB.y * 55.)) * step(0., vB.z) * 0.), uSkin * .8, smoothstep(-.003, .003, vE)); diffuseColor.rgb *= mix(vec3(.42,.30,.42), vec3(1.), vAO);`, '', 'skin');
    const headM = patch(toon(), U, '', `vec2 fuv = vec2((vB.x + .1) / .2, (vB.y - 1.55) / .2); vec4 fc = texture2D(uFace, fuv) * step(.02, vE) * step(-.2, vBN.z);
      diffuseColor.rgb *= .82; diffuseColor.rgb *= mix(vec3(.62,.36,.36), vec3(1.), vAO); diffuseColor.rgb = mix(diffuseColor.rgb, fc.rgb, fc.a);`, 'totalEmissiveRadiance += fc.rgb * fc.a * .28 + diffuseColor.rgb * .07;', 'head');
    const hairM = patch(toon(), U, '', `diffuseColor.rgb *= mix(vec3(.45,.4,.55), vec3(1.), smoothstep(1.4, 1.75, vB.y) * .5 + .5); { vec3 hn = normalize(vBN); diffuseColor.rgb *= .8; float bnd = smoothstep(.34,.4, hn.y + .12*sin(vB.x*90.) ) * (1. - smoothstep(.5,.58, hn.y + .12*sin(vB.x*90.))); diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(1.), .55), bnd * .8); }`, '', 'hair');
    const armM = patch(new THREE.MeshStandardMaterial({ metalness: 1, roughness: .3, vertexColors: true, envMapIntensity: 1.15 }), UA, '',
      `float tr = smoothstep(-.0145, -.0125, vE) * step(-.9, vE) * (1. - step(.5, vM)); float gr = smoothstep(.0022, .0, abs(vE + .0155)) * step(-.9, vE);
       float scr = n3(vB * vec3(420., 34., 420.)), wear = n3(vB * 46.);
       diffuseColor.rgb = mix(diffuseColor.rgb, uTrim, tr); diffuseColor.rgb *= (.8 + .32 * wear) * (1. - gr * .75) * mix(.3, 1., vAO);`,
      `roughnessFactor = mix(.2 + .26 * wear + .16 * scr, .2 + .1 * scr, tr); metalnessFactor = 1. - step(.5, vM); normal = normalize(normal + (vec3(scr, n3(vB * vec3(400., 30., 390.) + 9.), wear) - .5) * .07 * (1. - step(.5, vM)));
       float eg = smoothstep(.0035, .0, abs(vE + .034)) * step(-.9, vE) * (1. - step(.5, vM)) * smoothstep(1.13, 1.2, vB.y); totalEmissiveRadiance += uGlow * (step(.5, vM) * (1.1 + 2.2 * max(0., normal.y)) + eg * 1.2) * uPulse;`, 'arm');
    this.parts = [];
    const mk = (g, m, w) => { const s = new THREE.SkinnedMesh(g, m); s.bind(skel, new THREE.Matrix4()); s.castShadow = true; s.receiveShadow = true; s.frustumCulled = false; this.root.add(s); this.parts.push(s); if (w) { const o = new THREE.SkinnedMesh(g, outline(w)); o.bind(skel, new THREE.Matrix4()); o.frustumCulled = false; o.userData.line = 1; this.root.add(o); } return s; };
    mk(S.skin, skinM, .0014); mk(S.head, headM, .0011); mk(S.hair, hairM, .0012); mk(S.armour, armM, .0011);
    this.rib = [];
    const rb = (o, bone, at) => { const r = new Ribbon({ ph: this.rib.length * 1.7, ...o }); r.bone = BI[bone]; r.at = V(...at); this.rib.push(r); this.extra.add(r.mesh); };
    if (spec.scarf) { rb({ n: 13, len: 1.15, w: .055, color: spec.cape, wind: 13, g: 5 }, 'chest', [.05, .24, -.12]); rb({ n: 11, len: .9, w: .048, color: spec.cape, wind: 10, g: 6 }, 'chest', [-.05, .24, -.12]); }
    else { rb({ n: 11, len: spec.fem ? .8 : .95, w: .1, color: spec.cape, wind: 7, g: 8, flare: 1 }, 'hips', [.06, .03, -.14]); if (!spec.fem) rb({ n: 11, len: .8, w: .09, color: spec.sash, wind: 6, g: 8, flare: 1 }, 'hips', [-.07, .03, -.14]); }
    rb({ n: 8, len: .5, w: .075, color: spec.sash, wind: -.6, g: 11, flare: 1, lift: 1, front: 1 }, 'hips', [0, .0, .145]);
    if (spec.tail) { rb({ n: 13, len: .82, w: .062, color: spec.hairC, wind: 7, g: 7, tube: 1, lift: -.45 }, 'head', [0, .2, -.1]); }
    this.cur = Float32Array.from(FP.idle); this.tgt = new Float32Array(N); this.t = Math.random() * 9; this.x = 0; this.y = 0; this.face = 1; this.yaw = Math.PI / 2; this.G = BONES.map(() => new THREE.Quaternion()); this.W = BONES.map(() => V()); this.walk = 0; this.flash = 0; this.first = true;
  }
  addTo(s) { s.add(this.root, this.extra); return this; }
  remove() { this.root.removeFromParent(); this.extra.removeFromParent(); this.extra.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); this.skel.dispose(); this.parts.forEach(p => p.material.dispose()); }
  hand(side, out) { return out.setFromMatrixPosition(this.bones[side > 0 ? BI.haL : BI.haR].matrixWorld); }
  key(st) { // choose the target pose from the fight state
    const a = st.act, t = st.t, T = this.tgt, c = (p, q, k) => mixp(T, FP[p], FP[q], ez(Math.max(0, Math.min(1, k)))); let rate = 15;
    const m = MOVES[a];
    if (a === 'air') { c('jump', 'air', t / .06); rate = 40; }
    else if (m) {
      const w = a + 'w', s0 = m.st * .55; rate = 48;
      if (a === 'sp') { if (t < .34) { c('idle', w, t / .16); rate = 22; } else if (t < .66) c(w, a, (t - .34) / .07); else { c(a, 'idle', (t - .66) / .24); rate = 26; } }
      else if (t < s0) c('idle', w, t / s0); else if (t < m.ac) c(w, a, (t - s0) / (m.st - s0)); else { c(a, 'idle', (t - m.ac) / (m.dur - m.ac)); rate = 30; }
    } else if (a === 'hit') { const k = st.seq & 1 ? 'hit' : 'hit2'; c(k, 'idle', (t - .16) / .22); rate = t < .1 ? 55 : 18; }
    else if (a === 'dash') { T.set(FP.run); rate = 24; }
    else if (a === 'fly') { T.set(FP.fly); rate = 20; } else if (a === 'up') { c('up', 'idle', (t - .15) / .3); rate = 14; }
    else if (FP[a]) { T.set(FP[a]); rate = a === 'block' ? 34 : a === 'down' ? 16 : 10; } else T.set(FP.idle);
    return rate;
  }
  update(dt, st) {
    this.t += dt; const T = this.tgt, C = this.cur, O = OFF; let rate = this.key(st);
    const fwd = (st.vx || 0) * st.face; // walking cycle
    if (st.act === 'idle' || st.act === 'dash') {
      const br = Math.sin(this.t * 3.3); T[O.p + 1] += br * .012 + (Math.abs(fwd) > .3 ? 0 : Math.abs(Math.sin(this.t * 3.3 * .5)) * .008); T[O.lh + 1] += br * .014; T[O.rh + 1] -= br * .01; T[O.c] += br * 1.4;
      if (Math.abs(fwd) > .3) {
        this.walk += dt * fwd * (st.act === 'dash' ? 2.6 : 4.4); const w = this.walk, a = st.act === 'dash' ? .36 : .17, l = st.act === 'dash' ? .22 : .085; rate = 26;
        T[O.lf + 2] += Math.sin(w) * a; T[O.lf + 1] += Math.max(0, Math.cos(w)) * l; T[O.rf + 2] += Math.sin(w + 3.1416) * a; T[O.rf + 1] += Math.max(0, Math.cos(w + 3.1416)) * l; T[O.p + 1] += Math.abs(Math.cos(w)) * .02; T[O.pr] += fwd * 2.2;
      }
    } else if (['proud', 'win', 'down', 'lose'].includes(st.act)) { const br = Math.sin(this.t * 2.4); T[O.p + 1] += br * .005; T[O.c] += br * 1.2; T[O.h] -= br; }
    if (this.first) { C.set(T); this.first = false; } const k = 1 - Math.exp(-dt * rate); for (let i = 0; i < N; i++) C[i] += (T[i] - C[i]) * k;
    this.face = st.face; const m = st.face >= 0 ? 1 : -1, wantYaw = st.yaw ?? m * Math.PI / 2; let dy = wantYaw - this.yaw; this.yaw += dy * (1 - Math.exp(-dt * 16));
    this.root.position.set(st.x, st.y || 0, st.z || 0); this.root.rotation.y = this.yaw; this.solve(C, m);
    this.flash = Math.max(0, this.flash - dt * 7); this.U.uFlashK.value = this.flash; this.U.uPulse.value = .75 + .2 * Math.sin(this.t * 4) + (st.power || 0) * 2.2;
    this.root.updateMatrixWorld(true);
    if (dt > 0) { const back = t1.set(0, 0, -1).applyQuaternion(this.root.quaternion).clone(), side = V(1, 0, 0).applyQuaternion(this.root.quaternion).multiplyScalar(.6), up = V(0, 1, 0); const hang = side.clone().addScaledVector(back, .8).normalize(); side.addScaledVector(up, .8).normalize();
      for (const r of this.rib) { const w = r.at.clone().applyMatrix4(this.bones[r.bone].matrixWorld); if (r.o.front) { const f = V(0, 0, 1).applyQuaternion(this.bones[0].getWorldQuaternion(qa)); r.step(dt, w, f.multiplyScalar(.6), V(1, 0, 0).applyQuaternion(qa), this.t, 0); } else r.step(dt, w, back, r.o.flare ? hang : side, this.t, 0); } }
  }
  solve(C, m) {
    const O = OFF, G = this.G, W = this.W, R = this.rest, b = BI;
    W[0].set(C[O.p] * m, R[0].y + C[O.p + 1], C[O.p + 2]); euler(G[0], C, O.pr, m);
    euler(qa, C, O.c, m); qb.identity().slerp(qa, .5); G[1].copy(G[0]).multiply(qb); G[2].copy(G[0]).multiply(qa); euler(qa, C, O.h, m); qb.identity().slerp(qa, .4); G[3].copy(G[2]).multiply(qb); G[4].copy(G[2]).multiply(qa);
    const at = i => W[i].copy(R[i]).sub(R[PARENT[i]]).applyQuaternion(G[PARENT[i]]).add(W[PARENT[i]]);
    at(1); at(2); at(3); at(4);
    for (const s of [1, -1]) {
      const L = s * m > 0, h = L ? O.lh : O.rh, f = L ? O.lf : O.rf, fi = L ? 0 : 1, ua = s > 0 ? b.uaL : b.uaR, th = s > 0 ? b.thL : b.thR;
      at(ua); this.limb(ua, V(C[h] * m, C[h + 1], C[h + 2]), V(s * .75, -.7, -.45), V(0, 0, -1)); G[ua + 2].copy(G[ua + 1]); at(ua + 2);
      const pa = s > 0 ? b.paL : b.paR; G[pa].copy(G[2]).slerp(G[ua], .45); at(pa);
      at(th); const fy = C[O.fy + fi] * m * D2R, pole = V(Math.sin(fy) * .8 + s * .12, .1, Math.cos(fy)); const kick = C[f + 1] > .7; if (kick) pole.set(s * .4, .8, .2);
      this.limb(th, V(C[f] * m, C[f + 1] + .085 + Math.sin(Math.max(0, C[O.fp + fi]) * D2R) * .13, C[f + 2]), pole, V(0, 0, 1));
      if (C[f + 1] > .45) { G[th + 2].copy(G[th + 1]).multiply(qa.setFromEuler(eu.set(.5, 0, 0))); } else G[th + 2].setFromEuler(eu.set(C[O.fp + fi] * D2R, fy, 0, 'YXZ'));
      at(th + 2);
    }
    for (let i = 0; i < BONES.length; i++) { const B = this.bones[i]; if (i === 0) { B.position.copy(W[0]); B.quaternion.copy(G[0]); } else B.quaternion.copy(G[PARENT[i]]).invert().multiply(G[i]); }
  }
  limb(i, target, pole, pole0) { // two-bone IK
    const { G, W, rest: R } = this, a = R[i + 1].distanceTo(R[i]), b = R[i + 2].distanceTo(R[i + 1]), S = W[i], d = target.clone().sub(S); let l = d.length(); l = Math.max(.12, Math.min(a + b - .004, l)); d.normalize();
    const ca = (a * a + l * l - b * b) / (2 * a * l), up = pole.clone().addScaledVector(d, -pole.dot(d)); if (up.lengthSq() < 1e-6) up.set(0, 0, 1); up.normalize();
    const e = S.clone().addScaledVector(d, a * ca).addScaledVector(up, a * Math.sqrt(Math.max(0, 1 - ca * ca))), end = S.clone().addScaledVector(d, l);
    const set = (k, dir) => { const r = R[k + 1].clone().sub(R[k]); basis(M1, r, pole0); basis(M2, dir, up); M2.multiply(M1.transpose()); G[k].setFromRotationMatrix(M2); };
    set(i, e.clone().sub(S)); W[i + 1].copy(e); set(i + 1, end.sub(e));
  }
}
