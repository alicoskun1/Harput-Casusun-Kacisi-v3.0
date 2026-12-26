/* =====================================================================
   SES.JS — Bütün sesler ve müzik anında üretilir (ses dosyası yok).
   Müzik: Hicaz dizisinde saz benzeri tel + davul.
   ===================================================================== */
const Ses = (() => {
  let c, ana, muz, efe, ort, dur = false, uyku = false, dz = [0.8, 0.7, 0.8], gur, mod = '', sonraki = 0, adimNo = 0, uzunNo = 0, kalpT = 0; const tel = {};
  const kok = 146.83, hicaz = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16, 17, 19]; // Re Hicaz
  function baslat() {
    if (c) { if (c.state === 'suspended' && !uyku) c.resume(); return; }
    try { c = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    ana = c.createGain(); const k = c.createDynamicsCompressor(); ana.connect(k); k.connect(c.destination);
    muz = c.createGain(); efe = c.createGain(); ort = c.createGain(); ort.gain.value = dur ? 0 : 1; muz.connect(ana); efe.connect(ana); ort.connect(efe); duzey(...dz, true);
    const n = c.sampleRate * 2; gur = c.createBuffer(1, n, c.sampleRate); const d = gur.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // yankı
    const yb = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = yb.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
    const y = c.createConvolver(); y.buffer = yb; const yg = c.createGain(); yg.gain.value = 0.28; efe.connect(y); muz.connect(y); y.connect(yg); yg.connect(ana);
    // rüzgâr
    const r = c.createBufferSource(); r.buffer = gur; r.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 280; f.Q.value = 0.6; const g = c.createGain(); g.gain.value = 0.05; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.11; lg.gain.value = 0.028; l.connect(lg); lg.connect(g.gain); l.start(); r.connect(f); f.connect(g); g.connect(ort); r.start();
  }
  // ses düzeyleri 0..1; kulağın algısına yakın olsun diye üslü
  function duzey(a, m, e, hemen) { dz = [a, m, e]; if (!c) return; const v = [0.85 * Math.pow(a / 0.8, 1.6), 0.5 * Math.pow(m / 0.7, 1.6), 0.9 * Math.pow(e / 0.8, 1.6)]; [ana, muz, efe].forEach((g, i) => { g.gain.cancelScheduledValues(T()); if (hemen) g.gain.value = v[i]; else g.gain.setTargetAtTime(v[i], T(), 0.03); }); }
  const T = () => (c ? c.currentTime : 0);
  function zarf(g, t, a, z, ust) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(ust, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + z); }
  function ton(f, z, ust, tip = 'sine', f2, t = T(), hedef = efe) { if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = tip; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + z); zarf(g, t, 0.006, z, ust); o.connect(g); g.connect(hedef); o.start(t); o.stop(t + z + 0.1); }
  function hisir(z, ust, f1, f2, q = 0.8, tip = 'lowpass', a = 0.004, t = T(), hedef = efe) { if (!c) return; const s = c.createBufferSource(); s.buffer = gur; s.loop = true; const b = c.createBiquadFilter(), g = c.createGain(); b.type = tip; b.Q.value = q; b.frequency.setValueAtTime(f1, t); b.frequency.exponentialRampToValueAtTime(Math.max(20, f2 || f1), t + z + a); zarf(g, t, a, z, ust); s.connect(b); b.connect(g); g.connect(hedef); s.start(t, Math.random()); s.stop(t + z + a + 0.1); }
  // Karplus-Strong: çekilen tel sesi
  function telSesi(f) {
    const a = Math.round(f * 10); if (tel[a]) return tel[a]; const sr = c.sampleRate, n = Math.floor(sr * 1.5), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), p = Math.round(sr / f), h = new Float32Array(p);
    for (let i = 0; i < p; i++) h[i] = (Math.random() * 2 - 1) * (i < p * 0.5 ? 1 : 0.6); let y = 0; for (let i = 0; i < n; i++) { const j = i % p, v = h[j]; d[i] = v * 0.6; h[j] = (v + h[(j + 1) % p]) * 0.4975; y = v; } return (tel[a] = b);
  }
  function cal(f, t, ust) { const s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 2600; s.buffer = telSesi(f); g.gain.value = ust; s.connect(b); b.connect(g); g.connect(muz); s.start(t); }
  const dum = (t, u) => { ton(92, 0.32, u, 'sine', 46, t, muz); hisir(0.05, u * 0.25, 900, 300, 1, 'lowpass', 0.002, t, muz); }, tek = (t, u) => hisir(0.07, u, 2400, 1500, 2.5, 'bandpass', 0.001, t, muz);
  // özgün ezgiler (dizi basamakları, -1 = sus)
  const E1 = [0, -1, 2, 1, 0, -1, -1, 3, 4, 3, 2, 1, 2, -1, -1, -1, 4, -1, 5, 4, 3, 2, 3, -1, 2, 1, 0, 1, 0, -1, -1, -1], E2 = [7, -1, 6, 5, 4, -1, 5, 4, 3, 2, 3, 4, 3, 2, 1, -1, 4, 3, 2, 1, 2, 1, 0, -1, 1, 2, 3, 1, 0, -1, -1, -1];
  function muzikAdim() {
    if (!c || !mod || dur) return; const M = { gizli: 0.27, zindan: 0.3, kovala: 0.135, zafer: 0.24, menu: 0.29, sur: 0.19 }[mod] || 0.27;
    if (sonraki < T()) sonraki = T() + 0.05;
    while (sonraki < T() + 0.25) {
      const n = adimNo % 16, t = sonraki, ez = (Math.floor(adimNo / 32) % 4 < 2 ? E1 : E2)[adimNo % 32], f = (k) => kok * Math.pow(2, hicaz[k] / 12);
      if (mod === 'kovala') { if ([0, 3, 6, 8, 11, 14].includes(n)) dum(t, n % 8 === 0 ? 0.95 : 0.6); if (n % 2) tek(t, 0.16); if (n % 4 === 0) cal(kok / 2, t, 0.4); if (ez >= 0 && adimNo % 2 === 0) cal(f(ez) * 2, t, 0.3); }
      else if (mod === 'sur') { if ([0, 6, 8, 12].includes(n)) dum(t, n === 0 ? 0.75 : 0.45); if ([3, 4, 10, 14].includes(n)) tek(t, 0.12); if (ez >= 0) cal(f(ez), t, 0.32); if (n % 8 === 0) cal(kok / 2, t, 0.35); }
      else if (mod === 'zafer') { if ([0, 6, 8].includes(n)) dum(t, 0.5); if ([4, 12, 14].includes(n)) tek(t, 0.12); if (ez >= 0) { cal(f(ez), t, 0.4); cal(f(ez) * 2, t, 0.2); } if (n % 8 === 0) cal(kok / 2, t, 0.4); }
      else { const sey = mod === 'menu' ? 1 : (Math.floor(adimNo / 32) % 2 ? 0.0 : 0.8); if (ez >= 0 && sey) cal(f(ez) * (mod === 'zindan' ? 0.5 : 1), t, 0.3 * sey); if (n === 0) { cal(kok / 2, t, 0.32); ton(kok / 2, 4.2, 0.09, 'triangle', 0, t, muz); ton(kok * 0.75, 4.2, 0.04, 'triangle', 0, t, muz); } if (mod !== 'zindan' && (n === 0 || n === 10)) dum(t, 0.3); if (mod === 'gizli' && n === 14) tek(t, 0.06); }
      sonraki += M; adimNo++;
    }
  }
  setInterval(muzikAdim, 60);
  return {
    baslat, muzik: (m) => { if (mod !== m) { mod = m; adimNo = 0; } }, duzey, get dur() { return dur; }, get duzeyler() { return c ? [ana, muz, efe].map((g) => +g.gain.value.toFixed(3)) : null; },
    // duraklatınca müzik ve rüzgâr susar; ayarlardaki deneme sesleri duyulmaya devam eder
    duraklat: (k) => { dur = k; if (c) ort.gain.setTargetAtTime(k ? 0 : 1, T(), 0.08); },
    uyut: (k) => { uyku = k; if (c) k ? c.suspend() : c.resume(); }, // sekme arkadayken
    dene: (tur) => { if (!c) return; if (tur === 'muzik') { if (dur || !mod) [0, 2, 1].forEach((k, i) => cal(kok * Math.pow(2, hicaz[k] / 12), T() + 0.02 + i * 0.13, 0.4)); } else { ton(1250, 0.035, 0.1, 'square', 700); ton(110, 0.16, 0.4, 'sine', 55); hisir(0.1, 0.2, 1600, 400); } },
    adim: (g = 1) => { hisir(0.07, 0.11 * g, 500 + Math.random() * 300, 160); ton(75, 0.06, 0.1 * g, 'sine', 45); },
    islik: (s = 1.4) => { if (!c) return; ton(1500, s, 0.07, 'sine', 420); hisir(s * 0.9, 0.09, 2600, 700, 3, 'bandpass', s * 0.5); },
    patlama: (g = 1) => { ton(72, 1.1, 0.95 * g, 'sine', 24); hisir(1.3, 0.8 * g, 1500, 70); hisir(0.12, 0.5 * g, 5000, 900, 0.6, 'lowpass', 0.001); for (let i = 0; i < 6; i++) if (c) hisir(0.07, 0.13 * g, 1800, 500, 2, 'bandpass', 0.002, T() + 0.25 + Math.random() * 0.8); },
    // zincir gerilimi: k arttıkça tiz ve sert; altta gıcırdayan demir
    zincirGer: (k) => { const p = 1 + k * 0.9; for (let i = 0; i < 5; i++) if (c) ton((1300 + Math.random() * 1500) * p, 0.07 + k * 0.05, 0.05 + k * 0.03, 'square', 0, T() + i * 0.022 + Math.random() * 0.02); hisir(0.09, 0.2 + k * 0.15, 2600 * p, 900, 2, 'bandpass'); ton(70 + k * 60, 0.16, 0.3, 'triangle', 48); if (k > 0.35) hisir(0.28, 0.1 * k, 520 + k * 700, 380 + k * 500, 14, 'bandpass', 0.04); },
    zincir: (g = 1) => { for (let i = 0; i < 4; i++) if (c) ton(1700 + Math.random() * 2200, 0.09, 0.055 * g, 'square', 0, T() + i * 0.028 + Math.random() * 0.02); },
    kopusBuyuk: () => { ton(140, 0.5, 0.8, 'sine', 34); hisir(0.09, 0.8, 7000, 1500, 0.7, 'lowpass', 0.001); hisir(0.5, 0.35, 3200, 500); for (let i = 0; i < 9; i++) if (c) ton(700 + Math.random() * 2800, 0.45, 0.1, 'triangle', 0, T() + Math.random() * 0.05); for (let i = 0; i < 10; i++) if (c) ton(1500 + Math.random() * 2200, 0.08, 0.05, 'square', 0, T() + 0.25 + i * 0.055 + Math.random() * 0.03); },
    kopus: () => { hisir(0.2, 0.4, 5000, 800); for (let i = 0; i < 6; i++) if (c) ton(900 + Math.random() * 2600, 0.3, 0.09, 'triangle', 0, T() + Math.random() * 0.06); },
    anahtar: () => { if (c) [0, 4, 7, 12, 16].forEach((n, i) => { const t = T() + i * 0.085; ton(587 * Math.pow(2, n / 12), 0.75, 0.13, 'triangle', 0, t); ton(1174 * Math.pow(2, n / 12), 0.4, 0.05, 'sine', 0, t); }); },
    al: () => { ton(520, 0.18, 0.14, 'triangle', 780); hisir(0.08, 0.1, 3000, 1500); }, tik: () => { ton(1250, 0.035, 0.1, 'square', 700); hisir(0.03, 0.12, 3500, 1200); },
    kapi: () => { hisir(0.9, 0.16, 420, 190, 9, 'bandpass', 0.15); ton(88, 0.9, 0.1, 'sawtooth', 58); ton(60, 0.25, 0.4, 'sine', 35); }, tas: () => { hisir(1.4, 0.3, 260, 130, 1.5, 'lowpass', 0.2); ton(48, 1.3, 0.25, 'triangle', 38); },
    sut: () => { if (c) [0, 7, 12, 19].forEach((n, i) => ton(293 * Math.pow(2, n / 12), 2.2 - i * 0.2, 0.075, 'sine', 0, T() + i * 0.07)); hisir(1.2, 0.05, 1500, 5000, 1.5, 'bandpass', 0.4); },
    hayalet: () => { if (c) [0, 1, 7, 13].forEach((n, i) => { ton(220 * Math.pow(2, n / 12), 2.6, 0.05, 'sine', 0, T() + i * 0.15); }); hisir(2, 0.05, 700, 1600, 4, 'bandpass', 0.8); },
    suphe: () => ton(392, 0.22, 0.13, 'triangle', 466), yakalandi: () => { ton(196, 0.8, 0.28, 'sawtooth', 92); ton(207, 0.8, 0.2, 'sawtooth', 98); if (c) { dum(T(), 1.2); dum(T() + 0.22, 1.2); } },
    ufle: () => hisir(0.4, 0.22, 900, 2600, 0.7, 'bandpass', 0.08), yanlis: () => { ton(150, 0.25, 0.2, 'square', 95); }, dogru: () => { if (c) [0, 5, 9, 12].forEach((n, i) => ton(440 * Math.pow(2, n / 12), 0.5, 0.12, 'triangle', 0, T() + i * 0.08)); },
    nefes: (g = 1) => { hisir(0.26, 0.085 * g, 700, 1500, 1.2, 'bandpass', 0.12); if (c) hisir(0.34, 0.07 * g, 1300, 420, 1.2, 'bandpass', 0.1, T() + 0.34); },
    kay: () => hisir(0.5, 0.2, 700, 250, 0.8, 'bandpass', 0.05), zipla: () => hisir(0.16, 0.1, 500, 900, 0.8, 'bandpass', 0.02), carp: () => { ton(110, 0.2, 0.5, 'sine', 50); hisir(0.2, 0.35, 1200, 300); },
    nal: () => { ton(260, 0.05, 0.16, 'square', 120); hisir(0.05, 0.18, 900, 300); }, mancinik: () => { hisir(0.35, 0.3, 300, 900, 4, 'bandpass', 0.1); ton(120, 0.3, 0.3, 'triangle', 60); },
    kalp: (dt, g) => { if (!c || g < 0.12) return; kalpT -= dt; if (kalpT <= 0) { kalpT = 0.85 - g * 0.42; ton(58, 0.14, 0.5 * g, 'sine', 38); ton(52, 0.16, 0.4 * g, 'sine', 34, T() + 0.16); } },
  };
})();
