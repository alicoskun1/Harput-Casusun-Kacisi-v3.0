/* BASLA.JS — Her şey yüklendikten sonra oyunu açar.
   Test için: index.html?sahne=avlu  (egitim, zindan, avlu, taht, avlu2, mahzen, surlar, bitis) */
(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('40px Almendra', 'Süt ğşİ'), document.fonts.load('700 20px "Alegreya Sans"', 'ğş?')]), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  await new Promise((r) => setTimeout(r, 30));
  try { await Oyun.kur(); } catch (e) { console.error(e); $('yukleniyor').textContent = 'Bu tarayıcıda 3D (WebGL) açılamadı. Chrome’un güncel sürümüyle dene.'; return; }
  const s = sorgu.get('sahne');
  if (s && Sahneler[s]) { Oyun.sure = AYAR.sure * 0.6; Oyun.ist = { yakalanma: 0, sut: 0 }; Oyun.sut.acik = s !== 'egitim'; const sira = ['egitim', 'zindan', 'avlu', 'taht', 'avlu2', 'mahzen', 'surlar', 'bitis'].indexOf(s); if (sira > 1) Oyun.envanter.anahtar1 = 1; if (sira > 3) Oyun.envanter.kripteks = 1; if (sira > 5) Oyun.envanter.anahtar2 = Oyun.envanter.belge = 1; Arayuz.envanter(); Oyun.sahneKur(s); if (Oyun.durum === 'yukleniyor') Oyun.durum = 'oyun'; Arayuz.karart(0, 0.5); }
  else { Oyun.sureDurdu = true; Oyun.sahneKur('menu'); Oyun.durum = 'menu'; Arayuz.panel('menu'); Arayuz.karart(0, 1.2); }
  Oyun.dongu();
})();
