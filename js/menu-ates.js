/* =====================================================================
   MENU-ATES.JS — Ana ekrandaki kale görseline hareketli ateş, duman ve
   kıvılcım ekler. Yalnız ana menü görünürken çalışır.
   ===================================================================== */
(() => {
  const menu = document.getElementById('p_menu'), tuval = document.createElement('canvas'), c = tuval.getContext('2d'); tuval.id = 'menuAtes'; menu.prepend(tuval);
  const resim = new Image(); resim.src = 'js/sahneler/kusatma/hill.webp'; const W = 1402, H = 557;
  // Görseldeki ateşlerin yeri (resim pikseli): x, y, alev boyu, duman gücü
  const ATES = [[853, 187, 15, 1], [1092, 122, 16, 1.25], [1016, 145, 7, 0.45], [1308, 101, 11, 0.9], [166, 432, 13, 0.35], [22, 428, 13, 0.3], [327, 453, 10, 0.5], [316, 488, 9, 0.2], [430, 489, 7, 0.2], [637, 483, 9, 0.35], [781, 482, 7, 0.25], [930, 487, 9, 0.35], [1058, 486, 13, 0.4], [700, 486, 6, 0.2]];
  // Yumuşak, düzensiz duman kümesi
  const kume = (() => {
    const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d');
    for (let i = 0; i < 34; i++) { const a = i * 2.399, d = Math.sqrt(i / 34) * 38, r = 15 + (i * 37 % 13), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, r), t = 24 + (i * 53 % 26); q.addColorStop(0, `rgba(${t + 6},${t + 1},${t - 2},.30)`); q.addColorStop(1, `rgba(${t},${t},${t},0)`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
    return k;
  })();
  const isik = (r, g, b) => { const k = document.createElement('canvas'); k.width = k.height = 64; const q = k.getContext('2d'), s = q.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, `rgba(${r},${g},${b},1)`); s.addColorStop(0.4, `rgba(${r},${g},${b},.42)`); s.addColorStop(1, `rgba(${r},${g},${b},0)`); q.fillStyle = s; q.fillRect(0, 0, 64, 64); return k; };
  const kor = isik(255, 92, 18), alev = isik(255, 158, 52), oz = isik(255, 236, 170), az = matchMedia('(prefers-reduced-motion: reduce)');
  const kiv = Array.from({ length: 46 }, (_, i) => ({ f: i / 46, x: (i * 0.618) % 1, h: 0.05 + (i * 37 % 10) / 130, s: 0.8 + (i * 53 % 10) / 8 }));
  const pay = (v) => v - Math.floor(v);
  function boyut() { const o = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(innerWidth * o), h = Math.round(innerHeight * o); if (tuval.width !== w || tuval.height !== h) { tuval.width = w; tuval.height = h; } }
  function ciz(t) {
    boyut(); const w = tuval.width, h = tuval.height; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#120e0d'; c.fillRect(0, 0, w, h); if (!resim.naturalWidth) return;
    // Görsel ekranı kaplar; kamera çok yavaş yaklaşıp uzaklaşır
    const b = Math.max(w / W, h / H), z = 1.03 + 0.03 * Math.sin(t * 0.13), ox = (w - W * b) * 0.72, oy = (h - H * b) * 0.48, mx = w * 0.7, my = h * 0.42;
    c.setTransform(b * z, 0, 0, b * z, mx + (ox - mx) * z, my + (oy - my) * z); c.drawImage(resim, 0, 0, W, H);
    for (const [x, y, s, g] of ATES) for (let j = 0; j < 13; j++) { // duman: yükselir, genişler, rüzgârla sağa yatar
      const f = pay(t * 0.055 + j / 13 + x * 0.013), r = s * (0.8 + f * 4.6) * (0.75 + g * 0.3); c.save(); c.translate(x + f * f * 95 * g + Math.sin(t * 0.5 + j * 2 + x) * 5 * f, y - 5 - f * 135 * g); c.rotate(j * 1.7 + t * 0.12); c.globalAlpha = Math.min(1, f * 7) * Math.pow(1 - f, 1.25) * 0.72 * Math.min(1, 0.45 + g * 0.5); c.drawImage(kume, -r, -r, r * 2, r * 2); c.restore(); }
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, s] of ATES) {
      const tit = 0.78 + 0.13 * Math.sin(t * 9 + x) + 0.09 * Math.sin(t * 17.3 + x * 2), R = s * 4.6; c.globalAlpha = 0.34 * tit; c.drawImage(kor, x - R, y - R * 0.95, R * 2, R * 1.9);
      for (let j = 0; j < 11; j++) { const f = pay(t * (1.05 + (j % 3) * 0.22) + j / 11 + x * 0.1), r = s * (0.58 - f * 0.4), dx = Math.sin(t * 6 + j * 2.1 + x) * s * 0.24 * (0.4 + f) + (j % 5 - 2) * s * 0.17 * (1 - f) + f * s * 0.2, yy = y + s * 0.12 - f * s * 1.75; c.globalAlpha = Math.min(1, f * 6) * (1 - f) * 0.72 * tit; c.drawImage(alev, x + dx - r, yy - r * 1.45, r * 2, r * 2.9); if (f < 0.5) { const q = r * 0.6; c.globalAlpha *= 0.8; c.drawImage(oz, x + dx * 0.6 - q, yy - q, q * 2, q * 2.2); } }
      for (let j = 0; j < 4; j++) { const f = pay(t * 0.42 + j / 4 + x * 0.07), r = 1.25; c.globalAlpha = (1 - f) * 0.9; c.drawImage(oz, x + Math.sin(j * 9 + t * 2.4 + x) * s * 0.8 * f + f * f * 24 - r, y - s - f * s * 4.6 - r, r * 2, r * 2); }
    }
    c.setTransform(1, 0, 0, 1, 0, 0); const q = h / 700; // önden geçen korlar
    for (const k of kiv) { const f = pay(k.f + t * k.h), r = k.s * q * 1.9; c.globalAlpha = Math.max(0, Math.sin(f * 3.1416) * (0.4 + 0.35 * Math.sin(t * 5 + k.f * 40))); c.drawImage(alev, pay(k.x + f * 0.2 + Math.sin(t * 0.7 + k.f * 30) * 0.012) * w - r, h * (1.02 - f * 0.8) - r, r * 2, r * 2); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  let son = 0; const don = (z) => { requestAnimationFrame(don); if (!menu.classList.contains('acik') || document.hidden) return; if (z - son < (az.matches ? 400 : 28)) return; son = z; ciz(az.matches ? 3 : z / 1000); }; requestAnimationFrame(don); resim.onload = () => ciz(1);
})();
