import { MOVES } from './roster.js';
import { num } from './net.js';
import { sound } from './audio.js';
const ACTS = ['idle', 'jump', 'p1', 'p2', 'p3', 'kick', 'air', 'sp', 'block', 'hit', 'fly', 'down', 'up', 'win', 'lose', 'dash', 'proud'], KIND = ['p1', 'p2', 'p3', 'kick', 'air', 'sp'], PH = ['intro', 'fight', 'ko', 'over'];
const EDGE = 4.5, FAR = 4.3, r2 = v => Math.round(v * 1000) / 1000, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FREE = new Set(['idle', 'block', 'dash']);

class Body { // one fighter's state; "remote" bodies follow what the other phone sends
  constructor(side, info, remote) { Object.assign(this, { side, ...info, remote, meter: 0, seq: 0, hid: 0, lastHit: 0, seen: 0, rdy: 0 }); this.reset(); }
  reset() { Object.assign(this, { x: this.side ? 1.25 : -1.25, y: 0, vx: 0, vy: 0, face: this.side ? -1 : 1, act: 'proud', t: 0, dealt: 0, stun: 0, landed: 0, inv: 0, bolt: null, combo: 0, comboT: 0, pred: 0, tx: this.side ? 1.25 : -1.25, power: 0, lastHit: 0, guard: 0 }); this.meter = Math.min(100, this.meter); }
  set(a) { this.act = a; this.t = 0; this.seq = (this.seq + 1) % 1e6; this.landed = 0; }
}

export class Match {
  constructor(o) { // o: {me, them, side, mode:'cpu'|'net', net, view, level}
    Object.assign(this, o); this.b = [0, 1].map(s => new Body(s, s === o.side ? o.me : o.them, o.mode === 'net' && s !== o.side)); this.my = this.b[o.side]; this.op = this.b[1 - o.side];
    this.host = o.mode === 'cpu' || o.side === 0; this.no = 1; this.round = 1; this.wins = [0, 0]; this.left = 60; this.stop = 0; this.slow = 0; this.acc = 0; this.sent = 0; this.tick = 0; this.heard = performance.now(); this.buf = { a: '', t: 0 }; this.ai = { t: 0, x: 0, g: 0 };
    this.phase = 'wait'; if (this.host) this.enter('intro');
  }
  get key() { return this.no * 10 + this.round; }
  hp(s) { return clamp(100 - this.b[1 - s].dealt, 0, 100); }
  enter(p, rw) {
    this.phase = p; this.pt = 0; const v = this.view;
    if (p === 'intro') { this.b.forEach(b => b.reset()); this.left = 60; this.said = 0; v.say(this.wins[0] + this.wins[1] === 2 ? 'Final round' : 'Round ' + this.round, 1.25); sound.taiko(1); }
    if (p === 'fight') { this.b.forEach(b => b.act === 'proud' && !b.remote && b.set('idle')); v.say('Fight!', .75, 1); sound.gong(); }
    if (p === 'ko') { this.rw = rw; const timeUp = this.b.every(b => b.dealt < 100); v.say(timeUp ? 'Time up' : rw < 0 ? 'Double K.O.' : 'K.O.', 1.7, 1); this.slow = timeUp ? 0 : 1.1; sound.gong(); this.b.forEach(b => b.bolt = null); }
    if (p === 'over') { this.rw = rw; v.over(this.wins[this.side] > this.wins[1 - this.side], this); }
    if (this.host && this.mode === 'net') this.net.send({ m: this.pack() });
  }
  pack() { return [this.key, PH.indexOf(this.phase), this.wins[0], this.wins[1], Math.ceil(this.left), this.rw ?? -1]; }
  onMatch(m) { // guest follows the host's round flow
    const [key, p, a, b, left, rw] = m.map(v => num(v, -1, 1e5)); this.heard = performance.now(); this.left = left; const no = Math.floor(key / 10), rd = key % 10, ph = PH[p]; if (!ph) return;
    if (key !== this.key || ph !== this.phase) { this.no = no; this.round = rd; this.wins = [a, b]; this.enter(ph, rw); this.view.hud(this); }
  }
  onState(f) {
    const o = this.op, now = performance.now(); this.heard = now; if (num(f[13], 0, 1e4) > o.rdy) { o.rdy = num(f[13], 0, 1e4); this.view.ready(this); } if (num(f[0], 0, 1e5) !== this.key) return;
    o.dealt = Math.max(o.dealt, num(f[9], 0, 400)); o.meter = num(f[10], 0, 100); o.tx = num(f[1], -EDGE, EDGE); o.ty = num(f[2], 0, 5); o.nvx = num(f[3], -12, 12); o.nvy = num(f[4], -20, 20);
    const act = ACTS[num(f[6], 0, ACTS.length - 1) | 0], seq = num(f[7], 0, 1e6);
    if (now > o.pred || ['hit', 'fly', 'down', 'block'].includes(act)) { o.face = f[5] < 0 ? -1 : 1; if (seq !== o.nseq || act !== o.act) { if (seq !== o.nseq) this.enterFx(o, act); o.act = act; o.seq = seq; o.t = num(f[8], 0, 5) + .03; } o.nseq = seq; }
    o.bolt = Array.isArray(f[12]) ? { x: num(f[12][0], -8, 8), d: f[12][1] < 0 ? -1 : 1 } : null;
    const h = f[11]; if (Array.isArray(h) && h[0] !== this.my.lastHit && num(h[0], 0, 1e6)) { this.my.lastHit = h[0]; const k = KIND[num(h[1], 0, 5) | 0]; if (this.phase === 'fight' || this.phase === 'ko') this.hurt(this.my, o, k, !!h[2]); }
  }
  enterFx(b, a) { const m = MOVES[a]; if (a === 'sp') sound.charge(); else if (m) sound.whoosh(m.heavy); if (a === 'jump') sound.whoosh(1); }
  press(a) { this.buf = { a, t: .16 }; }
  begin(b, a) { b.set(a); this.enterFx(b, a); const m = MOVES[a]; if (m && a !== 'air') b.vx = b.face * m.step; }

  control(b, o, inp, dt) {
    const dx = o.x - b.x, dir = Math.sign(dx) || 1, m = MOVES[b.act]; const want = this.phase === 'fight' && inp.buf.t > 0 ? inp.buf.a : ''; const use = () => { inp.buf.t = 0; };
    if (m?.next && b.landed && want === 'punch' && b.t > m.from) { use(); this.begin(b, m.next); return; } // chain on hit
    if (b.act === 'jump' && b.t > .06 && (want === 'punch' || want === 'kick')) { use(); this.begin(b, 'air'); return; }
    if (!FREE.has(b.act)) return; b.face = dir;
    if (this.phase !== 'fight') { b.vx *= .8; if (b.act !== 'idle') b.set('idle'); return; }
    if (b.guard > 0) { b.guard -= dt; b.vx *= Math.exp(-dt * 9); return; }
    if (want === 'special' && b.meter >= 100) { use(); b.meter = 0; this.begin(b, 'sp'); return; }
    if (want === 'punch') { use(); this.begin(b, 'p1'); return; } if (want === 'kick') { use(); this.begin(b, 'kick'); return; }
    if (inp.up) { b.set('jump'); this.enterFx(b, 'jump'); b.vy = 6.6; b.vx = inp.x * 3; return; }
    if (inp.block) { if (b.act !== 'block') b.set('block'); b.vx *= Math.exp(-dt * 16); return; }
    if (want.startsWith('dash')) { use(); b.set('dash'); b.vx = (want === 'dash+' ? 1 : -1) * 6.4; sound.whoosh(0); return; }
    if (b.act === 'dash') { if (b.t > .2) b.set('idle'); return; } if (b.act !== 'idle') b.set('idle');
    const sp = inp.x * (inp.x * dir > 0 ? 2.7 : 2.2); b.vx += (sp - b.vx) * (1 - Math.exp(-dt * 18));
  }
  physics(b, o, dt) {
    b.t += dt; b.inv = Math.max(0, b.inv - dt); if (b.comboT > 0 && (b.comboT -= dt) <= 0) b.combo = 0; const m = MOVES[b.act];
    if (b.y > 0 || b.vy > 0) { b.vy -= 17.5 * dt; b.y += b.vy * dt; if (b.y <= 0) { b.y = 0; b.vy = 0; if (b.act === 'fly') { b.set('down'); b.vx *= .35; this.view.land(b, 1); } else if (b.act === 'jump' || b.act === 'air') { b.set('idle'); this.view.land(b, .5); } } }
    else if (b.act === 'fly') b.set('down'); else if (b.act === 'air' && b.t > .1) b.set('idle');
    if (b.y === 0 && b.act !== 'idle' && b.act !== 'dash') b.vx *= Math.exp(-dt * (m ? 6 : 5.5));
    b.x += b.vx * dt;
    if (m && b.act !== 'air' && b.t >= m.dur) b.set('idle'); if (b.act === 'hit' && b.t > b.stun) b.set('idle');
    const dead = b.remote ? 0 : this.hp(b.side) <= 0; if (b.act === 'down' && b.t > .62 && !dead && this.phase === 'fight') { b.set('up'); b.inv = .75; } if (b.act === 'up' && b.t > .42) b.set('idle');
    if (Math.abs(b.x - o.x) < .66 && Math.abs(b.y - o.y) < 1.2 && b.act !== 'down' && o.act !== 'down') { const s = Math.sign(b.x - o.x) || (b.side ? 1 : -1); b.x = b.x + s * (.66 - Math.abs(b.x - o.x)) * (o.remote || Math.abs(o.x) > EDGE - .05 ? 1 : .5); }
    if (Math.abs(b.x - o.x) > FAR && b.act !== 'hit' && b.act !== 'fly') b.x = o.x + Math.sign(b.x - o.x) * FAR; b.x = clamp(b.x, -EDGE, EDGE);
    if (b.act === 'sp' && b.t >= .42 && !b.landed) { b.landed = 1; b.bolt = { x: b.x + b.face * .9, d: b.face }; sound.blast(); this.view.blast(b); }
    if (b.bolt) { b.bolt.x += b.bolt.d * 9.5 * dt; if (Math.abs(b.bolt.x) > 7) b.bolt = null; else if (Math.abs(b.bolt.x - o.x) < .5 && o.y < 1.05 && this.can(o)) { b.bolt = null; this.connect(b, o, 'sp'); } }
    if (m && m.reach && !b.landed && b.t >= m.st && b.t <= m.ac && this.can(o)) { const d = (o.x - b.x) * b.face; if (d > -.15 && d < m.reach && Math.abs(o.y - b.y) < (b.act === 'p3' ? 1.6 : 1.15)) { b.landed = 1; this.connect(b, o, b.act); } }
  }
  can(o) { return this.phase === 'fight' && !['down', 'up', 'proud'].includes(o.act) && o.inv <= 0 && !(o.act === 'fly' && o.y < .5 && o.vy < 0); }
  connect(a, d, k) { // the attacker decides what landed
    const m = MOVES[k], blk = d.act === 'block' && d.face === -Math.sign(d.x - a.x || a.face); a.combo = d.act === 'hit' || d.act === 'fly' ? a.combo + 1 : 1; a.comboT = 1; const scale = Math.max(.5, 1 - (a.combo - 1) * .08), dmg = blk ? m.dmg * .15 : m.dmg * scale;
    a.dealt = r2(a.dealt + dmg); if (k !== 'sp') a.meter = Math.min(100, a.meter + (blk ? 5 : 8 + m.dmg)); if (!blk && a.combo > 1) this.view.combo(a);
    a.out = [++a.hid, KIND.indexOf(k), blk ? 1 : 0]; if (d.remote) d.pred = performance.now() + 380; this.hurt(d, a, k, blk);
  }
  hurt(d, a, k, blk) {
    const m = MOVES[k], dir = Math.sign(d.x - a.x) || a.face, ko = this.hp(d.side) <= 0; if (!d.remote) d.meter = Math.min(100, d.meter + 7); d.bolt = null;
    if (blk && !ko) { d.vx = dir * 2.4; d.guard = .22; if (d.act !== 'block') d.set('block'); }
    else { d.face = -dir; if (m.up || ko || d.y > .1) { d.set('fly'); d.vy = ko ? 4.6 : m.up || 3; d.y = Math.max(d.y, .02); d.vx = dir * (ko ? 3.6 : m.kb); } else { d.set('hit'); d.stun = m.stun; d.vx = dir * m.kb; } }
    d.nseq = d.nseq ?? 0; this.stop = blk ? .05 : m.heavy ? .11 : .06; sound[blk ? 'block' : 'hit'](m.heavy); this.view.impact(a, d, k, blk, m, ko);
  }
  follow(b, dt) { // remote fighter: glide to the reported place, a little ahead to hide delay
    b.t += dt; if (b.comboT > 0 && (b.comboT -= dt) <= 0) b.combo = 0;
    if (performance.now() < b.pred) { if (b.y > 0 || b.vy > 0) { b.vy -= 17.5 * dt; b.y = Math.max(0, b.y + b.vy * dt); } b.x = clamp(b.x + b.vx * dt, -EDGE, EDGE); b.vx *= Math.exp(-dt * 5.5); return; }
    const k = 1 - Math.exp(-dt * 20); b.tx = clamp((b.tx ?? b.x) + (b.nvx || 0) * dt, -EDGE, EDGE); b.x += (b.tx - b.x) * k; b.vx = b.nvx || 0; if ((b.ty || 0) > 0 || b.y > .01) { b.nvy = (b.nvy || 0) - 17.5 * dt; b.ty = Math.max(0, (b.ty || 0) + b.nvy * dt); } b.y += ((b.ty || 0) - b.y) * (1 - Math.exp(-dt * 26)); if (b.y < .012 && !b.ty) b.y = 0; if (b.bolt) b.bolt.x += b.bolt.d * 9.5 * dt;
  }
  think(b, o, dt) { // computer opponent
    const a = this.ai, L = this.level, d = Math.abs(o.x - b.x), dir = Math.sign(o.x - b.x); a.buf ||= { a: '', t: 0 }; a.t -= dt; a.g -= dt; a.buf.t -= dt; a.up = 0; const threat = MOVES[o.act] && o.t < .25 && d < 1.6 || o.bolt && Math.abs(o.bolt.x - b.x) < 2;
    if (threat && !a.saw) { a.saw = 1; if (Math.random() < [.12, .38, .68][L]) { if (o.bolt && Math.random() < .5) a.up = 1; else a.g = .35; } } if (!threat) a.saw = 0;
    if (MOVES[b.act]?.next && b.landed && Math.random() < [.03, .12, .3][L]) a.buf = { a: 'punch', t: .15 };
    if (a.t <= 0) { a.t = [.42, .26, .14][L] * (.6 + Math.random()); const r = Math.random(); a.x = d > 1.15 ? (r < .82 ? dir : r < .9 ? 0 : -dir * .6) : r < .25 ? -dir : 0; if (b.meter >= 100 && d > 1 && r < .5) a.buf = { a: 'special', t: .2 }; else if (d < 1.05 && r < [.42, .66, .85][L]) a.buf = { a: Math.random() < .64 ? 'punch' : 'kick', t: .15 }; else if (d < 1.3 && r > .8) a.buf = { a: 'kick', t: .15 }; else if (d > 2.2 && r > .82) { if (Math.random() < .5) a.up = 1; else a.buf = { a: dir > 0 ? 'dash+' : 'dash-', t: .2 }; } }
    return { x: a.x, up: a.up, block: a.g > 0, buf: a.buf };
  }
  step(dt, inp) {
    this.buf.t -= dt; const me = this.my, o = this.op; me.power = me.meter >= 100 ? 1 : 0; o.power = o.meter >= 100 ? 1 : 0;
    this.control(me, o, { ...inp, buf: this.buf }, dt); this.physics(me, o, dt);
    if (o.remote) this.follow(o, dt); else { this.control(o, me, this.think(o, me, dt), dt); this.physics(o, me, dt); }
  }
  update(real, inp) {
    this.pt += real; this.slow = Math.max(0, this.slow - real); let dt = real * (this.slow > 0 ? .28 : 1);
    if (this.stop > 0) { this.stop -= real; dt *= .04; }
    this.acc = Math.min(.1, this.acc + dt); while (this.acc >= 1 / 60) { this.step(1 / 60, inp); inp.up = 0; this.acc -= 1 / 60; }
    if (this.host) this.referee(real); else if (this.phase === 'fight') this.left = Math.max(0, this.left - real);
    if (this.phase === 'ko' && this.pt > 1.35 && this.pt - real <= 1.35) this.b.forEach(b => { if (b.remote) return; const w = this.rw === b.side; if (w && b.y === 0) b.set('win'); else if (!w && b.act !== 'down' && b.act !== 'fly') b.set('lose'); });
    if (this.mode === 'net') this.share(real); return dt;
  }
  referee(real) {
    if (this.phase === 'intro' && this.pt > 1.7) this.enter('fight');
    else if (this.phase === 'fight') { const s = Math.ceil(this.left); this.left = Math.max(0, this.left - real); if (this.mode === 'net' && Math.ceil(this.left) !== s) this.net.send({ m: this.pack() }); const a = this.hp(0), b = this.hp(1); if (a <= 0 || b <= 0 || this.left <= 0) { const w = Math.abs(a - b) < .01 ? -1 : a > b ? 0 : 1; if (w < 0) { this.wins[0]++; this.wins[1]++; if (this.wins[0] >= 2 && this.wins[1] >= 2) this.wins = [1, 1]; } else this.wins[w]++; this.view.hud(this); this.enter('ko', w); } }
    else if (this.phase === 'ko' && this.pt > 3.9) { if (this.wins.some(w => w >= 2)) this.enter('over', this.wins[0] > this.wins[1] ? 0 : 1); else { this.round = Math.min(9, this.round + 1); this.enter('intro'); this.view.hud(this); } }
    else if (this.phase === 'over' && this.my.rdy === this.no && (this.mode === 'cpu' || this.op.rdy === this.no)) this.again();
  }
  again() { this.no++; this.round = 1; this.wins = [0, 0]; this.b.forEach(b => b.meter = 0); this.enter('intro'); this.view.hud(this); }
  share(real) {
    if ((this.sent -= real) > 0) return; this.sent = 1 / 31; const b = this.my; this.tick = (this.tick + 1) % 1000;
    this.net.send({ f: [this.key, r2(b.x), r2(b.y), r2(b.vx), r2(b.vy), b.face, ACTS.indexOf(b.act), b.seq, r2(b.t), b.dealt, Math.round(b.meter), b.out || 0, b.bolt ? [r2(b.bolt.x), b.bolt.d] : 0, b.rdy, this.tick] });
  }
}
