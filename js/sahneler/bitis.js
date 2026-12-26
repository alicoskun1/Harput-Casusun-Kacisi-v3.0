/* =====================================================================
   BITIS.JS — Şafak: atlı silüet Konstantinopolis'e doğru uzaklaşır. SON.
   ===================================================================== */
Sahneler.bitis = () => {
  const b = disKale({ bos: true, ortam: { sisY: 0.0030, yari: 1.1 } }); const yolZ = (x) => 58 + Math.sin(x * 0.045) * 5; b.koyKur(yolZ);
  b.basla = () => {
    Oyun.safakEl = 1; Oyun.sureDurdu = true; Oyun.golgeBoyu(60); Oyun.kam.fov = Oyun.fovHedef = 45; Oyun.kam.updateProjectionMatrix(); Ses.muzik('zafer'); const o = Oyun.o; o.kar.kok.visible = false; const at = Karakter.at(), bi = Karakter.marcus(); b.grup.add(at.kok); at.sirt.add(bi.kok); bi.kok.position.set(0, -0.60, 0); let x = 26, nal = 0; let gorunen = V(26, 0, 58);
    const ates = [[-20, 24, 6], [6, 30, 0], [24, 27, 8], [-4, 22, 14]]; let s = 0;
    b.guncelle.push((dt) => {
      x -= dt * (x < -18 ? 5.2 : 8.2); const z = yolZ(x), z2 = yolZ(x - 1), y = b.yuk(x, z); at.kok.position.set(x, yum(at.kok.position.y || y, y, Math.min(1, dt * 8)) - 0.02, z); at.kok.rotation.y = Math.atan2(-1, z2 - z); at.oynat(dt, 11.5); Karakter.oynat(bi, { hiz: 0, poz: 'otur' }, dt); nal -= dt; if (nal < 0 && Oyun.durum === 'sinema' && x > -95) { nal = 0.19 + (Math.random() < 0.3 ? 0.12 : 0); Ses.nal(); } Oyun.parcacik(x + 1, y + 0.1, z, 1.5, 0.7, 0, 0.8, 0xa08870, 0.22, 1.3, 1.6); b.isikMerkez = V(x - 6, 12, 35); gorunen.set(x, y, z);
      s -= dt; if (s < 0) { s = 0.13; const a = ates[Math.floor(Math.random() * 4)]; Oyun.parcacik(a[0], a[1], a[2], 1.6, 3.2, 0.5, 6, 0x3a3436, 0.4, 7, 2.2); }
    }); const V0 = gorunen;
    Oyun.sinema([
      { sure: 6, basla: () => Arayuz.altyazi('', 'Şafak söktü. Arkada dumanlar içinde Harput.', 4.5), kare: (k) => { const e = ease(k); Oyun.bak(V0.x - 6 - e * 1, V0.y + 2.1 + e * 0.6, V0.z + 9.5, V0.x + 1 - e * 3, V0.y + 2.4 + e * 1.5, V0.z - 4); } },
      { sure: 9.5, basla: () => { Oyun.fovHedef = 52; Oyun.zamanla(() => Arayuz.altyazi('', 'Belge, batıya, Konstantinopolis’e doğru yola çıktı.', 4.5), 1.5); }, kare: (k) => { const e = ease(k); Oyun.bak(yum(2, 20, e), yum(6, 24, e), yum(80, 101, e), yum(-26, -34, e), yum(8, 9, e), yum(30, 27, e)); } },
    ], () => jenerik());
    // Jenerik: 3D sahnenin önünde aşağıdan yukarı akar. Esc geçer; bitince sonuç ekranı ve Tekrar Oyna düğmesi gelir.
    b.kamera = () => { Oyun.o.kar.kok.visible = false; Oyun.bak(24, 27, 105, -34, 9, 27); }; // jenerikten sonra da manzarada kal
    const jenerik = () => {
      const kap = $('jenerik'), akis = kap.querySelector('.akis'), sure = sik((innerHeight + akis.offsetHeight) / 58, 26, 44); Oyun.kilitAc(); Oyun.fovHedef = 52; akis.style.transform = `translateY(${innerHeight}px)`; kap.classList.add('acik');
      Oyun.sinema([{ sure, kare: (k, t) => {
        const e = ease(sik(t / 14, 0, 1)); Oyun.bak(20 + e * 4 + Math.sin(t * 0.07) * 3, 24 + e * 3, 101 + e * 4, -34 + Math.sin(t * 0.05) * 4, 9, 27);
        akis.style.transform = `translateY(${innerHeight - (innerHeight + akis.offsetHeight) * k}px)`;
      } }], () => { kap.classList.remove('acik'); bitir(); }, { atla: false });
    };
    const bitir = () => {
      Arayuz.karart(1, 1.6); Oyun.durum = 'panel'; const i = Oyun.ist || {}, kal = i.kalan !== undefined ? i.kalan : Oyun.sure, gec = AYAR.sure - kal, d = Object.keys(Oyun.defterler).length; const un = i.yakalanma === 0 ? 'Gölge' : i.yakalanma < 3 ? 'Usta casus' : 'Firari';
      $('sonMetin').textContent = `Üç anahtar, bir belge ve kimsenin görmediği bir gölge. Unvanın: ${un}.`; $('sonuc').innerHTML = [['Kaçış süresi', Arayuz.sureYaz(Math.max(0, gec))], ['Kalan süre', Arayuz.sureYaz(kal)], ['Yakalanma', i.yakalanma || 0], ['Harput Defteri', d + '/5']].map(([a, c]) => `<dd>${c}</dd><dt>${a}</dt>`).join(''); Oyun.zamanla(() => { Arayuz.panel('son'); Arayuz.karart(0, 1.2); }, 1.9);
    };
  };
  return b;
};
