/* =====================================================================
   BOLUM1.JS — ZİNDAN: koridorlar, baş oda, 1. anahtar, ana kapı
   ===================================================================== */
function zindanKur(egitim, veri) {
  const b = new Bolum('zindan', { ic: true, tohum: 17 }), T = 3.8; b.zemin(-17, 17, -36, 6); b.tavan(-17, 17, -33, 6, T);
  // Hücre
  b.duvarX(3.4, -3.8, 3.8, T); b.duvarZ(-3.4, -3.8, 3.8, T); b.duvarX(-3.4, -3.8, 3.8, T); b.duvarZ(3.4, -3.8, 3.8, T, [[-1.4, 1.4, 0]]); b.blok(3, 3.8, 3.2, T, -1.4, 1.4);
  const gedik = b.zayifDuvar(3, 3.8, 0, 3.2, -1.4, 1.4); gedik.cat = [b.catlak(2.99, 1.4, 0, -Math.PI / 2, 2.9, 2.9, 3)]; if (egitim) b.damga('cira', 2.97, 1.75, 0.1, -Math.PI / 2, 0.8); if (!egitim) gedik.yik(true);
  b.kapi(0, -2.98, 1.5, 2.3); b.golge(-2, -2.1, 1.35); for (let i = 0; i < 60; i++) b.y('duz').P(S.kutu, { p: [1.6 + b.r() * 1.3, 0.05, 1.7 + b.r() * 1.2], s: [0.7, 0.02, 0.018], r: [0, b.r() * 6, 0.08], c: 0x9a8450 }); b.kup(2.5, -2.4, 0.6);
  b.blok(-0.4, 0.4, 2.65, 3.2, 2.96, 3.05, 'duz', { gecir: 1, dip: false, renk: 0xb8ccf0 }); for (let i = 0; i < 4; i++) b.y('demir').P(S.silindir, { p: [-0.3 + i * 0.2, 2.92, 2.94], s: [0.022, 0.6, 0.022], c: 0x2a2826 }); for (const q of [[0, 2.58, 1.05, 0.14], [0, 3.27, 1.05, 0.14], [-0.47, 2.92, 0.14, 0.6], [0.47, 2.92, 0.14, 0.6]]) b.y('tas').P(S.kutu, { p: [q[0], q[1], 2.95], s: [q[2], q[3], 0.2], k: 0.3 }); b.huzme(0, 2.95, 2.95, 0.2, 0, -0.4, 0.4, 1.0); b.isik(0, 2.3, 1.2, 0x86aef0, 9, 8, 0); b.isik(0.2, 0.6, -0.4, 0x86aef0, 3, 5, 0); b.kaburga('x', -2.6, -3, 3, T, 0.35);
  // Yıkıntı geçit ve 1. koridor (güney-kuzey)
  b.duvarX(1.8, 3.8, 6.3, T); b.duvarX(-1.8, 3.8, 6.3, T); b.duvarZ(6.6, -23.2, 4.8, T, [[-18, -15, 2.4], [-9, -6, 2.4], [-1.4, 1.4, 2.5]]); b.duvarZ(11.9, -29.8, 4.8, T, [[-13, -10, 2.4]]); b.duvarX(4.4, 6.2, 12.3, T);
  for (const z of [-7.5, -16.5]) { b.duvarZ(3.8, z - 1.9, z + 1.9, T); b.duvarX(z - 1.9, 3.4, 6.2, T); b.duvarX(z + 1.9, 3.4, 6.2, T); b.golge(5.6, z, 1.7); b.fici(4.7, z - 0.9); b.cuval(4.8, z + 0.8, 0.9); }
  for (const z of [-3.6, -13.7, -20.6]) b.kaburga('x', z, 7, 11.5, T);
  // Urfa kontunun hücresi
  b.duvarX(-9.6, 11.5, 15, T); b.duvarX(-13.4, 11.5, 15, T); b.duvarZ(15, -13.4, -9.6, T); b.kazikli(-13, -10, 11.9, 2.9, 'z'); b.blok(13.4, 14.5, 0, 0.45, -13, -10.6, 'ahsap', { gecir: 1, dip: false }); b.isik(13.4, 2.6, -11.5, 0x86aef0, 6, 6, 0); b.huzme(14.5, 3, -11.5, 12.9, 0, -11.3, 0.3, 0.7);
  const cen = document.createElement('canvas'); cen.width = 256; cen.height = 128; { const k = cen.getContext('2d'); k.strokeStyle = '#d8cdb8'; k.lineWidth = 4; k.lineCap = 'round'; for (let s = 0; s < 3; s++) for (let i = 0; i < 6; i++) { const x = 14 + i * 40, y = 10 + s * 40; for (let j = 0; j < 4; j++) { k.beginPath(); k.moveTo(x + j * 7, y); k.lineTo(x + j * 7 + 2, y + 26); k.stroke(); } k.beginPath(); k.moveTo(x - 4, y + 20); k.lineTo(x + 28, y + 6); k.stroke(); } }
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cen), transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); cm.position.set(14.58, 1.7, -11.5); cm.rotation.y = -Math.PI / 2; b.grup.add(cm);
  b.etkilesim(11.9, 1, -11.5, 1.9, 'Çentiklere bak', (e) => { e.aktif = false; Arayuz.altyazi('Marcus', 'Duvar çentik dolu. Burada biri gün saymış.'); Arayuz.defter('kont'); });
  // 2. koridor (doğu-batı)
  b.duvarX(-29.4, -14.8, 12.3, T, [[-9, -6, 2.4], [0, 3, 2.9], [5, 8, 2.4]]); b.duvarX(-23.6, -14.8, 7, T, [[-6.6, -4.4, 2.5]]); b.duvarZ(-14.4, -29.8, -23.2, T);
  for (const x of [-7.5, 6.5]) { b.duvarX(-32.4, x - 2.3, x + 2.3, T); b.duvarZ(x - 1.9, -32.4, -29.8, T); b.duvarZ(x + 1.9, -32.4, -29.8, T); b.golge(x, -30.7, 1.7); b.kup(x + 0.9, -31.4, 0.9); }
  for (const x of [-11.4, -2.4, 4]) b.kaburga('z', x, -29, -24, T); b.sandik(-13.3, -24.8); b.sandik(-13.2, -24.7, 0.7, 0.6, 0.7, 0.8, 0.4); b.fici(10.9, -28.4); b.fici(10.2, -28.5); b.sandik(-0.6, -24.6, 1.1, 1.0, 0.8, 0, 0.1);
  // Baş oda
  b.duvarZ(-13.4, -23.6, -11.2, T); b.duvarZ(-2.6, -23.6, -11.2, T); b.duvarX(-11.6, -13.8, -2.2, T); b.kaburga('x', -17.4, -13, -3, T);
  b.raf(-7.4, -17.4, 0.7, 4.6); b.masa(-10.6, -13.6, 2.2, 1); b.y('duz').P(S.kutu, { p: [-10.7, 0.88, -13.6], s: [0.5, 0.03, 0.36], r: [0, 0.3, 0], c: 0xd8c8a0 }); b.y('duz').P(S.silindir, { p: [-10, 0.95, -13.5], s: [0.05, 0.16, 0.05], c: 0xe8dcc0 }); b.alev(-10, 1.02, -13.5, 0.28); b.isik(-10, 1.6, -13.7, 0xffaa50, 8, 7);
  b.fici(-3.6, -22.4); b.fici(-3.5, -21.6); b.sandik(-3.6, -16, 0.9, 1.3, 1.6); b.cuval(-12.4, -22.5); b.cuval(-11.8, -22.7, 0.8); b.golge(-4.1, -19.3, 1.5); b.bayrak(-12.95, 2.35, -17, 1.4, 2.3, '#6a1613', 'ciftkartal', Math.PI / 2);
  for (let i = 0; i < 5; i++) { b.y('demir').P(S.silindir, { p: [-12.6 + i * 0.25, 1.0, -11.95 - 0.1], s: [0.015, 2, 0.015], r: [0.12, 0, 0.03 * i], c: 0x9a8a78 }); }
  // meşaleler
  for (const [x, y, z, nx, nz] of [[11.46, 2.1, -5.6, -1, 0], [11.46, 2.1, -18.6, -1, 0], [7.04, 2.1, -11.9, 1, 0], [-3.4, 2.1, -28.96, 0, 1], [-10.4, 2.1, -28.96, 0, 1], [9.6, 2.1, -28.96, 0, 1], [-12.96, 2.1, -20.2, 1, 0], [-3.04, 2.1, -13.4, -1, 0]]) b.mesale(x, y, z, nx, nz, 14);
  // Ana kapı ve arkasındaki merdiven
  const ana = b.kapi(1.5, -29.4, 2.9, 2.9); b.gecit('x', 1.5, -29.4, -1, 3, 2.9, { tip: 'cik', taraf: -1, renk: 0x9cc4ff });
  // Anahtar
  const y1 = b.y('ahsap'); y1.P(S.kutu, { p: [-5.2, 1.6, -12.03], s: [0.9, 0.5, 0.06], c: 0x7c5c40, k: 0.4 }); let ank = null; if (!(veri && veri.anahtar)) ank = anahtarYap(b, -5.2, 1.52, -12.32);
  for (const [x, z, a] of [[8.2, -2.2, Math.PI], [8.2, -20.6, Math.PI], [5.6, -26, -Math.PI / 2], [-2, -26, -Math.PI / 2], [-5.5, -21.6, Math.PI * 0]]) b.sutOk(x, z, a);
  const kapiE = b.etkilesim(1.5, 1, -28.9, 2.1, () => (Oyun.envanter.anahtar1 ? 'Ana kapıyı aç' : 'Kapı kilitli: anahtar gerek'), (e) => { if (!Oyun.envanter.anahtar1) { Ses.yanlis(); Arayuz.altyazi('Marcus', 'Kilitli. Anahtar baş odada olmalı.'); return; } e.aktif = false; Oyun.kapidanGec(ana, 1.5, -28.6, Math.PI, 'avlu', { ilk: 1 }); });
  if (ank) b.etkilesim(-5.2, 1.4, -12.5, 1.7, 'Ana kapının anahtarını al', (e) => { e.aktif = false; ank.visible = false; Oyun.al('anahtar1'); Oyun.kontrolNoktasi('zindan', { anahtar: 1 }); gorevYaz('Ana kapıyı bul ve avluya çık', null, [1.5, 1.6, -29]); Arayuz.altyazi('Marcus', 'Bir. Geriye iki anahtar kaldı.'); });
  // Nöbetçiler
  const K1 = [[9.3, -8.5], [9.3, -22, 2.2], [9.3, 1.6, 2.4]]; askerEkle(b, K1, { renk: 0x7a2a22, hiz: 1.55 }); askerEkle(b, [[-12.4, -26.6, 2.4], [8.6, -26.6, 2.4]], { renk: 0x2f4f5a, hiz: 1.65 }); askerEkle(b, [[-11, -21.4, 2.6, 0], [-11, -15.2, 3.4, 0.2]], { renk: 0x4b2a55, hiz: 1.3, komutan: 1, kalkan: false });
  if (egitim) { egitimAkisi(b, gedik); return b; }
  b.basla = () => {
    Ses.muzik('zindan'); Oyun.sureDurdu = false; Oyun.kusatmaBasla([[0, 0, -20], [12, 0, -10], [-8, 0, -30]], { ic: true, ilk: 8 });
    if (veri && veri.anahtar) { Oyun.o.koy(-5.2, -13.2, Math.PI); gorevYaz('Ana kapıyı bul ve avluya çık', 'I. Zindan', [1.5, 1.6, -29]); return; }
    Oyun.o.koy(6.3, 0, Math.PI / 2); gorevYaz('Baş odayı bul, 1. anahtarı al', 'I. Zindan', [-5.2, 1.6, -12.4]); Oyun.kontrolNoktasi('zindan', null, true);
    if (veri && veri.ilk) {
      Oyun.bolumBasla('Birinci bölüm', 'Zindan', 'zindan', null); for (const i of [0, 1]) { const k = askerEkle(b, [[9.4, -9 - i * 2.2]], { kor: true, renk: 0x7a2a22 }); const Y = [[9.2, -26 + i * 0.6], [-13.5, -26 + i * 0.6]]; let n = 0; k.ozel = (dt) => { const h = Y[n]; if (!h) { k.kar.kok.visible = false; return; } const dx = h[0] - k.x, dz = h[1] - k.z, d = Math.hypot(dx, dz); k.yaw += aciFark(k.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 9); k.x += dx / d * dt * 5.2; k.z += dz / d * dt * 5.2; k.v = 5; if (d < 0.3) n++; }; }
      Oyun.zamanla(() => Arayuz.altyazi('Muhafız', 'Surlara! Herkes surlara!', 2.6), 0.9); Oyun.zamanla(() => Arayuz.altyazi('Marcus', '(fısıltıyla) Kuşatma onlar için felaket, benim için fırsat.', 4), 4);
    }
  };
  return b;
}
// Parlayan anahtar modeli
function anahtarYap(b, x, y, z, boy = 1) {
  const g = new THREE.Group(), a = new Yigin(); a.P(S.halka(0.075, 0.018), { p: [0, 0.16, 0], c: 0xe0b050 }); for (const q of [-1, 0, 1]) a.P(S.kure, { p: [q * 0.075, 0.16 + (q ? 0 : 0.075), 0], s: 0.026, c: 0xe0b050 }); a.P(S.silindir, { p: [0, -0.04, 0], s: [0.018, 0.28, 0.018], c: 0xe0b050 }); a.P(S.kutu, { p: [0.05, -0.15, 0], s: [0.09, 0.03, 0.02], c: 0xe0b050 }); a.P(S.kutu, { p: [0.04, -0.09, 0], s: [0.07, 0.03, 0.02], c: 0xe0b050 });
  const m = new THREE.Mesh(a.bitir(), Malzeme.K.altin); m.castShadow = true; g.add(m); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: Bolum.leke, color: 0xffb347, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); h.scale.setScalar(1.1); g.add(h); const h2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: Bolum.leke, color: 0xcfe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false })); h2.scale.setScalar(1.5); g.add(h2);
  g.position.set(x, y, z); g.scale.setScalar(boy); b.grup.add(g); b.guncelle.push(() => { const t = Malzeme.U.zaman.value; m.rotation.y = Math.sin(t * 1.4) * 0.6; h.material.opacity = 0.3 + Math.sin(t * 3) * 0.12; h2.material.opacity = Malzeme.U.sut.value * 0.8; }); return g;
}
Sahneler.egitim = () => zindanKur(true, null);
Sahneler.zindan = (v) => zindanKur(false, v);
