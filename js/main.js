import { ROSTER } from './roster.js';
import { sculpt, detail } from './sculpt.js';
import { Fighter3D } from './fighter3d.js';
import { Stage } from './stage.js';
import { FX } from './fx.js';
import { Match } from './game.js';
import { Net, cleanName } from './net.js';
import { sound } from './audio.js';

const $ = i => document.getElementById(i), Q = new URLSearchParams(location.search);
const store = { get(k, d) { try { return localStorage.getItem('torii-' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('torii-' + k, v); } catch { /* private mode */ } } };
const phone = matchMedia('(pointer:coarse)').matches; if (phone && (navigator.deviceMemory || 4) <= 4) detail.k = 1.22;
const stage = new Stage($('c')), fx = new FX(stage), net = new Net(); stage.auto = !Q.has('test'); if (Q.has('test')) stage.tier = +(Q.get('tier') || 0); else if (phone) stage.tier = 1;
let pick = +store.get('pick', 0) & 3, level = +store.get('level', 1) % 3 || 0, match = null, F = [], view = 'vLoad', hero = null, heroT = 0, busy = 0;
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r)));

/* ---------- layout ---------- */
const fit = () => { stage.resize(innerWidth, innerHeight); }; addEventListener('resize', fit); fit();
const tall = () => innerHeight > innerWidth;
function show(v) { view = v; for (const e of $('menu').children) e.hidden = e.id !== v; $('menu').hidden = !v; $('fight').hidden = !match; document.body.classList.toggle('fight', !!match); $('pad').hidden = $('quit').hidden = !!v; if (v) $('keys').hidden = true; else if (!phone) $('keys').hidden = false; }

/* ---------- menu ---------- */
$('ros').innerHTML = ROSTER.map((r, i) => `<button data-i="${i}" style="--a:${r.metal};--b:${r.cape};--g:${r.glow}">${r.name}</button>`).join('');
const marks = () => { for (const b of $('ros').children) b.setAttribute('aria-pressed', +b.dataset.i === pick); for (const b of $('lv').children) b.setAttribute('aria-pressed', +b.dataset.l === level); };
const setHero = () => { hero?.remove(); hero = new Fighter3D(ROSTER[pick]).addTo(stage.scene); heroT = 0; };
$('ros').onclick = e => { const b = e.target.closest('button'); if (!b) return; pick = +b.dataset.i; store.set('pick', pick); sound.start(); sound.ui(); marks(); setHero(); };
$('lv').onclick = e => { const b = e.target.closest('button'); if (!b) return; level = +b.dataset.l; store.set('level', level); sound.ui(); marks(); };
$('name').value = store.get('name', ''); $('name').oninput = () => { store.set('name', $('name').value); };
const me = () => ({ n: cleanName($('name').value) || 'Player', c: pick }), info = o => ({ name: o.n ?? o.name, c: o.c });
addEventListener('pointerdown', () => sound.start(), true); addEventListener('keydown', () => sound.start(), true);
$('mute').onclick = () => { const v = !sound.on; sound.toggle(v); $('mute').textContent = v ? 'Sound on' : 'Sound off'; $('mute').setAttribute('aria-pressed', !v); };

$('bCpu').onclick = () => { const o = (pick + 1 + (Math.random() * 3 | 0)) % 4; start({ mode: 'cpu', side: 0, me: info(me()), them: { name: ROSTER[o].name, c: o }, level }); };
const invited = () => /^#[A-Za-z]{4}$/.test(location.hash) && !globalThis.claude?.use ? location.hash.slice(1).toUpperCase() : '';
if (invited()) { $('bNet').textContent = 'Join your friend’s match'; $('bNet').className = 'go'; $('bCpu').className = 'go alt'; $('vHome').insertBefore($('bNet'), $('bCpu')); }
$('bNet').onclick = async () => { if (!cleanName($('name').value)) { $('name').focus(); $('name').placeholder = 'Your friend needs a name to see'; return; } show('vNet'); $('err').textContent = ''; net.hello(me()); lobby(); const c = invited(); if (c) { $('jc').value = c; history.replaceState(null, '', location.pathname + location.search); for (let i = 0; i < 40 && net.state === 'wait'; i++) await new Promise(r => setTimeout(r, 200)); if (net.state === 'on' && view === 'vNet') join(c); } };
function lobby() {
  if (view !== 'vNet') return; const L = net.open(), n = net.online(), off = net.state === 'off'; $('bHost').disabled = $('bJoin').disabled = net.state !== 'on' || busy;
  $('netMsg').textContent = off ? (globalThis.claude?.use ? 'Online matches on this page need both players signed in to Claude. You can play the computer without signing in.' : 'Could not load online play. Check your internet and reload.') : net.p2p ? 'Create a match and send the link to your friend. No login needed.' : net.state === 'wait' ? 'Connecting…' : L.length ? 'A friend is waiting. Tap to fight.' : n ? `${n} other ${n > 1 ? 'players are' : 'player is'} on this page. Create a match and it will show up for them.` : 'Create a match, then have your friend open this same page.';
  $('list').replaceChildren(...L.slice(0, 6).map(p => { const b = document.createElement('button'), s = document.createElement('span'), t = document.createElement('b'); s.textContent = `${p.name} · ${ROSTER[p.c].name}`; t.textContent = 'Fight'; b.append(s, t); b.onclick = () => join(p.code); return b; }));
}
net.onlist = lobby;
const cb = { start: o => { busy = 0; start({ mode: 'net', net, side: net.role, me: info(me()), them: o }); }, match: m => match?.onMatch(m), state: f => match?.onState(f), lost: () => { if (!match || match.mode !== 'net') return; const n = match.op.name; end(); show('vNet'); $('err').textContent = `${n} left the match.`; lobby(); } };
async function join(code) { code = code.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(code)) { $('err').textContent = 'A match code is four letters.'; return; } if (busy) return; busy = 1; $('err').textContent = 'Joining…'; lobby(); try { await net.join(code, me(), cb); $('err').textContent = ''; } catch (e) { $('err').textContent = e.code ? 'Could not join. Try again in a moment.' : e.message; } busy = 0; lobby(); }
$('bJoin').onclick = () => join($('jc').value); $('jc').onkeydown = e => { if (e.key === 'Enter') join($('jc').value); };
$('bHost').onclick = async () => { if (busy) return; busy = 1; $('err').textContent = ''; lobby(); try { const c = await net.host(me(), cb); if (!match) { $('code').textContent = c; $('bCopy').textContent = net.p2p ? 'Send link' : 'Copy code'; if (net.p2p) $('wMsg').textContent = 'Send your friend the link, or have them open this page and enter this code. Keep this page open until they join.'; show('vWait'); } } catch { $('err').textContent = 'Could not open a match. Try again in a moment.'; } busy = 0; lobby(); };
$('bCopy').onclick = async () => { if (net.p2p) { const url = location.href.split('#')[0] + '#' + $('code').textContent; if (navigator.share) { try { await navigator.share({ title: 'Torii Clash', text: 'Fight me in Torii Clash', url }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(url); $('bCopy').textContent = 'Link copied'; } catch { $('bCopy').textContent = 'Share the code'; } return; } try { await navigator.clipboard.writeText($('code').textContent); $('bCopy').textContent = 'Copied'; } catch { $('bCopy').textContent = 'Copy it by hand'; } };
document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { const w = view === 'vWait'; if (w) net.leave(); show(w ? 'vNet' : 'vHome'); lobby(); });
$('bLeave').onclick = $('quit').onclick = () => { const n = match?.mode === 'net'; if (n) net.leave(); end(); show(n ? 'vNet' : 'vHome'); lobby(); };
$('bAgain').onclick = () => { if (!match) return; match.my.rdy = match.no; $('bAgain').disabled = true; if (match.mode === 'net') $('oS').textContent = `Waiting for ${match.op.name}…`; };

/* ---------- what the fight shows ---------- */
let sayT; const say = (t, d) => { const s = $('say'); s.textContent = t; s.classList.remove('on'); void s.offsetWidth; s.style.setProperty('--d', d + 's'); s.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => s.classList.remove('on'), d * 1000); };
const mem = {}, put = (k, v, f) => { if (mem[k] !== v) { mem[k] = v; f(v); } };
const V = {
  say,
  hud(m) { for (const s of [0, 1]) { const p = $('p' + s), n = m.b[s]; p.querySelector('span').textContent = n.name; p.querySelectorAll('.nm i').forEach((e, i) => e.classList.toggle('w', m.wins[s] > i)); } if (m.phase !== 'over' && view === 'vOver') show(''); },
  over(win, m) { $('oT').textContent = win ? 'Victory' : 'Defeat'; $('oS').textContent = `${m.b[m.wins[0] > m.wins[1] ? 0 : 1].name} wins ${Math.max(...m.wins)} to ${Math.min(...m.wins)}`; $('bAgain').disabled = false; show('vOver'); },
  ready(m) { if (m.phase === 'over' && m.my.rdy !== m.no) $('oS').textContent = `${m.op.name} wants a rematch`; },
  combo(a) { const c = $('cb'); c.textContent = `${a.combo} hits`; c.style.left = a.side ? '' : '16px'; c.style.right = a.side ? '16px' : ''; c.style.transform = 'scale(1.25)'; c.classList.add('on'); clearTimeout(this.ct); this.ct = setTimeout(() => c.classList.remove('on'), 900); requestAnimationFrame(() => c.style.transform = ''); },
  impact(a, d, k, blk, m, ko) { const dir = Math.sign(d.x - a.x) || 1, y = d.y + ({ kick: 1.3, p3: 1.5, sp: 1.3, air: 1.4 }[k] || 1.42); fx.impact(d.x - dir * .26, y, dir, ROSTER[a.c].glow, ko ? 2 : m.heavy || 0, blk); if (!blk) F[d.side].flash = m.heavy ? .4 : .25; if (phone && match.mode && navigator.vibrate && d.side === match.side) try { navigator.vibrate(m.heavy ? 40 : 15); } catch { /* not supported */ } },
  land(b, k) { fx.splash(b.x, k); sound.land(); if (k === 1) stage.shake = Math.max(stage.shake, .4); },
  blast(b) { stage.shake = .5; stage.kick = .5; fx.spark(b.x + b.face * .7, 1.3, .1, b.face, 24, ROSTER[b.c].glow, .9); }
};
async function start(o) {
  hero?.remove(); hero = null; F.forEach(f => f.remove()); F = []; o.me.c &= 3; o.them.c &= 3;
  match = new Match({ ...o, view: V }); for (const b of match.b) F.push(new Fighter3D(ROSTER[b.c]).addTo(stage.scene));
  document.documentElement.style.setProperty('--me', ROSTER[match.b[0].c].glow); document.documentElement.style.setProperty('--them', ROSTER[match.b[1].c].glow); for (const k in mem) delete mem[k]; Object.assign(inp, { x: 0, up: 0, block: 0 }); show(''); V.hud(match); sound.music(1); stage.age = 0;
}
function end() { match = null; sound.music(0); F.forEach(f => f.remove()); F = []; fx.setBolt(0); fx.setBolt(1); $('net').textContent = ''; stage.dim = 0; setHero(); }

/* ---------- controls ---------- */
const inp = { x: 0, up: 0, block: 0 }; let tapDir = 0, tapT = 0, lastX = 0;
const move = x => { const d = Math.abs(x) > .5 ? Math.sign(x) : 0; if (d && !lastX) { const n = performance.now(); if (d === tapDir && n - tapT < 290) match?.press(d > 0 ? 'dash+' : 'dash-'); tapDir = d; tapT = n; } lastX = d; inp.x = x; };
{ const st = $('stick'), nub = $('nub'), base = $('base'); let id = null, armed = 1; const upd = e => { const r = base.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } nub.style.transform = `translate(${x * 38}px,${y * 38}px)`; move(Math.abs(x) < .28 ? 0 : x); if (y < -.62) { if (armed) { inp.up = 1; armed = 0; } } else if (y > -.4) armed = 1; };
  const off = e => { if (e.pointerId !== id) return; id = null; armed = 1; nub.style.transform = ''; move(0); }; st.onpointerdown = e => { e.preventDefault(); id = e.pointerId; try { st.setPointerCapture(id); } catch { /* fine */ } upd(e); }; st.onpointermove = e => { if (e.pointerId === id) upd(e); }; st.onpointerup = st.onpointercancel = off; }
for (const b of document.querySelectorAll('.bt')) { const a = b.dataset.a; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* fine */ } b.classList.add('dn'); if (a === 'block') inp.block = 1; else match?.press(a); }; b.onpointerup = b.onpointercancel = () => { b.classList.remove('dn'); if (a === 'block') inp.block = 0; }; }
addEventListener('contextmenu', e => { if (match) e.preventDefault(); });
const keys = new Set(), KM = { KeyJ: 'punch', KeyK: 'kick', KeyI: 'special', Space: 'special' };
const kx = () => move((keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0));
addEventListener('keydown', e => { if (!match || view || e.target.tagName === 'INPUT' || e.repeat) return; if (/^(Key[ADWJKLI]|Arrow|Space)/.test(e.code)) e.preventDefault(); $('pad').classList.add('kb'); $('keys').hidden = false; keys.add(e.code); kx(); if (e.code === 'KeyW' || e.code === 'ArrowUp') inp.up = 1; if (e.code === 'KeyL') inp.block = 1; if (KM[e.code]) match.press(KM[e.code]); });
addEventListener('keyup', e => { keys.delete(e.code); if (!match) return; kx(); if (e.code === 'KeyL') inp.block = 0; });
addEventListener('blur', () => { keys.clear(); inp.block = 0; move(0); }); if (!phone) { $('pad').classList.add('kb'); $('keys').hidden = false; } addEventListener('touchstart', () => { $('pad').classList.remove('kb'); $('keys').hidden = true; }, { passive: true });

/* ---------- frame ---------- */
const L = stage.look, ease = (k, v, dt, r = 7) => { L[k] += (v - L[k]) * (1 - Math.exp(-dt * r)); };
function camera(dt) {
  const T = tall(); L.fov = T ? 38 : 30; const th = Math.tan(L.fov * Math.PI / 360), as = innerWidth / innerHeight;
  if (match) {
    const [a, b] = match.b, sep = Math.abs(a.x - b.x), mid = clampX((a.x + b.x) / 2, as), top = Math.max(a.y, b.y); let d = Math.max((sep / 2 + (T ? .72 : 1.15)) / (th * as), T ? 5.6 : 4.5), y = T ? 1.0 : 1.12 + top * .25, x = mid, yaw = Math.sin(stage.time * .23) * .05;
    if (match.phase === 'intro') { d *= 1 + .12 * Math.max(0, 1 - match.pt / 1.4); yaw += .5 * Math.max(0, 1 - match.pt / 1.5); }
    if ((match.phase === 'ko' && match.pt > 1.4) || match.phase === 'over') { const w = match.b[match.rw >= 0 ? match.rw : 0]; x = w.x; d = T ? 5.2 : 3.6; y = T ? .82 : 1.22; yaw = w.side ? .4 : -.4; } else if (match.slow > 0) { d *= .8; yaw += .22; }
    ease('x', x, dt); ease('d', d, dt, 6); ease('y', y, dt, 6); ease('h', y + (T ? .55 : .32), dt, 6); ease('yaw', yaw, dt, 4); const over = view === 'vOver'; stage.off[0] += ((over && !T ? .2 : 0) - stage.off[0]) * .08; stage.off[1] += ((T ? .1 : 0) - stage.off[1]) * .1;
  } else { ease('x', 0, dt); ease('d', T ? 5.9 : 4.3, dt, 5); ease('y', T ? 1.0 : 1.05, dt, 5); ease('h', T ? 1.25 : 1.2, dt, 5); ease('yaw', Math.sin(stage.time * .3) * .1, dt, 3); stage.off[0] += ((T ? 0 : .22) - stage.off[0]) * .1; stage.off[1] += ((T ? .2 : 0) - stage.off[1]) * .1; }
}
const clampX = (x, as) => Math.max(-3.2, Math.min(3.2, x));
function paint(m) {
  for (const s of [0, 1]) { const p = $('p' + s), h = m.hp(s) / 100; put('h' + s, h, v => { p.querySelectorAll('.bar *').forEach(e => e.style.transform = `scaleX(${v})`); p.classList.toggle('low', v < .28); }); put('m' + s, Math.round(m.b[s].meter), v => { const e = p.querySelector('.mt'); e.firstChild.style.transform = `scaleX(${v / 100})`; e.classList.toggle('full', v >= 100); }); }
  put('t', Math.ceil(m.left), v => $('tm').textContent = v); put('r', m.my.meter >= 100, v => $('kS').classList.toggle('rdy', v));
  if (m.mode === 'net') { const q = performance.now() - m.heard; put('n', q > 2500, v => $('net').textContent = v ? `Waiting for ${m.op.name}…` : ''); if (q > 25000) cb.lost(); }
}
let last = performance.now();
export function tick(real) {
  let dt = real; if (match) {
    dt = match.update(real, inp); if (!match) return; paint(match);
    match.b.forEach((b, i) => { F[i].update(dt, { act: b.act, t: b.t, seq: b.seq, x: b.x, y: b.y, vx: b.vx, face: b.face, power: b.act === 'sp' ? 2 : b.power * .5, yaw: (b.act === 'win') ? (b.face > 0 ? .75 : -.75) : undefined }); if (b.act === 'sp' && b.t < .42) { const h = F[i].hand(b.face > 0 ? -1 : 1, tmp); fx.charge(h.x, h.y, h.z, ROSTER[b.c].glow); } fx.setBolt(i, b.bolt, b.bolt?.x, 1.28, b.bolt?.d, ROSTER[b.c].glow); });
  } else if (hero) { heroT += dt; hero.update(dt, { act: heroT < .75 ? 'p3' : heroT < 1.6 ? 'block' : 'proud', t: heroT < .75 ? Math.max(0, heroT - .15) : .3, seq: 1, x: 0, y: 0, face: 1, yaw: .72, power: .4 }); }
  camera(real); fx.update(dt); stage.render(dt, real);
}
const tmp = stage.look.v = new stage.cam.position.constructor();
const loop = n => { requestAnimationFrame(loop); const real = Math.min(.05, (n - last) / 1000); if (real <= 0) return; last = n; if (!Q.has('manual')) tick(real); };
if (Q.has('test')) window.__g = { get m() { return match; }, inp, tick, stage, V, start, F: () => F };

(async () => {
  marks(); const bar = $('load').firstElementChild; await frame(); await frame(); bar.style.width = '30%'; await frame(); sculpt(ROSTER[pick]); bar.style.width = '80%'; await frame(); setHero(); last = performance.now(); requestAnimationFrame(loop); await frame(); show('vHome'); net.init();
  for (const r of ROSTER) { await new Promise(k => setTimeout(k, 250)); if (!match) sculpt(r); }
})().catch(e => { console.error(e); $('vLoad').querySelector('p').textContent = 'This browser could not start the 3D arena. Try the latest Chrome or Safari.'; });
