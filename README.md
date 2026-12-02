<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/brand/bozkiredu-white.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/brand/bozkiredu-black.png" />
    <img alt="BozkırEdu" src="./public/brand/bozkiredu-black.png" width="320" />
  </picture>
</p>

<h3 align="center">MTAL Bilişim Teknolojileri öğrencileri için ücretsiz, sınırsız ve açık kaynak çalışma kampüsü</h3>

<p align="center">
  <strong>Canlı Demo:</strong> <a href="https://bozkiredu-mtal.vercel.app">https://bozkiredu-mtal.vercel.app</a> ·
  <strong>Geliştirici:</strong> Deniz Çınar Güven (BozkırAI/BozkırEdu)
</p>

<p align="center">
  <img src="https://img.shields.io/badge/S%C4%B1n%C4%B1flar-9--12.%20S%C4%B1n%C4%B1f-000000?style=flat-square" alt="9-12. Sınıf" />
  <img src="https://img.shields.io/badge/Ders-31%20Ders-000000?style=flat-square" alt="31 Ders" />
  <img src="https://img.shields.io/badge/%C3%9Cnite-184%20%C3%9Cnite-000000?style=flat-square" alt="184 Ünite" />
  <img src="https://img.shields.io/badge/Soru-920%20Soru-000000?style=flat-square" alt="920 Soru" />
  <img src="https://img.shields.io/badge/S%C3%B6zl%C3%BCk-1.332%20Terim-000000?style=flat-square" alt="1.332 Terim" />
  <img src="https://img.shields.io/badge/Lisans-MIT-000000?style=flat-square" alt="MIT Lisansı" />
</p>

> **Amaç:** Türkiye'deki Mesleki ve Teknik Anadolu Lisesi (MTAL) 9, 10, 11 ve 12. sınıf Bilişim Teknolojileri öğrencilerinin okul yazılılarına ve atölye uygulamalarına ücretsiz, reklamsız ve internetsiz hazırlanabilmesini sağlamak.

BozkırEdu, Türkiye'deki Mesleki ve Teknik Anadolu Lisesi (MTAL) 9, 10, 11 ve 12. sınıf Bilişim Teknolojileri öğrencilerinin okul yazılılarına ve atölye uygulamalarına hazırlanması için **Deniz Çınar Güven** tarafından geliştirilen açık kaynaklı bir web uygulamasıdır. 9. sınıf ortak dersi olan Mesleki Gelişim Atölyesi de kapsama dahildir.

Öğrenciler için, öğrenciler tarafından hazırlandı. Hesap açma zorunluluğu, abonelik, reklam veya harici bir sunucu yok. Profilin, ders ilerlemen, aldığın notlar, yazılı takvimin, özel ünitelerin ve yüklediğin PDF dosyaları yalnızca kendi tarayıcında (`localStorage` ve `IndexedDB`) kalır. Başka bir bilgisayara ya da telefona geçmek istediğinde tüm verilerini tek bir `.json` dosyası olarak indirip içeri aktarabilirsin.

## İçinde neler var

### Ders ve sınav araçları
- 31 derse ait 184 özgün ünite özeti. Akış veya tek kartlık adım adım okuma modu, kod vurgusu, kişisel not alma, yer imi, `A- / A / A+` yazı boyutu ve sadece sınav ipuçlarını gösteren filtre bulunur.
- Her ünitede 20 adet çevrilebilir 3D bilgi kartı (`Space`, sol ve sağ ok tuşlarıyla gezilebilir).
- Sık yapılan hatalardan üretilen Doğru/Yanlış (Hata Avı) ve kelime bankalı ya da yazarak çözülebilen Boşluk Doldurma etkinlikleri.
- Kavram eşleştirme oyunu, her ünitede 5 yazılı sorusu ve ders bazlı 5 ile 15 soru arası süreli karma yazılı provası.
- Cevap anahtarlı A4 çalışma kâğıdı çıktısı (`@media print`). Test, D/Y ve Boşluk Doldurma sorularını ya da konu özetini siyah-beyaz A4 PDF olarak yazdırabilirsin.

### Atölye, sözlük ve odak
- Bilişim Atölyesi (`#/atolye`) altında korumalı HTML/CSS/JS canlı editörü, tarayıcı içi mini SQL sorgu deneyicisi (`SELECT`, `WHERE`, `LIKE`, `ORDER BY`, `LIMIT`, `COUNT(*)`) ve Binary/Octal/Decimal/Hex ile IPv4 Subnet (CIDR) hesaplayıcı yer alır.
- A'dan Z'ye Bilişim Kavram Sözlüğü (`#/sozluk`), 31 dersteki 1.332 teknik terimi harf, sınıf ve ders filtresiyle aramana ve doğrudan ilgili konuya atlamana imkan verir.
- Çalışma Listelerim (`#/liste`) bölümünde farklı derslerden özel üniteler seçip oynatma listesi kurabilir, her üniteden kaç bilgi kartı, D/Y veya mini quiz sorusu çekileceğini belirleyebilirsin.
- Tam ekran olabilen Pomodoro sayacı, dış ses dosyası kullanmadan Web Audio API ile yağmur, kahverengi gürültü, beyaz gürültü ve kütüphane uğultusu üretir.
- 60 Saniye Bilişim Sprinti (`#/sprint`) süreye karşı karışık sorularla hızlı tekrar yaptırır; Yazılı Takvimi (`#/takvim`) yaklaşan sınavlar için geri sayım ve eksik ünite uyarısı gösterir.

### Kütüphane, yedekleme ve performans
- PDF Kütüphanem (`#/kutuphane`) üzerinden kendi PDF ders notlarını tarayıcıdaki `IndexedDB` deposuna ekleyip uygulama içinde okuyabilir, sıfırdan kendi ünite notunu yazıp `.json` olarak arkadaşlarınla paylaşabilirsin.
- Üniteler ve kişisel notlar `.json` ya da `.md` (Markdown) olarak dışa aktarılabilir.
- Ayarlar ekranında (`#/ayarlar`) 5 farklı okuma teması ve okul bilgisayarları için animasyonları ile cam efektlerini kapatan düşük RAM modu vardır.
- Service Worker (`public/sw.js`) ve `manifest.webmanifest` sayesinde uygulama ana ekrana eklenip internetsiz kullanılabilir.

## Kullanılan teknolojiler

React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Motion (`motion/react`), dinamik yüklenen GSAP (`ScrollTrigger`), Lucide ikonları ve tarayıcının yerleşik Web Audio, IndexedDB, localStorage ve Service Worker API'leri.

## Kurulum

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
# 184 ünite dosyasını, manifesti ve hijyen kurallarını kontrol et
npm run validate

# 184 üniteden public/glossary.json sözlüğünü yeniden üret
node scripts/build-glossary.mjs
```

## Proje yapısı

```text
├── public/
│   ├── brand/                # BozkırEdu logoları ve favicon
│   ├── data/                 # manifest.json + 9-12. sınıf 184 ünite JSON'u
│   ├── glossary.json         # 1.332 terimlik A-Z sözlük indeksi
│   ├── manifest.webmanifest  # PWA manifesti
│   └── sw.js                 # Çevrimdışı Service Worker
├── scripts/
│   ├── validate-data.mjs     # Şema, manifest ve hijyen doğrulama scripti
│   └── build-glossary.mjs    # A-Z sözlük derleyici
├── src/
│   ├── components/           # Kampüs, Atölye, Sözlük, Çalışma Listem, Pomodoro, Ayarlar
│   ├── lib/                  # Veri/LRU önbellek, localStorage, IndexedDB, Web Audio, PWA
│   └── types/                # TypeScript müfredat ve depolama tipleri
├── vercel.json               # Güvenlik başlıkları ve PWA cache kuralları
└── vite.config.ts            # Kod bölme yapılandırması
```

## Gizlilik ve telif

BozkırEdu, Millî Eğitim Bakanlığı (MEB) veya herhangi bir resmi kurumla bağlantılı değildir; öğrenciler tarafından hazırlanan bağımsız bir açık kaynak projesidir. Uygulamada analitik, reklam ağı, çerez takibi veya arka uç veritabanı bulunmaz; tüm kullanıcı verisi yalnızca kendi tarayıcında kalır. `public/data/` altındaki tüm ünite özetleri öğrenci diliyle özgün olarak yazılmıştır ve ham PDF dosyaları repoda yer almaz.

Hata, düzeltme veya içerik bildirimi için [GitHub Issues](https://github.com/BozkirAI/bozkiredu-mtal/issues) sayfasını kullanabilirsin.

## Katkı ve lisans

Yeni ünite özetleri, düzeltmeler ve öneriler için pull request açabilirsin. Değişiklik göndermeden önce `npm run validate` ve `npm run build` komutlarının temiz geçtiğini kontrol etmen yeterli.

Proje kaynak kodu MIT Lisansı ile dağıtılır; `package.json` içindeki üçüncü parti kütüphaneler (örneğin GSAP) kendi lisanslarına tabidir.
