// The arena: a rain-soaked shrine court at night. Planar reflection, volumetric lamp, bloom and grading live here.
import * as THREE from 'three';
const C = c => new THREE.Color(c), V = (x, y, z) => new THREE.Vector3(x, y, z);
const NOISE = `float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + 17.; a *= .5; } return s; }`;

export class Stage {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setClearColor(0x05070d); r.info.autoReset = false;
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.FogExp2(0x08101d, .04);
    this.cam = new THREE.PerspectiveCamera(32, 1, .1, 90); this.time = 0; this.tier = 2;
    this.envMap(); this.lights(); this.floor(); this.scenery(); this.volume(); this.petals(); this.post();
    this.look = { x: 0, y: 1.05, d: 6, yaw: 0, px: 0, h: 1.35 }; this.shake = 0; this.kick = 0; this.flash = 0; this.lines = 0; this.off = [0, 0]; this.ft = 16; this.slow = 0; this.age = 0;
  }
  envMap() { // soft boxes for the metal to reflect
    const e = new THREE.Scene(); e.background = C('#141f33');
    const box = (x, y, z, c, i, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 1, 0); e.add(m); };
    box(0, 6, 1.5, '#ffd9a8', 13, 3.4, 3); box(-6, 2.5, -4, '#58b4ff', 9, 2.4, 6); box(6, 2.5, -4, '#ff8a62', 7, 2.4, 6); box(0, 2.2, 8, '#8d9cc4', 1.5, 12, 3.6); box(-4, 1, 6, '#ffe6c8', 3, .7, 4); box(4.5, 1, 6, '#bfe2ff', 3, .7, 4); box(0, -3, 0, '#1a2433', 1, 12, 12);
    const p = new THREE.PMREMGenerator(this.r); this.scene.environment = p.fromScene(e, .025).texture; this.scene.environmentIntensity = 1; p.dispose();
  }
  lights() {
    const s = this.scene;
    const l = this.lamp = new THREE.SpotLight('#ffcf98', 58, 16, .62, .55, 1.7); l.position.set(0, 6.3, 1.5); l.target.position.set(0, 0, -.1); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = 2; l.shadow.camera.far = 10; l.shadow.bias = -.0006; l.shadow.normalBias = .02; l.shadow.radius = 3; s.add(l, l.target);
    const a = new THREE.DirectionalLight('#4fb0ff', 2.3); a.position.set(-4, 4, -6); const b = new THREE.DirectionalLight('#ff7448', 1.9); b.position.set(5, 3.2, -6); // rim pair, from behind
    const f = new THREE.DirectionalLight('#c9d8ff', .5); f.position.set(.5, 2, 7); s.add(a, b, f, new THREE.HemisphereLight('#5b7bb8', '#241820', .42));
    this.hit = new THREE.PointLight('#fff', 0, 7, 1.6); s.add(this.hit);
  }
  floor() {
    this.rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, samples: 0 }); this.rcam = new THREE.PerspectiveCamera(); this.tm = new THREE.Matrix4();
    const U = this.fU = { tR: { value: this.rt.texture }, uTM: { value: this.tm }, uT: { value: 0 }, uOn: { value: 1 }, uRip: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, -9, 0)) } };
    const m = new THREE.MeshStandardMaterial({ color: '#27303a', roughness: .75, metalness: 0 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec4 vP; uniform mat4 uTM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vP = uTM * vec4(vW, 1.);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; varying vec4 vP; uniform sampler2D tR; uniform float uT, uOn; uniform vec4 uRip[4]; ${NOISE}
        float gH(vec2 p){ vec2 q = p * vec2(.82, .82); q.x += .5 * mod(floor(q.y), 2.); vec2 f = abs(fract(q) - .5); float g = smoothstep(.5, .465, max(f.x, f.y)); return g * (.8 + .2 * n2(q * 9.)) + .06 * fbm(p * 14.); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 fp = vW.xz; float wet = max(smoothstep(.40, .60, fbm(fp * .55 + 3.7)), .75 * smoothstep(3.4, 1.2, length(fp * vec2(.8, 1.)) + fbm(fp * 1.3) * 1.6)); float gh = gH(fp); vec2 cell = floor(vec2(fp.x * .82 + .5 * mod(floor(fp.y * .82), 2.), fp.y * .82));
        diffuseColor.rgb *= (.62 + .5 * h2(cell)) * mix(.35, 1., smoothstep(.1, .8, gh)) * (.7 + .6 * fbm(fp * 5.)) * mix(1., .42, wet);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.55, .08, wet);')
        .replace('#include <normal_fragment_maps>', `vec2 e = vec2(.012, 0.); vec2 gr = vec2(gH(fp + e.xy) - gh, gH(fp + e.yx) - gh) * (1. - wet) * 1.1;
        vec2 rp = vec2(0.); for (int i = 0; i < 4; i++) { float a = uT - uRip[i].z; vec2 d = fp - uRip[i].xy; float r = length(d) + 1e-3; float w = r - a * 2.4; rp += d / r * sin(w * 26.) * exp(-w * w * 26.) * exp(-a * 2.6) * uRip[i].w; }
        for (int i = 0; i < 2; i++) { vec2 c = floor(fp * 1.6 + float(i) * 7.3), l = fract(fp * 1.6 + float(i) * 7.3) - .5; float h = h2(c + float(i)), a = fract(uT * .55 + h); vec2 o = l - (vec2(h, h2(c + 9.)) - .5) * .5; float r = length(o) + 1e-3, w = r - a * .34; rp += o / r * sin(w * 90.) * exp(-w * w * 900.) * (1. - a) * .22; } // rain drips
        rp *= .35 + .65 * wet; normal = normalize(normal + (viewMatrix * vec4(-gr.x + rp.x * .3, 0., -gr.y + rp.y * .3, 0.)).xyz);`)
        .replace('#include <opaque_fragment>', `{ vec2 uv = vP.xy / vP.w; vec2 dv = rp * .035 + gr * .03 + (vec2(n2(fp * 40.), n2(fp * 40. + 5.)) - .5) * mix(.012, .001, wet);
          float sp = mix(.013, .0016, wet); vec3 rf = vec3(0.); float ws = 0.; for (int i = -2; i <= 2; i++) { float k = 1. - abs(float(i)) * .28; rf += min(texture2D(tR, uv + dv + vec2(float(i) * sp * .35, float(i) * sp)).rgb, vec3(6.)) * k; ws += k; } rf /= ws;
          float fr = pow(1. - clamp(dot(normalize(vViewPosition), normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)), 0., 1.), 3.2);
          float am = mix(.12 + .34 * fr, .42 + .55 * fr, wet) * uOn; outgoingLight = outgoingLight * (1. - am * .8) + rf * am * mix(.8, 1.15, wet); }
        #include <opaque_fragment>`);
    };
    const g = this.ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), m); g.position.z = -8; g.receiveShadow = true; this.scene.add(g);
  }
  scenery() {
    const s = this.scene, G = new THREE.Group(); s.add(G);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: this.fU.uT }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform float uT; ${NOISE} void main(){ vec3 n = normalize(d); float y = n.y; vec3 c = mix(vec3(.045,.085,.15), vec3(.006,.012,.034), smoothstep(-.02,.5,y)); vec3 m = normalize(vec3(-.30,.27,-1.)); float a = dot(n,m);
        vec2 mp = (n.xy / -n.z - m.xy / -m.z); float disc = smoothstep(.152,.147,length(mp)) * step(n.z,0.); c += vec3(1.,.86,.72) * disc * (.55 + .5 * fbm(mp * 16. + 3.)) * .95; c += vec3(.55,.5,.62) * pow(max(a,0.), 40.) * .2;
        float cl = fbm(vec2(atan(n.x,-n.z) * 3.4 + uT * .008, y * 11.)); c = mix(c, vec3(.05,.07,.12) + vec3(.4,.3,.28) * pow(max(a,0.),14.) * .4, smoothstep(.46,.78,cl) * .8 * smoothstep(.62,.05,y)); c += step(.9975, h2(floor(n.xy * 260.))) * smoothstep(.1,.4,y) * .5 * (1. - disc);
        gl_FragColor = vec4(c, 1.); }` })); s.add(sky);
    for (const [z, h, col, sd] of [[-34, 8, '#0b1626', 1], [-27, 5.2, '#070f1c', 4], [-21, 3, '#040913', 9]]) { // ridgelines
      const P = [], n = 70; for (let i = 0; i < n; i++) { const x = (i / (n - 1) - .5) * 80, y = h * (.45 + .3 * Math.sin(i * .31 + sd) + .16 * Math.sin(i * .83 + sd * 2) + .07 * Math.sin(i * 2.1)); P.push(new THREE.Vector2(x, y)); }
      const sh = new THREE.Shape([new THREE.Vector2(-40, -1), ...P, new THREE.Vector2(40, -1)]); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: col, fog: false })); m.position.z = z; G.add(m); }
    const red = new THREE.MeshStandardMaterial({ color: '#b3261a', roughness: .42, metalness: 0 }), dark = new THREE.MeshStandardMaterial({ color: '#15131a', roughness: .5 }), stone = new THREE.MeshStandardMaterial({ color: '#59636c', roughness: .85 }), wood = new THREE.MeshStandardMaterial({ color: '#2b1c18', roughness: .7 });
    const add = (g, m, x, y, z, rz = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(0, ry, rz); G.add(o); return o; }, cy = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), bx = (a, b, c) => new THREE.BoxGeometry(a, b, c);
    // torii gate
    const tz = -6.2; for (const q of [1, -1]) { add(cy(.2, .25, 5, 20), red, q * 2.75, 2.5, tz, q * .035); add(cy(.3, .34, .5, 20), dark, q * 2.85, .25, tz); add(cy(.27, .27, .12, 20), dark, q * 2.66, 4.9, tz); }
    add(bx(7, .3, .3), red, 0, 3.95, tz); add(bx(.34, .85, .2), red, 0, 4.5, tz + .02); const pl = add(bx(.5, .66, .08), dark, 0, 4.5, tz + .16); pl.rotation.x = .06;
    const kas = (y, h, w, d, m) => { const sh = new THREE.Shape(); const n = 24; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; sh[i ? 'lineTo' : 'moveTo'](u * w, y + .34 * Math.pow(Math.abs(u), 2.6)); } for (let i = n; i >= 0; i--) { const u = i / n * 2 - 1; sh.lineTo(u * (w + .1), y + h + .42 * Math.pow(Math.abs(u), 2.6)); } const o = add(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }), m, 0, 0, tz - d / 2); return o; };
    kas(4.98, .26, 4.1, .42, red); kas(5.24, .17, 4.3, .58, dark);
    // sacred rope with paper streamers
    const rope = new THREE.CatmullRomCurve3([-2.6, -1.3, 0, 1.3, 2.6].map((x, i) => V(x, [3.62, 3.34, 3.25, 3.34, 3.62][i], tz + .22))); G.add(new THREE.Mesh(new THREE.TubeGeometry(rope, 40, .075, 8), new THREE.MeshStandardMaterial({ color: '#cdb27c', roughness: .9 })));
    const paper = new THREE.MeshStandardMaterial({ color: '#f4f1e8', roughness: .9, side: 2, emissive: '#24211d' }); for (const x of [-1.8, -.6, .6, 1.8]) for (let k = 0; k < 3; k++) add(new THREE.PlaneGeometry(.16, .2), paper, x + (k % 2 ? .07 : -.03), 3.12 - k * .17 + Math.abs(x) * .06, tz + .24, .25);
    // stone and paper lanterns
    const glow = (c, i) => new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i) });
    const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.25, 'rgba(255,255,255,.35)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); return this.haloT = new THREE.CanvasTexture(c); })();
    const ha = (x, y, z, c, k, o) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: c, blending: THREE.AdditiveBlending, depthWrite: false, opacity: o, fog: false })); p.position.set(x, y, z); p.scale.setScalar(k); s.add(p); return p; };
    for (const [x, z] of [[-4.4, -3.6], [4.4, -3.6], [-6.6, -6.4], [6.6, -6.4]]) { add(cy(.36, .42, .22, 6), stone, x, .11, z); add(cy(.13, .17, .85, 10), stone, x, .64, z); add(cy(.36, .2, .16, 6), stone, x, 1.12, z); add(cy(.2, .2, .34, 6), glow('#ffa24e', 2.1), x, 1.37, z); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; add(bx(.045, .36, .045), stone, x + Math.sin(a) * .23, 1.37, z + Math.cos(a) * .23); } add(new THREE.ConeGeometry(.54, .34, 6), stone, x, 1.7, z); add(new THREE.SphereGeometry(.08, 10, 8), stone, x, 1.9, z); ha(x, 1.37, z + .3, '#ff9240', 2, .3); }
    this.sway = []; for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1, x = u * 7.6, y = 3.1 + u * u * 1.3, z = -8.4; const g = new THREE.Group(); g.position.set(x, y + .4, z); const b = new THREE.Mesh(new THREE.SphereGeometry(.25, 14, 10).scale(1, 1.25, 1), glow(i % 2 ? '#ff5a30' : '#ffab55', 1.15)); b.position.y = -.4; const c1 = new THREE.Mesh(cy(.13, .13, .06, 12), dark), c2 = c1.clone(); c1.position.y = -.09; c2.position.y = -.71; g.add(b, c1, c2); G.add(g); this.sway.push(g); ha(x, y, z + .3, i % 2 ? '#ff5a30' : '#ff9d4a', 1.4, .2); }
    for (const q of [1, -1]) for (let i = 0; i < 9; i++) { add(cy(.07, .07, 1.05, 8), red, q * (5.1 + i * 1.05), .52, -9.4); if (i) add(bx(1.05, .08, .08), red, q * (4.6 + i * 1.05), .82, -9.4); }
    // blossom trees
    const blob = [], tr = r => (this.sd = ((this.sd || 5) * 16807) % 2147483647) / 2147483647 * r;
    for (const [bxx, bz, k] of [[-6.9, -4.6, 1], [7.1, -5, 1.1], [-9.6, -9, 1.3], [10, -10, 1.3]]) { const q = Math.sign(bxx); const c = new THREE.CatmullRomCurve3([V(bxx, -.1, bz), V(bxx - q * .1, 1.2 * k, bz), V(bxx + q * .35, 2.3 * k, bz - .1), V(bxx - q * .7, 3.5 * k, bz + .2)]); G.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, .17 * k, 8), wood)); G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(bxx + q * .3, 2.1 * k, bz), V(bxx + q * 1.1, 3 * k, bz), V(bxx + q * 1.5, 3.7 * k, bz)]), 10, .09 * k, 6), wood)); for (let i = 0; i < 260; i++) { const a = tr(6.283), e = Math.sqrt(tr(1)); const cc = [[-q * 1.1, 3.7], [q * 1.2, 3.9], [0, 4.5], [-q * 2, 3.3]][i % 4]; blob.push([bxx + (cc[0] + Math.cos(a) * e * 1.05) * k, (cc[1] + Math.sin(a) * e * .72) * k, bz + (tr(1.6) - .8) * k, tr(6.283), .3 + tr(.3)]); } }
    const lc = document.createElement('canvas'); lc.width = lc.height = 64; const lg = lc.getContext('2d'); lg.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { lg.save(); lg.translate(32, 32); lg.rotate(i * 1.2566); lg.beginPath(); lg.ellipse(0, -16, 10, 15, 0, 0, 7); lg.fill(); lg.restore(); } const lt = new THREE.CanvasTexture(lc);
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: lt, alphaTest: .5, side: 2 }), blob.length), o = new THREE.Object3D(); blob.forEach((b, i) => { o.position.set(b[0], b[1], b[2]); o.rotation.set(tr(1) - .5, tr(1) - .5, b[3]); o.scale.setScalar(b[4]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C('#f08cae').lerp(C('#6a2c55'), Math.min(1, tr(.75) + Math.max(0, 3.6 - b[1]) * .25)).multiplyScalar(.34)); }); G.add(im);
    // the hanging lamp
    const L = this.lampG = new THREE.Group(); L.position.set(0, 5.05, .5); const sh = new THREE.Mesh(new THREE.CylinderGeometry(.16, .62, .42, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#20242b', metalness: .9, roughness: .35, side: 2 })), bulb = new THREE.Mesh(new THREE.SphereGeometry(.17, 16, 12), glow('#ffd9a0', 7)); bulb.position.y = -.12; const wire = new THREE.Mesh(cy(.018, .018, 5), dark); wire.position.y = 2.6; L.add(sh, bulb, wire); s.add(L); this.lampH = ha(0, 4.95, .8, '#ffc27a', 2.4, .6);
  }
  volume() { // light you can see falling
    const mk = (r0, r1, h, k) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: this.fU.uT, uK: { value: k } }, vertexShader: 'varying vec3 vN, vV, vW; varying float vY; void main(){ vY = uv.y; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vec4 mv = viewMatrix * w; vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `varying vec3 vN, vV, vW; varying float vY; uniform float uT, uK; ${NOISE} void main(){ float e = abs(dot(normalize(vN), normalize(vV))); float a = pow(e, 2.6) * pow(vY, 1.35) * smoothstep(0., .12, vY); float n = .55 + .75 * fbm(vec2(vW.x * 1.3 + uT * .12, vW.y * .9 - uT * .16)) * (.7 + .5 * n2(vec2(atan(vW.x, vW.z) * 7., uT * .1))); gl_FragColor = vec4(vec3(1.,.76,.46) * a * n * uK, 1.); }` });
      const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 48, 1, true), m); o.position.set(0, 4.95 - h / 2, .5); o.renderOrder = 5; this.scene.add(o); return o; };
    this.vol = [mk(.45, 1.95, 4.95, .3), mk(.28, 1.05, 4.9, .3)];
    const n = 150, p = new Float32Array(n * 3), q = new Float32Array(n); for (let i = 0; i < n; i++) { const y = Math.random() * 4.6, r = (.4 + (4.8 - y) * .42) * Math.sqrt(Math.random()), a = Math.random() * 6.283; p.set([Math.cos(a) * r, y, .5 + Math.sin(a) * r], i * 3); q[i] = Math.random() * 6.283; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 1));
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: this.fU.uT, uP: this.dP = { value: 1 } }, vertexShader: 'attribute float q; uniform float uT, uP; varying float a; void main(){ vec3 p = position; p.y = mod(p.y - uT * .1 * (1. + sin(q)) , 4.6); p.x += sin(uT * .4 + q) * .25; p.z += cos(uT * .3 + q * 2.) * .2; a = .25 + .75 * pow(.5 + .5 * sin(uT * 1.7 + q * 3.), 4.); vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv; gl_PointSize = uP * 15. / -mv.z; }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.,.8,.52) * smoothstep(.5,0.,d) * a * .8, 1.); }' })); this.dust.frustumCulled = false; this.scene.add(this.dust);
  }
  petals() {
    const n = 90, g = new THREE.PlaneGeometry(.075, .05), ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.attributes.position = g.attributes.position; ig.attributes.uv = g.attributes.uv; const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); ig.setAttribute('r', new THREE.InstancedBufferAttribute(a, 4)); ig.instanceCount = n;
    const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({ side: 2, uniforms: { uT: this.fU.uT }, vertexShader: `attribute vec4 r; uniform float uT; varying vec2 u; varying float l; void main(){ u = uv; float t = uT * (.28 + r.w * .22); float y = 5. - mod(t + r.y * 5., 5.); vec3 c = vec3(mod(r.x * 14. + t * 1.1, 14.) - 7. + sin(t * 2. + r.z * 6.) * .35, y, -4.5 + r.z * 6.2); float a = t * 3. + r.x * 20., b = t * 2.3 + r.w * 9.; vec3 p = position; p.xy = mat2(cos(a),-sin(a),sin(a),cos(a)) * p.xy; p.yz = mat2(cos(b),-sin(b),sin(b),cos(b)) * p.yz; l = .45 + .55 * abs(sin(b)) + smoothstep(2.2,0.,length(c.xz)) * .7; gl_Position = projectionMatrix * viewMatrix * vec4(c + p, 1.); }`, fragmentShader: 'varying vec2 u; varying float l; void main(){ vec2 p = u - .5; if (length(p * vec2(1.,1.25)) > .5 || (u.x > .86 && abs(p.y) < .1)) discard; gl_FragColor = vec4(vec3(1.,.55,.70) * l * .75, 1.); }' })); m.frustumCulled = false; this.scene.add(m);
  }
  post() {
    const q = new THREE.PlaneGeometry(2, 2), vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', mk = (f, U) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: f, uniforms: U, depthTest: false, depthWrite: false });
    const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.a = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.b = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, o));
    this.mB = mk('varying vec2 u; uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1), float(i >> 1)) * 2. - 1.; vec3 s = min(texture2D(t, u + o * p).rgb, vec3(12.)); c += s * smoothstep(1.0, 2.6, max(s.r, max(s.g, s.b))); } gl_FragColor = vec4(c * .25, 1.); }', { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.mG = mk('varying vec2 u; uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = texture2D(t, u).rgb * .227; c += (texture2D(t, u + p * 1.385).rgb + texture2D(t, u - p * 1.385).rgb) * .316; c += (texture2D(t, u + p * 3.231).rgb + texture2D(t, u - p * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.mF = mk(`varying vec2 u; uniform sampler2D t, b1, b2; uniform float uT, uFl, uLn, uCh, uA, uD; uniform vec2 uC; ${NOISE}
      vec3 aces(vec3 x){ x *= .72; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main(){ vec2 d = u - uC; vec2 ch = d * uCh; vec3 c = vec3(texture2D(t, u + ch).r, texture2D(t, u).g, texture2D(t, u - ch).b); c += texture2D(b1, u).rgb * .26 + texture2D(b2, u).rgb * .4;
        c = aces(c); float l = dot(c, vec3(.3,.59,.11)); c = mix(vec3(l), c, 1.14); c = mix(c * vec3(.93,.98,1.09), c * vec3(1.05,1.,.95), smoothstep(.12,.7,l));
        vec2 e = d * vec2(uA, 1.); float r = length(e), an = atan(e.y, e.x); float ln = smoothstep(.62, .95, n2(vec2(an * 24., floor(uT * 24.) * 3.7))) * smoothstep(.22, .75, r); c = mix(c, vec3(1.), ln * uLn);
        c *= 1. - .5 * smoothstep(.35, 1.05, length((u - .5) * vec2(1.05,1.2))); c = mix(c, vec3(1.), uFl); c = mix(c, vec3(l) * vec3(.45,.5,.62), uD);
        c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1./2.4)) - .055, step(.0031308, c)); gl_FragColor = vec4(c + (h2(u * 900. + fract(uT)) - .5) * .018, 1.); }`, { t: { value: null }, b1: { value: null }, b2: { value: null }, uT: this.fU.uT, uFl: { value: 0 }, uLn: { value: 0 }, uCh: { value: 0 }, uA: { value: 1 }, uD: { value: 0 }, uC: { value: new THREE.Vector2(.5, .5) } });
    this.quad = new THREE.Mesh(q, this.mB); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
  }
  setTier(t) { this.tier = t; this.resize(this.w, this.h); }
  resize(w, h) {
    this.w = w; this.h = h; const cap = [1, 1.35, 1.75][this.tier], d = Math.min(devicePixelRatio || 1, cap); this.r.setPixelRatio(1); const W = Math.round(w * d), H = Math.round(h * d); this.r.setSize(W, H, false); this.W = W; this.H = H; this.dP.value = d * 2;
    this.a.samples = this.tier ? 4 : 0; this.a.dispose(); this.a.setSize(W, H); this.b.forEach((t, i) => t.setSize(Math.max(2, W >> (i < 2 ? 2 : 4)), Math.max(2, H >> (i < 2 ? 2 : 4)))); const k = [.4, .5, .62][this.tier]; this.rt.setSize(Math.round(W * k), Math.round(H * k)); this.cam.aspect = w / h; this.dirty = true;
  }
  ripple(x, z, k = 1) { const R = this.fU.uRip.value; R.unshift(R.pop()); R[0].set(x, z, this.time, k); }
  pass(m, t, to, px, py) { this.quad.material = m; m.uniforms.t.value = t; if (m.uniforms.p) m.uniforms.p.value.set(px, py); this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); }
  render(dt, real) {
    this.time += dt; this.fU.uT.value = this.time; const L = this.look, c = this.cam, T = this.time;
    this.sway.forEach((g, i) => g.rotation.z = Math.sin(T * 1.1 + i) * .06); const sw = Math.sin(T * .7) * .018; this.lampG.rotation.z = sw; this.vol.forEach(v => v.rotation.z = sw * .6);
    this.shake *= Math.exp(-real * 7.5); this.kick *= Math.exp(-real * 9); this.flash *= Math.exp(-real * 16); this.lines *= Math.exp(-real * 5); this.hit.intensity *= Math.exp(-real * 11);
    const s = this.shake, nx = (Math.sin(T * 71) + Math.sin(T * 113 + 1)) * .5 * s, ny = (Math.sin(T * 83 + 2) + Math.sin(T * 127)) * .5 * s, d = L.d * (1 - this.kick * .1);
    c.position.set(L.x + Math.sin(L.yaw) * d + nx * .12, L.h + ny * .1, Math.cos(L.yaw) * d); c.up.set(nx * .05, 1, 0); c.lookAt(L.x + nx * .1, L.y + ny * .1, 0); c.fov = L.fov || 32;
    c.setViewOffset(this.w, this.h, this.off[0] * this.w, this.off[1] * this.h, this.w, this.h); c.updateMatrixWorld();
    const r = this.r; r.info.reset();
    // planar reflection: the scene again, seen from under the floor
    const rc = this.rcam, dir = V(0, 0, -1).applyQuaternion(c.quaternion).add(c.position); rc.position.set(c.position.x, -c.position.y, c.position.z); rc.up.set(-c.up.x, 1, 0).normalize(); { const up = V(0, 1, 0).applyQuaternion(c.quaternion); rc.up.set(-up.x, up.y, -up.z); } rc.lookAt(dir.x, -dir.y, dir.z); rc.projectionMatrix.copy(c.projectionMatrix); rc.projectionMatrixInverse.copy(c.projectionMatrixInverse); rc.updateMatrixWorld();
    if (this.tier || !this.odd) this.tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
    if (this.tier || (this.odd = !this.odd)) { this.ground.visible = false; const li = this.linesHidden || (this.linesHidden = []); li.length = 0; this.scene.traverse(o => { if (o.userData.line && o.visible) { o.visible = false; li.push(o); } });
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, rc); this.ground.visible = true; li.forEach(o => o.visible = true); this.did = 1; } else this.did = 0; const au = r.shadowMap.autoUpdate; if (this.did) r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.a); r.clear(); r.render(this.scene, c); r.shadowMap.autoUpdate = au;
    const [b0, b1, b2, b3] = this.b; this.pass(this.mB, this.a.texture, b0, 1 / this.W, 1 / this.H); for (let i = 0; i < 2; i++) { this.pass(this.mG, b0.texture, b1, 1 / b0.width, 0); this.pass(this.mG, b1.texture, b0, 0, 1 / b0.height); }
    this.pass(this.mG, b0.texture, b2, 0, 0); for (let i = 0; i < 2; i++) { this.pass(this.mG, b2.texture, b3, 1 / b2.width, 0); this.pass(this.mG, b3.texture, b2, 0, 1 / b2.height); }
    const U = this.mF.uniforms; U.b1.value = b0.texture; U.b2.value = b2.texture; U.uFl.value = Math.min(.75, this.flash); U.uLn.value = Math.min(.85, this.lines); U.uCh.value = Math.min(.02, s * .004 + this.kick * .0025); U.uA.value = this.w / this.h; U.uD.value += ((this.dim || 0) - U.uD.value) * (1 - Math.exp(-real * 5));
    this.pass(this.mF, this.a.texture, null);
    // keep it smooth: step quality down when frames run long
    this.age += real; if (this.auto && this.age > 2.5 && real < .2) { this.ft += (real * 1000 - this.ft) * .04; if (this.ft > 25 && this.tier > 0) { this.setTier(this.tier - 1); this.age = 0; this.ft = 16; } }
  }
}
