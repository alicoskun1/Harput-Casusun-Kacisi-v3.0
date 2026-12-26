/* =====================================================================
   ARAYUZ.JS — Ekrandaki yazılar, menüler, diyalog, kripteks penceresi
   ===================================================================== */
const DEFTER = {
  sut: ['Süt Kalesi', 'Harput Kalesi’nin öbür adı. Efsaneye göre yapım sırasında su kıtlaşmış, sürülerin sütü bolmuş; ustalar harcı sütle karmış.'],
  kont: ['Urfa kontu', 'Bu hikâyeden yüz on iki yıl önce, 1122’de, Belek Gazi Urfa kontunu esir alıp bu kaleye hapsetti. Yan hücredeki eski çentikler ondan kalmış olabilir mi?'],
  cira: ['Çayda Çıra', 'Harput’un en bilinen halk oyunu; ellerde mum dikili tabaklarla oynanır. Kaledeki çıra tabakları ondan esinlendi.'],
  minare: ['Eğri Minare', 'Harput Ulu Camii’nin yana yatan minaresi. Artuklular camiyi 1156-1157’de yaptırdı; bu hikâyenin geçtiği 1234’te minare çoktan ayaktaydı.'],
  burc: ['Belek Burcu ve Aslanlı Burç', 'Harput Kalesi’nin iki burcu. Oyunda üçüncü anahtar bunlardan birinde saklı.'],
};
const Arayuz = {
  kur() {
    const S1 = 'M22 12a7 7 0 1 0-6 10l2 2 0 12 6 0 0-4-3 0 0-3 3 0 0-4-2-3a7 7 0 0 0 0-10ZM15 13v.1', ik = { anahtar: S1, kilic: 'M30 6L15 23M30 6l-3 8L18 25M11 20l9 9M15 25l-7 7', kripteks: 'M6 13h26v12H6ZM12 13v12M19 13v12M26 13v12M3 16v6M35 16v6', belge: 'M11 6h16v24a3 3 0 0 1-3 3H11a3 3 0 0 0 3-3V9M15 13h8M15 18h8M15 23h6' };
    $('envanter').innerHTML = [['kilic', 'kilic'], ['kripteks', 'kripteks'], ['belge', 'belge'], ['anahtar', 'anahtar1'], ['anahtar', 'anahtar2'], ['anahtar', 'anahtar3']].map(([i, a]) => `<svg viewBox="0 0 38 38" data-a="${a}"><path d="${ik[i]}"/></svg>`).join('');
    const y = $('yay'); this.yayUz = y.getTotalLength(); this.kuyruk = [];
    document.querySelectorAll('[data-ac]').forEach((b) => (b.onclick = () => { if (b.dataset.ac === 'defter') this.defterCiz(); this.altAc(b.dataset.ac); }));
    document.querySelectorAll('[data-kapat]').forEach((b) => (b.onclick = () => this.altKapat()));
    document.querySelectorAll('[data-mkapat]').forEach((b) => (b.onclick = () => this.modalKapat()));
    document.querySelectorAll('.cik').forEach((b) => (b.onclick = () => this.menu())); $('bCik').onclick = () => this.menu();
    $('bBasla').onclick = $('bTekrar').onclick = () => { Ses.baslat(); Oyun.yeniOyun(); }; $('bDevam').onclick = () => Oyun.devam(); $('bKontrol').onclick = () => Oyun.kontroldenDevam(); $('bBolum').onclick = () => Oyun.bolumBasindan(); $('bCevir').onclick = () => this.kripDene();
    Ayarlar.kur(); addEventListener('pointerdown', () => Ses.baslat()); // tarayıcı, sese ancak ilk tıklamadan sonra izin verir
    document.addEventListener('click', (e) => { if (e.target.tagName === 'BUTTON') Ses.tik(); });
  },
  // Alt pencere (ayarlar, nasıl oynanır, defter): menünün ya da duraklatma ekranının üstünde açılır, kapanınca ona döner
  altAc(ad) { this.altKapat(true); this.alt = ad; this.altOdak = document.activeElement; $('p_' + ad).classList.add('acik'); document.body.classList.add('altacik'); const b = $('p_' + ad).querySelector('input,.ana'); if (b) b.focus({ preventScroll: true }); },
  altKapat(sessiz) { if (!this.alt) return false; $('p_' + this.alt).classList.remove('acik'); document.body.classList.remove('altacik'); this.alt = null; if (sessiz !== true && this.altOdak && this.altOdak.focus) this.altOdak.focus({ preventScroll: true }); return true; },
  menu() { $('jenerik').classList.remove('acik'); Ses.duraklat(false); this.panel(null); this.modalKapat(true); Oyun.geciyor = false; Oyun.isler = []; Oyun.sin = null; this.sinema(false); this.altyaziSil(); $('hud').classList.remove('acik'); this.karart(1, 0.3); Oyun.durum = 'menu'; setTimeout(() => { Oyun.sureDurdu = true; Oyun.sahneKur('menu'); Oyun.durum = 'menu'; Ses.muzik('menu'); this.panel('menu'); this.karart(0, 1); }, 350); },
  panel(ad) { this.altKapat(true); document.querySelectorAll('.panel.acik').forEach((p) => p.classList.remove('acik')); if (ad) { $('p_' + ad).classList.add('acik'); const b = $('p_' + ad).querySelector('.ana'); if (b) b.focus({ preventScroll: true }); } else if (document.activeElement) document.activeElement.blur(); },
  karart(k, s) { const e = $('kararti'); e.style.transitionDuration = s + 's'; e.classList.toggle('koyu', !!k); if (!k) $('yukleniyor').textContent = ''; },
  sinema(a, atla) { document.body.classList.toggle('sinema', a); document.body.classList.toggle('atlanir', !!(a && atla)); },
  sureYaz(s) { s = Math.ceil(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
  gorev(m, bolum, hedef) { Oyun.hedef = hedef || null; if (bolum) $('gorevBolum').textContent = bolum; const e = $('gorev'); $('gorevMetin').textContent = m; e.classList.remove('yeni'); void e.offsetWidth; e.classList.add('yeni'); },
  ipucu(m) { if (m === this.ip0) return; this.ip0 = m; const e = $('ipucu'); if (m) e.lastElementChild.textContent = m; e.classList.toggle('acik', !!m); },
  bildir(m, s = 2.2) { const e = $('bildirim'); e.textContent = m; e.classList.add('acik'); clearTimeout(this.bT); this.bT = setTimeout(() => e.classList.remove('acik'), s * 1000); },
  kart(no, ad) { const e = $('kart'); e.children[0].textContent = no; e.children[1].textContent = ad; setTimeout(() => e.classList.add('acik'), 500); setTimeout(() => e.classList.remove('acik'), 3200); },
  envanter(yeni) { document.querySelectorAll('#envanter svg').forEach((s) => { s.classList.toggle('var', !!Oyun.envanter[s.dataset.a]); s.classList.remove('yeni'); if (s.dataset.a === yeni) { void s.getBoundingClientRect(); s.classList.add('yeni'); } }); },
  // ---- Zincir göstergesi (dairesel): k = doluluk 0..1, vur = son basışın tazeliği 0..1 ----
  halkaAc() {
    const h = $('zincirHalka'), g = h.querySelector('.zincirler'), N = 22; this.hz = { h, b: [], dolum: h.querySelector('.dolum'), uc: h.querySelector('.uc'), tus: h.querySelector('.tusE'), t: 0 }; let s = '';
    for (let i = 0; i < N; i++) { const a = i / N * 360, r = 40 + (i * 37 % 50), y = (a - 90) * Math.PI / 180; s += `<g class="halkaB" style="--ux:${Math.cos(y) * r}px;--uy:${Math.sin(y) * r + 26}px;--ud:${(i * 71 % 260) - 130}deg"><g transform="rotate(${a}) translate(0 -91)">${i % 2 ? '<path class="bakla dik" d="M-10 0H10"/>' : '<rect class="bakla" x="-13" y="-7" width="26" height="14" rx="7"/>'}</g></g>`; }
    g.innerHTML = s; this.hz.b = [...g.querySelectorAll('.bakla')]; h.classList.remove('koptu'); h.classList.add('acik'); this.halkaCiz(0, 0, 0);
  },
  halkaCiz(k, vur, dt) {
    const z = this.hz; if (!z) return; z.t += dt; const n = Math.sin(z.t * (5 + k * 9)), tit = k * k * 2.6; k = sik(k, 0, 1);
    z.dolum.style.strokeDasharray = `${k * 100} 200`; z.uc.style.transform = `rotate(${k * 360}deg)`; z.uc.style.opacity = k > 0.015 ? 1 : 0; z.tus.style.transform = `scale(${1 + n * 0.035 * (1 - vur) - vur * 0.13})`;
    z.h.firstElementChild.style.transform = `translate(${Math.sin(z.t * 71) * tit}px,${Math.sin(z.t * 83 + 1) * tit}px) scale(${1 + vur * 0.045})`; z.dolum.style.strokeWidth = 11 + vur * 5; z.b.forEach((e, i) => e.classList.toggle('kor', i / z.b.length < k));
  },
  halkaKop() { const h = $('zincirHalka'); h.classList.remove('acik'); h.classList.add('koptu'); },
  defter(id) { if (Oyun.defterler[id]) return; Oyun.defterler[id] = 1; const e = $('defterKart'), d = DEFTER[id]; e.children[1].textContent = d[0]; e.children[2].textContent = d[1]; e.classList.add('acik'); clearTimeout(this.dT); this.dT = setTimeout(() => e.classList.remove('acik'), 9000); },
  defterCiz() { $('defterListe').innerHTML = Object.entries(DEFTER).map(([k, d]) => (Oyun.defterler[k] ? `<div><b>${d[0]}</b><p>${d[1]}</p></div>` : '<div class="yok"><b>Henüz bulunmadı</b><p>Kalede bir yerlerde seni bekliyor.</p></div>')).join(''); },

  // ---- Diyalog: altyazı (oyun durmaz) ve konuşma (oyun bekler) ----
  yaz(kim, m, bekler) { const e = $('konusma'); e.children[0].textContent = kim || ''; e.children[1].textContent = m; e.className = 'acik' + (kim === 'Hayalet' ? ' hayalet' : '') + (bekler ? ' bekler' : ''); },
  altyazi(kim, m, s) { this.aS = s || 1.8 + m.length * 0.055; this.yaz(kim, m, false); },
  altyaziSil() { this.aS = 0; $('konusma').className = ''; },
  konus(satirlar, bitti) { this.kuyruk = satirlar.slice(); this.kBitti = bitti; Oyun.durum = 'diyalog'; this.ipucu(null); this.konusIleri(true); },
  konusIleri(ilk) { if (!ilk && performance.now() - this.kT < 250) return; this.kT = performance.now(); const s = this.kuyruk.shift(); if (!s) { this.altyaziSil(); Oyun.durum = 'oyun'; const b = this.kBitti; this.kBitti = null; if (b) b(); return; } this.aS = 0; this.yaz(s[0], s[1], true); if (s[0] === 'Hayalet') Ses.hayalet(); },

  // ---- Pencereler ----
  modalAc(ad, tus, kapaninca) { Oyun.durum = 'modal'; Oyun.kilitAc(); this.ipucu(null); this.mAd = ad; this.mTus = tus; this.mBitti = kapaninca; $('m_' + ad).classList.add('acik'); this.mT = performance.now(); },
  modalKapat(sessiz) { if (!this.mAd) return; $('m_' + this.mAd).classList.remove('acik'); this.mAd = null; const b = this.mBitti; this.mBitti = null; if (sessiz === true) return; Oyun.durum = 'oyun'; Oyun.kilitle(); if (b) b(); },
  modalTus(k) { if (performance.now() - this.mT < 250) return; if (this.mTus && this.mTus(k)) return; if (['KeyE', 'Escape', 'Enter', 'Space'].includes(k)) this.modalKapat(); },
  tablo(ad, baslik, metin, sira) { const m = $('m_tablo'); m.querySelector('canvas').getContext('2d').drawImage(Suret.tablo(ad), 0, 0); m.querySelector('h2').textContent = baslik; m.querySelector('p').textContent = metin; $('tabloSira').textContent = sira || 'Çerçevede silik bir süt izi var. Süt ışığıyla bak [Q].'; Ses.al(); this.modalAc('tablo'); },
  not(metin, alt, bitti) { $('notMetin').textContent = metin; $('notAlt').textContent = alt || ''; Ses.al(); this.modalAc('not', null, bitti); },
  kripteks(cozuldu) {
    const H = ['TKSBMRNÇ', 'EOAIUİLÜ', 'RNDLKYSM', 'AİYEOUTÖ']; this.kr = this.kr || { yer: [0, 0, 0, 0], sec: 0 }; this.kr.H = H; this.kr.ok = cozuldu; this.kr.bitti = false; const s = $('silindir'); s.className = '';
    s.innerHTML = '<div class="uc"></div>' + H.map((h, i) => `<div class="halka" data-i="${i}"><i>${[...h].map((c, j) => `<b style="transform:rotateX(${j * -45}deg) translateZ(112px)">${c}</b>`).join('')}</i></div>`).join('') + '<div class="uc"></div>';
    s.querySelectorAll('.halka').forEach((e) => { e.onclick = (o) => { const r = e.getBoundingClientRect(); this.kr.sec = +e.dataset.i; this.kripCevir(o.clientY < r.top + r.height / 2 ? -1 : 1); }; e.onwheel = (o) => { this.kr.sec = +e.dataset.i; this.kripCevir(Math.sign(o.deltaY)); }; }); this.kripCiz();
    this.modalAc('kripteks', (k) => { const q = this.kr; if (q.bitti) return true; if (k === 'ArrowLeft' || k === 'KeyA') q.sec = (q.sec + 3) % 4; else if (k === 'ArrowRight' || k === 'KeyD') q.sec = (q.sec + 1) % 4; else if (k === 'ArrowUp' || k === 'KeyW') return this.kripCevir(-1), true; else if (k === 'ArrowDown' || k === 'KeyS') return this.kripCevir(1), true; else if (k === 'Enter' || k === 'KeyE' || k === 'Space') return this.kripDene(), true; else return false; Ses.tik(); this.kripCiz(); return true; });
  },
  kripCevir(y) { this.kr.yer[this.kr.sec] += y; Ses.tik(); this.kripCiz(); },
  kripCiz() { document.querySelectorAll('.halka').forEach((e, i) => { e.classList.toggle('secili', i === this.kr.sec); e.firstChild.style.transform = `translateZ(-112px) rotateX(${this.kr.yer[i] * 45}deg)`; }); },
  kripKelime() { return this.kr.H.map((h, i) => [...h][((this.kr.yer[i] % 8) + 8) % 8]).join(''); },
  kripDene() { const q = this.kr; if (q.bitti) return; const s = $('silindir'); if (this.kripKelime() === 'KALE') { q.bitti = true; s.classList.add('dogru'); Ses.dogru(); setTimeout(() => { this.modalKapat(); q.ok(); }, 900); } else { Ses.yanlis(); s.classList.remove('yanlis'); void s.offsetWidth; s.classList.add('yanlis'); } },

  guncelle(dt) {
    const d = Oyun.durum === 'dur' ? Oyun.durOnce : Oyun.durum, h = $('hud'); const g = ['oyun', 'diyalog', 'yakalandi'].includes(d); if (g !== this.h0) { this.h0 = g; h.classList.toggle('acik', g); } if (this.aS > 0) { this.aS -= dt; if (this.aS <= 0) $('konusma').className = ''; } if (!g) return;
    const s = this.sureYaz(Oyun.sure); if (s !== this.s0) { this.s0 = s; $('sureYazi').textContent = s; const k = sik(1 - Oyun.sure / AYAR.sure, 0, 1), p = $('yay').getPointAtLength(this.yayUz * k); $('gunes').setAttribute('transform', `translate(${p.x} ${p.y})`); $('yayDolu').style.strokeDasharray = `${k * 100} 200`; $('sure').classList.toggle('az', Oyun.sure < 60); }
    { // hedef işareti: ekran dışındaysa kenara yapışır
      const t = Oyun.hedef, w = $('hedef'); w.classList.toggle('acik', !!t && !Oyun.bolum.oyuncuGuncelle); if (t) { const c = Oyun.kam, W = innerWidth, H = innerHeight, u = _v.set(...t).applyMatrix4(c.matrixWorldInverse), arka = u.z > -0.1; let x = u.x, y = u.y; const f = 1 / Math.tan(c.fov * Math.PI / 360), k = Math.max(0.1, Math.abs(u.z)); x = x / k * f / c.aspect; y = y / k * f; if (arka) { x = Math.sign(x || 1) * 2; y = -0.2; } const sx = sik((x + 1) / 2 * W, 46, W - 46), sy = sik((1 - y) / 2 * H, 130, H - 150); w.style.transform = `translate(${sx}px,${sy}px)`; w.lastChild.textContent = Math.round(Math.hypot(t[0] - Oyun.o.p.x, t[2] - Oyun.o.p.z)) + ' m'; }
    }
    const q = Oyun.sut, e = $('sutKutu'), c = q.acik ? (q.t > 0 ? 'aktif dolu' : q.bekle > 0 ? 'bos' : 'dolu') : 'kapali'; if (c !== this.c0) { this.c0 = c; e.className = c; } e.querySelector('.dol').style.strokeDasharray = `${(q.t > 0 ? q.t / AYAR.sutSure : 1 - q.bekle / AYAR.sutBekle) * 100} 200`;
    { const o = Oyun.o, n = $('nefes'); n.querySelector('.dol').style.strokeDasharray = `${o.nefes} 200`; const c = o.tukendi ? 'bitti' : o.nefes < 35 ? 'az' : ''; if (c !== this.n0) { this.n0 = c; n.className = c; } }
    const k = Oyun.kusatma, m = $('mancinik'); m.classList.toggle('gizli', !k); if (k) { m.querySelector('.dol').style.strokeDasharray = `${sik(1 - k.t / k.tam, 0, 1) * 100} 200`; m.classList.toggle('geliyor', k.islik); }
    const v = Oyun.bolum.oyuncuGuncelle || !Oyun.bolum.askerler.length ? '' : Oyun.gizliMi() ? 'gizli2' : Oyun.aydinlikMi() ? 'aydin' : 'normal'; if (v !== this.v0) { this.v0 = v; $('goz').className = v; $('goz').style.opacity = v ? 1 : 0; $('gozYazi').textContent = { gizli2: 'Gölgedesin', aydin: 'Işıktasın', normal: 'Görünürsün' }[v] || ''; }
  },
};
// Takımın senaryo dosyasındaki isimlerle kısa yollar
const diyalogGoster = (satirlar, bittiginde) => Arayuz.konus(satirlar, bittiginde), gorevYaz = (metin, bolum, hedef) => Arayuz.gorev(metin, bolum, hedef);
