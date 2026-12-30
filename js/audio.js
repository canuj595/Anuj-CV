// All sound is synthesised, so there is nothing to download.
let ac, out, nb, on = true, mus;
export const sound = {
  get on() { return on; },
  start() { if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? .7 : 0; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch { ac = null; } },
  toggle(v) { on = v; if (out) out.gain.setTargetAtTime(on ? .7 : 0, ac.currentTime, .02); },
  noise(f, q, g, t, type = 'bandpass', f2, at = 0) { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(), n = ac.currentTime + at; s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, n); if (f2) b.frequency.exponentialRampToValueAtTime(f2, n + t); b.Q.value = q; v.gain.setValueAtTime(g, n); v.gain.exponentialRampToValueAtTime(.001, n + t); s.connect(b); b.connect(v); v.connect(out); s.start(n, Math.random() * .5); s.stop(n + t + .02); },
  tone(f, f2, g, t, type = 'sine', at = 0) { if (!ac) return; const o = ac.createOscillator(), v = ac.createGain(), n = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), n + t); v.gain.setValueAtTime(g, n); v.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(v); v.connect(out); o.start(n); o.stop(n + t + .02); },
  whoosh(h) { this.noise(h ? 500 : 900, 1.2, .22, h ? .2 : .12, 'bandpass', h ? 1700 : 2400); },
  hit(h) { this.tone(h ? 150 : 200, 42, h ? .95 : .6, h ? .26 : .14); this.noise(h ? 1500 : 2400, .7, h ? .75 : .45, h ? .16 : .08, 'lowpass', 300); if (h) { this.noise(5200, 2, .2, .22, 'bandpass', 3000); this.tone(1900, 1500, .06, .3, 'triangle'); } },
  block() { this.tone(1450, 1380, .13, .28, 'triangle'); this.tone(2310, 2250, .07, .34, 'triangle'); this.noise(4200, 3, .3, .07); },
  charge() { this.tone(110, 720, .16, .4, 'sawtooth'); this.noise(300, 2, .16, .4, 'bandpass', 3600); },
  blast() { this.noise(3200, .6, .55, .5, 'lowpass', 260); this.tone(420, 55, .45, .45, 'sawtooth'); },
  land() { this.noise(700, .7, .25, .13, 'lowpass', 200); }, ui() { this.tone(520, 780, .1, .07, 'triangle'); },
  taiko(g = .8, at = 0) { this.tone(130, 46, g, .5, 'sine', at); this.noise(500, .8, g * .35, .06, 'lowpass', 180, at); },
  gong() { for (const [f, g] of [[98, .4], [147, .22], [233, .15], [311, .1], [418, .06]]) this.tone(f, f * .985, g, 2.6); this.taiko(.9); },
  music(play) { clearInterval(mus); if (!play) return; let i = 0; const B = [1, 0, 0, .35, .6, 0, .35, 0, .9, 0, .35, .35, .6, 0, .5, .35], S = [220, 261.6, 293.7, 329.6, 392, 440]; mus = setInterval(() => { if (!ac || document.hidden) return; const k = i++ % 16; if (B[k]) this.taiko(B[k] * .24); if (i % 64 > 30 && k % 4 === 2 && Math.random() < .75) { const f = S[Math.random() * 6 | 0]; this.tone(f, f * .992, .05, .5, 'triangle'); this.tone(f * 2, f * 1.99, .018, .3, 'sawtooth'); } }, 165); }
};
