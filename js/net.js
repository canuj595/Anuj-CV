// Two-player matches. Each phone runs its own fighter and shares only that fighter's state, so your own moves never wait for the network.
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, '').trim().slice(0, 14);
export const cleanName = clean;
const num = (v, lo, hi) => { v = +v; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0; };
export { num };
export class Net {
  constructor() { this.state = 'wait'; this.g = null; this.onlist = () => {}; }
  async init() {
    try { const own = !globalThis.claude?.use, r = own ? await (await import('./p2p.js')).p2pRoom() : await globalThis.claude.use('room'); if (!r) { this.state = 'off'; return; } this.room = r; const dead = () => { this.state = 'off'; this.onlist(); }; r.onPeers(() => this.onlist(), dead); r.onConnection(c => { if (this.state !== 'off') this.state = c ? 'on' : 'wait'; this.onlist(); }, dead); }
    catch { this.state = 'off'; } finally { this.onlist(); }
  }
  get p2p() { return !!this.room?.p2p; }
  hello(o) { this.room?.presence(o).catch(() => {}); }
  open() { if (!this.room) return []; return this.room.peers().filter(p => !p.sameTab && p.kind === 'viewer' && /^[A-Z]{4}$/.test(p.presence?.code || '')).map(p => ({ id: p.peer, name: clean(p.presence.n) || 'Fighter', c: num(p.presence.c, 0, 3) | 0, code: p.presence.code })); }
  online() { return this.room ? this.room.peers().filter(p => !p.sameTab && p.kind === 'viewer').length : 0; }
  me() { return this.g.peers().find(p => p.sameTab)?.peer; }
  async host(me, cb) {
    await this.leave(); const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.random() * 23 | 0]).join(''), g = this.g = await (this.room.p2p ? this.room.join(code.toLowerCase(), true) : this.room.join('clash-' + code.toLowerCase())); this.opp = null; this.role = 0;
    await g.presence({ role: 'h', ...me }); this.hello({ ...me, code });
    g.onPeers(ch => { if (this.g !== g) return; if (!this.opp) { const p = ch.peers.find(p => !p.sameTab && p.presence?.role === 'g'); if (p) { this.opp = p.peer; g.presence({ opp: p.peer }).catch(() => {}); this.hello({ code: null }); cb.start(this.info(p)); } } this.route(ch, cb); }, () => this.g === g && cb.lost()); return code;
  }
  async join(code, me, cb) {
    await this.leave(); const g = this.g = await this.room.join((this.room.p2p ? '' : 'clash-') + code.toLowerCase()); this.opp = null; this.role = 1; await g.presence({ role: 'g', ...me }); let done;
    const wait = new Promise((ok, no) => { done = { ok, no }; setTimeout(() => no(new Error('No match with that code is open. Check the code with your friend.')), 7000); });
    g.onPeers(ch => { if (this.g !== g) return; if (!this.opp) { const h = ch.peers.find(p => !p.sameTab && p.presence?.role === 'h'), id = this.me(); if (h?.presence.opp) { if (h.presence.opp === id) { this.opp = h.peer; done.ok(); cb.start(this.info(h)); } else if (id) done.no(new Error('That match already has two players.')); } } this.route(ch, cb); }, () => this.g === g && cb.lost());
    try { await wait; } catch (e) { await this.leave(); throw e; }
  }
  info(p) { return { name: clean(p.presence.n) || 'Fighter', c: num(p.presence.c, 0, 3) | 0 }; }
  route(ch, cb) { if (!this.opp) return; if (ch.left.some(p => p.peer === this.opp)) return cb.lost(); const p = [...ch.updated, ...ch.joined].find(p => p.peer === this.opp); if (p) { if (Array.isArray(p.presence.m) && this.role === 1) cb.match(p.presence.m); if (Array.isArray(p.presence.f)) cb.state(p.presence.f); } }
  send(o) { this.g?.presence(o).catch(() => {}); }
  async leave() { const g = this.g; this.g = null; this.opp = null; this.hello({ code: null }); if (g) await g.leave().catch(() => {}); }
}
