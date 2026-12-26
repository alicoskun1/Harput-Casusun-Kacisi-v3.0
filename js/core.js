/* =====================================================================
   CORE.JS — Oyunun kalbi: çizim, kamera, oyuncu, nöbetçi, kuşatma, süre,
   diyalog, envanter, kontrol noktası ve sahne geçişi.
   Kolay değiştirilecek ayarlar AYAR içinde.
   ===================================================================== */
const AYAR = {
  sure: 480,             // gün doğumuna kalan toplam süre (saniye)
  yakalanmaCezasi: 15,   // her yakalanışta giden süre
  yurume: 3.5, kosma: 4.8, egilme: 1.9, ziplama: 5.6, yercekimi: 15,
  nefesHarca: 19, nefesDol: 17, nefesZipla: 10, // saniyede yüzde; zıplama tek seferde
  tus: { kos: ['ShiftLeft', 'ShiftRight'], egil: 'KeyC' }, // tuşları değiştirmek için
  gorusMesafe: 7.6, gorusAcisi: 0.56,        // nöbetçinin görüşü (metre, radyan)
  sutSure: 5, sutBekle: 9,                   // süt ışığı süresi ve dolma süresi
  gulleAralik: [12, 16],                     // iki gülle arası (saniye)
  dagilma: 4,                                // gülleden sonra nöbetçilerin şaşkınlığı
};
const Sahneler = {}; // her sahne dosyası kendini buraya ekler
const $ = (id) => document.getElementById(id);
const sik = (v, a, b) => Math.max(a, Math.min(b, v)), yum = (a, b, t) => a + (b - a) * t, ease = (k) => k * k * (3 - 2 * k);
const aciFark = (a, b) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return d; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sorgu = new URLSearchParams(location.search);

const Oyun = {
  durum: 'yukleniyor', bolum: null, sure: AYAR.sure, safakEl: null, envanter: {}, ist: null, tus: {}, kontrol: null, bolumBasi: null,
  minareYon: 1, sarsinti: 0, sut: { t: 0, bekle: 0, acik: false }, defterler: {}, kalite: 'oto', durOnce: 'oyun',

  // ================= KURULUM =================
  async kur() {
    const r = (this.cizer = new THREE.WebGLRenderer({ canvas: $('tuval'), antialias: false, powerPreference: 'high-performance' }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = true;
    await Promise.all([Malzeme.hazirla(), Karakter.yukle()]); Bolum.leke = Malzeme.lekeDoku(); Bolum.alevMat = Malzeme.alevMalzemesi();
    this.sahne = new THREE.Scene(); this.sahne.fog = new THREE.FogExp2(0x0b1020, 0.02);
    this.kam = new THREE.PerspectiveCamera(60, 1, 0.08, 900);
    this.yari = new THREE.HemisphereLight(0xffffff, 0x000000, 0.5); this.sahne.add(this.yari);
    this.ay = new THREE.DirectionalLight(0xffffff, 1); this.ay.castShadow = true; const g = this.ay.shadow; g.mapSize.set(2048, 2048); g.camera.near = 1; g.camera.far = 90; g.bias = -0.0006; g.normalBias = 0.035; g.radius = 3;
    this.golgeBoyu(15); this.sahne.add(this.ay, this.ay.target);
    this.havuz = []; for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); this.havuz.push(l); this.sahne.add(l); }
    // en yakın meşaleden düşen gerçek gölge
    this.mesaleI = new THREE.SpotLight(0xffa860, 0, 15, 1.05, 0.7, 2); this.mesaleI.castShadow = true; { const g = this.mesaleI.shadow; g.mapSize.set(1024, 1024); g.camera.near = 0.35; g.camera.far = 15; g.bias = -0.002; g.normalBias = 0.03; g.radius = 4; } this.sahne.add(this.mesaleI, this.mesaleI.target);
    this.sutIsik = new THREE.PointLight(0xa8d4ff, 0, 14, 1.6); this.sahne.add(this.sutIsik);
    this.dolgu = new THREE.PointLight(0xbfd0ff, 0, 7, 1.4); this.sahne.add(this.dolgu);
    this.gokMat = Malzeme.gokMalzemesi(); this.gok = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), this.gokMat); this.gok.frustumCulled = false; this.gok.renderOrder = -10; this.sahne.add(this.gok);
    this.parcacikKur(); this.molozKur();
    // son işlem: ışıma + renk düzeltme
    const hedef = this.bufHedef = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.bes = new THREE.EffectComposer(r, hedef); this.bes.addPass(new THREE.RenderPass(this.sahne, this.kam));
    this.isima = new THREE.UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.6, 0.85); this.bes.addPass(this.isima);
    this.son = new THREE.ShaderPass({
      uniforms: { tDiffuse: { value: null }, t: Malzeme.U.zaman, tehlike: { value: 0 }, sut: Malzeme.U.sut, gri: { value: 0 }, egil: { value: 0 }, oran: { value: 1.6 }, parlak: { value: 1 } },
      vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float t,tehlike,sut,gri,egil,oran,parlak; varying vec2 u;
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
        void main(){ vec2 p=u-.5; float r2=dot(p,p); vec2 k=p*r2*.006; vec3 c=vec3(texture2D(tDiffuse,u-k).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u+k).b);
          c*=2.3; float l=dot(c,vec3(.21,.72,.07)); c=mix(c,vec3(l)*vec3(.72,.86,1.12),sut*.38+gri);
          c=aces(c); l=dot(c,vec3(.21,.72,.07)); c=mix(vec3(l),c,.90); c+=vec3(.004,.004,.010)*(1.-l);
          float v=smoothstep(.95,.22,length(p*vec2(1.,1./max(1.,oran*.62)))*(1.05+egil*.28)); c*=mix(.32,1.,v);
          c=mix(c,vec3(.55,.03,.02),tehlike*(1.-v)*.75); c=pow(c,vec3(1./(2.2*parlak)))*mix(1.,parlak,.25); float g=fract(sin(dot(u*vec2(917.,613.)+fract(t)*7.,vec2(12.9898,78.233)))*43758.5453); c+=(g-.5)*.026; gl_FragColor=vec4(c,1.); }`,
    }); this.bes.addPass(this.son);
    this.oranlar = [1.5, 1.25, 1, 0.85, 0.7, 0.55]; this.oranNo = 1; this.boyutla(); addEventListener('resize', () => this.boyutla());
    this.girdiKur(); this.o = new Oyuncu(); this.sahne.add(this.o.kar.kok); this.hud = Arayuz; Arayuz.kur();
  },
  golgeBoyu(b) { const c = this.ay.shadow.camera; c.left = c.bottom = -b; c.right = c.top = b; c.updateProjectionMatrix(); },
  // Grafik kalitesi: çözünürlük oranı, gölgeler ve kenar yumuşatma. 'oto' kare hızına göre kendi iner.
  kaliteAyarla(k) { this.kalite = k; this.oranNo = { oto: 1, yuksek: 0, orta: 2, dusuk: 4 }[k]; const n = k === 'dusuk' ? 0 : 4; for (const r of [this.bes.renderTarget1, this.bes.renderTarget2]) if (r.samples !== n) { r.samples = n; r.dispose(); } this.boyutla(); },
  boyutla() {
    const w = innerWidth || 1280, h = innerHeight || 720;
    const cok = this.kalite === 'yuksek', o = cok ? sik(devicePixelRatio || 1, 1.25, 1.5) : Math.min(devicePixelRatio || 1, 1.5) >= 1.5 ? this.oranlar[this.oranNo] : Math.min(this.oranlar[this.oranNo], devicePixelRatio || 1);
    this.cizer.setPixelRatio(o); this.cizer.setSize(w, h, false); this.bes.setPixelRatio(o); this.bes.setSize(w, h); this.kam.aspect = w / h; this.kam.updateProjectionMatrix(); this.son.uniforms.oran.value = w / h;
    this.isima.enabled = this.oranNo < 5; const gs = this.oranNo < 4; if (this.mesaleI.castShadow !== gs) this.mesaleI.castShadow = gs; const golge = (l, g) => { const s = l.shadow; if (s.mapSize.x === g) return; s.mapSize.set(g, g); if (s.map) { s.map.dispose(); s.map = null; } }; golge(this.ay, this.oranNo >= 4 ? 1024 : cok ? 4096 : 2048); golge(this.mesaleI, cok ? 2048 : 1024);
  },
  girdiKur() {
    addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) && !['menu', 'dur', 'panel'].includes(this.durum)) e.preventDefault(); if (e.repeat || this.tus[e.code]) return; // basılı tutmak yeni basış sayılmaz
      this.tus[e.code] = true; this.basildi(e.code);
    });
    addEventListener('keyup', (e) => { this.tus[e.code] = false; if (e.code === AYAR.tus.egil && this.o && performance.now() - (this.o.egilT || 0) > 350) this.o.egilAcik = false; }); addEventListener('blur', () => { this.tus = {}; });
    const t = $('tuval'); let bas = null; this.fare = { son: 0 };
    t.addEventListener('mousedown', (e) => { bas = [e.clientX, e.clientY]; if (this.durum === 'diyalog') Arayuz.konusIleri(); this.kilitle(); });
    addEventListener('mouseup', () => (bas = null));
    addEventListener('mousemove', (e) => {
      if (this.durum !== 'oyun') return; const kilitli = document.pointerLockElement === t; if (!kilitli && !bas) return;
      const s = 0.0023 * Ayarlar.d.fare / 100, ty = Ayarlar.d.tersY ? -1 : 1; this.o.kYaw -= sik(e.movementX, -160, 160) * s * (kilitli ? 1 : 1.8); this.o.kPitch = sik(this.o.kPitch + sik(e.movementY, -120, 120) * s * ty * (kilitli ? 1 : 1.8), -0.5, 1.05); this.fare.son = 0;
    });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) this.kilitVar = true; else if (this.kilitVar && !this.kilitBirak) this.duraklat(); this.kilitBirak = false; });
    document.addEventListener('visibilitychange', () => { Ses.uyut(document.hidden); if (document.hidden) this.duraklat(); });
  },
  // Esc ile çıkınca Chrome fareyi yaklaşık bir saniye yeniden kilitletmez; o yüzden bir kez daha denenir
  kilitle(yine) { if (!['oyun', 'sinema', 'diyalog'].includes(this.durum) || document.pointerLockElement) return; const t = $('tuval'); try { const p = t.requestPointerLock && t.requestPointerLock(); if (p && p.catch) p.catch(() => { if (this.kilitVar && !yine) setTimeout(() => this.kilitle(true), 1350); else this.kilitYok(); }); } catch (e) { this.kilitYok(); } },
  kilitYok() { if (this.kilitVar || this.kilitUyari || document.pointerLockElement) return; this.kilitUyari = true; Arayuz.bildir('Kamera için farenin düğmesini basılı tutup sürükle', 5); },
  kilitAc() { if (document.pointerLockElement) { this.kilitBirak = true; document.exitPointerLock(); } },
  basildi(k) {
    if (Arayuz.alt) { if (k === 'Escape' || k === 'KeyP') Arayuz.altKapat(); return; }
    if (this.durum === 'sinema' && (k === 'Escape' || k === 'Enter') && $('jenerik').classList.contains('acik')) return this.sinemaBitir(); // jeneriği geç
    if (k === 'KeyP' || k === 'Escape') { if (this.durum === 'dur') { if (performance.now() - this.durT > 350) this.devam(); return; } if (['oyun', 'sinema', 'diyalog'].includes(this.durum)) return this.duraklat(); }
    if (this.durum === 'diyalog' && ['KeyE', 'Space', 'Enter'].includes(k)) return Arayuz.konusIleri();
    if (this.durum === 'sinema' && k === 'Enter') return this.sinemaAtla();
    if (this.durum === 'modal') return Arayuz.modalTus(k);
    if (this.durum === 'menu' && k === 'Enter' && document.activeElement === document.body && !Arayuz.alt) return $('bBasla').click();
    if (this.durum === 'panel' && ((k === 'Enter' && document.activeElement === document.body) || k === 'KeyE')) { const b = document.querySelector('.panel.acik .ana'); if (b) b.click(); return; }
    if (this.durum !== 'oyun') return;
    if (this.bolum.tus && this.bolum.tus(k)) return;
    if (k === 'KeyE') this.etkiles(); if (k === 'KeyQ') this.sutIsigi(); if (k === AYAR.tus.egil) { this.o.egilAcik = !this.o.egilAcik; this.o.egilT = performance.now(); } if (k === 'Space') this.o.zipla();
  },
  duraklat() { if (!['oyun', 'sinema', 'diyalog'].includes(this.durum)) return; this.durOnce = this.durum; this.durum = 'dur'; this.tus = {}; this.durT = performance.now(); this.kilitAc(); Arayuz.panel('dur'); Ses.duraklat(true); },
  devam() { if (this.durum !== 'dur') return; this.durum = this.durOnce; Arayuz.panel(null); Ses.duraklat(false); this.kilitle(); },

  // ================= OYUN AKIŞI =================
  yeniOyun() {
    this.sure = AYAR.sure; this.envanter = {}; this.ist = { yakalanma: 0, sut: 0, bas: performance.now() }; this.sut = { t: 0, bekle: 0, acik: false }; this.minareYon = Math.random() < 0.5 ? -1 : 1;
    this.kontrol = null; this.bolumBasi = null; this.sureDurdu = false; Arayuz.envanter(); this.sahneGec('acilis');
  },
  sahneGec(ad, veri, o = {}) {
    if (this.geciyor) return; this.geciyor = true; const once = this.durum; this.durum = 'gecis'; Arayuz.ipucu(null); Arayuz.altyaziSil(); Arayuz.karart(1, o.hizli ? 0.25 : 0.6);
    this.zamanla(() => {
      this.sahneKur(ad, veri); this.geciyor = false; Arayuz.panel(null); if (this.durum === 'gecis') this.durum = 'oyun'; Arayuz.karart(0, 0.8);
    }, once === 'menu' || o.hizli ? 0.3 : 0.7);
  },
  sahneKur(ad, veri) {
    if (this.bolum) { this.sahne.remove(this.bolum.grup); this.bolum.temizle(); }
    this.isler = []; this.sondur = null; this.hedef = null; this.sut.t = 0; Malzeme.U.sut.value = 0; this.sarsinti = 0; this.kusatma = null; this.parcaciklar.forEach((p) => (p.o = 0)); this.molozlar.forEach((p) => (p.o = 0));
    this.fovHedef = 60; this.son.uniforms.gri.value = 0; this.safakEl = null; const o = this.o; o.sifirla(); o.kar.kok.visible = true; this.golgeBoyu(15); this.sahneAdi = ad;
    Malzeme.U.zayif.value.forEach((q) => q.set(0, 0, 0, 0)); const b = (this.bolum = Sahneler[ad](veri || null)); if (b.yigin && Object.keys(b.yigin).length) b.bitir(); this.sahne.add(b.grup);
    const t = b.ortam; this.sahne.fog.color.set(t.sis); this.sahne.fog.density = t.sisY; this.yari.color.set(t.gok); this.yari.groundColor.set(t.yer); this.gok.visible = !b.icMekan;
    this.o.sahneHiz = 0; if (b.basla) b.basla(); this.kapidanGeldi = false; if (this.durum !== 'sinema') this.kamAyar(true); this.isikGuncelle(0);
  },
  bolumBasla(no, ad, sahne, veri) { // bölüm kartı + bölüm başı kaydı
    this.bolumBasi = { sahne, veri, env: Object.assign({}, this.envanter), sure: this.sure, sutAcik: this.sut.acik }; Arayuz.kart(no, ad);
  },
  kontrolNoktasi(sahne, veri, sessiz) { this.kontrol = { sahne, veri, env: Object.assign({}, this.envanter), sutAcik: this.sut.acik }; if (!sessiz) Arayuz.bildir('Kontrol noktası'); },
  yakalandin(asker, metin) {
    if (this.durum !== 'oyun') return; this.durum = 'yakalandi'; this.ist.yakalanma++; Ses.yakalandi(); this.o.poz = 'teslim'; if (asker) { asker.poz = 'yakala'; asker.yawHedef = Math.atan2(this.o.p.x - asker.x, this.o.p.z - asker.z); }
    Arayuz.ipucu(null); this.zamanla(() => { this.kilitAc(); this.sure = Math.max(0, this.sure - AYAR.yakalanmaCezasi); $('yakMetin').textContent = metin || 'Nöbetçiler seni zindana geri sürükledi.'; $('yakCeza').textContent = `Gün doğumuna ${Arayuz.sureYaz(this.sure)} kaldı. Yakalanmak ${AYAR.yakalanmaCezasi} saniyeye mal oldu.`; this.durum = 'panel'; if (this.sure <= 0) this.sureBitti(); else Arayuz.panel('yakalandi'); }, 1.5);
  },
  kontroldenDevam() { const k = this.kontrol; this.envanter = Object.assign({}, k.env); this.sut.acik = k.sutAcik; Arayuz.envanter(); this.sahneGec(k.sahne, k.veri, { hizli: true }); setTimeout(() => this.kilitle(), 700); },
  sureBitti() { this.durum = 'panel'; this.kilitAc(); Ses.yakalandi(); Arayuz.panel('sure'); },
  bolumBasindan() { const k = this.bolumBasi; this.envanter = Object.assign({}, k.env); this.sut.acik = k.sutAcik; this.sure = Math.max(k.sure, 180); Arayuz.envanter(); this.sahneGec(k.sahne, k.veri, { hizli: true }); },
  al(ad) { this.envanter[ad] = true; Arayuz.envanter(ad); ad.startsWith('anahtar') ? Ses.anahtar() : Ses.al(); },
  anahtarSay() { return [1, 2, 3].filter((i) => this.envanter['anahtar' + i]).length; },

  // Zamanlayıcı (oyun saatiyle; duraklatınca durur)
  isler: [], zamanla(f, s) { this.isler.push({ f, s }); },

  // ================= SİNEMATİK =================
  // cekimler: [{sure, basla(), kare(k, t, dt)}]
  sinema(cekimler, bitti, o = {}) { this.durum = 'sinema'; this.sin = { c: cekimler, i: -1, t: 0, bitti, atla: o.atla !== false }; this.o.kar.kok.visible = !this.bolum.oyuncuYok; Arayuz.sinema(true, this.sin.atla); this.cekimIleri(); },
  cekimIleri() { const s = this.sin; s.i++; s.t = 0; if (s.i >= s.c.length) return this.sinemaBitir(); if (s.c[s.i].basla) s.c[s.i].basla(); },
  sinemaAtla() { const s = this.sin; if (!s || !s.atla) return; s.c[s.i].kare && s.c[s.i].kare(1, s.c[s.i].sure, 0); for (let i = s.i + 1; i < s.c.length; i++) { if (s.c[i].basla) s.c[i].basla(true); if (s.c[i].kare) s.c[i].kare(1, s.c[i].sure, 0); } this.isler = this.isler.filter((q) => !q.sin); this.sinemaBitir(); },
  sinemaBitir() { const b = this.sin.bitti; this.sin = null; Arayuz.sinema(false); Arayuz.altyaziSil(); this.durum = 'oyun'; this.o.poz = null; this.fovHedef = 60; this.kamAyar(true); if (b) b(); },
  bak(kx, ky, kz, hx, hy, hz) { this.kam.position.set(kx, ky, kz); this.kam.lookAt(hx, hy, hz); },

  // Kapıdan geçiş: Marcus kendi yürür, ekran kararır. Oyuncu kapının ardındaki boşluğa hiç çıkmaz.
  kapidanGec(kapi, x, z, yaw, ad, veri) {
    const o = this.o, bx = o.p.x, bz = o.p.z, s = Math.sin(yaw), c = Math.cos(yaw), y0 = o.p.y; let y = y0; o.egilAcik = false; this.kusatma = null; Arayuz.ipucu(null);
    this.sinema([{ sure: 2.7, basla: () => { kapi.ac(); o.sahneHiz = 1; }, kare: (k, t, dt) => {
      const a = ease(sik(t / 0.6, 0, 1)), ileri = Math.max(0, t - 0.75) * 2.1; const px = yum(bx, x, a) + s * ileri, pz = yum(bz, z, a) + c * ileri; const g = o.zemin(px, pz, o.p.y + 0.1); if (g > -90 && Math.abs(g - o.p.y) < 1) y = g; o.p.set(px, y, pz); o.gy = yum(o.gy, y, Math.min(1, dt * 12)); o.yaw += aciFark(o.yaw, yaw) * Math.min(1, dt * 9); o.egil *= 1 - Math.min(1, dt * 5); o.hiz = ileri > 0 ? 2.1 : a < 1 ? 1.4 : 0.2;
      this.bak(x - s * 2.9 - c * 0.75, y0 + 1.85, z - c * 2.9 + s * 0.75, x + s * 2, y0 + 1.15, z + c * 2); if (t > 1.55 && !this._kr) { this._kr = true; Arayuz.karart(1, 0.9); }
    } }], () => { o.sahneHiz = 0; this._kr = false; this.kapidanGeldi = true; this.sahneGec(ad, veri, { hizli: true }); }, { atla: false });
  },
  // Yeni bölüme, geçilen kapının öbür tarafından yürüyerek giriş. Kontrol noktasından dönüşte doğrudan yerine konur.
  kapidanGir(kapi, x0, z0, x1, z1, yaw, o = {}) {
    const p = this.o, L = Math.hypot(x1 - x0, z1 - z0), hiz = 2.2; if (!this.kapidanGeldi) { p.koy(x1, z1, yaw, o.y1 || 0); if (kapi) kapi.kapat(true); if (o.sonra) o.sonra(true); return; }
    p.koy(x0, z0, yaw, o.y0 || 0); p.kPitch = 0.14; if (kapi) { kapi.a = kapi.hedef = 1; kapi.c.aktif = false; } let kapandi = !kapi;
    this.sinema([{ sure: L / hiz + 0.15, basla: () => { p.sahneHiz = 1; }, kare: (k, t, dt) => {
      const d = Math.min(L, t * hiz), fx = x0 + (x1 - x0) * d / L, fz = z0 + (z1 - z0) * d / L, g = p.zemin(fx, fz, p.p.y + 0.15); p.p.set(fx, g > -90 && Math.abs(g - p.p.y) < 1.2 ? g : p.p.y, fz); p.gy = yum(p.gy, p.p.y, Math.min(1, dt * 11)); p.guvenli = p.p.clone(); p.yaw = yaw; p.kYaw = yaw; p.hiz = hiz * Math.min(1, (L - d) / 0.4 + 0.25);
      if (!kapandi && d > (o.kapanis || 2.6)) { kapandi = true; kapi.kapat(); } this.durum = 'oyun'; this.kamAyar(k === 0 || t < 0.03, dt); this.durum = 'sinema';
    } }], () => { p.sahneHiz = 0; if (kapi) kapi.c.aktif = true; if (o.sonra) o.sonra(); this.kilitle(); }, { atla: false });
  },

  // ================= ÇARPIŞMA / IŞIN =================
  isin(ox, oy, oz, dx, dy, dz, enUzak, alan, pay = 0) { // en yakın kutuya uzaklık (pay: kutuları şişir)
    let en = enUzak; const K = this.bolum.kutular, sis = pay ? {} : null;
    for (let i = 0; i < K.length; i++) {
      let b = K[i]; if (!b.aktif || !b[alan]) continue; let a = 0, u = en; if (sis) { sis.x0 = b.x0 - pay; sis.x1 = b.x1 + pay; sis.y0 = b.y0 - pay; sis.y1 = b.y1 + pay; sis.z0 = b.z0 - pay; sis.z1 = b.z1 + pay; b = sis; }
      if (Math.abs(dx) < 1e-7) { if (ox < b.x0 || ox > b.x1) continue; } else { let p = (b.x0 - ox) / dx, q = (b.x1 - ox) / dx; if (p > q) { const s = p; p = q; q = s; } if (p > a) a = p; if (q < u) u = q; if (a > u) continue; }
      if (Math.abs(dz) < 1e-7) { if (oz < b.z0 || oz > b.z1) continue; } else { let p = (b.z0 - oz) / dz, q = (b.z1 - oz) / dz; if (p > q) { const s = p; p = q; q = s; } if (p > a) a = p; if (q < u) u = q; if (a > u) continue; }
      if (Math.abs(dy) < 1e-7) { if (oy < b.y0 || oy > b.y1) continue; } else { let p = (b.y0 - oy) / dy, q = (b.y1 - oy) / dy; if (p > q) { const s = p; p = q; q = s; } if (p > a) a = p; if (q < u) u = q; if (a > u) continue; }
      if (a < en) en = a;
    }
    return en;
  },

  // ================= OYNANIŞ =================
  etkiles() { const e = this.yakinEtkilesim(); if (!e) return; const o = this.o; o.yawHedef = o.yaw = Math.atan2(e.x - o.p.x, e.z - o.p.z); o.uzan = 0.45; e.fn(e); },
  yakinEtkilesim() {
    let en = null, d0 = 99; const o = this.o.p; for (const e of this.bolum.etkilesimler) { if (!e.aktif || (e.kosul && !e.kosul())) continue; const d = Math.hypot(e.x - o.x, e.z - o.z) + Math.abs(e.y - o.y - 1) * 0.3; if (d < e.r && d < d0) { d0 = d; en = e; } } return en;
  },
  sutIsigi(bedava) { const s = this.sut; if ((!s.acik && !bedava) || s.bekle > 0 || s.t > 0) { if (s.acik) Ses.yanlis(); return; } s.t = AYAR.sutSure; s.r = 0; if (this.ist) this.ist.sut++; Malzeme.U.sutYer.value.copy(this.o.p).y += 1; Ses.sut(); if (this.bolum.sutOlay) this.bolum.sutOlay(); },
  sutGuncelle(dt) {
    const s = this.sut, U = Malzeme.U; if (s.t > 0) { s.t -= dt; s.r += dt * 15; if (s.t <= 0) { s.t = 0; s.bekle = AYAR.sutBekle; } } else if (s.bekle > 0) s.bekle = Math.max(0, s.bekle - dt);
    const g = s.t > 0 ? Math.min(1, s.t / 1.2) : 0; U.sut.value += (g - U.sut.value) * Math.min(1, dt * 8); U.sutR.value = s.r || 0;
    this.sutIsik.position.set(this.o.p.x, this.o.p.y + 2.7, this.o.p.z); this.sutIsik.intensity = U.sut.value * 1.3;
    for (const q of this.bolum.sutlu) { const d = Math.hypot(q.x - U.sutYer.value.x, q.z - U.sutYer.value.z), v = d < U.sutR.value ? U.sut.value : 0; q.m.material.opacity = (q.guc || 1) * v * (0.85 + 0.15 * Math.sin(U.zaman.value * 4)); q.m.visible = v > 0.01; if (v > 0.4 && !q.goruldu && d < 6.5) { q.goruldu = true; if (q.gorunce) q.gorunce(); } }
  },
  gizliMi() { const p = this.o.p; return this.o.egil > 0.5 && this.bolum.golgeler.some((g) => ((p.x - g.x) / g.r) ** 2 + ((p.z - g.z) / g.rz) ** 2 < 1.05); },
  aydinlikMi() { const p = this.o.p; return this.bolum.aydinliklar.some((g) => g.ac && Math.hypot(p.x - g.x, p.z - g.z) < g.r); },

  // ---- Kuşatma: düzenli düşen gülleler ----
  kusatmaBasla(hedefler, o = {}) { this.kusatma = Object.assign({ hedefler, i: 0, t: o.ilk || 9, tam: o.ilk || 9, islik: false }, o); },
  kusatmaGuncelle(dt) {
    const k = this.kusatma; if (!k) return; k.t -= dt; const uc = k.ic ? 1.1 : 1.6;
    if (!k.islik && k.t < uc) { k.islik = true; Ses.islik(uc); k.h = k.cagri || k.hedefler[k.i++ % k.hedefler.length]; if (!k.ic) { const h = k.h, bas = k.kaynak || V(h[0] + 25, 40, h[2] + 70); this.gulle(bas, V(...h), uc, null, k.yay || 16); } }
    if (k.t <= 0) { const h = k.h; this.isabet(V(...h), k.ic ? 0.55 : 1, k.ic); k.islik = false; const c = k.cagri; k.cagri = null; const A = AYAR.gulleAralik; k.t = k.tam = A[0] + Math.random() * (A[1] - A[0]); if (this.bolum.isabet) this.bolum.isabet(h, c); }
  },
  isabet(p, g = 1, ic = false) {
    Ses.patlama(g); this.sarsinti = Math.max(this.sarsinti, 0.55 * g); for (const a of this.bolum.askerler) a.dagil(p);
    if (ic) { const o = this.o.p; for (let i = 0; i < 26; i++) this.parcacik(o.x + (Math.random() - 0.5) * 11, o.y + 3.4, o.z + (Math.random() - 0.5) * 11, (Math.random() - 0.5) * 0.4, -1.2 - Math.random(), (Math.random() - 0.5) * 0.4, 0.45 + Math.random() * 0.5, 0x8a7f72, 0.3, 1.7, 0.6); }
    else { this.duman(p, 26, 0x6f675e, 1.6, 3.2); this.kivilcim(p, 24); this.moloz(p, 16, 1); }
    this.flas = 0.7 * g;
  },
  gulle(a, b, sure, bitti, yay = 16) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), Malzeme.K.duz.clone()); m.material.vertexColors = false; m.material.color.set(0x2a2522); m.material.emissive.set(0xff5a14); m.material.emissiveIntensity = 1.6; const l = this.bolum; l.grup.add(m); let t = 0;
    const g = { m, a, b, bit: false }; l.guncelle.push((dt) => { if (g.bit) return; t += dt; const k = Math.min(1, t / sure); m.position.lerpVectors(a, b, k); m.position.y += Math.sin(k * Math.PI) * yay; m.rotation.x += dt * 5; m.rotation.z += dt * 3; const p = m.position; this.parcacik(p.x, p.y, p.z, 0, 0.3, 0, 0.9, 0xff7a2a, 0.75, 0.5, 1.4); this.parcacik(p.x, p.y, p.z, 0, 0.5, 0, 1.1, 0x4a4440, 0.35, 1.5, 1.1); if (k >= 1) { g.bit = true; l.grup.remove(m); if (bitti) bitti(); } }); return g;
  },

  // ================= PARÇACIKLAR =================
  parcacikKur() {
    const N = (this.pN = 420); this.parcaciklar = Array.from({ length: N }, () => ({ o: 0 })); this.pI = 0; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('renk', new THREE.BufferAttribute(new Float32Array(N * 4), 4)); g.setAttribute('boy', new THREE.BufferAttribute(new Float32Array(N), 1));
    this.pMesh = new THREE.Points(g, Malzeme.parcacikMalzemesi()); this.pMesh.frustumCulled = false; this.pMesh.renderOrder = 6; this.sahne.add(this.pMesh);
  },
  parcacik(x, y, z, vx, vy, vz, boy, renk, a, omur, buyu = 1, yer = 0) { const p = this.parcaciklar[this.pI++ % this.pN]; _c.set(renk); Object.assign(p, { x, y, z, vx, vy, vz, boy, r: _c.r, g: _c.g, b: _c.b, a, o: omur, om: omur, buyu, yer }); },
  duman(p, n, renk, boy, hiz) { if (this.bolum && this.bolum.icMekan) renk = _c.set(renk).multiplyScalar(0.16).getHex(); // karanlık mekânda toz parlamasın
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, h = Math.random() * hiz; this.parcacik(p.x, p.y + Math.random() * 0.4, p.z, Math.cos(a) * h, 0.4 + Math.random() * hiz * 0.7, Math.sin(a) * h, boy * (0.5 + Math.random() * 0.8), renk, 0.42, 1.2 + Math.random() * 1.8, 1.2); } },
  kivilcim(p, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, h = 2 + Math.random() * 6; this.parcacik(p.x, p.y + 0.2, p.z, Math.cos(a) * h, 2 + Math.random() * 6, Math.sin(a) * h, 0.1, 0xffa040, 1, 0.5 + Math.random() * 0.9, 0, 12); } },
  molozKur() { const N = 170; this.molozlar = Array.from({ length: N }, () => ({ o: 0, q: new THREE.Quaternion() })); this.mI = 0; const m = Malzeme.K.tas.clone(); m.vertexColors = false; m.emissive.set(0); m.emissiveMap = null; m.color.setScalar(1.9); const g = S.tasParca[1].clone().scale(2, 2, 2); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.16 + 0.32, u.getY(i) * 0.16 + 0.1); } this.mMesh = new THREE.InstancedMesh(g, m, N); this.mMesh.castShadow = true; this.mMesh.frustumCulled = false; this.sahne.add(this.mMesh); },
  moloz(p, n, g = 1, yon, kalici) { for (let i = 0; i < n; i++) { const q = this.molozlar[this.mI++ % this.molozlar.length], a = Math.random() * 6.28, h = (1 + Math.random() * 4) * g; Object.assign(q, { x: p.x + (Math.random() - 0.5), y: p.y + 0.3 + Math.random() * 1.6, z: p.z + (Math.random() - 0.5), vx: Math.cos(a) * h + (yon ? yon.x * 4 : 0), vy: 2 + Math.random() * 5 * g, vz: Math.sin(a) * h + (yon ? yon.z * 4 : 0), s: 0.05 + Math.pow(Math.random(), 1.8) * 0.2, o: kalici ? 999 : 3 + Math.random() * 2, vd: (Math.random() - 0.5) * 9, ys: 0.6 + Math.random() * 0.4, d: Math.random() * 6, uyu: false, gx: 1e9, gz: 0 }); } },
  // Taşın altındaki gerçek zemin: en yakın üst yüzey ya da arazi. Görünmez sınır kutuları sayılmaz.
  tasZemin(x, y, z) { let g = this.bolum.yuk ? this.bolum.yuk(x, z) : -99; for (const b of this.bolum.kutular) if (b.aktif && (b.gorus || b.kamera) && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 <= y + 0.15 && b.y1 > g) g = b.y1; return g; },
  tasDuvar(x, y, z) { for (const b of this.bolum.kutular) if (b.aktif && (b.gorus || b.kamera) && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1 - 0.15) return b; return null; },
  tasAdim(p, dt) {
    p.vy -= 14 * dt; const ex = p.x, ez = p.z; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    let d = this.tasDuvar(p.x, p.y, p.z); if (d) { // duvara çarpan taş geri seker; duvarın içinde doğan taş en yakın yüzünden dışarı çıkar
      if (!this.tasDuvar(ex, p.y, ez)) { p.x = ex; p.z = ez; p.vx *= -0.35; p.vz *= -0.35; }
      else { const a = [p.x - d.x0, d.x1 - p.x, p.z - d.z0, d.z1 - p.z], m = Math.min(...a), i = a.indexOf(m), h = 0.6 + Math.random(); if (m > 1.2) { p.o = 0; return; } if (i === 0) { p.x = d.x0 - 0.02; p.vx = -h; } else if (i === 1) { p.x = d.x1 + 0.02; p.vx = h; } else if (i === 2) { p.z = d.z0 - 0.02; p.vz = -h; } else { p.z = d.z1 + 0.02; p.vz = h; } }
    }
    if (Math.abs(p.x - p.gx) + Math.abs(p.z - p.gz) > 0.02) { p.gx = p.x; p.gz = p.z; p.g = this.tasZemin(p.x, p.y + Math.max(0, -p.vy * dt), p.z); }
    const yer = p.g + p.s * 0.6; if (p.y < yer) { p.y = yer; if (Math.abs(p.vy) < 0.9) { p.vy = 0; p.vd *= 0.6; if (Math.abs(p.vx) + Math.abs(p.vz) < 0.05) p.uyu = true; } else { p.vy *= -0.26; p.vd *= -0.7; } p.vx *= 0.55; p.vz *= 0.55; } else if (p.y < -40) p.o = 0;
  },
  parcacikGuncelle(dt) {
    const g = this.pMesh.geometry, P = g.attributes.position, R = g.attributes.renk, B = g.attributes.boy;
    for (let i = 0; i < this.pN; i++) { const p = this.parcaciklar[i]; if (p.o > 0) { p.o -= dt; p.vy -= p.yer * dt; const s = p.yer ? 1 : 1 - dt * 1.4; p.vx *= s; p.vy *= s; p.vz *= s; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = 1 - p.o / p.om; P.setXYZ(i, p.x, p.y, p.z); R.setXYZW(i, p.r, p.g, p.b, Math.max(0, p.a * Math.min(1, k * 9) * (1 - k))); B.setX(i, p.boy * (1 + p.buyu * k)); } else { R.setW(i, 0); B.setX(i, 0); P.setXYZ(i, 0, -999, 0); } }
    P.needsUpdate = R.needsUpdate = B.needsUpdate = true;
    this.molozlar.forEach((p, i) => { if (p.o > 0) { p.o -= dt; if (!p.uyu) { this.tasAdim(p, dt); p.d += dt * p.vd; } _m4.compose(_v.set(p.x, p.y, p.z), _q.setFromEuler(_e.set(p.d, p.d * 0.7, 0)), _v2.set(p.s, p.s * p.ys, p.s).multiplyScalar(Math.min(1, p.o))); } else _m4.makeScale(0, 0, 0); this.mMesh.setMatrixAt(i, _m4); }); this.mMesh.instanceMatrix.needsUpdate = true;
  },

  // ================= IŞIK =================
  safak() { return this.safakEl !== null ? this.safakEl : sik(1 - this.sure / AYAR.sure, 0, 1); },
  isikGuncelle() {
    const b = this.bolum, t = b.ortam, z = Malzeme.U.zaman.value, s = b.icMekan ? 0 : ease(sik((this.safak() - 0.35) / 0.65, 0, 1)), h = this.durum === 'sinema' || this.durum === 'menu' ? this.kam.position : this.o.p;
    this.gokMat.uniforms.safak.value = s; this.flas = Math.max(0, (this.flas || 0) - 0.03);
    this.sahne.fog.density = t.sisY * (1 - s * 0.45); this.sahne.fog.color.set(t.sis).lerp(_c.set(0x94808c), s * 0.62); this.yari.color.set(t.gok).lerp(_c.set(0xb4acb8), s * 0.7); this.yari.intensity = t.yari * (1 + s * 0.9) + this.flas * 0.8;
    this.ay.color.set(t.ay).lerp(_c.set(0xffc08a), s); this.ay.intensity = t.ayG * (1 + s * 0.35); const y = this.gokMat.uniforms.ay.value, m = b.isikMerkez || this.o.p;
    if (b.icMekan) _v.set(0.18, 1, 0.22); else { const a = b.ayYon || y; _v.set(yum(a.x, 0.8, s), yum(a.y, 0.42, s), yum(a.z, b.ayYon ? 0.35 : -0.25, s)); } _v.normalize(); const tx = Math.round(m.x * 2) / 2, tz = Math.round(m.z * 2) / 2; this.ay.target.position.set(tx, m.y, tz); this.ay.position.set(tx + _v.x * 40, m.y + _v.y * 40, tz + _v.z * 40);
    const L = b.isiklar.filter((l) => l.ac > 0); for (const l of L) l.d = Math.hypot(l.x - h.x, l.z - h.z); L.sort((p, q) => p.d - q.d); const sinir = L[6] ? L[6].d : 1e3;
    { const k = this.kam.position, q = this.o.p; this.dolgu.position.set(yum(q.x, k.x, 0.5), q.y + 2.5, yum(q.z, k.z, 0.5)); this.dolgu.intensity = this.o.kar.kok.visible ? (b.icMekan ? 2.4 : 2.2) : 0; }
    { // gölgeli meşale: geçişlerde kısılıp açılır
      const M = this.mesaleI, q = this.durum === 'sinema' && this.o.kar.kok.visible ? this.o.p : h, al = this.o.kar.kok.visible ? this.o.p : h; let en = null, d0 = 9; for (const l of L) if (l.titrek) { const d = Math.hypot(l.x - q.x, l.z - q.z); if (d < d0 && d > 0.5) { d0 = d; en = l; } }
      if (M.l !== en) { M.k = Math.max(0, (M.k || 0) - 0.07); if (M.k <= 0) M.l = en; } else M.k = Math.min(1, (M.k || 0) + 0.04); if (M.l) { const l = M.l, gu = l.ac * M.k * sik((9 - Math.hypot(l.x - q.x, l.z - q.z)) / 2, 0, 1); l.pay = gu * 0.5; M.position.set(l.x, l.y + 0.1, l.z); M.target.position.set(al.x, (al === this.o.p ? this.o.gy : al.y - 1) + 0.7, al.z); M.color.copy(l.renk); M.intensity = l.guc * 1.25 * gu * (1 + Math.sin(z * 11 + l.faz) * 0.07); } else M.intensity = 0; for (const l of L) if (l !== M.l) l.pay = 0;
    }
    this.havuz.forEach((p, i) => { const l = L[i]; if (!l) { p.intensity = 0; return; } p.position.set(l.x, l.y, l.z); p.color.copy(l.renk); p.distance = l.menzil; const tit = 1 + (Math.sin(z * 11 + l.faz) * 0.07 + Math.sin(z * 23 + l.faz * 3) * 0.05) * l.titrek - this.sarsinti * 0.5 * Math.random() * l.titrek; p.intensity = l.guc * (1 - (l.pay || 0)) * tit * sik((sinir - l.d) / 2.5, 0, 1) * l.ac; });
  },

  // ================= KAMERA =================
  kamAyar(ani, dt = 0.016) {
    const o = this.o, b = this.bolum; if (b.kamera && this.durum !== 'sinema') { o.kar.kok.visible = true; return b.kamera(dt, ani); } const eg = o.egil, uz = (b.kamUzak || (b.icMekan ? 2.9 : 3.6)) - eg * 0.35;
    const px = o.p.x, py = (o.kamY = ani || o.kamY === null || Math.abs(o.kamY - o.gy) > 2.5 ? o.gy : yum(o.kamY, o.gy, Math.min(1, dt * (o.hava ? 5 : 9)))) + 1.56 - eg * 0.42 - Math.sin(o.inis * 3.14) * 0.05, pz = o.p.z, cp = Math.cos(o.kPitch), dx = -Math.sin(o.kYaw) * cp, dy = Math.sin(o.kPitch), dz = -Math.cos(o.kYaw) * cp, om = 0.52, sx = -Math.cos(o.kYaw) * om, sz = Math.sin(o.kYaw) * om;
    const yan = Math.max(0, this.isin(px, py, pz, sx / om, 0, sz / om, om + 0.06, 'kamera', 0.2) - 0.06) / om, X = px + sx * yan, Z = pz + sz * yan; const m = Math.max(0.55, this.isin(X, py, Z, dx, dy, dz, uz, 'kamera', 0.2));
    o.kUz = ani ? m : m < o.kUz ? yum(o.kUz, m, Math.min(1, dt * 22)) : yum(o.kUz, m, Math.min(1, dt * 3.5)); this.kam.position.set(X + dx * o.kUz, Math.max(o.gy + 0.22, py + dy * o.kUz), Z + dz * o.kUz); this.kam.lookAt(X - dx * 4, py - dy * 4, Z - dz * 4); o.kar.kok.visible = o.kUz > 0.6;
  },

  // ================= ANA DÖNGÜ =================
  adim(dt) {
    const U = Malzeme.U, d = this.durum; if (d === 'dur') return; U.zaman.value += dt; const b = this.bolum; if (!b) return;
    for (const i of this.isler.slice()) { if (!this.isler.includes(i)) continue; i.s -= dt; if (i.s <= 0) { this.isler.splice(this.isler.indexOf(i), 1); i.f(); } } if (this.bolum !== b) return;
    const o = this.o; b.zaman += dt; this.son.uniforms.tehlike.value *= 1 - dt * 3; this.fare.son += dt;
    if (d === 'oyun') {
      if (b.oyuncuGuncelle) b.oyuncuGuncelle(dt); else o.guncelle(dt); if (this.durum === 'oyun') this.kusatmaGuncelle(dt); if (!this.sureDurdu) { this.sure -= dt; if (this.sure <= 0) { this.sure = 0; this.sureBitti(); } }
      for (const t of b.tetikler) if (t.aktif && o.p.x > t.x0 && o.p.x < t.x1 && o.p.z > t.z0 && o.p.z < t.z1) { t.aktif = false; t.fn(); if (this.bolum !== b) return; }
      const e = this.durum === 'oyun' && !b.oyuncuGuncelle ? this.yakinEtkilesim() : null; Arayuz.ipucu(e ? (typeof e.metin === 'function' ? e.metin() : e.metin) : null); let enS = 0; for (const a of b.askerler) enS = Math.max(enS, a.suphe); this.son.uniforms.tehlike.value = Math.max(this.son.uniforms.tehlike.value, enS * 0.9); Ses.kalp(dt, enS);
    } else o.canlandir(dt);
    for (const a of b.askerler) a.guncelle(dt, d === 'oyun' && this.durum === 'oyun'); this.sutGuncelle(dt); for (const f of b.guncelle) f(dt); if (b.kare) b.kare(dt);
    if (this.sin) { const s = this.sin, c = s.c[s.i]; s.t += dt; const k = Math.min(1, s.t / c.sure); if (c.kare) c.kare(k, s.t, dt); if (this.sin === s && k >= 1) this.cekimIleri(); }
    else if (this.durum !== 'menu') this.kamAyar(false, dt);
    if (this.sarsinti > 0) { // sarsıntı: rastgele titreme yerine sönen dalga
      this.sarsinti = Math.max(0, this.sarsinti - dt * 0.75); const s = Math.pow(Math.min(1, this.sarsinti), 1.8) * Ayarlar.d.sarsinti / 100, z = U.zaman.value; this.kam.position.x += (Math.sin(z * 31) * 0.6 + Math.sin(z * 53 + 1) * 0.4) * s * 0.10; this.kam.position.y += (Math.sin(z * 37 + 2) * 0.6 + Math.sin(z * 61) * 0.4) * s * 0.09; this.kam.rotateZ((Math.sin(z * 27 + 3) * 0.7 + Math.sin(z * 47) * 0.3) * s * 0.018);
    }
    const f = (this.fovHedef || 60) + (d === 'oyun' && o.kosuyor && !b.oyuncuGuncelle ? 4 : 0); if (Math.abs(this.kam.fov - f) > 0.05) { this.kam.fov = yum(this.kam.fov, f, Math.min(1, dt * 5)); this.kam.updateProjectionMatrix(); }
    this.son.uniforms.egil.value = yum(this.son.uniforms.egil.value, this.gizliMi() ? 1 : 0, dt * 5); this.parcacikGuncelle(dt); this.isikGuncelle(); Arayuz.guncelle(dt);
  },
  ciz() { this.bes.render(); },
  dongu() {
    let once = performance.now(), say = 0, top = 0; const f = (z) => {
      requestAnimationFrame(f); if (this.elle) return; const ham = (z - once) / 1000; once = z; const dt = Math.min(0.05, Math.max(0.001, ham)); this.adim(dt); this.ciz();
      if (ham < 0.4 && !document.hidden && this.durum === 'oyun') { say++; top += ham; if (top > 2) { const ort = top / say; if (this.kalite === 'oto') { if (ort > 0.0255 && this.oranNo < 5) { this.oranNo++; this.boyutla(); } } say = 0; top = 0; } }
    }; requestAnimationFrame(f);
  },
};

/* =====================================================================
   OYUNCU
   ===================================================================== */
class Oyuncu {
  constructor() { this.kar = Karakter.marcus(); this.p = V(0, 0, 0); this.sifirla(); }
  // Kılıcı ele alma: kabza avuçta, ağız öne ve aşağı bakar. Bırakınca eldeki son yerini verir; oradan yarığa süzülür.
  kilicAl(g) { this.kilicBirak(); this.kilic = g; this.kar.elR.add(g); }
  kilicBirak() { const g = this.kilic, r = { p: V(this.p.x, this.p.y + 1.1, this.p.z), q: new THREE.Quaternion() }; if (!g) return r; this.kilic = null; this.kar.kok.updateMatrixWorld(true); g.getWorldPosition(r.p); g.getWorldQuaternion(r.q); g.removeFromParent(); return r; }
  sifirla() { if (this.kilic) this.kilicBirak(); this.v = V(0, 0, 0); this.gy = 0; this.yaw = this.yawHedef = 0; this.kYaw = Math.PI; this.kPitch = 0.2; this.kUz = 3; this.egil = 0; this.hava = false; this.poz = null; this.uzan = 0; this.hiz = 0; this.kay = 0; this.guvenli = null; this.egilAcik = false; this.egilH = 0; this.nefes = 100; this.nefesBek = 0; this.tukendi = false; this.kosuyor = false; this.inis = 0; this.kamY = null; this.tok = 0; this.sendele = 0; this.hizAyar = undefined; }
  koy(x, z, yaw = 0, y = 0) { this.p.set(x, y, z); this.gy = y; this.yaw = this.yawHedef = yaw; this.kYaw = yaw; this.v.set(0, 0, 0); this.guvenli = V(x, y, z); this.yerlestir(); }
  yerlestir() { this.kar.kok.position.set(this.p.x, this.gy, this.p.z); this.kar.kok.rotation.y = this.yaw; }
  zipla() { if (this.hava || this.tavanAlcak()) return; if (this.egil > 0.4) { this.egilAcik = false; return; } if (this.nefes < AYAR.nefesZipla) { Ses.nefes(1); return; } this.nefesHarca(AYAR.nefesZipla); this.v.y = AYAR.ziplama; this.hava = true; Ses.zipla(); }
  nefesHarca(n) { this.nefes = Math.max(0, this.nefes - n); this.nefesBek = 0.9; if (this.nefes <= 0 && !this.tukendi) { this.tukendi = true; Ses.nefes(1); } }
  nefesGuncelle(dt, kos) {
    if (kos) this.nefesHarca(AYAR.nefesHarca * dt); else if (this.nefesBek > 0) this.nefesBek -= dt; else this.nefes = Math.min(100, this.nefes + AYAR.nefesDol * (this.hiz < 0.5 ? 1.5 : 1) * dt);
    if (this.tukendi && this.nefes > 30) this.tukendi = false; this.nefesT = (this.nefesT || 0) - dt; if (this.nefes < 40 && this.nefesT <= 0) { this.nefesT = 0.75 + this.nefes * 0.012; Ses.nefes(0.35 + (40 - this.nefes) / 60); }
  }
  guncelle(dt) {
    const t = Oyun.tus; let ix = (t.KeyD || t.ArrowRight ? 1 : 0) - (t.KeyA || t.ArrowLeft ? 1 : 0), iz = (t.KeyW || t.ArrowUp ? 1 : 0) - (t.KeyS || t.ArrowDown ? 1 : 0); const l = Math.hypot(ix, iz) || 1; ix /= l; iz /= l;
    const kosIstek = AYAR.tus.kos.some((k) => t[k]) && (ix || iz); if (kosIstek && this.egilAcik && !this.tavanAlcak()) this.egilAcik = false; const eg = this.egilAcik || this.tavanAlcak();
    this.kosuyor = !!(kosIstek && !eg && !this.tukendi && (this.hiz > 1 || this.kosuyor)); this.nefesGuncelle(dt, this.kosuyor && !this.hava);
    // eğilme: yay gibi yumuşak geçiş (ani başlamaz, ani durmaz)
    { const w = 9, f = (eg ? 1 : 0) - this.egilH; this.egilV = (this.egilV || 0) + (f * w * w - 2 * w * (this.egilV || 0)) * dt; this.egilH = sik(this.egilH + this.egilV * dt, 0, 1); this.egil = this.egilH; }
    const hedefHiz = this.kosuyor ? AYAR.kosma : AYAR.yurume; { const h0 = this.hizAyar === undefined ? AYAR.yurume : this.hizAyar, iv2 = hedefHiz > h0 ? 1.7 : 2.6; this.hizAyar = h0 + Math.sign(hedefHiz - h0) * Math.min(Math.abs(hedefHiz - h0), iv2 * dt); } /* kademeli hızlanma ve yavaşlama */ const hm = yum(this.hizAyar, AYAR.egilme, this.egil), s = Math.sin(this.kYaw), c = Math.cos(this.kYaw);
    const hx = (s * iz - c * ix) * hm, hz = (c * iz + s * ix) * hm, iv = Math.min(1, dt * (this.hava ? 2.2 : ix || iz ? 7 : 9)); this.v.x = yum(this.v.x, hx, iv); this.v.z = yum(this.v.z, hz, iv); if (ix || iz) this.darGecit(hx, hz, hm, dt); this.v.y -= AYAR.yercekimi * (this.hava && this.v.y < 0 ? 1.12 : 1) * dt;
    if (ix || iz) { this.yawHedef = Math.atan2(hx, hz); if (Oyun.fare.son > 1.6 && iz > -0.1) { const f = aciFark(this.kYaw, this.yawHedef); if (Math.abs(f) < 2.2) this.kYaw += f * dt * 0.9; } }
    this.yaw += aciFark(this.yaw, this.yawHedef) * Math.min(1, dt * 11); const ex = this.p.x, ez = this.p.z, n = Math.max(1, Math.ceil(Math.hypot(this.v.x, this.v.y, this.v.z) * dt / 0.1)); for (let k = 0; k < n; k++) this.adimla(dt / n);
    this.gy = this.hava ? this.p.y : yum(this.gy, this.p.y, Math.min(1, dt * 14)); const g = Math.hypot(this.p.x - ex, this.p.z - ez) / Math.max(dt, 1e-4); this.hiz = yum(this.hiz, Math.min(g, 7.5), Math.min(1, dt * 10)); this.canlandir(dt);
  }
  // Dar geçit yardımı: gediğe yürürken gövdeyi hafifçe açıklığın ortasına süzer
  darGecit(hx, hz, hm, dt) {
    for (const h of Oyun.bolum.huniler || []) {
      if (!h.aktif) continue; const d = h.xe ? this.p.x : this.p.z, u = h.xe ? this.p.z : this.p.x, uz = d < h.d0 ? h.d0 - d : d > h.d1 ? d - h.d1 : 0, ileri = h.xe ? hx : hz, yon = d < (h.d0 + h.d1) / 2 ? 1 : -1; if (uz > 1.3 || Math.abs(ileri) < hm * 0.4 || (uz > 0 && ileri * yon < 0)) continue;
      const s = u - h.um, fazla = Math.abs(s) - Math.max(0.12, h.yari - 0.45); if (fazla > 0 && Math.abs(s) < h.yari + 0.8) { const it = -Math.sign(s) * Math.min(2.6, fazla * 7 + 0.4) * Math.min(1, dt * 14); if (h.xe) this.v.z += it; else this.v.x += it; }
    }
  }
  // Altındaki en yüksek zemin (-99: boşluk)
  zemin(x, z, y, r = 0.12) { let g = -99; for (const b of Oyun.bolum.kutular) if (b.aktif && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && b.y1 <= y + 0.42 && b.y1 > g) g = b.y1; return g; }
  saglam(x, z) { return this.zemin(x, z, this.p.y, 0) > this.p.y - 3; } // altında basılacak yer var mı
  // Küçük adım: duvardan geçmez, boşluğun üstüne hiç çıkmaz
  adimla(dt) {
    const ox = this.p.x, oz = this.p.z; this.p.x += this.v.x * dt; this.p.z += this.v.z * dt; this.it();
    { // gövdenin ortası hiçbir duvarın içinden geçemez
      const dx = this.p.x - ox, dz = this.p.z - oz, L = Math.hypot(dx, dz), y = this.p.y + 0.9; if (L > 1e-5 && Oyun.isin(ox, y, oz, dx / L, 0, dz / L, L + 0.02, 'aktif') < L + 0.02) {
        this.p.x = ox; this.p.z = oz; this.v.x *= 0.3; this.v.z *= 0.3; const g = this.guvenli; if (g && Oyun.isin(ox, y, oz, 1, 0, 0, 0.01, 'aktif') < 0.005) { this.p.x = g.x; this.p.z = g.z; this.p.y = Math.max(this.p.y, g.y); }
      }
    }
    if (!this.saglam(this.p.x, this.p.z)) { const nx = this.p.x, nz = this.p.z; if (this.saglam(nx, oz)) { this.p.z = oz; this.v.z = 0; } else if (this.saglam(ox, nz)) { this.p.x = ox; this.v.x = 0; } else { this.p.x = ox; this.p.z = oz; this.v.x = this.v.z = 0; } }
    const yer = this.zemin(this.p.x, this.p.z, this.p.y); this.p.y += this.v.y * dt; if (this.p.y <= yer + (this.v.y <= 0 && !this.hava ? 0.3 : 0) && this.v.y <= 0) { if (this.hava && this.v.y < -2) { Ses.adim(1.3); this.inis = Math.min(1, -this.v.y / 6.5); } this.p.y = yer; this.v.y = 0; this.hava = false; } else if (this.p.y > yer + 0.32) this.hava = true;
    // son güvence: bir şekilde boşluğa çıkıldıysa son sağlam noktaya dön
    if (!this.hava && yer > -90) { const g = this.guvenli || (this.guvenli = V(0, 0, 0)); g.copy(this.p); } else if (this.guvenli && (yer < -90 || this.p.y < this.guvenli.y - 6)) { this.p.copy(this.guvenli); this.v.set(0, 0, 0); this.hava = false; this.gy = this.p.y; }
  }
  tavanAlcak() { if (this.egil < 0.3) return false; for (const b of Oyun.bolum.kutular) if (b.aktif && b.y0 > this.p.y + 0.9 && b.y0 < this.p.y + 1.7 && this.p.x > b.x0 - 0.3 && this.p.x < b.x1 + 0.3 && this.p.z > b.z0 - 0.3 && this.p.z < b.z1 + 0.3) return true; return false; }
  it() { // duvarlardan dışarı it
    const r = 0.32, boy = this.egil > 0.5 ? 1.1 : 1.72; for (let n = 0; n < 2; n++) for (const b of Oyun.bolum.kutular) {
      if (!b.aktif || this.p.y + 0.36 > b.y1 || this.p.y + boy < b.y0) continue; const cx = sik(this.p.x, b.x0, b.x1), cz = sik(this.p.z, b.z0, b.z1), dx = this.p.x - cx, dz = this.p.z - cz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); this.p.x = cx + dx / d * r; this.p.z = cz + dz / d * r; } else { const a = [this.p.x - b.x0, b.x1 - this.p.x, this.p.z - b.z0, b.z1 - this.p.z], m = Math.min(...a), i = a.indexOf(m); if (i === 0) this.p.x = b.x0 - r; else if (i === 1) this.p.x = b.x1 + r; else if (i === 2) this.p.z = b.z0 - r; else this.p.z = b.z1 + r; }
    }
  }
  canlandir(dt) {
    if (Oyun.durum !== 'oyun' && !this.sahneHiz) this.hiz *= Math.max(0, 1 - dt * 10); this.inis = Math.max(0, this.inis - dt * 2.6); this.sendele = Math.max(0, (this.sendele || 0) - dt * 1.3); this.uzan = Math.max(0, this.uzan - dt);
    const a = Karakter.oynat(this.kar, { hiz: this.hiz, egil: this.egil, hava: this.hava, vy: this.v.y, inis: this.inis, tok: this.tok || 0, sendele: this.sendele || 0, kay: this.kay, poz: this.poz || (this.uzan > 0 ? 'uzan' : null), cek: this.cek, bakis: this.bakis, kilic: this.kilic }, dt); if (a) Ses.adim(this.egil > 0.5 ? 0.25 : this.kosuyor ? 1.25 : 0.7); this.yerlestir();
  }
}

/* =====================================================================
   NÖBETÇİ — rota: [[x, z, bekleme, bakisAcisi], ...]
   ===================================================================== */
class Asker {
  constructor(bolum, rota, o = {}) {
    this.b = bolum; this.rota = rota; this.hiz = o.hiz || 1.5; this.i = o.bas || 0; this.kar = Karakter.asker(o); const r = rota[this.i]; this.x = r[0]; this.z = r[1]; this.y = this.y0 = o.y || 0; this.bekle = r[2] || 0; this.i = (this.i + 1) % rota.length;
    const n = rota[this.i]; this.yaw = this.yawHedef = r[3] !== undefined ? r[3] : Math.atan2(n[0] - this.x, n[1] - this.z); this.suphe = 0; this.dag = 0; this.v = 0; this.poz = o.poz || null; this.taban = o.poz || null; this.menzilK = o.menzil || 1; this.kor = !!o.kor; this.tara = o.tara || 0; this.t = Math.random() * 6; bolum.grup.add(this.kar.kok);
    const N = 26, g = new THREE.BufferGeometry(); this.N = N; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N * 2 + 2) * 3), 3)); const rk = new Float32Array((N * 2 + 2) * 2), ix = []; for (let i = 0; i <= N; i++) { rk[i * 4] = 0; rk[i * 4 + 1] = i / N; rk[i * 4 + 2] = 1; rk[i * 4 + 3] = i / N; if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('uv', new THREE.BufferAttribute(rk, 2)); g.setIndex(ix);
    this.koniMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { s: { value: 0 }, a: { value: 1 }, t: Malzeme.U.zaman }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z-=.0015*gl_Position.w;}', fragmentShader: 'varying vec2 u; uniform float s,a,t; void main(){ float k=smoothstep(0.,.06,u.y)*smoothstep(1.,.94,u.y); float w=.5+.5*sin(u.x*26.-t*4.); vec3 c=mix(vec3(1.,.74,.34),vec3(1.,.12,.06),smoothstep(.05,.7,s)); gl_FragColor=vec4(c,a*k*.72*((1.-u.x)*.1+.022+.03*w*(1.-u.x)+smoothstep(.95,1.,u.x)*.16+s*.12)); }' });
    this.koni = new THREE.Mesh(g, this.koniMat); this.koni.frustumCulled = false; this.koni.renderOrder = 3; bolum.grup.add(this.koni); if (this.kor) this.koni.visible = false;
    const c = document.createElement('canvas'); c.width = c.height = 64; this.isCtx = c.getContext('2d'); this.isTex = new THREE.CanvasTexture(c); this.is = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.isTex, transparent: true, depthTest: false, fog: false })); this.is.scale.set(0.55, 0.55, 1); this.is.visible = false; this.is.renderOrder = 9; bolum.grup.add(this.is);
    this.hal = new THREE.Sprite(new THREE.SpriteMaterial({ map: Asker.halDoku(), transparent: true, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false })); this.hal.scale.set(1.1, 2.2, 1); this.hal.renderOrder = 8; bolum.grup.add(this.hal); this.is0 = '';
  }
  static halDoku() { if (Asker._h) return Asker._h; const c = document.createElement('canvas'); c.width = 128; c.height = 256; const k = c.getContext('2d'); k.shadowColor = '#ffb27a'; k.shadowBlur = 18; k.fillStyle = 'rgba(255,190,130,.75)'; k.fill(new Path2D('M64 26 L76 56 L78 82 L94 94 L100 150 L88 152 L92 196 L80 200 L78 240 L66 240 L64 206 L62 240 L50 240 L48 200 L36 196 L40 152 L28 150 L34 94 L50 82 L52 56Z')); return (Asker._h = new THREE.CanvasTexture(c)); }
  simge(s) { if (s === this.is0) return; this.is0 = s; const k = this.isCtx; k.clearRect(0, 0, 64, 64); if (s) { k.font = '700 56px "Alegreya Sans",sans-serif'; k.textAlign = 'center'; k.lineWidth = 8; k.strokeStyle = 'rgba(0,0,0,.8)'; k.fillStyle = { '!': '#ff5038', '?': '#ffd070', '…': '#cfe6ff' }[s]; k.strokeText(s, 32, 50); k.fillText(s, 32, 50); this.isTex.needsUpdate = true; } this.is.visible = !!s; }
  // Patlamayla savrulma: geriye uçar, yere düşer, istenirse kalkar. y hiçbir zaman zeminin altına inmez.
  savur(p, guc = 1, kalk = 0) {
    if (this.fz) return; const dx = this.x - p.x, dz = this.z - p.z, l = Math.hypot(dx, dz) || 1; this.fz = { vx: dx / l * 4.6 * guc, vz: dz / l * 4.6 * guc, vy: 2.6 * guc, t: 0, dus: 0, kalk, yon: Math.atan2(-dx, -dz) }; this.ozel = null; this.suphe = 0; this.poz = this.taban;
    const el = this.kar.elR.children.filter((m) => m.isMesh); if (el.length && !this.dusenMizrak) { const g = new THREE.Group(); el.forEach((m) => { m.visible = false; g.add(new THREE.Mesh(m.geometry, m.material)); }); g.children.forEach((m) => { m.castShadow = true; }); g.position.set(this.x + 0.3, this.y0 + 1.1, this.z); g.rotation.y = this.yaw + (Math.random() - 0.5) * 2; this.b.grup.add(g); this.dusenMizrak = { g, v: 1.5, don: (Math.random() - 0.5) * 3 }; }
  }
  savurGuncelle(dt) {
    const f = this.fz, once = this.y; f.t += dt; f.vy -= 13 * dt; this.y += f.vy * dt; if (this.y <= this.y0) { this.y = this.y0; if (f.vy < -1.2) { f.vy *= -0.2; Oyun.duman(V(this.x, this.y0 + 0.1, this.z), 4, 0x8a8072, 0.5, 0.8); if (!f.ses) { f.ses = 1; Ses.carp(); } } else f.vy = 0; const s = Math.exp(-dt * 5.5); f.vx *= s; f.vz *= s; }
    for (const [ek, v] of [['x', f.vx], ['z', f.vz]]) { const u = Math.abs(v) * dt; if (u < 1e-5) continue; const y = Math.sign(v), d = Oyun.isin(this.x, this.y0 + 0.6, this.z, ek === 'x' ? y : 0, 0, ek === 'z' ? y : 0, 0.55 + u, 'aktif'); if (d >= 0.5 + u) this[ek] += v * dt; else if (ek === 'x') f.vx *= -0.15; else f.vz *= -0.15; }
    const kalkiyor = f.kalk && f.t > f.kalk; f.dus = kalkiyor ? Math.max(0, f.dus - dt / 1.5) : Math.min(1, f.dus + dt / 0.5); this.yaw += aciFark(this.yaw, f.yon) * Math.min(1, dt * 10);
    if (kalkiyor && f.dus <= 0) { this.fz = null; this.y = this.y0; this.dag = Math.max(this.dag, 0.8); if (this.dusenMizrak) { this.b.grup.remove(this.dusenMizrak.g); this.dusenMizrak = null; this.kar.elR.children.forEach((m) => { if (m.isMesh) m.visible = true; }); } }
  }
  dagil(p) { if (this.poz === 'yakala' || this.fz) return; const uz = Math.hypot(p.x - this.x, p.z - this.z); if (!this.kor && uz < 2.6) { this.dag = 5.5; this.savur(p, 0.85, 3); return; } if (uz < 7) this.sendele = 1; if (this.kor) return; this.dag = AYAR.dagilma * (0.85 + Math.random() * 0.3); this.suphe *= 0.3; this.dagYaw = Math.atan2(p.x - this.x, p.z - this.z); }
  menzil() { const o = Oyun.o; return AYAR.gorusMesafe * this.menzilK * (Oyun.gizliMi() ? 0.2 : (1 - o.egil * 0.25) * (Oyun.aydinlikMi() ? 1.25 : 1) * (1 + Malzeme.U.sut.value * 0.25)); }
  guncelle(dt, canli) {
    this.t += dt; let hedefV = 0; const o = Oyun.o; this.sendele = Math.max(0, (this.sendele || 0) - dt * 1.1); if (this.dusenMizrak && this.dusenMizrak.g.position.y > this.y0 + 0.1) { const m = this.dusenMizrak; m.v -= 12 * dt; m.g.position.y = Math.max(this.y0 + 0.1, m.g.position.y + m.v * dt); m.g.rotation.y += m.don * dt; }
    if (this.fz) { this.savurGuncelle(dt); if (this.dag > 0) this.dag -= dt; } else if (this.ozel) this.ozel(dt); else if (this.poz === 'yakala') { this.yaw += aciFark(this.yaw, this.yawHedef) * Math.min(1, dt * 8); const d = Math.hypot(o.p.x - this.x, o.p.z - this.z); if (d > 1.5) { this.x += Math.sin(this.yaw) * dt * 5; this.z += Math.cos(this.yaw) * dt * 5; hedefV = 5; } }
    else if (this.dag > 0) { this.dag -= dt; this.yaw += aciFark(this.yaw, this.dagYaw + Math.sin(this.t * 3) * 0.3) * Math.min(1, dt * 6); }
    else if (this.suphe > 0.3 && canli) { this.yaw += aciFark(this.yaw, Math.atan2(o.p.x - this.x, o.p.z - this.z)) * Math.min(1, dt * 3.5); }
    else {
      const h = this.rota[this.i]; if (this.bekle > 0) { this.bekle -= dt; const e = this.rota[(this.i + this.rota.length - 1) % this.rota.length]; if (e[3] !== undefined) this.yaw += aciFark(this.yaw, e[3] + Math.sin(this.t * 0.9) * this.tara) * Math.min(1, dt * 2.6); }
      else if (this.rota.length > 1) { const dx = h[0] - this.x, dz = h[1] - this.z, d = Math.hypot(dx, dz), y = Math.atan2(dx, dz), f = aciFark(this.yaw, y); this.yaw += f * Math.min(1, dt * 4.5); if (Math.abs(f) < 0.7) { const a = Math.min(d, this.hiz * dt); if (d > 0.001) { this.x += dx / d * a; this.z += dz / d * a; } hedefV = this.hiz; } if (d < 0.08) { this.bekle = h[2] || 0; this.i = (this.i + 1) % this.rota.length; } } else this.bekle = 1;
    }
    this.v = yum(this.v, hedefV, Math.min(1, dt * 8)); if (this.y < this.y0) this.y = this.y0; this.kar.kok.position.set(this.x, this.y, this.z); this.kar.kok.rotation.y = this.yaw; { const c = Oyun.kam.position, u = (c.x - this.x) ** 2 + (c.z - this.z) ** 2 > 90; this.kar.uzak.visible = u; this.kar.ag.visible = !u; }
    if (Karakter.oynat(this.kar, { hiz: this.v, poz: this.poz, egil: this.egil || 0, hava: this.hava, dus: this.fz ? ease(this.fz.dus) : 0, ucuyor: this.fz && this.y > this.y0 + 0.02, sendele: this.sendele }, dt)) { const d = Math.hypot(o.p.x - this.x, o.p.z - this.z); if (d < 11) Ses.adim(0.45 * (1 - d / 11)); }
    const m = this.menzil(), A = AYAR.gorusAcisi; if (!this.kor) {
      const kor = this.dag > 0 || this.fz || this.poz === 'yakala'; this.koniMat.uniforms.a.value = yum(this.koniMat.uniforms.a.value, kor || !canli ? 0 : 1, Math.min(1, dt * 7)); this.koniMat.uniforms.s.value = this.suphe;
      if (canli) { // görüş alanını duvarlara göre çiz
        const P = this.koni.geometry.attributes.position, gy = this.y + (o.egil > 0.5 ? 0.75 : 1.35); this.gm = yum(this.gm || m, m, Math.min(1, dt * 6)); for (let i = 0; i <= this.N; i++) { const a = this.yaw - A + 2 * A * i / this.N, s = Math.sin(a), c = Math.cos(a), d = Oyun.isin(this.x, gy, this.z, s, 0, c, this.gm, 'gorus'); P.setXYZ(i * 2, this.x + s * 0.35, this.y + 0.05, this.z + c * 0.35); P.setXYZ(i * 2 + 1, this.x + s * d, this.y + 0.05, this.z + c * d); } P.needsUpdate = true;
        const dx = o.p.x - this.x, dz = o.p.z - this.z, d = Math.hypot(dx, dz), f = Math.abs(aciFark(this.yaw, Math.atan2(dx, dz))); let gor = false;
        if (!kor && !Oyun.korMod && Math.abs(o.p.y - this.y) < 2.5 && d < Math.max(m, 1.15) && (f < A || d < 1.15)) { const ey = this.y + 1.62, hy = o.p.y + (o.egil > 0.5 ? 0.78 : 1.4), L = Math.hypot(dx, hy - ey, dz); gor = Oyun.isin(this.x, ey, this.z, dx / L, (hy - ey) / L, dz / L, L, 'gorus') >= L - 0.02; }
        if (gor) { const once = this.suphe; this.suphe += dt / (0.42 + d / m * 1.05); if (once < 0.02) Ses.suphe(); } else { this.suphe = Math.max(0, this.suphe - dt * 0.42); if (!kor && !Oyun.korMod && o.hiz > 2.5 && o.egil < 0.4 && d < (o.kosuyor ? 6 : 2.7) && this.suphe < 0.45) this.suphe += dt * 1.1; }
        if (this.suphe >= 1) { this.suphe = 1; this.simge('!'); Oyun.yakalandin(this); }
      }
      this.simge(this.poz === 'yakala' || this.suphe > 0.65 ? '!' : this.suphe > 0.06 ? '?' : this.dag > 0 && canli ? '…' : '');
    }
    this.is.position.set(this.x, this.y + 2.35, this.z); this.hal.position.set(this.x, this.y + 0.95, this.z); this.hal.material.opacity = Malzeme.U.sut.value * 0.8; this.hal.visible = Malzeme.U.sut.value > 0.02;
  }
}
function askerEkle(bolum, rota, o) { const a = new Asker(bolum, rota, o); bolum.askerler.push(a); return a; }
