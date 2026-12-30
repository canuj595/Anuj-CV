// Fighters are sculpted here: distance fields are blended like clay, turned into a mesh, then skinned to a skeleton.
import * as THREE from 'three';

export const BONES = ['hips','spine','chest','neck','head','uaL','faL','haL','uaR','faR','haR','thL','shL','ftL','thR','shR','ftR','paL','paR'];
export const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
export const PARENT = [-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15,2,2];
const NEAR = [[1,11,14],[0,2],[1,3,5,8],[2,4],[3],[2,6],[5,7],[6],[2,9],[8,10],[9],[0,12],[11,13],[12],[0,15],[14,16],[15],[],[]];

const hyp = Math.hypot, mx = Math.max, mn = Math.min, abs = Math.abs;
const smin = (a, b, k) => { const h = mx(k - abs(a - b), 0) / k; return mn(a, b) - h * h * k * .25; };
const ell = (c, r) => (x, y, z) => {
  const px = x - c[0], py = y - c[1], pz = z - c[2];
  const k0 = hyp(px / r[0], py / r[1], pz / r[2]), k1 = hyp(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
  return k1 < 1e-6 ? -mn(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
};
const cap = (a, b, ra, rb) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], bb = bx * bx + by * by + bz * bz;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const h = mx(0, mn(1, (px * bx + py * by + pz * bz) / bb));
    return hyp(px - bx * h, py - by * h, pz - bz * h) - ra - (rb - ra) * h;
  };
};
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* Surface nets with coarse block skipping. */
export const detail = { k: 1 };
function mesh(sdf, lo, hi, cell) {
  cell *= detail.k;
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 2), [nx, ny, nz] = n;
  const V = new Float32Array(nx * ny * nz), S = 4, sy = nx, sz = nx * ny;
  for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
    const d = sdf(lo[0] + (i + 1.5) * cell, lo[1] + (j + 1.5) * cell, lo[2] + (k + 1.5) * cell), far = abs(d) > cell * 5.2;
    for (let c = k; c < mn(k + S, nz); c++) for (let b = j; b < mn(j + S, ny); b++) for (let a = i; a < mn(i + S, nx); a++)
      V[a + b * sy + c * sz] = far ? d : sdf(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  const co = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1];
  const ed = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * sy + k * sz; let m = 0;
    for (let c = 0; c < 8; c++) if (V[o + co[c]] < 0) m |= 1 << c;
    if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, q = 0;
    for (const [a, b] of ed) {
      if (((m >> a) & 1) === ((m >> b) & 1)) continue;
      const va = V[o + co[a]], t = va / (va - V[o + co[b]]);
      x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; q++;
    }
    id[o] = P.length / 3; P.push(lo[0] + (i + x / q) * cell, lo[1] + (j + y / q) * cell, lo[2] + (k + z / q) * cell);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + j * sy + k * sz, s = V[o] < 0;
    if (s !== V[o + 1] < 0) quad(id[o - sy - sz], id[o - sz], id[o], id[o - sy], s);
    if (s !== V[o + sy] < 0) quad(id[o - 1 - sz], id[o - 1], id[o], id[o - sz], s);
    if (s !== V[o + sz] < 0) quad(id[o - 1 - sy], id[o - sy], id[o], id[o - 1], s);
  }
  const N = new Float32Array(P.length), A = new Float32Array(P.length / 3), e = cell * .6;
  for (let v = 0; v < P.length; v += 3) {
    const x = P[v], y = P[v + 1], z = P[v + 2];
    let a = sdf(x + e, y, z) - sdf(x - e, y, z), b = sdf(x, y + e, z) - sdf(x, y - e, z), c = sdf(x, y, z + e) - sdf(x, y, z - e);
    const l = hyp(a, b, c) || 1; a /= l; b /= l; c /= l; N[v] = a; N[v + 1] = b; N[v + 2] = c;
    let ao = 0; for (const h of [.02, .05]) ao += mx(0, h - sdf(x + a * h, y + b * h, z + c * h)) / h;
    A[v / 3] = mx(.25, 1 - ao * .55);
  }
  return { P: new Float32Array(P), N, A, I };
}

/* ---- the skeleton, in bind pose (arms hang out at 45 degrees) ---- */
export function skeleton(s) {
  const J = {}, w = s.fem ? .155 : .185 * s.bulk, c = Math.SQRT1_2;
  J.hips = [0, .95, 0]; J.spine = [0, 1.06, 0]; J.chest = [0, 1.2, 0]; J.neck = [0, 1.47, -.005]; J.head = [0, 1.575, .005];
  for (const [t, q] of [['L', 1], ['R', -1]]) {
    const S = J['ua' + t] = [q * w, 1.42, -.005];
    J['fa' + t] = [S[0] + q * .285 * c, S[1] - .285 * c, S[2]]; J['ha' + t] = [S[0] + q * .545 * c, S[1] - .545 * c, S[2]];
    J['pa' + t] = S.slice();
    J['th' + t] = [q * (s.fem ? .098 : .1), .9, 0]; J['sh' + t] = [q * .108, .49, .005]; J['ft' + t] = [q * .112, .085, -.012];
  }
  return J;
}

function bodyPrims(s, J) {
  const b = s.bulk, f = s.fem, L = [];
  const add = (bone, k, fn) => L.push({ bone: BI[bone], k, fn });
  add('hips', .06, ell([0, .96, 0], f ? [.15, .1, .108] : [.138 * b, .1, .102]));
  add('spine', .07, ell([0, 1.09, 0], f ? [.098, .13, .075] : [.12 * b, .13, .088 * b]));
  add('chest', .06, ell([0, 1.29, -.008], f ? [.128, .15, .092] : [.158 * b, .16, .112 * b]));
  for (const [t, q] of [['L', 1], ['R', -1]]) {
    const S = J['ua' + t], E = J['fa' + t], W = J['ha' + t], H = J['th' + t], K = J['sh' + t], A = J['ft' + t], a = f ? .8 : b;
    add('chest', .035, f ? ell([q * .058, 1.315, .068], [.06, .06, .052]) : ell([q * .072 * b, 1.35, .062], [.085 * b, .062, .054]));
    add('chest', .05, cap([q * .02, 1.49, -.02], [q * abs(S[0]) * .8, 1.43, -.015], .04 * a, .046 * a));
    if (!f) add('chest', .05, ell([q * .115 * b, 1.25, -.045], [.055 * b, .13, .055]));
    add('ua' + t, .045, ell(S, [.064 * a, .068 * a, .062 * a]));
    add('ua' + t, .03, cap(S, E, .05 * a, .039 * a));
    add('ua' + t, .03, ell(lerp3([S[0], S[1], S[2] + .014], E, .5), [.045 * a, .055 * a, .046 * a]));
    add('fa' + t, .025, cap(E, W, .04 * a, .029 * a));
    add('fa' + t, .03, ell(lerp3(E, W, .27), [.045 * a, .058 * a, .043 * a]));
    const F = lerp3(E, W, 1.19); add('ha' + t, .012, (x, y, z) => { const u = ((x - F[0]) * q - (y - F[1])) * Math.SQRT1_2, v = ((x - F[0]) * q + (y - F[1])) * Math.SQRT1_2; const dx = abs(u) - .026 * a, dy = abs(v) - .018 * a, dz = abs(z - F[2]) - .028 * a; return hyp(mx(dx, 0), mx(dy, 0), mx(dz, 0)) + mn(mx(dx, dy, dz), 0) - .017 * a; });
    add('ha' + t, .012, cap([F[0] + q * .012, F[1] - .024, F[2] - .02], [F[0] + q * .012, F[1] - .024, F[2] + .024], .024 * a, .024 * a));
    add('hips', .05, ell([q * .068, .925, -.045], [.085, .085, .075]));
    add('th' + t, .05, cap(H, K, f ? .088 : .088 * b, f ? .052 : .057 * b));
    add('th' + t, .04, ell([lerp3(H, K, .4)[0] + q * .008, .73, .02], [.066 * b, .13, .066 * b]));
    add('sh' + t, .03, cap(K, A, .05 * b, .034 * b));
    add('sh' + t, .035, ell([K[0], .355, -.024], [.046 * b, .105, .05 * b]));
    add('ft' + t, .03, ell([A[0] + q * .006, .04, .06], [.043 * b, .036, .075]));
    add('ft' + t, .025, cap([A[0], .044, -.04], [A[0] + q * .012, .026, .148], .043 * b, .022 * b));
  }
  add('neck', .04, cap([0, 1.42, -.015], [0, 1.6, .005], f ? .044 : .056 * b, f ? .041 : .05 * b));
  return L;
}
const blend = L => { const n = L.length; return (x, y, z) => { let d = 9; for (let i = 0; i < n; i++) d = smin(d, L[i].fn(x, y, z), L[i].k); return d; }; };

class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.ao = []; this.e = []; this.si = []; this.sw = []; this.i = []; this.m = []; }
  add(M, bone, col, mat = 0, edge) {
    const o = this.p.length / 3, c = new THREE.Color(col);
    for (let v = 0; v < M.P.length; v += 3) {
      const x = M.P[v], y = M.P[v + 1], z = M.P[v + 2];
      this.p.push(x, y, z); this.n.push(M.N[v], M.N[v + 1], M.N[v + 2]); this.ao.push(M.A ? M.A[v / 3] : 1); this.e.push(edge ? edge(x, y, z) : -1);
      const cc = c; this.c.push(cc.r, cc.g, cc.b); this.m.push(mat);
      if (typeof bone === 'function') bone(x, y, z, this.si, this.sw); else { this.si.push(bone, 0, 0, 0); this.sw.push(1, 0, 0, 0); }
    }
    for (const t of M.I) this.i.push(t + o);
  }
  geo() {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3));
    g.setAttribute('aAO', F(this.ao, 1)); g.setAttribute('aE', F(this.e, 1)); g.setAttribute('aM', F(this.m, 1));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', F(this.sw, 4)); g.setIndex(this.i);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3); return g;
  }
}
const fromGeo = (g) => { if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); } return { P: g.attributes.position.array, N: g.attributes.normal.array, I: [...g.index.array] }; };

/* One curved, tapered lock of hair. */
function lock(base, dir, len, w, bend, flat = .55, seg = 6) {
  const D = new THREE.Vector3(...dir).normalize(), B = new THREE.Vector3(...bend), p = new THREE.Vector3(...base), P = [], I = [], R = 6;
  const c0 = new THREE.Vector3(0, 1.69, -.01), up = p.clone().sub(c0).normalize();
  for (let s = 0; s <= seg; s++) {
    const t = s / seg, d = D.clone().addScaledVector(B, t).normalize(), side = d.clone().cross(up).normalize(), nn = side.clone().cross(d).normalize();
    const r = w * Math.pow(1 - t, .75) * (t < .15 ? .8 + t * 1.4 : 1) + .0006;
    for (let a = 0; a < R; a++) { const q = a / R * 6.2832; const v = p.clone().addScaledVector(side, Math.cos(q) * r).addScaledVector(nn, Math.sin(q) * r * flat); P.push(v.x, v.y, v.z); }
    p.addScaledVector(d, len / seg);
  }
  for (let s = 0; s < seg; s++) for (let a = 0; a < R; a++) { const b = (a + 1) % R, x = s * R; I.push(x + a, x + b, x + R + a, x + b, x + R + b, x + R + a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  // keep winding outward
  const A = g.attributes, a0 = new THREE.Vector3().fromBufferAttribute(A.position, R + 0), n0 = new THREE.Vector3().fromBufferAttribute(A.normal, R + 0), a1 = new THREE.Vector3().fromBufferAttribute(A.position, R + 3);
  if (n0.dot(a0.sub(a1)) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); }
  return fromGeo(g);
}

const HAIR = {
  spiky(add, r) {
    for (let i = 0; i < 46; i++) { // crown burst
      const a = r() * 6.283, e = .12 + r() * 1.25, y = Math.sin(e), h = Math.cos(e), x = Math.sin(a) * h, z = Math.cos(a) * h;
      if (z > .55 && y < .55) continue;
      add([x * .08, 1.70 + y * .088, -.014 + z * .092], [x * 1.1, y * .8 + .35, z - .45], (.1 + r() * .08) * (1 - abs(x) * .4), .03 + r() * .012, [x * .3, .25, -.35]);
    }
    for (const [x, l] of [[-.066, .11], [-.042, .1], [-.018, .115], [.008, .085], [.032, .11], [.06, .1]]) add([x, 1.765, .068 - abs(x) * .5], [x * 5, -.35, 1], l, .019, [x * -2, -2.1, -.7]);
    for (const q of [1, -1]) for (let i = 0; i < 3; i++) add([q * .083, 1.725 - i * .02, .03 - i * .03], [q * .5, -1, .25 - i * .3], .1, .02, [q * .1, -.3, 0]);
  },
  pony(add, r) {
    for (let i = 0; i < 40; i++) { const a = -1.9 + i / 39 * 3.8, z = Math.cos(a), x = Math.sin(a); add([x * .086, 1.735 + z * .025, -.012 + z * .09], [-x * .55, .5, -1], .15, .026, [-x * .5, -.1, -.4], .4); }
    for (const [x, l, b] of [[-.055, .15, -1], [-.028, .09, 1], [.004, .1, -.4], [.034, .085, .6], [.06, .16, 1]]) add([x, 1.775, .062 - abs(x) * .5], [x * 6, -.1, 1], l, .021, [b * .5, -2.4, -.8]);
    for (const q of [1, -1]) { add([q * .078, 1.72, .045], [q * .45, -1, .3], .19, .017, [-q * .2, -.5, .1]); add([q * .086, 1.7, .015], [q * .3, -1, 0], .12, .02, [0, -.3, 0]); }
  },
  knot(add, r) {
    for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, z = Math.cos(a), x = Math.sin(a); add([x * .088, 1.715 + z * .03, -.012 + z * .098], [-x * .7, 1.1, -z * .6 - .35], .125, .024, [-x * .7, -.3, -z * .4], .4); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add([Math.sin(a) * .015, 1.8, -.06 + Math.cos(a) * .015], [Math.sin(a) * .8, 1.1, Math.cos(a) * .8 - .5], .13 + r() * .05, .022, [Math.sin(a) * .5, -.7, -.5]); }
    for (const q of [1, -1]) for (let i = 0; i < 3; i++) add([q * .087, 1.69 - i * .018, .02 - i * .02], [q * .35, -1, .15], .075, .018, [0, 0, .3]);
  },
  long(add, r) {
    for (let i = 0; i < 46; i++) { const a = 1.42 + i / 45 * 3.44, z = Math.cos(a), x = Math.sin(a); add([x * .078, 1.755, -.012 + z * .082], [x * .75, -.55, z * .75], .33 + r() * .12, .03, [-x * .62, -1.5, -z * .62 - .05], .4, 9); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; add([Math.sin(a) * .02, 1.795, -.015 + Math.cos(a) * .02], [Math.sin(a), .02, Math.cos(a)], .13, .034, [Math.sin(a) * .1, -1.3, Math.cos(a) * .1], .4); }
    for (const x of [-.058, -.038, -.018, .003, .024, .044, .062]) add([x, 1.778, .06 - abs(x) * .5], [x * 5, -.2, 1], .112, .018, [x * -2, -2.6, -.75], .4);
    for (const q of [1, -1]) add([q * .076, 1.735, .045], [q * .4, -1, .35], .24, .019, [-q * .2, -.6, 0]);
  }
};

export function faceTexture(s) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  const X = x => (x + .1) / .2 * 1024, Y = y => (1 - (y - 1.55) / .2) * 1024, U = 5120; // metres -> pixels
  g.lineCap = g.lineJoin = 'round';
  const blush = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const q of [1, -1]) {
    const ex = X(q * .0345), ey = Y(1.667), w = .0205 * U, h = (s.fem ? .0185 : .0135) * U;
    g.save(); g.translate(ex, ey); g.scale(q, 1); // now +x points to the outer corner
    const eye = () => { g.beginPath(); g.moveTo(-w, h * .45); g.quadraticCurveTo(-w * .75, -h * .95, w * .1, -h); g.quadraticCurveTo(w * .95, -h * .9, w * 1.05, -h * .28); g.quadraticCurveTo(w * .8, h * .8, w * .15, h * .92); g.quadraticCurveTo(-w * .6, h * .95, -w, h * .45); g.closePath(); };
    g.save(); eye(); g.fillStyle = '#f6fbff'; g.fill(); g.clip();
    const ir = g.createLinearGradient(0, -h, 0, h); ir.addColorStop(0, '#0a0c18'); ir.addColorStop(.35, s.eyeD); ir.addColorStop(1, s.eye);
    g.fillStyle = ir; g.beginPath(); g.ellipse(w * .02, 0, w * .56, h * 1.06, 0, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#080a14'; g.stroke();
    g.fillStyle = '#05060c'; g.beginPath(); g.ellipse(w * .02, -h * .02, w * .2, h * .42, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(20,24,50,.45)'; g.fillRect(-w * 1.2, -h * 1.1, w * 2.6, h * .5);
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-q * w * .22, -h * .42, w * .17, h * .22, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(q * w * .24, h * .42, w * .09, h * .11, 0, 0, 7); g.fill();
    g.restore();
    g.strokeStyle = '#0b0a12'; g.fillStyle = '#0b0a12'; g.lineWidth = 4; // heavy anime upper lash
    g.beginPath(); g.moveTo(-w * 1.06, h * .4); g.quadraticCurveTo(-w * .8, -h * 1.12, w * .1, -h * 1.2); g.quadraticCurveTo(w * 1.05, -h * 1.2, w * (s.fem ? 1.5 : 1.3), -h * (s.fem ? .75 : .45)); g.quadraticCurveTo(w * 1.1, -h * .6, w * 1.02, -h * .2); g.quadraticCurveTo(w * .8, -h * .85, w * .1, -h * .82); g.quadraticCurveTo(-w * .65, -h * .75, -w * 1.06, h * .4); g.fill();
    g.lineWidth = 5; g.beginPath(); g.moveTo(w * .95, h * .1); g.quadraticCurveTo(w * .75, h * .85, w * .1, h * .98); g.stroke();
    g.fillStyle = s.brow; g.beginPath(); const by = -h - (s.fem ? 34 : 24); // determined brow
    g.moveTo(-w * 1.0, by + 26); g.quadraticCurveTo(w * .1, by - 16, w * 1.5, by - 30); g.quadraticCurveTo(w * .2, by - (s.fem ? 32 : 46), -w * 1.05, by + (s.fem ? 12 : 0)); g.fill();
    g.restore();
    g.save(); g.translate(X(q * .044), Y(1.637)); g.scale(80, 44); blush.addColorStop(0, 'rgba(255,90,80,.2)'); blush.addColorStop(1, 'rgba(255,90,80,0)'); g.fillStyle = blush; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  }
  g.strokeStyle = 'rgba(120,45,40,.75)'; g.lineWidth = 6; g.beginPath(); g.moveTo(X(.003), Y(1.638)); g.lineTo(X(-.005), Y(1.633)); g.stroke();
  g.strokeStyle = '#6b2422'; g.lineWidth = 8; g.beginPath(); g.moveTo(X(-.016), Y(1.611)); g.quadraticCurveTo(X(0), Y(1.607), X(.017), Y(1.613)); g.stroke();
  g.fillStyle = s.fem ? 'rgba(200,60,70,.5)' : 'rgba(140,60,50,.28)'; g.beginPath(); g.ellipse(X(0), Y(1.6045), 34, 9, 0, 0, 7); g.fill();
  if (s.mark === 'scar') { g.strokeStyle = '#a8483c'; g.lineWidth = 11; g.beginPath(); g.moveTo(X(-.052), Y(1.70)); g.lineTo(X(-.03), Y(1.625)); g.stroke(); }
  if (s.mark === 'stripe') { g.fillStyle = s.glow; for (const q of [1, -1]) for (const o of [0, .011]) { g.beginPath(); g.moveTo(X(q * .032), Y(1.638 - o)); g.lineTo(X(q * .066), Y(1.645 - o)); g.lineTo(X(q * .066), Y(1.640 - o)); g.fill(); } }
  if (s.mark === 'dot') { g.fillStyle = s.glow; g.beginPath(); g.moveTo(X(0), Y(1.715)); g.lineTo(X(.006), Y(1.703)); g.lineTo(X(0), Y(1.688)); g.lineTo(X(-.006), Y(1.703)); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const cache = {};
export function sculpt(s) {
  if (cache[s.id]) return cache[s.id];
  const J = skeleton(s), L = bodyPrims(s, J), body = blend(L), b = s.bulk, f = s.fem;
  const reach = abs(J.haL[0]) + .15;
  /* skin */
  const skin = new Build(), nb = 17, dist = new Float32Array(nb);
  const weigh = (x, y, z, si, sw) => {
    dist.fill(9); for (const p of L) { const d = p.fn(x, y, z); if (d < dist[p.bone]) dist[p.bone] = d; }
    let m = 0; for (let i = 1; i < nb; i++) if (dist[i] < dist[m]) m = i;
    const W = [[m, 1]]; for (const n of NEAR[m]) { if (n >= nb) continue; const q = mx(0, 1 - (dist[n] - dist[m]) / .062); if (q > .02) W.push([n, q * q]); }
    W.sort((p, q) => q[1] - p[1]); W.length = mn(4, W.length); const t = W.reduce((a, q) => a + q[1], 0);
    for (let i = 0; i < 4; i++) { si.push(W[i]?.[0] ?? 0); sw.push((W[i]?.[1] ?? 0) / t); }
  };
  const bare = (x, y, z) => { // positive on skin, negative on cloth
    if (y > 1.45 && abs(x) < .1) return y - 1.5;
    const u = (abs(x) - J.uaL[0]) * Math.SQRT1_2 + (1.42 - y) * Math.SQRT1_2; // distance along the arm
    return abs(x) > J.uaL[0] && y > .95 ? mn(u - .03, .27 - u) * (s.sleeve ? -1 : 1) - (s.sleeve ? .2 : 0) : -.2;
  };
  skin.add(mesh(body, [-reach, -.03, -.2], [reach, 1.6, .22], .0165), weigh, s.cloth, 0, bare);
  /* head */
  const head = new Build(), sk = f ? .94 : 1;
  const H = [[ell([0, 1.70, -.012], [.087, .099, .102]), .03], [ell([0, 1.648, .024], [.067 * sk, .08, .07]), .04], [cap([.058 * sk, 1.63, .005], [.008, 1.582, .058], .02, f ? .011 : .016), .03], [cap([-.058 * sk, 1.63, .005], [-.008, 1.582, .058], .02, f ? .011 : .016), .03],
    [ell([0, 1.638, .094], [.0055, .012, .012]), .014], [ell([.087, 1.655, -.008], [.01, .027, .018]), .01], [ell([-.087, 1.655, -.008], [.01, .027, .018]), .01], [cap([0, 1.54, -.012], [0, 1.62, -.01], f ? .04 : .049, .045), .03]];
  const hs = (x, y, z) => { let d = 9; for (const [fn, k] of H) d = smin(d, fn(x, y, z), k); for (const q of [1, -1]) { const e = ell([q * .036, 1.668, .107], [.027, .017, .017])(x, y, z); d = -smin(-d, e, .022); } return d; };
  head.add(mesh(hs, [-.13, 1.52, -.14], [.13, 1.83, .14], .0068), BI.head, s.skin, 0, (x, y, z) => z);
  /* hair */
  const hair = new Build(); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const capS = ell([0, 1.704, -.016], [.0935, .105, .108]);
  hair.add(mesh((x, y, z) => mx(capS(x, y, z), 1.635 - y + mx(0, z + .03) * 1.45 - (s.hair === 'long' ? .05 : 0)), [-.12, 1.56, -.15], [.12, 1.84, .12], .009), BI.head, s.hairC, 0);
  HAIR[s.hair]((...a) => hair.add(lock(...a), BI.head, s.hairC), rnd);
  /* armour: plates hug the sculpted body, cut to shape, with raised trim */
  const arm = new Build();
  const cull = M => { const n = M.P.length / 3, hid = new Uint8Array(n), map = new Int32Array(n).fill(-1), P = [], N = [], A = [], I = []; // drop triangles buried in the body
    for (let v = 0; v < n; v++) { const x = M.P[v * 3], y = M.P[v * 3 + 1], z = M.P[v * 3 + 2]; hid[v] = body(x, y, z) < -.004 && y < 1.57 ? 1 : 0; }
    for (let t = 0; t < M.I.length; t += 3) { const q = [M.I[t], M.I[t + 1], M.I[t + 2]]; if (hid[q[0]] && hid[q[1]] && hid[q[2]]) continue; for (const v of q) { if (map[v] < 0) { map[v] = A.length; P.push(M.P[v * 3], M.P[v * 3 + 1], M.P[v * 3 + 2]); N.push(M.N[v * 3], M.N[v * 3 + 1], M.N[v * 3 + 2]); A.push(M.A[v]); } I.push(map[v]); } }
    return { P, N, A, I }; };
  const only = (...n) => { const set = n.map(k => BI[k]); return blend(L.filter(p => set.includes(p.bone))); };
  const plate = (src, t, reg, lo, hi, bone, col = s.metal, cell = .0108, trim = .006) => {
    const sdf = (x, y, z) => { const r = reg(x, y, z), q = mx(0, mn(1, (r + .026) / .012)); return -smin(-(src(x, y, z) - (typeof t === 'function' ? t(x, y, z) : t) - trim * q * q * (3 - 2 * q)), -r, .012); };
    arm.add(cull(mesh(sdf, lo, hi, cell * 1.16)), typeof bone === 'string' ? BI[bone] : bone, col, 0, reg);
  };
  const torso = only('chest', 'spine', 'hips'), sw = abs(J.uaL[0]);
  const shoulderCut = (x, y, z) => (f ? .078 : .088 * b) - hyp(abs(x) - sw - .012, (y - 1.40) * .72, z);
  plate(torso, (x, y, z) => .02 + (z > 0 ? .016 * Math.exp(-((x / .028) ** 2)) : 0) + .006 * Math.sin(mx(0, 1.32 - y) * 40),
    (x, y, z) => mx(1.155 + (z > 0 ? .11 * abs(x) * (f ? 1.8 : 1.3) : .03) - y, y - (z > 0 ? 1.415 + abs(x) * .32 : 1.45), shoulderCut(x, y, z)), [-.27, 1.12, -.2], [.27, 1.5, .24], 'chest');
  const saw = (v, n) => { const f = (v * n) - Math.floor(v * n); return f < .78 ? f / .78 : (1 - f) / .22; };
  plate(torso, (x, y) => .006 + .014 * saw(1.2 - y, 19), (x, y, z) => mx(1.0 - y, y - 1.19), [-.22, .96, -.18], [.22, 1.23, .2], (x, y, z, si, w) => { const t = mx(0, mn(1, (y - 1.0) / .17)); si.push(1, 0, 2, 0); const h = mx(0, .5 - t) , c = mx(0, t - .5); w.push(1 - h - c, h, c, 0); }, s.metal2, .0108, 0);
  plate(only('hips'), .026, (x, y, z) => abs(y - .985 + abs(x) * .06) - .026, [-.22, .92, -.18], [.22, 1.05, .2], 'hips', s.sash, .011, 0);
  const layers = (v, n, a, c) => a + c * saw(v, n);
  for (const [t, q] of [['L', 1], ['R', -1]]) {
    const S = J['ua' + t], E = J['fa' + t], W = J['ha' + t], K = J['sh' + t], A = J['ft' + t], big = s.pad || 1;
    const u = (x, y) => ((x - S[0]) * q - (y - S[1])) * Math.SQRT1_2, bx = (lo, hi) => q > 0 ? [lo, hi] : [-hi, -lo];
    // pauldron: overlapping lames
    const ball = ell([S[0] + q * .012, S[1] - .006, S[2]], [.088 * big, .092 * big, .092 * big]);
    let [l, h] = bx(sw - .16, sw + .24);
    plate(ball, (x, y, z) => .004 + .017 * saw(mx(0, u(x, y) + .12), 17), (x, y, z) => mx(u(x, y) - .108 * big, -.062 - u(x, y) - (y - 1.42) * .25, (1.385 - y) - (x - S[0]) * q * .75), [l, 1.24, -.16], [h, 1.58, .16], 'pa' + t, s.metal);
    if (s.horn) { const T = [S[0] + q * .075, S[1] + .07, S[2]]; plate(cap(T, [T[0] + q * .075, T[1] + .12, T[2] - .02], .026, .003), 0, () => -1, ...(() => { const [a, c] = bx(sw + .03, sw + .2); return [[a, 1.45, -.06], [c, 1.64, .05]]; })(), 'pa' + t, s.trim, .009, 0); }
    // gauntlet with a swept fin
    const fa = only('fa' + t); [l, h] = bx(sw + .15, sw + .46);
    const along = (x, y) => u(x, y) - .285, fin = cap([E[0] + q * .035, E[1] + .055, E[2] - .02], lerp3(E, W, .62), .006, .02);
    plate((x, y, z) => smin(fa(x, y, z), fin(x, y, z) + .008, .02), (x, y, z) => .013 + .010 * mx(0, 1 - along(x, y) / .1), (x, y, z) => mx(.022 - along(x, y), along(x, y) - .245), [l, .97, -.13], [h, 1.36, .1], 'fa' + t);
    const hd = only('ha' + t); [l, h] = bx(sw + .32, sw + .56);
    plate(hd, (x, y, z) => .007 + .006 * abs(Math.sin((z + .004) * 150)) * mx(0, mn(1, (u(x, y) - .56) / .03)), () => -1, [l, .86, -.1], [h, 1.12, .1], 'ha' + t, s.metal2, .0082, 0);
    // hip guard, knee, greave, boot
    const th = only('th' + t); [l, h] = bx(.0, .26);
    plate(th, (x, y) => .012 + .018 * saw(.965 - y, 13.5) + mx(0, .86 - y) * .05, (x, y, z) => mx(y - .955, .735 - y + abs(z) * .5, .1 - x * q - (z > 0 ? z * .35 : 0)), [l, .68, -.18], [h, .99, .2], 'th' + t, s.metal);
    const sh = only('sh' + t); [l, h] = bx(.02, .22);
    plate(sh, (x, y, z) => .013 + (z > 0 ? .011 * Math.exp(-(((x - K[0]) / .014) ** 2)) : 0), (x, y, z) => mx(y - .425 - mx(0, z) * .35, .1 - y), [l, .07, -.14], [h, .5, .13], 'sh' + t);
    plate(ell([K[0], K[1] + .012, K[2] + .03], [.047 * b, .062, .046]), .004, (x, y, z) => -z - .005 + K[2], [l, .4, -.02], [h, .59, .11], 'sh' + t, s.metal);
    plate(only('ft' + t), (x, y, z) => .008 + .004 * mx(0, 1 - abs(z - .035) / .012) + (y > .05 ? .006 * mx(0, 1 - abs(x - A[0] - q * z * .07) / .02) : 0), (x, y, z) => mx(y - .1, -.004 - y), [l, -.03, -.13], [h, .13, .2], 'ft' + t, s.metal2, .0105, 0);
  }
  plate(cap([0, 1.42, -.012], [0, 1.56, 0], .068, .066), 0, (x, y, z) => mx(1.445 - y, y - 1.5 + z * .22), [-.12, 1.42, -.12], [.12, 1.55, .12], 'chest', s.metal2);
  /* gem, buckle, head gear */
  const gem = (c, r, bone, sc = [1, 1, 1]) => { const g = new THREE.OctahedronGeometry(r, 0); g.scale(...sc); g.translate(...c); arm.add(fromGeo(g), BI[bone], s.glow, 1); };
  const zf = (y0) => { let z = .3; while (torso(0, y0, z) > .034) z -= .002; return z; };
  gem([0, 1.33, zf(1.33) + .006], .026, 'chest', [.8, 1.25, .55]); gem([0, .985, zf(.985) + .002], .024, 'hips', [1, 1, .5]);
  const brow = ell([0, 1.704, -.016], [.094, .106, .109]);
  if (s.gear === 'band') { plate(brow, .006, (x, y, z) => abs(y - 1.722 - z * .12) - .011, [-.12, 1.67, -.15], [.12, 1.77, .13], 'head', s.metal2, .008, 0); gem([0, 1.735, .104], .016, 'head', [1, 1.1, .5]); }
  if (s.gear === 'horns') {
    plate(brow, .008, (x, y, z) => abs(y - 1.728 - mx(0, z) * .2) - .016 - (z > .05 ? .012 * Math.exp(-((x / .025) ** 2)) : 0), [-.12, 1.66, -.15], [.12, 1.81, .13], 'head', s.metal, .008);
    for (const q of [1, -1]) { let p = [q * .045, 1.755, .085]; const seg = [[q * .085, 1.81, .1], [q * .095, 1.875, .085], [q * .075, 1.93, .06]]; let r = .014; for (const e of seg) { plate(cap(p, e, r, r - .0043), 0, () => -1, [mn(p[0], e[0]) - .02, p[1] - .02, .035], [mx(p[0], e[0]) + .02, e[1] + .02, .125], 'head', s.trim, .0065, 0); p = e; r -= .0043; } }
  }
  if (s.gear === 'crown') { plate(brow, .005, (x, y, z) => mx(abs(y - 1.73 - mx(0, z) * .28 + abs(x) * .1) - .007, -z), [-.12, 1.67, -.02], [.12, 1.79, .13], 'head', s.trim, .0075, 0); gem([0, 1.763, .098], .014, 'head', [.8, 1.6, .6]); for (const q of [1, -1]) gem([q * .099, 1.632, .0], .011, 'head', [.6, 1.8, .6]); }
  if (s.gear === 'clip') { for (const q of [1, -1]) plate(cap([q * .09, 1.735, .01], [q * .125, 1.80, -.07], .013, .003), 0, () => -1, [q > 0 ? .06 : -.145, 1.71, -.09], [q > 0 ? .145 : -.06, 1.82, .03], 'head', s.trim, .0065, 0); }
  return cache[s.id] = { J, skin: skin.geo(), head: head.geo(), hair: hair.geo(), armour: arm.geo(), face: faceTexture(s) };
}
