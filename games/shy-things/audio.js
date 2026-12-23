/* Shy Things: every sound is made here, from oscillators and noise. */
(function (root) {
'use strict';
let ac = null, out = null, hiss = null;
const A = {on: true, quiet: 1};
A.wake = () => {
  try {
    if (!ac) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      ac = new (root.AudioContext || root.webkitAudioContext)();
      out = ac.createDynamicsCompressor(); out.connect(ac.destination);
      hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume();
  } catch {}
};
function chain(vol, dur, when, pan) {
  const v = ac.createGain(), t = ac.currentTime + when; vol *= A.quiet;
  v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + .003); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
  if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); v.connect(p); p.connect(out); } else v.connect(out);
  return [v, t];
}
function tone(f, vol, dur, {when = 0, type = 'sine', to = 0, pan = 0} = {}) {
  if (!ac || !A.on) return; const [v, t] = chain(vol, dur, when, pan), o = ac.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); o.connect(v); o.start(t); o.stop(t + dur + .02);
}
function noise(f, vol, dur, {when = 0, q = 1, type = 'bandpass', to = 0, pan = 0} = {}) {
  if (!ac || !A.on) return; const [v, t] = chain(vol, dur, when, pan), n = ac.createBufferSource(), b = ac.createBiquadFilter();
  n.buffer = hiss; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur); n.connect(b); b.connect(v); n.start(t, Math.random() * .5); n.stop(t + dur + .02);
}
/* one step. near: 0 = centred, 1 = at the edge of the dark; pitch climbs with it */
const STEP = {
  c(u, pan) { tone(1050 * u, .34, .09, {pan}); tone(2890 * u, .16, .06, {pan}); noise(5200, .1, .02, {pan}); },
  p(u, pan) { tone(300 * u, .5, .11, {type: 'triangle', pan}); tone(780 * u, .22, .06, {pan}); noise(6200, .14, .09, {when: .05, pan}); },
  f(u, pan) { tone(1560 * u, .2, .22, {pan}); tone(2330 * u, .16, .16, {pan}); tone(1560 * u, .12, .14, {when: .08, pan}); },
  k(u, pan) { tone(620 * u, .3, .12, {type: 'triangle', pan}); tone(3100 * u, .1, .08, {pan}); noise(4200 * u, .16, .12, {when: .03, q: 4, pan}); },
  g(u, pan) { noise(360 * u, .75, .12, {q: 1.4, pan}); tone(150 * u, .4, .1, {pan}); tone(420 * u, .12, .07, {when: .02, pan}); },
  s(u, pan) { for (const w of [0, .07, .14, .21]) tone((430 + w * 260) * u, .2, .05, {when: w, type: 'triangle', pan}); noise(1300 * u, .1, .26, {q: 2, pan}); },
  t(u, pan) { tone(2100 * u, .22, .05, {pan}); tone(2100 * u, .2, .05, {when: .1, pan}); tone(3900 * u, .08, .04, {pan}); }
};
A.step = (k, near, pan) => (STEP[k] || STEP.t)(1 + near * near * .95, pan);
A.bump = () => { tone(1500, .22, .14); tone(330, .3, .1, {type: 'triangle'}); };
A.rattle = b => { for (const w of [0, .07, .12]) noise(1700 + b * 330, .32, .045, {when: w, q: 3}); };
A.light = () => { noise(2600, .55, .34, {to: 6500, q: .8}); noise(420, .4, .7, {when: .22, q: .6, to: 180}); };
A.out = () => noise(900, .5, .35, {to: 160, q: .7});
A.turn = b => { tone(190 + b * 14, .3, .22, {type: 'sawtooth', to: 240 + b * 14}); noise(900, .14, .2, {q: 5, to: 1300}); };
A.whisper = b => { for (const w of [0, .1, .18, .3]) noise(2400 + (w * 9000 + b * 700) % 1800, .16, .08, {when: w, q: 2.4}); };
A.swap = () => { tone(740, .22, .3); tone(554, .22, .4, {when: .12}); tone(740, .16, .5, {when: .24}); };
A.caught = () => { tone(1760, .34, .3); tone(1865, .3, .32); tone(2640, .2, .2, {when: .015}); noise(3500, .25, .04); };
A.settle = () => { tone(523, .22, .7); tone(784, .14, .9, {when: .06}); };
A.breath = () => noise(700, .07, .4, {to: 300, q: .5});
A.tap = () => tone(880, .08, .05);
A.stamp = () => { tone(110, .6, .16, {type: 'triangle'}); noise(500, .3, .08); };
A.mew = () => { tone(620, .12, .34, {type: 'triangle', to: 480}); };
A.win = (root = 0) => { const k = Math.pow(2, [0, 2, -3, 4, -1, 5, 1, -2][root % 8] / 12);[[659, 0], [831, .28], [988, .56], [831, .9], [1319, 1.2]].forEach(([f, w]) => { tone(f * k, .24, 1.6, {when: w}); tone(f * k * 2.76, .06, .7, {when: w}); }); };
A.clock = b => tone(b % 2 ? 900 : 1100, .05, .04);
root.Sound = A;
})(self);
