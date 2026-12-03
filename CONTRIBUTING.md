# BozkırEdu Katkı Rehberi

BozkırEdu projesine yeni ünite özetleri, hata düzeltmeleri, tema iyileştirmeleri veya arayüz geliştirmeleriyle katkı sağlayabilirsin.

## Yerel Kurulum

```bash
npm install
npm run dev -- --host
```

## Ünite İçeriği Ekleme ve Düzenleme Kuralları

- Ünite dosyaları `public/data/<sinif>/<alan>/<ders>/unite-<no>.json` yolunda tutulur.
- Tüm metinler öğrenci diliyle özgün olarak yazılmalıdır. MEB PDF dosyalarından veya telifli kaynaklardan birebir kopya içerik ve ham PDF dosyaları repoya eklenmez.
- Yeni bir ünite eklediğinde veya mevcut bir üniteyi güncellediğinde aşağıdaki doğrulama adımlarını çalıştırman gerekir:

```bash
# 1. A–Z Bilişim Sözlüğü dosyasını (public/glossary.json) yeniden üret
node scripts/build-glossary.mjs

# 2. Tüm üniteleri, manifesti ve hijyen kurallarını kontrol et
npm run validate

# 3. TypeScript + Vite üretim derlemesini doğrula
npm run build
```

## Pull Request Gönderimi

1. Değişikliğini küçük ve anlaşılır parçalara böl.
2. Yukarıdaki `npm run validate` ve `npm run build` komutlarının hatasız geçtiğinden emin ol.
3. Yaptığın değişikliği kısaca açıklayan bir pull request aç; uygunsa [CHANGELOG.md](./CHANGELOG.md) veya ilgili dokümantasyonu da güncelle.
