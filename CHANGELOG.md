# Değişiklik Notları (Changelog)

BozkırEdu projesindeki tüm önemli güncellemeler ve sürüm notları burada listelenir.

## [1.1.0.7] - 2026-12-06

### Teknik SEO, Yapısal Veri ve Sosyal Paylaşım Kartları
- `public/robots.txt` ve `public/sitemap.xml` eklendi (`https://bozkiredu-mtal.vercel.app/` kanonik dizin haritası).
- `index.html` meta etiketleri yenilendi: `rel="canonical"`, `robots` yönergeleri, arama niyetine uygun `<title>` ve `<meta name="description">`, Open Graph (`og:*`) ve Twitter Card (`twitter:*`) etiketleri ile `public/brand/og-cover.png` sosyal önizleme görseli eklendi.
- Google Zengin Sonuçlar için `WebApplication` ve `FAQPage` JSON-LD yapısal veri şemaları ile JS çalıştırmayan tarayıcılar/botlar için semantik `<noscript>` 9–12. sınıf MTAL müfredat özeti eklendi.

## [1.1.0.6] - 2026-12-06

### Tam Çevrimdışı Self-Hosted Fontlar
- `index.html` içindeki harici Google Fonts CDN bağlantıları (`fonts.googleapis.com`, `fonts.gstatic.com`) tamamen kaldırıldı.
- **Plus Jakarta Sans** (`@fontsource-variable/plus-jakarta-sans`, normal + italic) ve **JetBrains Mono** (`@fontsource-variable/jetbrains-mono`, normal + italic) değişken fontları proje paketine gömülerek (`dist/assets/*.woff2`) tamamen internetsiz ortamlarda ve MEB filtreli okul ağlarında harici istek atmadan çalışması sağlandı.
- Service Worker önbellek sürümü (`bozkiredu-offline-v2`) güncellendi; yerel font dosyaları aynı kökenden (`self.location.origin`) sunulduğu için PWA çevrimdışı önbelleğine de otomatik dahil olur.

## [1.1.0.5] - 2026-12-03

### Yüksek Grafik Modu, Kod & Cihaz Laboratuvarı ve Yan Bar Animasyonları
- **Yüksek Grafik Modu (`Siyah / Beyaz` & `Beyaz / Siyah`):** Ayarlar ekranına ana sade arayüzden tamamen izole, varsayılan olarak kapalı gelen 2 yeni monokrom Yüksek Grafik teması eklendi (`src/high-graphics/`). Kapalıyken hiçbir WebGL/Three.js veya stil paketi yüklenmez; açıldığında Three.js WebGL2 3D mimari sahne, GSAP ScrollTrigger üst okuma ilerleme çubuğu ve optik cam/derinlik katmanı devreye girer (`prefers-reduced-motion`, `visibilitychange` ve `webglcontextlost` uyumlu).
- **Kod & Cihaz Laboratuvarı (`#/kod-lab`):** Yüksek Grafik modu açıkken erişilebilen 3 sekmeli etkileşimli eğitim stüdyosu eklendi:
  - *Cihaz & Sistem Akışı:* CPU komut döngüsü (Fetch–Decode–Execute), SQL sorgu motoru ve HTTP/TCP ağ paketi akışının adım adım görsel anlatımı.
  - *Kod Nasıl Çalışır?:* Python, JavaScript ve SQL kodlarının satır satır yürütme ve RAM/değişken durumu takibi.
  - *Kod Yaz & Hata Bul:* `eval`/`new Function` kullanmayan güvenli statik analiz motoruyla 6 hazır MTAL Bilişim hata ayıklama görevi ve serbest kod denetleme alanı.
- **Yan Bar Animasyonları:** Masaüstü yan menüsü daraltma/genişletme geçişi (`76px ↔ 240px`) ve mobil çekmece menüsünün açılış/kapanışı (`AnimatePresence` + `motion.aside`) akıcı spring animasyonlarına kavuşturuldu.

## [1.1.0.2] - 2026-12-03

### Dokümantasyon, Güvenlik ve CI
- GitHub Actions sürekli entegrasyon iş akışı (`.github/workflows/ci.yml`) eklendi (`npm ci`, `npm run validate`, `npm run build`).
- Katkı rehberi ([CONTRIBUTING.md](./CONTRIBUTING.md)) ve güvenlik politikası ([SECURITY.md](./SECURITY.md)) dosyaları oluşturuldu.
- Demo GIF'i `.github/assets/demo.gif` altına taşınarak üretim paketinin (`dist/`) gereksiz büyümesi önlendi; 4 temayı yan yana gösteren ekran görüntüleri (`Beyaz / Siyah`, `Bilişim Atölyesi`, `Kuzey Mavisi`, `Gece Kehribarı`) `.github/assets/` içine eklendi.
- `README.md` güncellendi: canlı CI rozeti, tema vitrini tablosu, açılır (`<details>`) 9–12. sınıf müfredat tablosu, `baslat.bat` kullanım notu ve proje dokümantasyon bağlantıları eklendi.

## [1.1.0.1] - 2026-12-03

### Arayüz ve Görsel Derinlik
- Mimari köşe yarıçapı (`16px` ana çerçeve, `12px` kart, `8px` buton/girdi) ve tema uyumlu katman gölgeleri (`src/index.css`) eklendi; koyu temalarda yüzey basamakları ve üst kenar specular çizgisi ile derinlik ayrımı güçlendirildi.
- `LandingPage` üzerindeki canlı önizleme penceresi uygulama çerçevesi görünümüne taşındı, `border-beam` ile ince kenar ışık vurgusu eklendi ve sabit istatistikler güncel müfredat sayılarıyla (`32` ders, `187` ünite, `935` soru) eşitlendi.
- `CampusHome` üst bölümü 7+5 kolonlu asimetrik bento düzenine geçirildi; gerçek `dailyActivity` verisinden beslenen 28 günlük çalışma ritmi ısı haritası, günlük seri sayacı ve "Kaldığın yerden devam et" kartı eklendi.
- Ders kartlarına monospace ders kodları (`09·BTT`, `10·NTP` vb.), sağ üst SVG dairesel ilerleme halkası ve alt ünite segment çubuğu eklendi.
- `Ctrl+K` hızlı arama penceresine yazarken aktifleşen `BorderBeam` alt çizgisi ve tuş kapağı (`kbd`) ipuçları eklendi.
- `MockExamView` (Yazılı Provası) ve `SprintView` (60 sn Sprint) sonuç ekranlarına `distortion-waves` geçiş efekti entegre edildi; Düşük RAM modu ve `prefers-reduced-motion` ayarlarına tam uyumlu fallback sağlandı.
- `README.md` içine canlı uygulama demosunu gösteren GIF (`public/brand/bozkiredu-demo.gif`) eklendi.

## [1.1.0] - 2026-12-03

### Müfredat, Temalar ve Rehberler
- Güncel MEB ders kitapları ve 2026 Maarif Modeli çerçeve müfredatı taranarak 10. sınıf **Açık Kaynak Ağ Uygulamaları** dersi (3 ünite) eklendi; 9. sınıf BTT, 9. sınıf Programlama Temelleri, 10. sınıf NTP ve 11. sınıf Mobil Uygulamalar kapsamındaki 16 ünite yenilendi. Toplam içerik **32 ders, 187 ünite, 935 soru ve 1.388 sözlük terimine** ulaştı.
- Ayarlar ekranına WCAG 2.1 AA kontrastına uygun 5 yeni okuma teması eklendi: **Kuzey Mavisi**, **Çam Atölyesi**, **Sütlü Kahve**, **Grafit Stüdyo** ve **Gece Kehribarı** (toplam 10 tema).
- **Programlar ve Resmi İndirme Kılavuzu** (`#/programlar`) sayfası eklendi: 5 kategoride 21 MTAL Bilişim aracı, resmi geliştirici indirme bağlantıları ve kurulum adımları.
- Karşılama ekranına kalıcı **Konuk Olarak Devam Et** (`bozkiredu-guest-mode`) akışı eklendi.
- Proje lisansı **Apache License, Version 2.0** olarak güncellendi ve `README.md` yenilendi.

## [1.0.2.6.1] - 2026-12-02

- `README.md`, `index.html`, `package.json` ve A4 çıktı altbilgilerine geliştirici (`Deniz Çınar Güven`) ve canlı demo (`bozkiredu-mtal.vercel.app`) bilgileri eklendi.

## [1.0.2.5] - [1.0.2.6] - 2026-12-02

- `README.md` rozet biçimlendirmesi ve görsel düzenlemeler yapıldı.
- Güvenlik başlıkları, CSP / input sanitizasyonu ve hukuki bilgilendirme metinleri güçlendirildi.
