/* =====================================================================
   DISARI.JS — Kalenin dıştan görünüşü: ana menü ve açılış sinematiği.
   Bitiş sahnesi de aynı manzarayı şafakta kullanır.
   ===================================================================== */
// ---- Dağ biçimi için gürültü ----
const Dag = { N: (() => { const r = Malzeme.rasgele(77), d = new Float32Array(4096).map(() => r()), n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10), q = (a, b) => d[(a & 63) + (b & 63) * 64]; return (q(xi, yi) * (1 - u) + q(xi + 1, yi) * u) * (1 - v) + (q(xi, yi + 1) * (1 - u) + q(xi + 1, yi + 1) * u) * v; };
  const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * n(x, y); t += a; a *= 0.5; const X = x * 1.62 - y * 1.18 + 5.2; y = x * 1.18 + y * 1.62 + 1.7; x = X; } return s / t; };
  // sırtlı çok katlı gürültü: keskin sırt, yumuşak vadi
  const sirt = (x, y, o = 6) => { const wx = fbm(x * 0.8 + 3, y * 0.8, 3) - 0.5, wy = fbm(x * 0.8, y * 0.8 + 8, 3) - 0.5; x += wx * 0.9; y += wy * 0.9; let s = 0, a = 0.52, w = 1; for (let i = 0; i < o; i++) { let v = 1 - Math.abs(n(x, y) * 2 - 1); v = v * v * w; w = sik(v * 1.9, 0, 1); s += v * a; a *= 0.5; const X = x * 1.6 - y * 1.2 + 7.1; y = x * 1.2 + y * 1.6 + 3.3; x = X; } return s; }; return { n, fbm, sirt }; })() };
// ---- Ortak yapı parçaları ----
Object.assign(Bolum.prototype, {
  // Eğri minare: tuğla kuşaklı silindir gövde. egim>0 → +x'e (doğuya) yatar.
  minare(x, y, z, h = 30, egim = 0.13, mat = 'duz') {
    const g = new THREE.Group(), a = new Yigin(), R = h * 0.062;
    a.P(S.kutu, { p: [0, h * 0.07, 0], s: [R * 2.7, h * 0.2, R * 2.7], c: 0x9a8468 });
    a.P(S.kesik(R * 1.02, R * 1.3, h * 0.08, 20), { p: [0, h * 0.2, 0], c: 0xa87f5a });
    for (let i = 0; i < 24; i++) { const t = i / 24; a.P(S.kesik(R * (1.0 - t * 0.12), R * (1.02 - t * 0.12), h * 0.62 / 24, 20), { p: [0, h * (0.24 + 0.62 * (t + 0.02)), 0], c: i % 6 === 5 ? 0x5f7f86 : i % 2 ? 0xa56f4a : 0x93603e }); }
    for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283; a.P(S.kutu, { p: [Math.sin(q) * R, h * (0.36 + k * 0.17), Math.cos(q) * R], s: [R * 0.2, R * 0.2, R * 0.1], r: [0, q, 0.785], c: 0xc99a6a }); }
    a.P(S.kesik(R * 1.45, R * 0.9, h * 0.035, 20), { p: [0, h * 0.875, 0], c: 0x9a8468 }); a.P(S.kesik(R * 1.45, R * 1.45, h * 0.025, 20, true), { p: [0, h * 0.9, 0], c: 0xb09a7c });
    a.P(S.kesik(R * 0.66, R * 0.7, h * 0.1, 16), { p: [0, h * 0.93, 0], c: 0xa56f4a }); a.P(S.koni, { p: [0, h * 1.03, 0], s: [R * 0.85, h * 0.12, R * 0.85], c: 0x55636b });
    const m = new THREE.Mesh(a.bitir(), Malzeme.K.duz); m.castShadow = true; g.add(m); g.position.set(x, y, z); g.rotation.z = -egim; this.grup.add(g); return g;
  },
  ev(x, y, z, w, d, h, a = 0) {
    const t = this.y('duz'), c = [0x8d7b64, 0x7d6c58, 0x9a8870][Math.floor(this.r() * 3)]; t.P(S.kutu, { p: [x, y + h / 2, z], s: [w, h, d], r: [0, a, 0], c }); t.P(S.kutu, { p: [x, y + h + 0.1, z], s: [w + 0.5, 0.25, d + 0.5], r: [0, a, 0], c: 0x5a4a3a });
    for (const s of [-1, 1]) if (this.r() < 0.45) (this._pen = this._pen || []).push([x + Math.sin(a) * (d / 2 + 0.03) + Math.cos(a) * s * w * 0.25, y + h * 0.6, z + Math.cos(a) * (d / 2 + 0.03) - Math.sin(a) * s * w * 0.25, a]);
  },
  pencereler() { if (!this._pen) return; const y = new Yigin(); for (const [a, b, c, r] of this._pen) y.P(new THREE.PlaneGeometry(0.6, 0.9), { p: [a, b, c], r: [0, r, 0] }); const m = new THREE.Mesh(y.bitir(), new THREE.MeshBasicMaterial({ color: 0xffa648 })); this.grup.add(m); },
  // Ufuktaki dağ silsilesi: sırtlı gürültüden gerçek arazi (vadiler, sırtlar, zirvede kar)
  daglar(R, y, h, o = {}) {
    const N = Dag.N, na = o.dilim || 260, nr = 30, p = [], c = [], ix = [], dis = R * 2.9, f = (o.tohum || 3) * 17.3; for (let k = 0; k <= nr; k++) { const t = k / nr, r = R + (dis - R) * Math.pow(t, 1.25), z = ease(sik(t / 0.42, 0, 1)) * (1 - 0.25 * ease(sik((t - 0.7) / 0.3, 0, 1)));
      for (let i = 0; i <= na; i++) { const a = (i % na) / na * 6.28318, x = Math.cos(a) * r, zz = Math.sin(a) * r, s = N.sirt((x + f * 9) / (h * 3.1), (zz - f * 5) / (h * 3.1)), g = 0.45 + 0.75 * N.fbm(Math.cos(a) * 1.7 + f, Math.sin(a) * 1.7 + f, 3), yy = y + z * h * (0.10 + s * 1.15) * g + N.fbm(x / 26, zz / 26, 3) * 3 * z - (k === 0 ? 4 : 0); p.push(x, yy, zz); const kar = sik((yy - y - h * 0.50 + (N.fbm(x / 18, zz / 18, 3) - 0.5) * h * 0.35) / (h * 0.10), 0, 1); _c.setRGB(0.95, 0.90, 0.82).lerp(new THREE.Color(3.4, 3.6, 3.9), kar * 0.8); c.push(_c.r, _c.g, _c.b); if (k < nr && i < na) { const q = k * (na + 1) + i, w = q + na + 1; ix.push(q, q + 1, w, q + 1, w + 1, w); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); { const n = g.attributes.normal; for (let k = 0; k <= nr; k++) { const a = k * (na + 1), b = a + na; const x = n.getX(a) + n.getX(b), yy = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, yy, z); n.setXYZ(a, x / l, yy / l, z / l); n.setXYZ(b, x / l, yy / l, z / l); } }
    const m = new THREE.Mesh(g, Malzeme.K.arazi); m.frustumCulled = false; this.grup.add(m); return m;
  },
  // Mancınık: atis(k) kolu döndürür
  mancinikYap(x, y, z, yaw = 0, b = 1) {
    const g = new THREE.Group(), a = new Yigin(); g.position.set(x, y, z); g.rotation.y = yaw; g.scale.setScalar(b);
    for (const s of [-1, 1]) { a.P(S.kutu, { p: [s * 1.1, 0.35, 0], s: [0.35, 0.35, 5.4], c: 0x7a5a3c }); a.P(S.kutu, { p: [s * 1.1, 2.2, 0.9], s: [0.28, 4.3, 0.28], r: [-0.4, 0, 0], c: 0x7a5a3c }); a.P(S.kutu, { p: [s * 1.1, 2.2, -0.9], s: [0.28, 4.3, 0.28], r: [0.4, 0, 0], c: 0x7a5a3c }); for (const q of [-2, 2]) a.P(S.silindir, { p: [s * 1.45, 0.5, q], s: [0.55, 0.22, 0.55], r: [0, 0, 1.57], c: 0x5a402a }); }
    for (const q of [-2.4, 0, 2.4]) a.P(S.kutu, { p: [0, 0.35, q], s: [2.4, 0.28, 0.28], c: 0x6b4d33 }); a.P(S.silindir, { p: [0, 4.05, 0], s: [0.16, 2.6, 0.16], r: [0, 0, 1.57], c: 0x4a3524 }); g.add(new THREE.Mesh(a.bitir(), Malzeme.K.duz));
    const kol = new THREE.Group(), k = new Yigin(); kol.position.y = 4.05; k.P(S.kutu, { p: [0, 0, 1.8], s: [0.3, 0.34, 8], c: 0x8a6846 }); k.P(S.kutu, { p: [0, -0.9, -2.1], s: [1.5, 1.5, 1.2], c: 0x4a3828 }); k.P(S.kesik(0.65, 0.35, 0.4, 12, true), { p: [0, 0.25, 5.7], c: 0x3a2a1c }); kol.add(new THREE.Mesh(k.bitir(), Malzeme.K.duz)); g.add(kol); g.traverse((o) => { o.castShadow = o.receiveShadow = true; }); this.grup.add(g);
    const m = { g, kol, atis: (t) => { kol.rotation.x = yum(0.55, -1.0, ease(sik(t, 0, 1))); } }; m.atis(0); return m;
  },
  cadir(x, y, z, r, c) { this.y('duz').P(S.koni, { p: [x, y + r * 0.95, z], s: [r, r * 1.3, r], c }); this.y('duz').P(S.kesik(r, r * 1.02, r * 0.5, 14), { p: [x, y + r * 0.2, z], c }); this.y('duz').P(S.kure, { p: [x, y + r * 1.62, z], s: r * 0.07, c: 0xd0a040 }); },
});

// ---- Harput Kalesi, uzaktan ----
function disKale(o = {}) {
  const b = new Bolum('dis', { tohum: 41, ortam: Object.assign({ sis: 0x101a30, sisY: 0.0034, yari: 1.5, ayG: 2.8 }, o.ortam || {}) });
  // Kale kayalığı + ordugâh düzlüğü + tepeler. Uzakta ayrıca gerçek dağ silsilesi var.
  const G = Dag.N, H = (b.yuk = (x, z) => { const d = Math.hypot(x / 33, z / 23), k = ease(sik((1.55 - d) / 0.62, 0, 1)), yar = Math.sin(k * 3.14159), uz = Math.hypot(x, z), duz = G.fbm(x / 34 + 9, z / 34 + 4, 5); const kaya = k * 19 + yar * ((G.sirt(x / 15, z / 15, 5) - 0.45) * 11 + (G.fbm(x / 4, z / 4, 3) - 0.5) * 2.2); const tepe = ease(sik((uz - 105) / 120, 0, 1)) * (3 + G.sirt(x / 70 + 2, z / 70 + 5, 6) * 15); return duz * 6 * (1 - k * 0.9) * (z > 40 && uz < 120 ? 0.5 : 1) + kaya + tepe; });
  const N = 230, g = new THREE.PlaneGeometry(520, 520, N, N); g.rotateX(-Math.PI / 2); { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { for (const [get, set] of [['getX', 'setX'], ['getZ', 'setZ']]) { const v = P[get](i) / 260; P[set](i, Math.sign(v) * (Math.abs(v) * 0.42 + Math.pow(Math.abs(v), 2.2) * 0.58) * 260); } } } // merkezde sık, uzakta seyrek ağ
  const P = g.attributes.position, c = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) P.setY(i, H(P.getX(i), P.getZ(i)));
  g.computeVertexNormals(); for (let i = 0; i < P.count; i++) { const e = g.attributes.normal.getY(i), ot = sik((e - 0.86) / 0.1, 0, 1) * sik(G.fbm(P.getX(i) / 22, P.getZ(i) / 22, 3) * 2.4 - 0.7, 0, 1); _c.setRGB(1, 0.97, 0.92).lerp(new THREE.Color(0.72, 0.86, 0.50), ot * 0.75); c.set([_c.r, _c.g, _c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, Malzeme.K.arazi); m.receiveShadow = m.castShadow = true; b.grup.add(m);
  b.daglar(205, 2, 135, { tohum: 5 });
  // surlar ve burçlar
  const K = [[-25, 13], [-9, 17], [9, 17], [25, 12], [28, -3], [18, -15], [-4, -17], [-24, -13], [-30, 1]], y0 = 15;
  K.forEach(([x, z], i) => {
    const [x2, z2] = K[(i + 1) % K.length], L = Math.hypot(x2 - x, z2 - z), a = Math.atan2(x2 - x, z2 - z), M = new THREE.Matrix4().makeRotationY(a).setPosition((x + x2) / 2, 0, (z + z2) / 2); b.y('tas').ekle(kutuGeo(-0.9, 0.9, y0, 26.5, -L / 2, L / 2, { olcek: 5, dip: false }), M);
    for (let k = 0; k < L / 1.5; k++) b.y('tas').ekle(kutuGeo(0.2, 0.9, 26.5, 27.6, -L / 2 + k * 1.5, -L / 2 + k * 1.5 + 0.85, { olcek: 5, dip: false }), M);
    const r = i % 3 === 0 ? 3.6 : 2.9, h = i % 3 === 0 ? 32 : 29.5; b.y('tas').P(new THREE.CylinderGeometry(r, r * 1.1, h - y0, 18), { p: [x, (h + y0) / 2, z], k: 4 }); for (let k = 0; k < 10; k++) { const q = k / 10 * 6.283; b.y('tas').P(S.kutu, { p: [x + Math.sin(q) * r * 0.92, h + 0.5, z + Math.cos(q) * r * 0.92], s: [0.95, 1.1, 0.6], r: [0, q, 0] }); }
    if (i % 2 === 0) { b.alev(x, h + 0.4, z, 1.7); if (z > 5) b.isik(x, h + 1.5, z + 2, 0xff8a3a, 70, 26); }
  });
  b.blok(-13, 5, 19, 33, -9, 5, 'tas', { olcek: 5, gecir: 1 }); b.blok(-3, 3, 33, 38, -7, -1, 'tas', { olcek: 5, gecir: 1 }); b.y('duz').P(S.koni, { p: [0, 40, -4], s: [4.4, 5, 4.4], r: [0, 0.78, 0], c: 0x4c5a66 }); b.blok(8, 17, 19, 28, -6, 5, 'tas', { olcek: 5, gecir: 1 });
  b._pen = []; for (let i = 0; i < 9; i++) b._pen.push([-11 + i * 2, 24 + (i % 3) * 2.6, 5.04, 0]);
  for (let i = 0; i < 26; i++) { const x = 42 + b.r() * 62, z = -34 + b.r() * 46; b.ev(x, H(x, z) - 0.6, z, 4 + b.r() * 3, 4 + b.r() * 3, 3 + b.r() * 2.4, b.r() * 1.2 - 0.6); } b.minare(66, H(66, -12) - 1, -12, 30, 0.13); b.pencereler();
  // kuşatma ordugâhı
  if (!o.bos) {
    b.m1 = b.mancinikYap(-9, H(-9, 76), 76, Math.PI, 1.25); b.m2 = b.mancinikYap(14, H(14, 70), 70, Math.PI - 0.1, 1.25); b.mancinikYap(33, H(33, 79), 79, Math.PI + 0.15, 1.25);
    for (const [x, z, r, cl] of [[-24, 88, 3, 0x7a3028], [-34, 80, 2.6, 0x9a8a6a], [2, 96, 3.6, 0x2f4a55], [44, 90, 3, 0x7a3028], [-14, 100, 2.6, 0x8a7a58]]) b.cadir(x, H(x, z), z, r, cl);
    for (const [x, z] of [[-17, 80], [4, 82], [23, 82], [-30, 91]]) { const y = H(x, z); for (let i = 0; i < 5; i++) b.y('duz').P(S.silindir, { p: [x, y + 0.2, z], s: [0.12, 1.5, 0.12], r: [1.2, i * 1.25, 0], c: 0x3a281a }); b.alev(x, y + 0.2, z, 1.7); b.isik(x, y + 1.6, z, 0xff8030, 42, 19); }
  }
  b.oyuncuYok = true; b.ayYon = V(-0.62, 0.5, 0.42); return b;
}

Sahneler.menu = () => {
  const b = disKale(); b.basla = () => { Oyun.golgeBoyu(60); b.isikMerkez = V(0, 14, 20); Oyun.safakEl = 0; Oyun.o.kar.kok.visible = false; Oyun.kam.fov = Oyun.fovHedef = 42; Oyun.kam.updateProjectionMatrix(); }; let t = 0, s = 3;
  b.kare = (dt) => { t += dt; const a = Math.sin(t * 0.07) * 7; Oyun.bak(24 + a, 8.5, 104, -20 + a * 0.2, 19, 0); s -= dt; if (s < 0) { s = 6 + Math.random() * 4; const h = V(-14 + Math.random() * 34, 20 + Math.random() * 6, 17); let k = 0; b.guncelle.push((d) => { if (k < 1) b.m1.atis((k += d * 2.2)); else if (k < 2) b.m1.atis(1 - ((k += d * 0.3) - 1)); }); Oyun.gulle(V(-9, 13, 73), h, 2.6, () => { Oyun.duman(h, 30, 0x57504a, 4, 5); Oyun.kivilcim(h, 20); Oyun.flas = 0.25; if (Oyun.durum === 'menu') Ses.patlama(0.22); }, 17); } };
  return b;
};

// ---- Açılış: mancınık, uçan gülle, surlar ----
Sahneler.acilis = () => {
  const b = disKale(); b.basla = () => {
    Oyun.golgeBoyu(60); b.isikMerkez = V(0, 14, 40); Oyun.safakEl = 0; Oyun.o.kar.kok.visible = false; Oyun.kam.fov = Oyun.fovHedef = 50; Oyun.kam.updateProjectionMatrix(); Ses.muzik('zindan'); Oyun.sureDurdu = true; 
    const film = KusatmaV2;
    const sesler = [
      [0.42, () => Ses.patlama(0.4)],
      [4.05, () => Ses.patlama(0.55)],
      [7.53, () => Ses.mancinik()],
      [8.37, () => Ses.islik(3)],
      [11.35, () => Ses.patlama(1)]
    ];
    let siradaki = 0;
    film.frame(0);
    film.canvas.hidden = false;
    Oyun.sinema([{
      sure: film.duration,
      kare: (k, t, dt) => {
        if (!dt) return;
        while (siradaki < sesler.length && t >= sesler[siradaki][0]) sesler[siradaki++][1]();
        film.frame(Math.min(t, film.duration));
      }
    }], () => {
      Arayuz.karart(1, 0.05);
      Oyun.geciyor = false;
      Oyun.sahneGec('egitim', null, { hizli: true });
    });
  };
  const temizle = b.temizle.bind(b);
  b.temizle = () => { KusatmaV2.canvas.hidden = true; temizle(); };
  return b;
};

// Harput 1234 • Sahne zamanı saniye, çizim yüzeyi 1600 × 900
const KusatmaV2=(()=>{
const canvas=document.createElement("canvas");
canvas.width=1600;canvas.height=900;canvas.hidden=true;canvas.id="kusatmaV2";
canvas.style.cssText="position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:black;pointer-events:none";
document.getElementById("tuval").after(canvas);
const style=document.createElement('style');
style.textContent='#kusatmaV2:not([hidden]) ~ .serit{display:none}';
document.head.append(style);
const c=canvas.getContext("2d",{alpha:false}),
{PI,sin,cos,floor,max,min,pow}=Math,tau=2*PI, ink='#100f17', coal='#201821',brass='#d89351',pale='#ffe6b2';
let t=0,seed=0;
function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function lim(x){return max(0,min(1,x))}
function smooth(x){x=lim(x);return x*x*(3-2*x)}
function tr(x=0,y=0,s=1,a=0,sy=s){c.save();c.translate(x,y);c.rotate(a);c.scale(s,sy)}
function end(){c.restore()}
function alpha(x){c.globalAlpha*=lim(x)}
function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
function oval(col,x,y,r,h=r){c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fill()}
function path(col,...p){c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()}
function stroke(col,w,...p){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()}
function ring(col,w,x,y,r){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,tau);c.stroke()}
function grad(y,h,...cols){let g=c.createLinearGradient(0,y,0,h);cols.forEach((x,i)=>g.addColorStop(i/(cols.length-1),x));return g}
function glow(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');rect(g,x-r,y-r,r*2,r*2)}
function txt(s,x,y,size,col=pale,spacing=0,bold=false){
 c.save();c.fillStyle=col;c.textAlign='center';c.font=(bold?'bold ':'')+size+'px Georgia,serif';c.letterSpacing=spacing+'px';c.fillText(s,x+spacing/2,y);end()
}
function flash(q){if(q<0)return;tr();alpha(Math.exp(-q*7)*.91);rect('#ffdd98',0,0,1600,900);end()}

// Arka planlar aynı kadraj oranında yüklenir. Hareketler ayrı katmanlarda çizilir.
const plates=['hill','field','rampart'].map(id=>{
 let img=new Image();img.src='js/sahneler/kusatma/'+id+'.webp';return img
});
plates.forEach(i=>i.decode().catch(()=>{}));
function plate(i){if(!plates[i].naturalWidth)return;c.drawImage(plates[i],0,130,1600,640)}
function camera(x,y,s){tr(800+x,450+y,s);c.translate(-800,-450)}
function grit(n){
 let b=document.createElement('canvas');b.width=b.height=n;return b
}
// Duman ve toz için farklı ölçeklerde iç içe gürültü.
function dust(rgb){
 let b=grit(192),g=b.getContext('2d'),p=g.createImageData(192,192),m=new Float32Array(192*192);
 for(let n=4;n<=128;n*=2){
  let h=Float32Array.from({length:(n+1)**2},()=>rnd()-.5);
  for(let j=0;j<192;j++)for(let i=0;i<192;i++){
   let a=n*i/192,d=n*j/192,k=floor(d)*(n+1)+floor(a),x=smooth(a%1),y=smooth(d%1);
   m[j*192+i]+=pow(4/n,.64)*((1-y)*((1-x)*h[k]+x*h[k+1])+y*((1-x)*h[k+n+1]+x*h[k+n+2]))
  }
 }
 for(let i=0;i<m.length;i++){
  let d=Math.hypot(i%192-96,floor(i/192)-96)/96;
  p.data.set([...rgb,255*smooth(1-d)*lim(.56+1.6*m[i])],i*4)
 }
 g.putImageData(p,0,0);return b
}
const cloud=[dust([31,29,26]),dust([219,171,118]),dust([118,103,89]),dust([248,92,13])];
function puff(x,y,r,index,angle,opacity){
 tr(x,y,1,angle);alpha(opacity);c.drawImage(cloud[index],-r,-r,2*r,2*r);end()
}
function smoke(x,y,sz,off){
 for(let j=0;j<17;j++){
  let f=(t*.16+j/17+off)%1;
  puff(x+(f*f*213+sin(j*163)*25)*sz,y-299*f*sz,sz*(48+117*f),0,j+f,.65*(1-f))
 }
}
function fire(x,y,h){
 tr(x,y,h);c.globalCompositeOperation='screen';glow(0,-6,54+7*cos(9*t+x),'#ff57027a');
 for(let j=0;j<8;j++){
  let f=(j/8+t*1.8)%1,a=7*sin(j*32+f*2.4)+6*f;
  puff(a,-6-f*28,18-7*f,3,t+j,.98-f);
  glow(a,-3-f*22,7*(1-f),'#ffbf58c0')
 }
 end()
}
function arrow(x,y,a,s){
 tr(x,y,s,a);stroke('#281f1c',1.5,-50,0,2,0);stroke('#ffe2a299',1,-54,-1,0,-1);
 let trail=c.createLinearGradient(-107,0,0,0);trail.addColorStop(0,'#ff571200');trail.addColorStop(1,'#ffd286');
 stroke(trail,2.6,-107,0,-1,0);glow(0,0,19,'#ff7605d9');oval('#fffbd6',0,0,4,1.6);end()
}
function volley(start,n,x1,y1,x2,y2,height){
 for(let j=0;j<n;j++){
  let f=(t-start-j*.034)/1.48,dy=sin(j*43)*69;
  if(f<0||f>1)continue;
  arrow(x1+(x2-x1)*f,y1+(y2-y1+dy)*f-4*height*f*(1-f),Math.atan2(y2-y1+dy-4*height*(1-2*f),x2-x1),.42+(j%5)*.12)
 }
}
function motes(n,ash=false){
 for(let j=0;j<n;j++){
  let x=(rnd()*1950+t*(ash?5:47)*(1+j%4))%1950-165+sin(2*t+j)*15,
  y=905-(rnd()*1050+t*(ash?11:45)*(1+j%3))%1050+sin(3*t+j)*9,r=.35+rnd()*1.95;
  tr(x,y,1,t*4+j);alpha(.42+.32*sin(j+t*4));if(!ash&&j%4===0)glow(0,0,r*6,'#ff6901a4');
  oval(ash?'#fff1c1':'#ffab49',0,0,r*.66,r*1.31);end()
 }
}
// Demir kuşaklar, halat ve damarları olan ahşap direkler.
function timber(x,y,u,v,w=30,metal=false){
 tr(x,y,1,Math.atan2(v-y,u-x));let d=Math.hypot(u-x,v-y);
 rect(grad(-w*.5,w*.5,...(metal?['#704928','#1b1c1a','#131516','#050708']:['#825234','#483226','#281c14','#120e0a','#060709'])),-5,-w/2,d+10,w);
 for(let i=0;i<d*w/49;i++){
  let a=rnd()*d,b=(rnd()-.5)*w;
  rect(i%5?'#01050953':'#e4bf8b29',a,b,min(d-a,rnd()*59),.23+rnd()*1.27)
 }
 if(!metal)for(let k of [12,d-13]){
  rect(grad(-w/2,w/2,'#866045','#241d15','#090909','#181512'),k-7,-w/2-1,14,w+2);
  oval('#0b0a09',k,0,4);oval('#785135',k,-1,2);
 }
 end()
}
function cord(x,y,u,v,w=3){
 stroke('#0b0907',w,x,y,u,v);stroke('#c0a58073',w*.23,x,y-1,u,v-1)
}
function rock(x,y,s,a){
 tr(x,y,s,a);let p=c.createRadialGradient(-12,-15,3,3,0,27);
 p.addColorStop(0,'#785640');p.addColorStop(.37,'#37302a');p.addColorStop(1,'#090909');
 path(p,-24,1,-17,-15,-3,-23,13,-20,21,-10,24,8,12,19,-1,22,-14,19);
 for(let i=0;i<84;i++)oval(i%4?'#06070880':'#b89c7735',sin(i*7)*18*cos(i*55),sin(i*55)*19,rnd()*2);
 end()
}
function machine(){
 let f=t-6,q=lim((f-1.45)/.92),rot=1.7*q*q,fly=max(0,f-2.37);
 tr(815,706,.60);c.translate(-780,-660);
 oval('#00000080',755,668,435,25);oval('#00000066',755,664,346,13);
 for(let s of [-1,1]){
  tr(780,0,s,0,1);timber(0,307,310,619,42);timber(104,616,321,615,44);end()
 }
 timber(396,618,1120,618,46);timber(542,622,489,659,38);timber(1000,622,951,659,38);
 cord(403,616,771,291,4);cord(1110,620,791,291,4);
 tr(780,326,1,rot);
 timber(-462,190,168,-69,36);
 for(let i=0;i<15;i++)cord(-452+i*3,168-i*1.2,-436+i*3,206-i*1.2,3);
 const swing=min(1,fly*2);
 cord(-455,192,-552+80*swing,226-140*swing,5);
 cord(-430,180,-541+80*swing,244-140*swing,3);
 if(!fly)rock(-552,226,1.18,rot);
 tr(157,-68,1,-rot);cord(0,0,-54,54,8);cord(0,0,54,54,8);
 for(let j=0;j<6;j++)timber(-59,62+16*j,59,62+16*j,16);
 timber(-34,47,-34,157,9,true);timber(34,47,34,157,9,true);end();end();
 timber(393,640,1099,640,48);
 timber(560,639,781,282,42);timber(972,639,781,282,42);
 timber(570,596,957,596,18);timber(645,646,712,404,18);timber(921,646,845,398,18);
 for(let i=0;i<9;i++)cord(745-i,369+i*4,812+i,362+i*4,4);
 oval('#08080a',780,326,23);oval('#483a2c',779,324,16);oval('#15110f',778,324,12);
 if(fly)rock(780-552*cos(1.7)-226*sin(1.7)+fly*1025,326-552*sin(1.7)+226*cos(1.7)-fly*120+226*fly*fly,1.18,fly*10);
 end()
}

function wide(){
 camera(-t*12,4*t,1.025+t*.025);
 plate(0);
 for(let [x,y,k] of [[967,354,1],[1249,265,.66],[1494,239,.48],[366,661,.73],[183,626,.35],[468,698,.45]]){
  smoke(x,y,k,x*.01);fire(x,y,k*.62)
 }
 glow(214,443,300,'#ff872431');
 volley(2.15,32,-190,750,1105,307,186);volley(4.3,22,990,353,30,715,124);
 for(let j=0;j<8;j++)puff(-201+j*304+t*43,691+27*sin(j),253,2,j+.2*t,.19);
 end()
}
function launch(){
 let f=t-6,rise=smooth((f-1.55)/.96);
 camera(28-f*18-44*rise,-15+f*7+42*rise,1.11+.052*rise);
 plate(1);
 fire(194,339,.64);fire(1515,361,.73);
 for(let j=0;j<8;j++)puff(-390+j*292+f*52,521+82*sin(j),290,1,j+f*.13,.23);
 machine();
 if(f>1.44){
  let q=f-1.44;for(let j=0;j<12;j++)puff(795+sin(j*57)*(140+69*q),696-28*q,42+61*q,2,j+q*.36,.44/(1+q))
 }
 glow(277,344,244,'#ff832f4b');
 for(let j=0;j<5;j++)puff(-120+j*442+f*43,718+61*sin(j),273,2,j+.2*t,.28);
 end()
}
function impact(){
 let q=t-11.35;
 camera(-15-(t-10)*19,11,1.07+.037*(t-10));plate(2);
 if(q<0){
  let x=992+q*1040,y=454+q*401+q*q*224;
  rock(x,y,1.47,q*6)
 }else{
  let f=1-Math.exp(-3*q);
  puff(999,452,204,0,.4,1);puff(1010,457,119,0,1.55,1);
  glow(997,458,310*Math.exp(-q*5),'#fff3bccc');
  for(let j=0;j<62;j++){
   let a=rnd()*tau,r=rnd()*f*291;
   let x=988+r*cos(a)-q*55,y=453+r*.62*sin(a)-q*32;
   puff(x,y,(39+rnd()*169)*(f+.26)+q*54,j%5?2:0,j+q*.5,.96)
  }
  for(let j=0;j<102;j++){
   let u=rnd()*1182-760,v=-rnd()*740;
   let sz=4+pow(rnd(),4)*51;
   tr(990+q*u,454+v*q+390*q*q,sz/44,q*(rnd()*17-8)+j);
   c.beginPath();c.moveTo(-17,-9);c.lineTo(12,-16);c.lineTo(22,7);c.lineTo(-11,14);c.closePath();c.clip();
   c.drawImage(plates[2],801+rnd()*174,200+rnd()*199,49,40,-23,-19,49,40);
   rect('#100c09a8',-23,-19,49,40);path('#03080baa',-23,0,22,6,21,18,-21,16);end()
  }
  for(let j=0;j<25;j++){
   let a=j*35,r=f*(55+j*17);
   puff(988+r*cos(a)-q*84,451+r*.55*sin(a)+62*q*q,44+q*99,1,j+q*.72,.28)
  }
 }
 end();
 if(q>0){tr();alpha(.36*Math.exp(-10*q));rect('#ffc786',0,0,1600,900);end()}
}
function caption(start,stop,s){
 if(t<start||t>stop)return;
 tr();alpha(smooth((t-start)*3)*smooth((stop-t)*3));c.shadowColor='#000';c.shadowBlur=7;
 txt(s,800,825,32,'#ffe8ca',.3);end()
}
const grain=document.createElement('canvas');grain.width=grain.height=384;
const g=grain.getContext('2d'),pixels=g.createImageData(384,384);
for(let i=0;i<pixels.data.length;i+=4){let a=rnd()*255;pixels.data.set([a,a,a,19],i)}
g.putImageData(pixels,0,0);
let vignette=c.createRadialGradient(800,428,225,800,432,907);vignette.addColorStop(0,'#03041000');vignette.addColorStop(1,'#040310b4');
function frame(time,poster=false){
 t=poster?3.15:time;seed=42;
 c.save();c.setTransform(canvas.width/1600,0,0,canvas.height/900,0,0);
 rect('#090912',0,0,1600,900);
 let hit=t-11.35,amp=hit<0?0:20*Math.exp(-hit*2.8);
 tr(amp*sin(t*145),amp*cos(t*121));
 if(t<6)wide();else if(t<10)launch();else impact();
 end();rect(vignette,0,0,1600,900);motes(t<14?114:58,t>=14&&t<19);
 tr(-floor(t*24)*43%384,-floor(t*24)*31%384);rect(c.createPattern(grain,'repeat'),0,0,2100,1400);end();
 if(poster){rect('#100a15a1',0,0,1600,900);title(2);txt("1234",800,277,32,'#ffbc78',10)}
 else if(t<5.6){
  tr();alpha(smooth((t-.7)*1.5)*smooth((5.6-t)*1.7));c.shadowColor='#31121b';c.shadowBlur=16;
  txt('HARPUT',339,516,65,pale,12,true);txt('1 2 3 4',338,571,30,pale,7);end()
 }
 rect('#06080c',0,0,1600,130);rect('#06080c',0,770,1600,130);
 if(!poster){
  caption(1.05,5.7,'Harput kuşatma altındaydı.');
  caption(6.4,9.9,'Surlar her darbede biraz daha sarsılıyordu.');
  caption(14.2,18.24,'Son nöbetçi de surlara koştu.');
  tr();alpha(max(1-t*1.4,smooth((t-13.4)/.6)*smooth((14.65-t)/.65),smooth((t-18.3)/.65)*smooth((19.5-t)/.5),smooth((t-23)/1)));rect('#050609',0,0,1600,900);end()
 }
 end()
}
return {frame,canvas,duration:14}
})();

