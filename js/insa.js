/* =====================================================================
   INSA.JS — Bölüm kurma araçları
   Bolum sınıfı: duvar, zemin, kemer, fıçı, meşale, kapı... ne gerekiyorsa.
   Aynı malzemeden parçalar tek geometride birleşir (hızlı çalışsın diye).
   ===================================================================== */
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _c = new THREE.Color();

// Geometri biriktirici
class Yigin {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.t = 0; }
  ekle(geo, m, renk = 0xffffff, uvK = 1) {
    const P = geo.attributes.position, N = geo.attributes.normal, T = geo.attributes.uv, C = geo.attributes.color;
    const nm = new THREE.Matrix3().getNormalMatrix(m); _c.set(renk);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.u.push(T ? T.getX(i) * uvK : 0, T ? T.getY(i) * uvK : 0);
      if (C) this.c.push(C.getX(i) * _c.r, C.getY(i) * _c.g, C.getZ(i) * _c.b); else this.c.push(_c.r, _c.g, _c.b);
    }
    const I = geo.index;
    if (I) for (let i = 0; i < I.count; i++) this.i.push(I.getX(i) + this.t);
    else for (let i = 0; i < P.count; i++) this.i.push(i + this.t);
    this.t += P.count; return this;
  }
  // parça: konum, dönüş, ölçek ile kolay ekleme
  P(geo, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], c = 0xffffff, k = 1 } = {}) {
    if (typeof s === 'number') s = [s, s, s];
    _m4.compose(_v.set(...p), _q.setFromEuler(_e.set(...r)), _v2.set(...s));
    return this.ekle(geo, _m4.clone(), c, k);
  }
  bitir() {
    for (let i = 0; i < this.n.length; i += 3) if (!(Math.abs(this.n[i]) + Math.abs(this.n[i + 1]) + Math.abs(this.n[i + 2]) > 0.01)) { this.n[i] = 0; this.n[i + 1] = 1; this.n[i + 2] = 0; } // ezilmiş üçgenlerin boş normali
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); return g;
  }
}

// Dünya ölçeğinde dokulu kutu (taşlar her duvarda aynı boyda görünür); dipler hafif karanlık
function kutuGeo(x0, x1, y0, y1, z0, z1, { dip = true, olcek = 3 } = {}) {
  const p = [], n = [], u = [], c = [], ix = []; let t = 0;
  const yuz = (a, b, cc, d, nx, ny, nz, uv, k) => {
    for (const q of [a, b, cc, d]) { p.push(...q); n.push(nx, ny, nz); }
    u.push(...uv.map((q) => q / olcek)); for (const q of k) c.push(q, q, q);
    ix.push(t, t + 1, t + 2, t, t + 2, t + 3); t += 4;
  };
  const ys = dip && y1 - y0 > 1.4 ? [y0, y0 + 0.9, y1] : [y0, y1], kr = (y) => (dip && y1 - y0 > 1.4 && y === y0 ? 0.5 : 1);
  for (let s = 0; s < ys.length - 1; s++) {
    const a = ys[s], b = ys[s + 1], ka = kr(a), kb = kr(b), k = [ka, ka, kb, kb];
    yuz([x0, a, z1], [x1, a, z1], [x1, b, z1], [x0, b, z1], 0, 0, 1, [x0, a, x1, a, x1, b, x0, b], k);
    yuz([x1, a, z0], [x0, a, z0], [x0, b, z0], [x1, b, z0], 0, 0, -1, [-x1, a, -x0, a, -x0, b, -x1, b], k);
    yuz([x1, a, z1], [x1, a, z0], [x1, b, z0], [x1, b, z1], 1, 0, 0, [-z1, a, -z0, a, -z0, b, -z1, b], k);
    yuz([x0, a, z0], [x0, a, z1], [x0, b, z1], [x0, b, z0], -1, 0, 0, [z0, a, z1, a, z1, b, z0, b], k);
  }
  const k = [1, 1, 1, 1];
  yuz([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, [x0, -z1, x1, -z1, x1, -z0, x0, -z0], k);
  yuz([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, -1, 0, [x0, z0, x1, z0, x1, z1, x0, z1], k);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
  return g;
}

// Hazır temel şekiller
const S = {
  kutu: new THREE.BoxGeometry(1, 1, 1), kure: new THREE.SphereGeometry(1, 14, 10), silindir: new THREE.CylinderGeometry(1, 1, 1, 14),
  koni: new THREE.ConeGeometry(1, 1, 14), kapsul: (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10), halka: (r, k, y = Math.PI * 2) => new THREE.TorusGeometry(r, k, 6, 18, y),
  torna: (noktalar, n = 14) => new THREE.LatheGeometry(noktalar.map((q) => new THREE.Vector2(q[0], q[1])), n),
  kesik: (ust, alt, h, n = 12, acik = false) => new THREE.CylinderGeometry(ust, alt, h, n, 1, acik),
};

// v4'teki kırık taş biçimi: yontulmuş, köşeleri kopmuş blok
S.tasParca = [3, 19, 41, 77].map((seed) => {
  const r = (i) => { const a = Math.sin((seed + i) * 127.1 + 43.7) * 43758.5453; return a - Math.floor(a); }, dis = [[-0.84, -0.72], [0.55, -0.94], [0.95, -0.42], [0.88, 0.64], [0.35, 1], [-0.68, 0.83], [-1, 0.1]];
  const h = [-0.94, 0, 0.92].map((y, j) => dis.map(([x, z], i) => { const f = 0.85 + 0.18 * r(i * 2 + j), s = j === 1 ? 1 : 0.81; return [x * f * s, y * (0.79 + 0.21 * r(21 + i + j)), z * f * s]; })), p = [], t = (a, b, c) => p.push(...a, ...b, ...c);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 7; i++) { const j = (i + 1) % 7; t(h[k][i], h[k + 1][i], h[k][j]); t(h[k + 1][i], h[k + 1][j], h[k][j]); } for (let i = 1; i < 6; i++) { t(h[0][0], h[0][i], h[0][i + 1]); t(h[2][0], h[2][i + 1], h[2][i]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.map((v) => v * 0.55), 3)); g.computeVertexNormals(); const N = g.attributes.normal, P = g.attributes.position, u = []; for (let i = 0; i < P.count; i++) { const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)); u.push(ax > 0.6 ? P.getZ(i) : P.getX(i), ay > 0.6 ? P.getZ(i) : P.getY(i)); } g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
});

class Bolum {
  constructor(ad, o = {}) {
    this.ad = ad; this.grup = new THREE.Group(); this.yigin = {};
    this.kutular = []; this.etkilesimler = []; this.askerler = []; this.alevler = []; this.isiklar = [];
    this.golgeler = []; this.aydinliklar = []; this.guncelle = []; this.sutlu = []; this.tetikler = []; this.zaman = 0;
    this.icMekan = !!o.ic; this.r = Malzeme.rasgele(o.tohum || 5);
    this.ortam = Object.assign(o.ic
      ? { sis: 0x0e0f12, sisY: 0.032, gok: 0x59627a, yer: 0x3a2c1e, yari: 0.9, ay: 0xa9bce6, ayG: 0.4 }
      : { sis: 0x10151f, sisY: 0.013, gok: 0x62749a, yer: 0x4a3f34, yari: 1.75, ay: 0xa9c4ff, ayG: 1.7 }, o.ortam || {});
  }
  y(mat) { return this.yigin[mat] || (this.yigin[mat] = new Yigin()); }
  // sonuna _ konan malzeme gölge düşürmez (tavanlar)
  carpis(x0, x1, y0, y1, z0, z1, o = {}) { const k = Object.assign({ x0, x1, y0, y1, z0, z1, aktif: true, gorus: true, kamera: true }, o); this.kutular.push(k); return k; }
  blok(x0, x1, y0, y1, z0, z1, mat = 'tas', o = {}) {
    this.y(mat).ekle(kutuGeo(x0, x1, y0, y1, z0, z1, o), new THREE.Matrix4(), o.renk || 0xffffff);
    return o.gecir ? null : this.carpis(x0, x1, y0, y1, z0, z1, o.c || {});
  }
  zemin(x0, x1, z0, z1, mat = 'zemin', y = 0, kal = 0.6, o = {}) { return this.blok(x0, x1, y - kal, y, z0, z1, mat, Object.assign({ dip: false }, o)); }
  tavan(x0, x1, z0, z1, y, mat = 'tas_') { return this.blok(x0, x1, y, y + 0.4, z0, z1, mat, { dip: false, renk: 0x777777 }); }

  // Sivri kemerli duvar parçası: açıklığın üstünü kapatır (Artuklu kemeri)
  kemerUst(eksen, sabit, kal, a, b, acH, ustY, y0 = 0, mat = 'tas') {
    const w = b - a, m = (a + b) / 2, s = new THREE.Shape(), y1 = y0 + acH, tepe = Math.min(ustY - 0.1, y1 + w * 0.42);
    s.moveTo(a, ustY); s.lineTo(a, y1); s.quadraticCurveTo(a + w * 0.06, y1 + (tepe - y1) * 0.72, m, tepe);
    s.quadraticCurveTo(b - w * 0.06, y1 + (tepe - y1) * 0.72, b, y1); s.lineTo(b, ustY); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: kal, bevelEnabled: false, curveSegments: 7 }), M = new THREE.Matrix4();
    if (eksen === 'x') M.makeTranslation(0, 0, sabit - kal / 2);
    else { M.makeRotationY(-Math.PI / 2); M.setPosition(sabit + kal / 2, 0, 0); }
    this.y(mat).ekle(g, M, 0xffffff, 1 / 3);
    const alt = y1 + (tepe - y1) * 0.55;
    if (eksen === 'x') this.carpis(a, b, alt, ustY, sabit - kal / 2, sabit + kal / 2); else this.carpis(sabit - kal / 2, sabit + kal / 2, alt, ustY, a, b);
    // taş söve
    for (const u of [a, b]) for (let i = 0; i < 4; i++) {
      const h = acH / 4, e = i % 2 ? 0.16 : 0.09, k = kal / 2 + 0.05, yy = y0 + i * h;
      if (eksen === 'x') this.blok(u - e, u + e * 0.4 * (u === a ? 1 : 1), yy, yy + h - 0.02, sabit - k, sabit + k, mat, { gecir: 1, dip: false, renk: 0xcfc6b8 });
      else this.blok(sabit - k, sabit + k, yy, yy + h - 0.02, u - e, u + e * 0.4, mat, { gecir: 1, dip: false, renk: 0xcfc6b8 });
    }
  }
  // x boyunca uzanan duvar; acik: [[x0,x1,yükseklik],...]
  duvarX(z, x0, x1, h, acik = [], o = {}) {
    const k = o.kal || 0.8, y0 = o.y || 0, mat = o.mat || 'tas'; let x = x0;
    for (const [a, b, ah] of acik.slice().sort((p, q) => p[0] - q[0])) {
      if (a > x) this.blok(x, a, y0, y0 + h, z - k / 2, z + k / 2, mat);
      if (ah) this.kemerUst('x', z, k, a, b, ah, y0 + h, y0, mat); x = b;
    }
    if (x < x1) this.blok(x, x1, y0, y0 + h, z - k / 2, z + k / 2, mat);
  }
  duvarZ(x, z0, z1, h, acik = [], o = {}) {
    const k = o.kal || 0.8, y0 = o.y || 0, mat = o.mat || 'tas'; let z = z0;
    for (const [a, b, ah] of acik.slice().sort((p, q) => p[0] - q[0])) {
      if (a > z) this.blok(x - k / 2, x + k / 2, y0, y0 + h, z, a, mat);
      if (ah) this.kemerUst('z', x, k, a, b, ah, y0 + h, y0, mat); z = b;
    }
    if (z < z1) this.blok(x - k / 2, x + k / 2, y0, y0 + h, z, z1, mat);
  }
  // tavanı taşıyan kemer kaburgası
  kaburga(eksen, sabit, a, b, ustY, kal = 0.45) {
    const w = b - a, m = (a + b) / 2, s = new THREE.Shape(), d = 0.35, y1 = ustY - Math.min(1.5, w * 0.35);
    s.moveTo(a, 0); s.lineTo(a, ustY + 0.05); s.lineTo(b, ustY + 0.05); s.lineTo(b, 0); s.lineTo(b - d, 0); s.lineTo(b - d, y1);
    s.quadraticCurveTo(b - d - w * 0.06, ustY - 0.4, m, ustY - 0.12); s.quadraticCurveTo(a + d + w * 0.06, ustY - 0.4, a + d, y1); s.lineTo(a + d, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: kal, bevelEnabled: false, curveSegments: 8 }), M = new THREE.Matrix4();
    if (eksen === 'x') M.makeTranslation(0, 0, sabit - kal / 2); else { M.makeRotationY(-Math.PI / 2); M.setPosition(sabit + kal / 2, 0, 0); }
    this.y('tas_').ekle(g, M, 0xc9c0b2, 1 / 3);
    for (const [p, q] of [[a, a + d], [b - d, b]]) eksen === 'x' ? this.carpis(p, q, 0, ustY, sabit - kal / 2, sabit + kal / 2) : this.carpis(sabit - kal / 2, sabit + kal / 2, 0, ustY, p, q);
  }
  // sivri beşik tonoz tavan
  tonoz(eksen, a, b, u0, u1, ustY, y1) {
    const n = 14, p = [], no = [], uv = [], ix = [], w = b - a, m = Math.max(1, Math.round((u1 - u0) / 6)); let boy = 0, px = a, py = y1;
    const pr = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1, x = (a + b) / 2 + t * w / 2, y = y1 + (ustY - y1) * Math.pow(1 - Math.pow(Math.abs(t), 1.9), 0.62); boy += Math.hypot(x - px, y - py); px = x; py = y; return [x, y, boy]; });
    for (let k = 0; k <= m; k++) for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * k / m, q = pr[Math.max(0, i - 1)], r = pr[Math.min(n, i + 1)], l = Math.hypot(r[0] - q[0], r[1] - q[1]), nx = (r[1] - q[1]) / l, ny = -(r[0] - q[0]) / l; if (eksen === 'z') { p.push(pr[i][0], pr[i][1], u); no.push(nx, ny, 0); } else { p.push(u, pr[i][1], pr[i][0]); no.push(0, ny, nx); } uv.push(u / 3, pr[i][2] / 3); if (k < m && i < n) { const c = k * (n + 1) + i, d = c + n + 1; eksen === 'z' ? ix.push(c, c + 1, d, c + 1, d + 1, d) : ix.push(c, d, c + 1, c + 1, d, d + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); this.y('tas_').ekle(g, new THREE.Matrix4(), 0xb5ada0);
  }
  // sur dişleri
  mazgal(eksen, sabit, a, b, y, kal = 0.8, o = {}) {
    const n = Math.max(1, Math.round((b - a) / 1.7)), ad = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const p = a + i * ad + ad * 0.2, q = p + ad * 0.6;
      if (eksen === 'x') this.blok(p, q, y, y + 0.9, sabit - kal / 2, sabit + kal / 2, 'tas', { gecir: !o.kat, dip: false });
      else this.blok(sabit - kal / 2, sabit + kal / 2, y, y + 0.9, p, q, 'tas', { gecir: !o.kat, dip: false });
    }
  }
  sutun(x, z, h, r = 0.34) {
    this.y('tas').P(S.silindir, { p: [x, h / 2, z], s: [r, h, r], k: 1 });
    this.blok(x - r * 1.4, x + r * 1.4, 0, 0.35, z - r * 1.4, z + r * 1.4, 'tas', { gecir: 1 });
    this.y('tas').P(S.kesik(r * 1.7, r, 0.45), { p: [x, h - 0.4, z] }); this.blok(x - r * 1.8, x + r * 1.8, h - 0.2, h, z - r * 1.8, z + r * 1.8, 'tas', { gecir: 1 });
    this.carpis(x - r, x + r, 0, h, z - r, z + r);
  }

  // ---------- Eşyalar ----------
  isik(x, y, z, renk = 0xff8a3a, guc = 14, menzil = 11, titrek = 1) { const l = { x, y, z, renk: new THREE.Color(renk), guc, menzil, titrek, faz: this.r() * 99, ac: 1 }; this.isiklar.push(l); return l; }
  alev(x, y, z, boy = 1) { const a = { x, y, z, boy, ac: 1 }; this.alevler.push(a); return a; }
  mesale(x, y, z, nx = 0, nz = 0, guc = 15) { // nx,nz: duvardan dışarı yön
    const ax = x + nx * 0.28, az = z + nz * 0.28;
    this.y('demir').P(S.kutu, { p: [x + nx * 0.03, y - 0.25, z + nz * 0.03], s: [0.14, 0.4, 0.14], c: 0x3a3632 });
    this.y('demir').P(S.kutu, { p: [x + nx * 0.16, y - 0.3, z + nz * 0.16], s: [0.05 + Math.abs(nx) * 0.26, 0.05, 0.05 + Math.abs(nz) * 0.26], c: 0x3a3632 });
    this.y('ahsap').P(S.kesik(0.055, 0.035, 0.6), { p: [ax, y - 0.22, az], r: [nz * 0.18, 0, -nx * 0.18], c: 0xaa8866 });
    this.y('demir').P(S.halka(0.075, 0.018), { p: [ax + nx * 0.04, y + 0.03, az + nz * 0.04], r: [Math.PI / 2, 0, 0], c: 0x3a3632 });
    const a = this.alev(ax + nx * 0.05, y + 0.05, az + nz * 0.05, 0.85), l = this.isik(ax + nx * 0.25, y + 0.35, az + nz * 0.25, 0xffa055, guc);
    return { a, l };
  }
  // Çayda çıra tabağı: üflenip söndürülebilir. Yanarken çevresi aydınlık, sönünce gölge olur.
  cira(x, z, { yari = 3.4, sonmez = false } = {}) {
    const y = this.y('duz'), b = this.y('demir');
    b.P(S.kesik(0.05, 0.05, 0.85), { p: [x, 0.42, z], c: 0x6b5a40 }); b.P(S.kesik(0.09, 0.28, 0.1), { p: [x, 0.05, z], c: 0x6b5a40 });
    b.P(S.torna([[0.02, 0], [0.3, 0.02], [0.4, 0.1], [0.42, 0.1], [0.32, 0], [0.02, -0.03]], 20), { p: [x, 0.88, z], c: 0xb98a45 });
    const al = [];
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, px = x + Math.cos(a) * 0.24, pz = z + Math.sin(a) * 0.24, h = 0.1 + this.r() * 0.1; y.P(S.silindir, { p: [px, 0.9 + h / 2, pz], s: [0.03, h, 0.03], c: 0xe8dcc0 }); al.push(this.alev(px, 0.89 + h, pz, 0.24)); }
    const l = this.isik(x, 1.5, z, 0xffbe74, 12, 8), alan = { x, z, r: yari, ac: true }; this.aydinliklar.push(alan);
    this.carpis(x - 0.25, x + 0.25, 0, 0.95, z - 0.25, z + 0.25, { gorus: false, kamera: false });
    const c = { x, z, l, al, alan, yanik: true, sondur: () => {
      if (!c.yanik) return; c.yanik = false; al.forEach((q) => (q.ac = 0)); l.ac = 0; alan.ac = false; this.golge(x, z, yari); this.alevTazele();
    } };
    if (!sonmez) this.etkilesim(x, 1, z, 1.9, 'Çırayı üfle (gölge oluşur)', (e) => { e.aktif = false; c.sondur(); Ses.ufle(); Oyun.duman(new THREE.Vector3(x, 1.2, z), 8, 0x9aa0b0, 0.35, 0.5); });
    return c;
  }
  // Gölge alanı: içinde eğilirsen görünmezsin
  golge(x, z, r = 2, rz = r) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: Bolum.leke, color: 0x01030a, transparent: true, opacity: 0.88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -Math.PI / 2; m.scale.set(r * 2.7, rz * 2.7, 1); m.position.set(x, 0.02, z); m.renderOrder = 1; this.grup.add(m);
    const g = { x, z, r, rz, m }; this.golgeler.push(g); return g;
  }
  fici(x, z, y = 0, o = {}) {
    const g = S.torna([[0, 0], [0.3, 0], [0.38, 0.22], [0.41, 0.48], [0.38, 0.74], [0.3, 0.96], [0, 0.96]], 16);
    this.y('ahsap').P(g, { p: [x, y, z], r: [0, this.r() * 6, 0], c: 0xc9a27a, k: 1 });
    for (const h of [0.2, 0.76]) this.y('demir').P(S.halka(0.375, 0.02), { p: [x, y + h, z], r: [Math.PI / 2, 0, 0], c: 0x4a4440 });
    if (!o.gecir) this.carpis(x - 0.36, x + 0.36, y, y + 0.96, z - 0.36, z + 0.36, { kamera: false });
  }
  sandik(x, z, w = 0.9, h = 0.8, d = 0.9, y = 0, a = 0) {
    this.y('ahsap').P(S.kutu, { p: [x, y + h / 2, z], s: [w, h, d], r: [0, a, 0], c: 0xb8916a, k: 0.45 });
    for (const q of [-1, 1]) for (const u of [0.06, h - 0.06]) this.y('ahsap').P(S.kutu, { p: [x + Math.sin(a) * q * (d / 2 + 0.01), y + u, z + Math.cos(a) * q * (d / 2 + 0.01)], s: [w + 0.05, 0.12, 0.05], r: [0, a, 0], c: 0x7c5c40, k: 0.4 });
    const e = (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) / 2; this.carpis(x - w * e, x + w * e, y, y + h, z - d * e, z + d * e, { kamera: h > 1.5 });
  }
  kup(x, z, b = 1, renk = 0xa8623c) {
    this.y('duz').P(S.torna([[0, 0], [0.16, 0], [0.34, 0.28], [0.38, 0.52], [0.27, 0.82], [0.14, 0.93], [0.19, 1.02], [0.15, 1.02], [0.1, 0.94], [0, 0.9]], 16), { p: [x, 0, z], s: b, c: renk });
    this.carpis(x - 0.3 * b, x + 0.3 * b, 0, b, z - 0.3 * b, z + 0.3 * b, { kamera: false });
  }
  cuval(x, z, b = 1) { this.y('duz').P(S.kure, { p: [x, 0.3 * b, z], s: [0.42 * b, 0.36 * b, 0.34 * b], r: [0, this.r() * 3, 0.1], c: 0x8d7a58 }); this.y('duz').P(S.koni, { p: [x + 0.05, 0.68 * b, z], s: [0.13 * b, 0.25 * b, 0.13 * b], r: [0.2, 0, 0.2], c: 0x7d6b4c }); this.carpis(x - 0.35 * b, x + 0.35 * b, 0, 0.6 * b, z - 0.35 * b, z + 0.35 * b, { kamera: false }); }
  masa(x, z, w = 2, d = 1, h = 0.82) {
    this.y('ahsap').P(S.kutu, { p: [x, h, z], s: [w, 0.09, d], c: 0xa07a56, k: 0.6 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.y('ahsap').P(S.kutu, { p: [x + a * (w / 2 - 0.12), h / 2, z + b * (d / 2 - 0.12)], s: [0.11, h, 0.11], c: 0x7c5c40, k: 0.4 });
    this.carpis(x - w / 2, x + w / 2, 0, h + 0.05, z - d / 2, z + d / 2, { kamera: false, gorus: false });
  }
  raf(x, z, w, d, h = 2.2) { // dolap: arkasını göstermez
    this.y('ahsap').P(S.kutu, { p: [x, h / 2, z], s: [w * 0.96, h, d * 0.9], c: 0x6e5038, k: 0.6 }); const uz = w > d;
    for (let i = 0; i <= 4; i++) this.y('ahsap').P(S.kutu, { p: [x, 0.06 + i * (h - 0.1) / 4, z], s: [w + 0.06, 0.07, d + 0.06], c: 0xa07a56, k: 0.4 });
    const n = Math.floor((uz ? w : d) / 0.4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) if (this.r() < 0.7) { const o = -((uz ? w : d) / 2) + 0.25 + i * 0.4, y = 0.1 + k * (h - 0.1) / 4; for (const s of [-1, 1]) this.y('duz').P(S.torna([[0, 0], [0.09, 0], [0.13, 0.12], [0.06, 0.24], [0.08, 0.28], [0, 0.28]], 8), { p: [x + (uz ? o : s * w / 2 * 0.95), y, z + (uz ? s * d / 2 * 0.95 : o)], c: [0x9c5a38, 0x6f7f78, 0xb39a62][Math.floor(this.r() * 3)] }); }
    this.carpis(x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2);
  }
  enkaz(x, z, r = 2, n = 26, yuk = 1, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = this.r() * 6.283, d = Math.sqrt(this.r()) * r, k = (1 - d / r) * yuk, s = 0.18 + this.r() * 0.42 + k * 0.3;
      this.y(o.mat || 'tas').P(S.tasParca[i % 4], { p: [x + Math.cos(a) * d, this.r() * k * 1.4 + s * 0.25, z + Math.sin(a) * d], s: [s * 1.3, s * 0.8, s], r: [this.r() * 3, this.r() * 3, this.r() * 3], c: 0xb5aa9a, k: 0.3 });
    }
    this.y('kaya').P(S.kure, { p: [x, 0, z], s: [r * 0.8, yuk * 0.8, r * 0.8], c: 0x9a9084 });
    if (!o.gecir) this.carpis(x - r * 0.75, x + r * 0.75, 0, yuk * 1.3, z - r * 0.75, z + r * 0.75);
  }
  kazikli(x0, x1, z, h = 2.6, eksen = 'x') { // demir parmaklık
    const n = Math.round((x1 - x0) / 0.24);
    for (let i = 0; i <= n; i++) { const u = x0 + (x1 - x0) * i / n; this.y('demir').P(S.silindir, { p: eksen === 'x' ? [u, h / 2, z] : [z, h / 2, u], s: [0.028, h, 0.028], c: 0x4a4644 }); }
    for (const q of [0.5, h - 0.5]) this.y('demir').P(S.kutu, { p: eksen === 'x' ? [(x0 + x1) / 2, q, z] : [z, q, (x0 + x1) / 2], s: eksen === 'x' ? [x1 - x0, 0.08, 0.05] : [0.05, 0.08, x1 - x0], c: 0x4a4644 });
    return eksen === 'x' ? this.carpis(x0, x1, 0, h, z - 0.08, z + 0.08, { gorus: false, kamera: false }) : this.carpis(z - 0.08, z + 0.08, 0, h, x0, x1, { gorus: false, kamera: false });
  }
  // Çift kanatlı ahşap kapı. eksen: duvarın yönü
  kapi(x, z, w, h, eksen = 'x', o = {}) {
    const g = new THREE.Group(); g.position.set(x, o.y || 0, z); if (eksen === 'z') g.rotation.y = Math.PI / 2;
    const kan = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group(); p.position.x = s * w / 2; const y = new Yigin(), d = new Yigin(), ic = -s * w / 4;
      y.P(S.kutu, { p: [ic, h / 2, 0], s: [w / 2 - 0.02, h, 0.14], c: 0x9a7350, k: 0.8 });
      for (const q of [0.18, 0.5, 0.82]) { d.P(S.kutu, { p: [ic, h * q, 0], s: [w / 2 - 0.03, 0.13, 0.19], c: 0x4c4640 }); for (let i = 0; i < 5; i++) d.P(S.kure, { p: [-s * (0.12 + i * (w / 2 - 0.24) / 4), h * q, 0], s: [0.04, 0.04, 0.125], c: 0x7a6e60 }); }
      d.P(S.halka(0.11, 0.022), { p: [-s * (w / 2 - 0.2), h * 0.42, 0.12], c: 0x9c8450 }); d.P(S.halka(0.11, 0.022), { p: [-s * (w / 2 - 0.2), h * 0.42, -0.12], c: 0x9c8450 });
      for (const [yy, k] of [[y, 'ahsap'], [d, 'demir']]) { const m = new THREE.Mesh(yy.bitir(), Malzeme.K[k]); m.castShadow = m.receiveShadow = true; p.add(m); }
      g.add(p); kan.push(p);
    }
    { const y = new Yigin(); y.P(S.kutu, { p: [0, h + w * 0.21, 0], s: [w, w * 0.44, 0.1], c: 0x7a5a3e, k: 0.8 }); const m = new THREE.Mesh(y.bitir(), Malzeme.K.ahsap); m.receiveShadow = true; g.add(m); } // kemer altı dolgu
    this.grup.add(g);
    const y0 = o.y || 0, c = eksen === 'x' ? this.carpis(x - w / 2, x + w / 2, y0, y0 + h, z - 0.15, z + 0.15) : this.carpis(x - 0.15, x + 0.15, y0, y0 + h, z - w / 2, z + w / 2);
    const k = { x, z, g, kan, c, a: 0, hedef: 0, hiz: 1.2, yon: o.yon || 1, ac: () => { k.hedef = 1; c.aktif = false; Ses.kapi(); }, kapat: (ani) => { k.hedef = 0; c.aktif = true; if (ani) k.a = 0; else Ses.kapi(); } };
    this.guncelle.push((dt) => { k.a += Math.sign(k.hedef - k.a) * Math.min(Math.abs(k.hedef - k.a), dt * k.hiz); const e = k.a * k.a * (3 - 2 * k.a) * 1.75 * k.yon; kan[0].rotation.y = -e; kan[1].rotation.y = e; });
    return k;
  }
  // Kapının arkasındaki geçit. tip: 'duz' | 'in' (merdiven iner) | 'cik' (merdiven çıkar).
  // Sonunda duvar değil köşe vardır: yol 'taraf' yönüne döner, köşenin ardından ışık vurur.
  gecit(eksen, x, z, yon, w, h, o = {}) {
    const y = o.y || 0, tip = o.tip || 'duz', taraf = o.taraf || 1, mat = o.mat || 'tas', zem = o.zem || 'zemin', a = 0.35, g = w / 2 + 0.15, ku = h + w * 0.42 + 0.35, bas = o.bas || 1.6, n = tip === 'duz' ? 0 : 9, bas1 = bas + n * 0.38, kot = tip === 'in' ? -0.2 * n : tip === 'cik' ? 0.2 * n : 0, son = bas1 + Math.max(2.2, w * 0.8), yy = y + kot, U = 6.5;
    const B = (u0, u1, y0, y1, d0, d1, m, q) => { const p = Math.min(yon * d0, yon * d1), r = Math.max(yon * d0, yon * d1); return eksen === 'x' ? this.blok(x + u0, x + u1, y0, y1, z + p, z + r, m, q) : this.blok(x + p, x + r, y0, y1, z + u0, z + u1, m, q); }, D = { dip: false }, T = { dip: false, renk: 0x888888 };
    const alt = Math.min(y, yy), ust = Math.max(y, yy) + ku;
    B(-g - 0.6, g + 0.6, y - 0.6, y, -0.2, bas, zem, D); for (let i = 0; i < n; i++) { const k = y + (tip === 'in' ? -0.2 : 0.2) * (i + 1); B(-g, g, k - 0.8, k, bas + i * 0.38, bas + (i + 1) * 0.38, zem, D); }
    B(-g - 0.6, g + 0.6, yy - 0.6, yy, bas1, son + 0.6, zem, D); // sahanlık
    const du = (s) => (s === taraf ? bas1 + 0.1 : son); for (const s of [-1, 1]) B(s < 0 ? -g - 0.6 : g, s < 0 ? -g : g + 0.6, alt - 0.4, ust, a, du(s), mat); // yan duvarlar; dönüş yönünde açıklık
    B(-g - 0.6, g + 0.6, alt - 0.4, ust, son, son + 0.6, mat); // karşı duvar
    { const p = taraf > 0 ? g : -g - U, q = taraf > 0 ? g + U : -g; B(p, q, yy - 0.6, yy, bas1 + 0.1, son, zem, D); B(p, q, yy, yy + ku, bas1 - 0.5, bas1 + 0.1, mat); B(p, q, yy, yy + ku, son, son + 0.6, mat); B(p, q, yy + ku - 0.35, yy + ku + 0.05, bas1 - 0.5, son + 0.6, mat + '_', T); B(taraf > 0 ? q : p - 0.6, taraf > 0 ? q + 0.6 : p, yy, yy + ku, bas1, son, mat); } // dönen koridor
    // tavan merdiveni izler
    B(-g - 0.6, g + 0.6, y + ku, y + ku + 0.4, a, bas + 0.2, mat + '_', T); for (let i = 0; i < n; i += 3) { const k = y + ku + (tip === 'in' ? -0.2 * i : 0.2 * (i + 3)); B(-g, g, k, k + 0.9, bas + i * 0.38, bas + (i + 3) * 0.38, mat + '_', T); } B(-g - 0.6, g + 0.6, yy + ku, yy + ku + 0.4, bas1, son + 0.6, mat + '_', T);
    const L = (u, k, d, renk, guc, men, tit) => (eksen === 'x' ? this.isik(x + u, k, z + yon * d, renk, guc, men, tit) : this.isik(x + yon * d, k, z + u, renk, guc, men, tit)), or = (bas1 + son) / 2, r = o.renk || 0xffb070, tt = o.renk ? 0 : 1; L(taraf * (g + 1.3), yy + 2.1, or, r, 20, 9, tt); L(0, y + h * 0.8, bas * 0.6, r, 4, 5, tt * 0.5);
    if (!o.renk) { const nx = eksen === 'x' ? 0 : -yon, nz = eksen === 'x' ? -yon : 0; if (eksen === 'x') this.mesale(x + taraf * (g + 1.6), yy + 1.9, z + yon * (son - 0.04), nx, nz, 6); else this.mesale(x + yon * (son - 0.04), yy + 1.9, z + taraf * (g + 1.6), nx, nz, 6); }
  }
  // Asılı sancak: ahşap sırıktan sarkar, alt ucu dilimli. Duvarın önünde durur; dalgalanırken geriye değil öne kabarır.
  bayrak(x, y, z, w, h, renk, sekil, ry = 0) {
    const g = new THREE.PlaneGeometry(w, h, 8, 14), c = document.createElement('canvas'), W = 512, H = (c.height = Math.round(W * h / w)), dil = W * 0.2; c.width = W; const k = c.getContext('2d'), sari = '#d9b45c', ALT = H - dil;
    const bicim = (p) => { k.beginPath(); k.moveTo(p, p); k.lineTo(W - p, p); k.lineTo(W - p, ALT - p * 0.3); for (let i = 3; i > 0; i--) { const a = p + (W - 2 * p) * i / 3, b = p + (W - 2 * p) * (i - 1) / 3; k.lineTo((a + b) / 2, H - p * 1.5); k.lineTo(b, ALT - p * 0.3); } k.closePath(); };
    bicim(0); k.save(); k.clip(); k.fillStyle = renk; k.fillRect(0, 0, W, H); const gr = k.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,.25)'); gr.addColorStop(0.25, 'rgba(255,190,140,.07)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); k.fillStyle = gr; k.fillRect(0, 0, W, H);
    k.strokeStyle = sari; k.lineWidth = 26; bicim(0); k.stroke(); k.lineWidth = 4; bicim(27); k.stroke();
    if (sekil === 'ciftkartal') { // üstte ve altta sekiz kollu yıldız kuşağı, ortada arma
      for (const yy of [64, ALT - 58]) { k.lineWidth = 3; k.strokeStyle = sari; k.beginPath(); k.moveTo(36, yy - 24); k.lineTo(W - 36, yy - 24); k.moveTo(36, yy + 24); k.lineTo(W - 36, yy + 24); k.stroke(); for (let i = 0; i < 9; i++) { const a = 60 + i * (W - 120) / 8; for (const r of [0, Math.PI / 4]) { k.save(); k.translate(a, yy); k.rotate(r); k.strokeRect(-11, -11, 22, 22); k.restore(); } k.fillStyle = sari; k.beginPath(); k.arc(a, yy, 3.6, 0, 7); k.fill(); } }
      k.save(); const b = Math.min((W - 90) / 420, (ALT - 210) / 450); k.translate(W / 2, (ALT + 6) / 2); k.scale(b, b); Suret.ciz(k, sekil, sari, renk); k.restore();
    } else if (sekil) { k.save(); k.translate(W / 2, ALT / 2 + 10); k.scale(0.74, 0.74); Suret.ciz(k, sekil, sari, renk); k.restore(); }
    for (let i = 0; i < 1500; i++) { k.fillStyle = `rgba(0,0,0,${this.r() * 0.11})`; k.fillRect(this.r() * W, this.r() * H, 3 + this.r() * 24, 1.6); } k.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const nx = Math.sin(ry), nz = Math.cos(ry), one = 0.075;
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 1, alphaTest: 0.5, color: new THREE.Color(1.35, 1.35, 1.35) })); m.position.set(x + nx * one, y, z + nz * one); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; this.grup.add(m);
    const ty = y + h / 2 - 0.01; this.y('ahsap').P(S.silindir, { p: [x + nx * one, ty, z + nz * one], s: [0.026, w + 0.24, 0.026], r: [0, ry, Math.PI / 2], c: 0x7a5638 }); for (const s of [-1, 1]) { this.y('altin').P(S.kure, { p: [x + nx * one + nz * s * (w / 2 + 0.14), ty, z + nz * one - nx * s * (w / 2 + 0.14)], s: 0.045, c: 0xd9b050 }); this.y('demir').P(S.kutu, { p: [x + nx * one * 0.4 + nz * s * w * 0.42, ty, z + nz * one * 0.4 - nx * s * w * 0.42], r: [0, ry, 0], s: [0.03, 0.05, one * 1.4], c: 0x3c3834 }); }
    const P = g.attributes.position, b = P.array.slice(), f = this.r() * 9;
    this.guncelle.push(() => { const s = Malzeme.U.zaman.value; for (let i = 0; i < P.count; i++) { const v = (h / 2 - b[i * 3 + 1]) / h; P.array[i * 3 + 2] = v * (0.035 + 0.05 * (1 + Math.sin(s * 1.7 + f + b[i * 3] * 2.2 + v * 4))) + Math.abs(Math.sin(b[i * 3] * 7 / w)) * 0.02 * v; } P.needsUpdate = true; });
    return m;
  }
  // Yalnız süt ışığında görünen işaret
  sutIsaret(ciz, x, y, z, ry, b = 1, rx = 0) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'); k.strokeStyle = k.fillStyle = '#eaf6ff'; k.lineWidth = 9; k.lineCap = 'round'; k.shadowColor = '#9fd4ff'; k.shadowBlur = 14; ciz(k);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b, b), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); this.grup.add(m); const s = { m, x, y, z, goruldu: false }; this.sutlu.push(s); return s;
  }
  sutOk(x, z, aci) { // yerde ok, aci: 0 = +z
    return this.sutIsaret((k) => { k.lineWidth = 12; k.beginPath(); k.moveTo(64, 108); k.lineTo(64, 24); k.moveTo(34, 54); k.lineTo(64, 22); k.lineTo(94, 54); k.stroke(); }, x, 0.04, z, aci + Math.PI, 1.1, -Math.PI / 2);
  }
  etkilesim(x, y, z, r, metin, fn, o = {}) { const e = Object.assign({ x, y, z, r, metin, fn, aktif: true }, o); this.etkilesimler.push(e); return e; }
  tetik(x0, x1, z0, z1, fn) { const t = { x0, x1, z0, z1, fn, aktif: true }; this.tetikler.push(t); return t; }
  parca(yigin, mat, golge = true) { const m = new THREE.Mesh(yigin.bitir(), Malzeme.K[mat]); m.castShadow = golge; m.receiveShadow = true; this.grup.add(m); return m; }

  alevTazele() { if (!this.alevMesh) return; const a = this.alevMesh.geometry.attributes.yer; this.alevler.forEach((q, i) => a.setXYZW(i, q.x, q.y, q.z, q.ac ? q.boy : 0)); a.needsUpdate = true; }
  bitir() {
    for (const k in this.yigin) {
      const golgesiz = k.endsWith('_'), m = new THREE.Mesh(this.yigin[k].bitir(), Malzeme.K[golgesiz ? k.slice(0, -1) : k]);
      m.castShadow = !golgesiz; m.receiveShadow = true; m.frustumCulled = false; this.grup.add(m);
    }
    this.yigin = {};
    const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1.15, 1, 1), n = Math.max(1, this.alevler.length + 4);
    g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv);
    g.setAttribute('yer', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('faz', new THREE.InstancedBufferAttribute(new Float32Array(n).map(() => this.r()), 1)); g.instanceCount = this.alevler.length;
    this.alevMesh = new THREE.Mesh(g, Bolum.alevMat); this.alevMesh.frustumCulled = false; this.alevMesh.renderOrder = 5; this.grup.add(this.alevMesh); this.alevTazele();
    return this;
  }
  yeniAlev(x, y, z, boy) { const a = this.alev(x, y, z, boy); this.alevMesh.geometry.instanceCount = Math.min(this.alevler.length, this.alevMesh.geometry.attributes.yer.count); this.alevTazele(); return a; }
  temizle() { this.grup.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && !Object.values(Malzeme.K).includes(o.material) && o.material !== Bolum.alevMat && !o.material.ortak) { if (o.material.map && o.material.map !== Bolum.leke) o.material.map.dispose(); o.material.dispose(); } }); }
}

/* ---------------------------------------------------------------------
   Suretler: Kartal, Aslan, Lale, Ejder — kendi çizimlerimiz (canvas)
   Merkez (0,0), yaklaşık ±250 birim.
   --------------------------------------------------------------------- */
const Suret = {
  ciz(k, ad, renk, zemin) {
    k.fillStyle = renk; k.strokeStyle = renk; k.lineJoin = k.lineCap = 'round';
    const yol = (d) => k.fill(new Path2D(d)), ciz = (d, w, r = renk) => { k.strokeStyle = r; k.lineWidth = w; k.stroke(new Path2D(d)); }, nokta = (x, y, r, c = zemin) => { k.fillStyle = c; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); k.fillStyle = renk; };
    const ayna = (f) => { f(); k.save(); k.scale(-1, 1); f(); k.restore(); };
    if (ad === 'ciftkartal') { // Artuklu arması: çift başlı kartal (Diyarbakır Yedi Kardeş Burcu'ndaki kabartmadan esinle, özgün çizim)
      ayna(() => {
        for (let i = 0; i < 7; i++) { const x = 58 + i * 20, y = -96 + Math.pow(i / 6, 2) * 30, u = 214 - i * 23, e = i * 5; yol(`M${x - 11} ${y} L${x + 11} ${y} L${x + 11 + e} ${y + u - 14} Q${x + e} ${y + u + 10} ${x - 11 + e} ${y + u - 14}Z`); ciz(`M${x} ${y + 34} L${x + e * 0.8} ${y + u - 22}`, 3, zemin); }
        for (let i = 0; i < 6; i++) { const x = 68.5 + i * 20, y = -84 + Math.pow(i / 6, 2) * 30; ciz(`M${x} ${y} L${x + i * 5 + 2} ${y + 196 - i * 23}`, 4, zemin); }
        yol('M26 -58 C44 -112 84 -138 136 -138 C188 -138 214 -106 206 -72 C200 -46 168 -42 158 -62 C152 -76 162 -88 174 -84 C172 -100 150 -104 136 -94 C120 -82 116 -62 96 -52 C74 -42 48 -36 30 -20Z'); ciz('M52 -70 C74 -104 104 -118 138 -116 M66 -58 C84 -82 104 -96 126 -100', 4, zemin); nokta(180, -72, 6);
        yol('M2 -96 C8 -128 14 -150 34 -174 C52 -196 82 -200 100 -182 C112 -178 124 -170 134 -154 C122 -158 112 -156 106 -150 C98 -138 86 -140 78 -132 C66 -118 60 -100 60 -74 L8 -60Z'); yol('M50 -186 L46 -216 L72 -194Z'); nokta(82, -174, 7); ciz('M100 -160 Q110 -164 122 -160', 3.5, zemin); ciz('M22 -118 q14 10 34 2 M16 -96 q18 12 42 2', 4, zemin);
        yol('M20 74 C44 78 58 98 58 122 L44 124 C42 110 32 100 16 98Z'); ciz('M50 118 L36 142 M50 118 L52 148 M50 118 L70 140', 9);
        yol('M0 96 L20 96 L62 206 C50 214 40 210 34 200 C30 214 18 220 10 212 L0 222Z'); ciz('M14 112 L34 196 M4 112 L10 206', 3.5, zemin);
      });
      yol('M0 -84 C42 -84 58 -48 54 0 C50 48 28 92 0 112 C-28 92 -50 48 -54 0 C-58 -48 -42 -84 0 -84Z'); for (let i = 0; i < 5; i++) for (let j = -2; j <= 2; j++) { const x = j * 19 + (i % 2 ? 9.5 : 0), y = -54 + i * 26; if (Math.abs(x) < 46 - i * 6) ciz(`M${x - 8} ${y} q8 13 16 0`, 4, zemin); } ciz('M-44 98 L44 98', 9, renk);
    } else if (ad === 'kartal') {
      ayna(() => {
        for (let i = 0; i < 6; i++) { const a = -0.35 + i * 0.34; k.save(); k.translate(52, -70); k.rotate(a); yol('M0 -16 C70 -34 150 -26 190 -2 C150 18 70 26 0 18Z'); k.restore(); }
        yol('M20 -110 C80 -150 130 -140 150 -118 C120 -100 80 -70 40 -40Z');
        yol('M10 118 L64 214 L38 208 L44 236 L20 214 L0 240 L0 110Z'); ciz('M26 108 L52 150 M52 150 L38 166 M52 150 L56 170 M52 150 L72 160', 11);
      });
      yol('M0 -150 C46 -146 62 -96 58 -30 C56 50 34 116 0 138 C-34 116 -56 50 -58 -30 C-62 -96 -46 -146 0 -150Z');
      yol('M-6 -132 C-14 -190 10 -222 44 -214 C66 -208 78 -196 98 -182 C80 -178 66 -172 52 -164 C44 -150 40 -140 40 -126Z'); nokta(44, -194, 7);
      for (let i = 0; i < 4; i++) for (let j = -1; j <= 1; j++) ciz(`M${j * 26 - 11} ${-60 + i * 38} q11 16 22 0`, 6, zemin);
    } else if (ad === 'aslan') {
      ciz('M-150 40 C-214 20 -226 -60 -176 -92 C-150 -110 -128 -84 -146 -66', 17); nokta(-144, -70, 17, renk);
      yol('M-160 10 C-150 -40 -80 -48 0 -40 L90 -40 L100 60 C60 80 -90 86 -140 66Z');
      yol('M-158 20 L-104 40 L-112 110 L-88 178 L-70 186 L-70 204 L-124 204 L-140 120 L-166 80Z'); yol('M-108 50 L-62 60 L-60 130 L-34 186 L-20 190 L-20 204 L-66 204 L-88 140Z');
      yol('M60 40 L108 30 L112 120 L116 186 L136 190 L136 204 L84 204 L76 130Z'); yol('M90 10 L132 10 C160 40 176 20 196 -4 L216 8 L206 26 C180 64 140 76 104 60Z');
      for (let i = 0; i < 13; i++) { k.save(); k.translate(104, -78); k.rotate(i / 13 * 6.283); yol('M-20 -50 Q0 -122 26 -92 Q22 -70 20 -50Z'); k.restore(); }
      nokta(104, -78, 74, renk); nokta(104, -78, 57); nokta(104, -78, 48, renk); nokta(88, -92, 7); nokta(122, -92, 7); yol('M94 -124 L78 -140 L72 -116Z M116 -124 L132 -140 L138 -116Z');
      ciz('M105 -80 L105 -62 M88 -56 Q97 -46 105 -58 Q113 -46 122 -56', 6, zemin); ciz('M96 -78 L114 -78 L105 -68Z', 6, zemin); ciz('M-60 -10 q24 20 0 44 M-10 -14 q24 20 0 48', 6, zemin);
    } else if (ad === 'lale') {
      ciz('M0 20 C-6 90 6 150 0 226', 15); ayna(() => { yol('M4 200 C40 150 110 120 124 20 C150 100 110 200 6 218Z'); ciz('M16 200 C60 170 100 120 118 66', 5, zemin); });
      yol('M0 40 C-90 34 -104 -50 -84 -110 C-76 -150 -92 -186 -112 -214 C-66 -196 -44 -168 -36 -138 C-32 -176 -18 -206 0 -232 C18 -206 32 -176 36 -138 C44 -168 66 -196 112 -214 C92 -186 76 -150 84 -110 C104 -50 90 34 0 40Z');
      ayna(() => ciz('M36 -138 C48 -80 40 -20 8 28', 6, zemin)); ciz('M0 -190 C-10 -120 -8 -60 0 0 C8 -60 10 -120 0 -190', 5, zemin);
      ayna(() => { nokta(168, -120, 13, renk); nokta(168, -150, 9, renk); nokta(168, -90, 9, renk); });
    } else if (ad === 'ejder') {
      const s = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = -0.9 + t * 8.2, r = 40 + 128 * (1 - t * 0.62) * (t < 0.1 ? 1 : 1); s.push([Math.cos(a) * r * 1.05 + 6, Math.sin(a) * r * 0.98 + 34, 38 * Math.sin(Math.min(1, (1 - t) * 1.5 + 0.12) * 1.57)]); }
      s.reverse(); for (let i = 0; i < s.length; i++) { const [x, y, w] = s[i]; nokta(x, y, w * 0.8 + 4, renk); }
      for (let i = 14; i < s.length - 3; i += 4) { const [x, y, w] = s[i], cx = 6, cy = 34, l = Math.hypot(x - cx, y - cy), ux = (x - cx) / l, uy = (y - cy) / l, b = w * 0.8; yol(`M${x + ux * b - uy * 13} ${y + uy * b + ux * 13} L${x + ux * (b + 26)} ${y + uy * (b + 26)} L${x + ux * b + uy * 13} ${y + uy * b - ux * 13}Z`); ciz(`M${x - ux * b * 0.5 - uy * 9} ${y - uy * b * 0.5 + ux * 9} Q${x + ux * 6} ${y + uy * 6} ${x - ux * b * 0.5 + uy * 9} ${y - uy * b * 0.5 - ux * 9}`, 5, zemin); }
      k.save(); k.translate(118, -106); k.rotate(-0.25);
      yol('M-40 34 C-60 -30 -20 -70 30 -62 C70 -56 112 -50 132 -28 C128 -14 96 -12 70 -8 L122 6 C116 24 80 34 48 30 C20 44 -10 52 -40 34Z'); yol('M-20 -50 C-46 -80 -84 -84 -108 -122 C-60 -116 -20 -104 8 -62Z M0 -56 C-10 -90 -30 -110 -30 -142 C0 -120 22 -96 30 -60Z');
      nokta(26, -30, 9); for (let i = 0; i < 4; i++) { k.fillStyle = zemin; k.beginPath(); k.moveTo(62 + i * 15, -9); k.lineTo(69 + i * 15, 3); k.lineTo(75 + i * 15, -9); k.fill(); } k.restore();
      ciz('M-20 -96 C-90 -150 -150 -150 -196 -196 C-190 -130 -170 -96 -132 -70', 13); ciz('M-196 -196 C-170 -150 -120 -110 -70 -84 M-168 -128 C-140 -116 -110 -98 -92 -84', 10);
    }
  },
  tablo(ad, w = 512) { // çerçevesiz tablo resmi
    const c = document.createElement('canvas'), h = w * 1.25; c.width = w; c.height = h; const k = c.getContext('2d'), Z = { kartal: ['#1d3550', '#0c1725'], aslan: ['#6b2318', '#2e0d09'], lale: ['#1f4a3a', '#0b1f18'], ejder: ['#4a2550', '#1d0d22'] }[ad];
    const g = k.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.45, w * 0.8); g.addColorStop(0, Z[0]); g.addColorStop(1, Z[1]); k.fillStyle = g; k.fillRect(0, 0, w, h);
    k.save(); k.globalAlpha = 0.13; k.strokeStyle = '#e8c878'; k.lineWidth = 2; const a = w / 6; // sekiz kollu yıldız deseni
    for (let y = 0; y <= h; y += a) for (let x = 0; x <= w; x += a) for (const r of [0, Math.PI / 4]) { k.save(); k.translate(x, y); k.rotate(r); k.strokeRect(-a * 0.32, -a * 0.32, a * 0.64, a * 0.64); k.restore(); } k.restore();
    k.strokeStyle = '#c79a45'; k.lineWidth = w * 0.014; k.strokeRect(w * 0.05, w * 0.05, w * 0.9, h - w * 0.1); k.lineWidth = w * 0.005; k.strokeRect(w * 0.075, w * 0.075, w * 0.85, h - w * 0.15);
    k.save(); k.translate(w / 2, h / 2); k.scale(w / 620, w / 620); this.ciz(k, ad, '#e2b85e', Z[1]); k.restore();
    const r = Malzeme.rasgele(ad.length * 7 + 3); for (let i = 0; i < 1600; i++) { k.fillStyle = r() < 0.5 ? `rgba(0,0,0,${r() * 0.2})` : `rgba(255,230,180,${r() * 0.06})`; k.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 2); }
    k.strokeStyle = 'rgba(0,0,0,.28)'; k.lineWidth = 1; for (let i = 0; i < 26; i++) { let x = r() * w, y = r() * h; k.beginPath(); k.moveTo(x, y); for (let j = 0; j < 5; j++) k.lineTo((x += (r() - 0.5) * 50), (y += (r() - 0.5) * 50)); k.stroke(); }
    return c;
  },
};
