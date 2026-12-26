/* =====================================================================
   AYARLAR.JS — Ayarlar penceresi. Her değişiklik o anda oyuna uygulanır
   ve tarayıcıda saklanır (localStorage kapalıysa yalnız bu oturumda kalır).
   ===================================================================== */
const Ayarlar = (() => {
  const ANAHTAR = 'harput-ayarlar', VARSAYILAN = { ana: 80, muzik: 70, efekt: 80, fare: 100, tersY: false, kalite: 'oto', parlaklik: 100, sarsinti: 100 };
  const SINIR = { ana: [0, 100], muzik: [0, 100], efekt: [0, 100], fare: [20, 300], parlaklik: [60, 150], sarsinti: [0, 100] }, KALITE = ['oto', 'dusuk', 'orta', 'yuksek'];
  const d = Object.assign({}, VARSAYILAN); let denemeT = 0;
  const gecerli = (k, v) => (k === 'kalite' ? KALITE.includes(v) : k === 'tersY' ? typeof v === 'boolean' : typeof v === 'number' && isFinite(v) && v >= SINIR[k][0] && v <= SINIR[k][1]);
  try { const s = JSON.parse(localStorage.getItem(ANAHTAR) || '{}'); for (const k in VARSAYILAN) if (gecerli(k, s[k])) d[k] = s[k]; } catch (e) {}
  { const q = new URLSearchParams(location.search).get('kalite'); if (KALITE.includes(q)) d.kalite = q; } // test için adresten kalite
  const sakla = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(d)); } catch (e) {} };
  function uygula(k) { // k: değişen ayar; boşsa hepsi
    if (!k || ['ana', 'muzik', 'efekt'].includes(k)) Ses.duzey(d.ana / 100, d.muzik / 100, d.efekt / 100);
    if (Oyun.cizer) { if (!k || k === 'kalite') Oyun.kaliteAyarla(d.kalite); if (!k || k === 'parlaklik') Oyun.son.uniforms.parlak.value = d.parlaklik / 100; }
  }
  function goster() {
    document.querySelectorAll('#p_ayar [data-ay]').forEach((e) => { const k = e.dataset.ay; if (e.type === 'checkbox') { e.checked = d[k]; e.nextElementSibling.textContent = d[k] ? 'Açık' : 'Kapalı'; } else { const [a, b] = SINIR[k]; e.value = d[k]; e.style.setProperty('--dolu', (d[k] - a) / (b - a) * 100 + '%'); e.nextElementSibling.textContent = d[k] === 0 ? 'Kapalı' : '%' + d[k]; } });
    document.querySelectorAll('#p_ayar [data-kalite]').forEach((e) => e.setAttribute('aria-pressed', e.dataset.kalite === d.kalite));
  }
  function degis(k, v) { if (!gecerli(k, v)) return; d[k] = v; uygula(k); goster(); sakla(); }
  function kur() {
    document.querySelectorAll('#p_ayar [data-ay]').forEach((e) => {
      const k = e.dataset.ay; e.oninput = () => { degis(k, e.type === 'checkbox' ? e.checked : +e.value); const t = performance.now(); if (t - denemeT > 260 && ['ana', 'muzik', 'efekt'].includes(k)) { denemeT = t; Ses.baslat(); Ses.dene(k === 'muzik' ? 'muzik' : 'efekt'); } };
      if (k === 'sarsinti') e.onchange = () => { if (Oyun.durum === 'menu') Oyun.sarsinti = 0.7; }; // menüde örnek sarsıntı
    });
    document.querySelectorAll('#p_ayar [data-kalite]').forEach((e) => (e.onclick = () => degis('kalite', e.dataset.kalite)));
    document.getElementById('aSifirla').onclick = () => { Object.assign(d, VARSAYILAN); uygula(); goster(); sakla(); };
    goster(); uygula();
  }
  return { d, kur, degis, VARSAYILAN };
})();
