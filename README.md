<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/brand/bozkiredu-white.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/brand/bozkiredu-black.png" />
    <img alt="BozkırEdu" src="./public/brand/bozkiredu-black.png" width="320" />
  </picture>
</p>

<h3 align="center">MTAL Bilişim Teknolojileri öğrencileri için ücretsiz ve açık kaynak çalışma kampüsü</h3>

<p align="center">
  <strong>Canlı Demo:</strong> <a href="https://bozkiredu-mtal.vercel.app">https://bozkiredu-mtal.vercel.app</a> ·
  <strong>Geliştirici:</strong> Deniz Çınar Güven (BozkırAI/BozkırEdu)
</p>

<p align="center">
  <img src="https://github.com/BozkirAI/bozkiredu-mtal/actions/workflows/ci.yml/badge.svg" alt="CI Doğrulama ve Derleme" />
  <img src="https://img.shields.io/badge/S%C4%B1n%C4%B1flar-9--12.%20S%C4%B1n%C4%B1f-000000?style=flat-square" alt="9-12. Sınıf" />
  <img src="https://img.shields.io/badge/Ders-32%20Ders-000000?style=flat-square" alt="32 Ders" />
  <img src="https://img.shields.io/badge/%C3%9Cnite-187%20%C3%9Cnite-000000?style=flat-square" alt="187 Ünite" />
  <img src="https://img.shields.io/badge/Soru-935%20Soru-000000?style=flat-square" alt="935 Soru" />
  <img src="https://img.shields.io/badge/S%C3%B6zl%C3%BCk-1.388%20Terim-000000?style=flat-square" alt="1.388 Terim" />
  <img src="https://img.shields.io/badge/Lisans-Apache_2.0-000000?style=flat-square" alt="Apache 2.0 Lisansı" />
</p>

<p align="center">
  <img src="./.github/assets/demo.gif" alt="BozkırEdu canlı uygulama önizlemesi" width="840" />
</p>

> **Amaç:** Türkiye'deki Mesleki ve Teknik Anadolu Lisesi (MTAL) 9, 10, 11 ve 12. sınıf Bilişim Teknolojileri öğrencilerinin okul yazılılarına ve atölye uygulamalarına ücretsiz, reklamsız ve internetsiz hazırlanabilmesini sağlamak.

BozkırEdu, Türkiye'deki Mesleki ve Teknik Anadolu Lisesi (MTAL) 9, 10, 11 ve 12. sınıf Bilişim Teknolojileri öğrencilerinin okul yazılılarına ve atölye uygulamalarına hazırlanması için **Deniz Çınar Güven** tarafından geliştirilen açık kaynaklı bir web uygulamasıdır. 9. sınıf ortak dersi Mesleki Gelişim Atölyesi de bu kapsama dahildir.

Uygulamayı profil oluşturarak ya da karşılama ekranındaki Konuk Olarak Devam Et düğmesiyle ad soyad girmeden doğrudan kullanabilirsin. Konuk tercihin tarayıcıda (`localStorage` içindeki `bozkiredu-guest-mode` anahtarında) saklanır; sayfayı yenilediğinde karşılama ekranına dönmezsin ve istersen sonradan Ayarlar bölümünden kendi profilini ekleyebilirsin. Reklam, abonelik veya harici sunucu yoktur. İlerleme kayıtların, kişisel notların, yazılı takvimin, özel ünitelerin ve yüklediğin PDF dosyaları yalnızca kendi tarayıcında (`localStorage` ve `IndexedDB`) kalır. Başka bir bilgisayara ya da telefona geçerken tüm verilerini tek bir `.json` dosyası olarak dışa aktarıp yeni cihazına alabilirsin.

## İçinde neler var

### Ders ve sınav araçları
- 32 derse ait 187 özgün ünite özeti (9. sınıfta 4 ders ve 25 ünite, 10. sınıfta 5 ders ve 27 ünite, 11. sınıfta 7 ders ve 48 ünite, 12. sınıfta 16 ders ve 87 ünite; 10. sınıf Açık Kaynak Ağ Uygulamaları dersi ve güncel 2026 Maarif Modeli üniteleri dahil). Akış veya tek kartlık adım adım okuma modu, kod vurgusu, kişisel not alma, yer imi, `A- / A / A+` yazı boyutu ve sadece sınav ipuçlarını gösteren filtre vardır.
- Her ünitede çevrilebilir 3D bilgi kartları yer alır (`Space`, sol ve sağ ok tuşlarıyla gezilebilir).
- Sık yapılan hatalardan hazırlanan Doğru/Yanlış (Hata Avı) ve kelime bankalı ya da yazarak çözülebilen Boşluk Doldurma etkinlikleri bulunur.
- Kavram eşleştirme oyunu, her ünitede 5 hızlı kontrol sorusu (toplam 935 soru) ve ders bazlı 5 ile 15 soru arası süreli karma yazılı provası vardır.
- Cevap anahtarlı A4 çalışma kâğıdı çıktısı (`@media print`) ile test, D/Y ve Boşluk Doldurma sorularını ya da konu özetini siyah-beyaz A4 PDF olarak yazdırabilirsin.

### Atölye, programlar ve sözlük
- Programlar ve Resmi İndirme Kılavuzu (`#/programlar`), MTAL Bilişim derslerinde ve evde kullanılan 21 programı 5 kategoride (Kod ve IDE, Ağ ve Sistem, Veri Tabanı, Donanım ve IoT, Tasarım ve Oyun) toplar. Visual Studio Code, Visual Studio Community, Python, Node.js LTS, Git, Android Studio, Flutter SDK, Cisco Packet Tracer, Wireshark, VirtualBox, SQL Server Express ve SSMS, MySQL / Workbench, XAMPP, DB Browser for SQLite, Arduino IDE, Tinkercad, Unity Hub, Blender, Figma, GIMP ve Inkscape için arama, sınıf filtresi, yalnızca resmi geliştirici indirme bağlantıları, açılır kurulum ve ilk ayar adımları ile kopyalanabilir doğrulama komutları yer alır.
- Bilişim Atölyesi (`#/atolye`) altında korumalı HTML/CSS/JS canlı editörü, tarayıcı içi mini SQL sorgu deneyicisi (`SELECT`, `WHERE`, `LIKE`, `ORDER BY`, `LIMIT`, `COUNT(*)`) ve Binary/Octal/Decimal/Hex ile IPv4 Subnet (CIDR) hesaplayıcı çalışır.
- A'dan Z'ye Bilişim Kavram Sözlüğü (`#/sozluk`), 32 dersteki 1.388 teknik terimi harf, sınıf ve ders filtresiyle aramana ve doğrudan ilgili konuya atlamana imkan verir.
- Çalışma Listelerim (`#/liste`) bölümünde farklı derslerden üniteler seçip kendi çalışma listeni kurabilir, her üniteden kaç bilgi kartı, D/Y veya mini quiz sorusu çekileceğini belirleyebilirsin.
- Tam ekran olabilen Pomodoro sayacı, dış ses dosyası kullanmadan Web Audio API ile yağmur, kahverengi gürültü, beyaz gürültü ve kütüphane uğultusu üretir.
- 60 Saniye Bilişim Sprinti (`#/sprint`) süreye karşı karışık sorularla hızlı tekrar yaptırır; Yazılı Takvimi (`#/takvim`) yaklaşan sınavlar için geri sayım ve eksik ünite uyarısı gösterir.

### Kütüphane, temalar ve çevrimdışı kullanım
- PDF Kütüphanem (`#/kutuphane`) üzerinden kendi PDF ders notlarını tarayıcıdaki `IndexedDB` deposuna ekleyip uygulama içinde okuyabilir, sıfırdan kendi ünite notunu yazıp `.json` olarak arkadaşlarınla paylaşabilirsin. Üniteler ve kişisel notlar `.json` ya da `.md` (Markdown) olarak dışa aktarılabilir.
- Ayarlar ekranında (`#/ayarlar`) WCAG 2.1 AA kontrast oranlarını karşılayan 10 okuma teması bulunur: 4 aydınlık tema (Beyaz / Siyah, Sıcak Kâğıt, Sütlü Kahve, Grafit Stüdyo) ve 6 koyu tema (Siyah / Beyaz, Gece Mürekkebi, Bilişim Atölyesi, Kuzey Mavisi, Çam Atölyesi, Gece Kehribarı).
- Okul bilgisayarları için animasyonları ve cam efektlerini kapatan düşük RAM modu vardır.
- Service Worker (`public/sw.js`) ve `manifest.webmanifest` sayesinde uygulama ana ekrana eklenip internetsiz kullanılabilir.

<details>
<summary>9–12. Sınıf ders, ünite ve soru dağılımını görüntüle (32 ders · 187 ünite · 935 soru)</summary>

| Sınıf | Ders Sayısı | Ünite Sayısı | Yazılı Sorusu | Öne Çıkan Dersler |
| :--- | :---: | :---: | :---: | :--- |
| **9. Sınıf** | 4 | 25 | 125 | Bilişim Teknolojilerinin Temelleri, Programlama Temelleri (Python), Bilgisayarlı Tasarım, Mesleki Gelişim Atölyesi |
| **10. Sınıf** | 5 | 27 | 135 | Nesne Tabanlı Programlama (C#), Web Tabanlı Uygulama Geliştirme, Ağ Sistemleri, Robotik, Açık Kaynak Ağ Uygulamaları |
| **11. Sınıf** | 7 | 48 | 240 | Veri Tabanı, Mobil Uygulamalar, Grafik ve Canlandırma, Yapay Zekâ ve Makine Öğrenmesi, Siber Güvenlik |
| **12. Sınıf** | 16 | 87 | 435 | Web Programcılığı, Yazılım Projesi, Oyun Programlama, Mikrodenetleyici, Bulut Bilişim ve Sosyal Medya |
| **Toplam** | **32** | **187** | **935** | — |

</details>

### Tema vitrini

| Beyaz / Siyah | Bilişim Atölyesi | Kuzey Mavisi | Gece Kehribarı |
| :---: | :---: | :---: | :---: |
| ![Beyaz / Siyah](./.github/assets/theme-bw-light.png) | ![Bilişim Atölyesi](./.github/assets/theme-terminal.png) | ![Kuzey Mavisi](./.github/assets/theme-nordic.png) | ![Gece Kehribarı](./.github/assets/theme-amber.png) |

## Kullanılan teknolojiler

React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Motion (`motion/react`), dinamik yüklenen GSAP (`ScrollTrigger`), Lucide ikonları ve tarayıcının yerleşik Web Audio, IndexedDB, localStorage ve Service Worker API'leri.

## Kurulum

Windows üzerinde çalışıyorsan depo kökündeki [baslat.bat](./baslat.bat) dosyasına çift tıklayarak geliştirme sunucusunu doğrudan başlatabilirsin. Terminal üzerinden kurmak için:

```bash
# Bağımlılıkları kur
npm install

# Geliştirme sunucusunu yerel ağ erişimiyle başlat
npm run dev -- --host

# Üretim derlemesi al (TypeScript + Vite)
npm run build

# Üretim derlemesini yerelde önizle (PWA aktif)
npm run preview
```

### Veri doğrulama ve sözlük derleme

```bash
# 187 ünite dosyasını, manifesti ve hijyen kurallarını kontrol et
npm run validate

# 187 üniteden public/glossary.json sözlüğünü yeniden üret
node scripts/build-glossary.mjs
```

## Proje yapısı

```text
├── .github/
│   ├── assets/               # README demo GIF'i ve tema ekran görüntüleri
│   └── workflows/ci.yml      # GitHub Actions doğrulama ve üretim derlemesi
├── public/
│   ├── brand/                # BozkırEdu logoları ve favicon
│   ├── data/                 # manifest.json + 9-12. sınıf 187 ünite JSON'u
│   ├── glossary.json         # 1.388 terimlik A-Z sözlük indeksi
│   ├── manifest.webmanifest  # PWA manifesti
│   └── sw.js                 # Çevrimdışı Service Worker
├── scripts/
│   ├── validate-data.mjs     # Şema, manifest ve hijyen doğrulama scripti
│   └── build-glossary.mjs    # A-Z sözlük derleyici
├── src/
│   ├── components/           # Kampüs, Atölye, Programlar Kılavuzu, Sözlük, Çalışma Listem, Pomodoro, Ayarlar
│   ├── lib/                  # Veri/LRU önbellek, tema, yönlendirici, localStorage, IndexedDB, Web Audio, PWA
│   └── types/                # TypeScript müfredat ve depolama tipleri
├── baslat.bat                # Windows için tek tıkla başlatma betiği
├── CHANGELOG.md              # Sürüm ve değişiklik notları
├── CONTRIBUTING.md           # Katkı ve doğrulama kuralları
├── LICENSE                   # Apache License, Version 2.0
├── SECURITY.md               # Güvenlik politikası ve bildirim süreci
├── vercel.json               # Güvenlik başlıkları ve PWA cache kuralları
└── vite.config.ts            # Kod bölme yapılandırması
```

## Gizlilik ve telif

BozkırEdu, Millî Eğitim Bakanlığı (MEB) veya herhangi bir resmi kurumla bağlantılı değildir; öğrenciler tarafından hazırlanan bağımsız bir açık kaynak projesidir. Uygulamada analitik, reklam ağı, çerez takibi veya arka uç veritabanı bulunmaz; tüm kullanıcı verisi yalnızca kendi tarayıcında kalır. `public/data/` altındaki ünite özetleri öğrenci diliyle özgün olarak yazılmıştır ve ham PDF dosyaları repoda yer almaz.

Hata, düzeltme veya içerik bildirimi için [GitHub Issues](https://github.com/BozkirAI/bozkiredu-mtal/issues) sayfasını kullanabilirsin.

## Katkı, güvenlik ve lisans

Katkı kuralları için [CONTRIBUTING.md](./CONTRIBUTING.md), güvenlik politikası için [SECURITY.md](./SECURITY.md) ve tüm sürüm notları için [CHANGELOG.md](./CHANGELOG.md) dosyalarına göz atabilirsin. Değişiklik göndermeden önce `npm run validate` ve `npm run build` komutlarının hatasız geçtiğini kontrol etmen yeterli.

Proje kaynak kodu [Apache License, Version 2.0](./LICENSE) (`Copyright 2026 Deniz Çınar Güven (BozkırAI/Bozkıredu)`) ile dağıtılır. `package.json` içindeki üçüncü parti kütüphaneler (örneğin GSAP) kendi lisanslarına tabidir.
