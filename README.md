# Harput: Casusun Kaçışı

Site : https://sagsoldirsek.vercel.app/

Emeği Geçenler : Burak Azık ,Yusuf Burak Meydan ,Ali Coşkun

Tarayıcıda oynanan 3D kaçış oyunu. Kurulum ve üyelik gerekmez: `index.html` dosyasını Chrome'da aç.

## Yayınlama
**GitHub Pages:** Yeni bir depo aç, bu klasörün *içindekileri* yükle (index.html en üstte kalsın). Settings > Pages > Branch: main > Save. Bağlantı bir iki dakikada açılır.

**itch.io:** Create new project > Kind of project: HTML > ZIP'i yükle > "This file will be played in the browser" kutusunu işaretle. Boyut 1280x720, "Fullscreen button" açık olsun.

## Dosyalar
| Dosya | Görevi |
|---|---|
| `js/core.js` | Oyun döngüsü, oyuncu, nöbetçi, kamera, kuşatma. En üstteki `AYAR` ile süre, zorluk, koşma, nefes ve tuşlar değişir |
| `js/insa.js` | Duvar, kemer, fıçı, kapı, meşale kuran araçlar; tablo çizimleri |
| `js/karakter.js` | Marcus, askerler, hayalet, at ve hareketleri |
| `js/modeller.js` | Marcus, asker ve Hayalet ağları (Harput-Egitim-v4 modelinden, kemikli) |
| `js/dokular.js` | Taş, zemin, toprak, kaya, ahşap dokuları (gömülü) |
| `js/malzeme.js` | Malzemeler, gökyüzü ve süt ışığı görüntüsü |
| `js/ses.js` | Ses ve müzik (dosya yok, anında üretilir) |
| `js/arayuz.js` | Menüler, diyalog, zincir göstergesi, kripteks, Harput Defteri yazıları |
| `js/ayarlar.js` | Ayarlar penceresi: ses, fare, kalite, parlaklık, sarsıntı (tarayıcıda saklanır) |
| `js/menu-ates.js` | Ana ekrandaki hareketli ateş, duman ve korlar |
| `js/sahneler/` | Açılış, hücre, zindan, avlu, taht odası, mahzen, surlar, bitiş |
| `js/sahneler/koy.js` | Bitişteki yol: ağaçlar, eski evler, han, çeşme |

## Tuşlar
W A S D yürü, fare bak, Shift koş, C eğil, Boşluk atla, E etkileşim, Q süt ışığı, Esc veya P duraklat.

## Bir bölümü doğrudan açma (test için)
`index.html?sahne=avlu` (egitim, zindan, avlu, taht, avlu2, mahzen, surlar, bitis)

## Kullanılanlar
Three.js 0.160 (MIT), Almendra ve Alegreya Sans yazı tipleri (SIL OFL). İnsan gövdesi MakeHuman temel modelinden (CC0) türetildi; kıyafet, zırh ve Hayalet takımın v4 modelinden geliştirildi. Dokular, sesler ve müzik kodla üretildi. Oyun çalışırken yapay zekâya ya da internete bağlanmaz.

## Geliştirici Ekip
- **Ali Coşkun** — [@alicoskun1](https://github.com/alicoskun1)
- **Burak Azık** — [@burakazik](https://github.com/burakazik)
- **Yusuf Burak Meydan** — [@YBM-0](https://github.com/YBM-0)

## Lisans
Bu proje **Tüm Hakları Saklıdır (All Rights Reserved)** lisansı altındadır. Detaylar için [LICENSE](./LICENSE.md) dosyasına bakabilirsiniz.
