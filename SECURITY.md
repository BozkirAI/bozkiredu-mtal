# Güvenlik Politikası (Security Policy)

## Mimari ve Veri Güvenliği

BozkırEdu tamamen istemci tarafında (`localStorage` ve `IndexedDB`) çalışan, arka uç sunucusu, veritabanı, kullanıcı oturum çerezi veya harici izleme betiği bulunmayan bir web uygulamasıdır.

- Bilişim Atölyesi altındaki HTML/CSS/JS canlı editör çıktıları izole edilmiş korumalı `iframe` sandbox ortamında çalışır.
- İçe aktarılan JSON yedekleri ve özel ünite verileri şema ve boyut sınırlarından geçirilir; HTML çıktıları güvenli şekilde işlenir.
- Güvenlik başlıkları ve İçerik Güvenlik Politikası (CSP) kuralları [vercel.json](./vercel.json) içinde tanımlıdır.

## Desteklenen Sürümler

Güvenlik güncellemeleri yalnızca `main` dalındaki en güncel sürüme uygulanır.

## Güvenlik Açığı Bildirimi

Bir güvenlik açığı (örneğin XSS vektörü, CSP atlatma, güvensiz dış bağlantı veya bağımlılık zafiyeti) tespit edersen:

1. Açığı herkese açık Issue olarak **paylaşma**.
2. GitHub üzerinden **Private Vulnerability Reporting** (Security sekmesi → *Report a vulnerability*) özelliğini kullan veya doğrudan geliştiriciyle (`Deniz Çınar Güven`) iletişime geç.
3. Mümkünse sorunun yeniden üretilme adımlarını ve etki alanını ekle; en kısa sürede incelenip düzeltme yayınlanacaktır.
