// Direct phone-to-phone matches for the hosted copy: no account, just a link or code. Same calls as the Claude room.
const PRE = 'torii-clash-v1-', say = t => new Error(t);
const lib = () => globalThis.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = ok; s.onerror = () => no(say('offline')); document.head.append(s); });
export async function p2pRoom() {
  await lib(); const opt = globalThis.__peer || {};
  return {
    p2p: true, presence: async () => {}, peers: () => [], onPeers: () => () => {}, onConnection: f => { setTimeout(() => f(true)); return () => {}; },
    join(name, hosting) {
      return new Promise((ok, no) => {
        const peer = hosting ? new Peer(PRE + name, opt) : new Peer(opt), P = new Map(), conns = new Map(), hs = []; let mine = {}, seq = 0, done = 0, beat, gone = 0;
        const me = () => ({ peer: peer.id, sameTab: true, kind: 'viewer', presence: mine }), all = () => [me(), ...P.values()], fire = c => hs.slice().forEach(h => h({ peers: all(), joined: [], left: [], updated: [], ...c }));
        const post = () => { const d = { s: ++seq, p: mine }; for (const c of conns.values()) if (c.open && (c.dataChannel?.bufferedAmount || 0) < 16384) try { c.send(d); } catch { /* closing */ } };
        const room = { name, peers: all, connected: () => !gone, async presence(x) { mine = { ...mine, ...x }; for (const k in mine) if (mine[k] === null) delete mine[k]; post(); }, onPeers(h) { hs.push(h); setTimeout(() => h({ peers: all(), joined: all(), left: [], updated: [] })); return () => {}; }, onConnection: () => () => {}, async leave() { gone = 1; hs.length = 0; clearInterval(beat); conns.forEach(c => c.close()); setTimeout(() => peer.destroy(), 200); } };
        const ready = () => { if (done) return; done = 1; clearTimeout(limit); beat = setInterval(post, 300); ok(room); };
        const fail = t => { if (done) return; done = 1; clearTimeout(limit); gone = 1; peer.destroy(); no(say(t)); };
        const limit = setTimeout(() => fail('Could not connect. Check both phones are online, or try the same Wi-Fi.'), 16000);
        const wire = c => {
          if (conns.size > 4) return c.close(); let last = 0; const drop = () => { conns.delete(c.peer); const o = P.get(c.peer); P.delete(c.peer); if (o) fire({ left: [o] }); };
          c.on('open', () => { conns.set(c.peer, c); post(); if (!hosting) ready(); });
          c.on('data', d => { if (!d || !(d.s > last) || typeof d.p !== 'object' || !d.p) return; last = d.s; const o = { peer: c.peer, sameTab: false, kind: 'viewer', presence: d.p }, nu = !P.has(c.peer); P.set(c.peer, o); fire(nu ? { joined: [o] } : { updated: [o] }); });
          c.on('close', drop); c.on('error', drop); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') drop(); });
        };
        peer.on('open', () => { if (hosting) ready(); else wire(peer.connect(PRE + name, { serialization: 'json', reliable: false })); });
        if (hosting) peer.on('connection', wire); peer.on('disconnected', () => { if (!gone && hosting && !conns.size) setTimeout(() => { if (!gone && !peer.destroyed) peer.reconnect(); }, 800); });
        peer.on('error', e => fail(e.type === 'peer-unavailable' ? 'No match with that code is open. Ask your friend to create it again.' : 'Could not reach the match server. Check your internet and try again.'));
      });
    }
  };
}
