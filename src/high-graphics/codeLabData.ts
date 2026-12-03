import type { LabLanguage } from "./bugAnalyzer";

export interface DeviceFlowStep {
  title: string;
  activeNodeId: string;
  busLabel: string;
  narration: string;
  registers: { label: string; value: string; changed?: boolean }[];
}

export interface DeviceFlowScenario {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  nodes: { id: string; label: string; role: string }[];
  steps: DeviceFlowStep[];
}

export const DEVICE_FLOWS: DeviceFlowScenario[] = [
  {
    id: "cpu-cycle",
    title: "İşlemci (CPU) Komut Döngüsü",
    subtitle: "Bir toplama komutu RAM'den alınıp ALU'da nasıl hesaplanır?",
    badge: "9. Sınıf BTT · Donanım",
    nodes: [
      { id: "ram", label: "RAM Bellek", role: "Adres 0x04: ADD R1, 5" },
      { id: "cu", label: "Kontrol Birimi (CU)", role: "Fetch & Decode" },
      { id: "reg", label: "Yazmaçlar", role: "PC / IR / R1" },
      { id: "alu", label: "ALU", role: "Aritmetik-Mantık" },
      { id: "out", label: "Veri Yolu (Bus)", role: "Sonuç Yazma" },
    ],
    steps: [
      {
        title: "1. Getir (Fetch)",
        activeNodeId: "ram",
        busLabel: "Adres Yolu → 0x04",
        narration:
          "Program Sayacı (PC) sıradaki komutun adresini (0x04) RAM'e gönderir ve ADD R1, 5 komutu veri yolundan çekilir.",
        registers: [
          { label: "PC", value: "0x04", changed: true },
          { label: "IR", value: "ADD R1, 5", changed: true },
          { label: "R1", value: "10" },
          { label: "ALU", value: "Bekliyor" },
        ],
      },
      {
        title: "2. Çöz (Decode)",
        activeNodeId: "cu",
        busLabel: "Komut Çözücü → ALU Sinyali",
        narration:
          "Kontrol Birimi (CU), IR içindeki ikili kodu çözer: işlemin toplama (ADD), hedefin R1 ve eklenen değerin 5 olduğunu belirler.",
        registers: [
          { label: "PC", value: "0x05", changed: true },
          { label: "IR", value: "ADD R1, 5" },
          { label: "R1", value: "10" },
          { label: "ALU", value: "Hazır (ADD)", changed: true },
        ],
      },
      {
        title: "3. Yazmaçtan Oku",
        activeNodeId: "reg",
        busLabel: "R1 (10) + Sabit (5) → ALU",
        narration:
          "R1 yazmacındaki mevcut 10 değeri ile komutun içindeki 5 sabiti ALU giriş kapılarına taşınır.",
        registers: [
          { label: "PC", value: "0x05" },
          { label: "IR", value: "ADD R1, 5" },
          { label: "R1", value: "10" },
          { label: "ALU", value: "10 + 5", changed: true },
        ],
      },
      {
        title: "4. Yürüt (Execute)",
        activeNodeId: "alu",
        busLabel: "ALU Çıkışı = 15 (0b1111)",
        narration:
          "ALU içindeki ikili toplayıcı devreler 1010 + 0101 işlemini tek saat vuruşunda tamamlar ve 15 sonucunu üretir.",
        registers: [
          { label: "PC", value: "0x05" },
          { label: "IR", value: "ADD R1, 5" },
          { label: "R1", value: "10" },
          { label: "ALU", value: "15", changed: true },
        ],
      },
      {
        title: "5. Geri Yaz (Writeback)",
        activeNodeId: "out",
        busLabel: "15 → R1 Yazmacına Kaydedildi",
        narration:
          "Hesaplanan 15 değeri R1 yazmacına geri yazılır. PC artık 0x05 adresini gösterdiği için işlemci hemen sonraki komuta geçer.",
        registers: [
          { label: "PC", value: "0x05" },
          { label: "IR", value: "Tamamlandı" },
          { label: "R1", value: "15", changed: true },
          { label: "ALU", value: "Boşta" },
        ],
      },
    ],
  },
  {
    id: "sql-pipeline",
    title: "SQL Sorgu Motoru Akışı",
    subtitle: "SELECT yazarken ilk satırda olsa da veritabanı hangi sırayla çalıştırır?",
    badge: "11. Sınıf Veri Tabanı",
    nodes: [
      { id: "from", label: "1. FROM", role: "Tabloyu Yükle" },
      { id: "where", label: "2. WHERE", role: "Satırları Ele" },
      { id: "order", label: "3. ORDER BY", role: "Sırala" },
      { id: "select", label: "4. SELECT", role: "Sütun Seç" },
      { id: "limit", label: "5. LIMIT", role: "Sonucu Kes" },
    ],
    steps: [
      {
        title: "1. FROM ogrenciler",
        activeNodeId: "from",
        busLabel: "7 satır belleğe alındı",
        narration:
          "Sorgu metninde SELECT başta yazılsa da motor önce FROM aşamasını çalıştırır ve ogrenciler tablosundaki 7 kaydı okur.",
        registers: [
          { label: "Aktif Satır", value: "7 kayıt", changed: true },
          { label: "Sütunlar", value: "Tümü (6)" },
          { label: "Sıralama", value: "Ham sıra" },
          { label: "Aşama", value: "FROM", changed: true },
        ],
      },
      {
        title: "2. WHERE sinif = 10",
        activeNodeId: "where",
        busLabel: "7 satır → 3 satır kaldı",
        narration:
          "WHERE koşulu her satırı tek tek kontrol eder; yalnızca 10. sınıftaki Deniz, Ahmet ve Elif satırları filtreden geçer.",
        registers: [
          { label: "Aktif Satır", value: "3 kayıt", changed: true },
          { label: "Elenen", value: "4 kayıt", changed: true },
          { label: "Sıralama", value: "Ham sıra" },
          { label: "Aşama", value: "WHERE", changed: true },
        ],
      },
      {
        title: "3. ORDER BY ortalama DESC",
        activeNodeId: "order",
        busLabel: "96 → 88 → 74 sıralandı",
        narration:
          "Kalan 3 satır ortalama sütununa göre büyükten küçüğe sıralanır: Elif (96), Deniz (88), Ahmet (74).",
        registers: [
          { label: "Aktif Satır", value: "3 kayıt" },
          { label: "İlk Kayıt", value: "Elif (96)", changed: true },
          { label: "Sıralama", value: "DESC", changed: true },
          { label: "Aşama", value: "ORDER BY", changed: true },
        ],
      },
      {
        title: "4. SELECT ad, ortalama",
        activeNodeId: "select",
        busLabel: "6 sütun → 2 sütun seçildi",
        narration:
          "Artık yalnızca istenen iki sütun (ad ve ortalama) sonuç kümesine aktarılır; gereksiz alanlar atılır.",
        registers: [
          { label: "Aktif Satır", value: "3 kayıt" },
          { label: "Sütunlar", value: "ad, ortalama", changed: true },
          { label: "Sıralama", value: "DESC" },
          { label: "Aşama", value: "SELECT", changed: true },
        ],
      },
      {
        title: "5. LIMIT 2",
        activeNodeId: "limit",
        busLabel: "İstemciye 2 satır döndü",
        narration:
          "Son aşamada yalnızca ilk 2 satır (Elif ve Deniz) kullanıcıya gönderilir.",
        registers: [
          { label: "Dönen Satır", value: "2 kayıt", changed: true },
          { label: "Sütunlar", value: "ad, ortalama" },
          { label: "Sıralama", value: "DESC" },
          { label: "Aşama", value: "LIMIT", changed: true },
        ],
      },
    ],
  },
  {
    id: "network-packet",
    title: "HTTP / TCP Ağ Paketi Yolculuğu",
    subtitle: "Tarayıcıda bir adrese basıldığında paket OSI katmanlarından nasıl geçer?",
    badge: "10. Sınıf Ağ Sistemleri",
    nodes: [
      { id: "browser", label: "Tarayıcı (L7)", role: "HTTP GET /" },
      { id: "dns", label: "DNS Çözücü", role: "Alan Adı → IP" },
      { id: "tcp", label: "TCP/IP (L4–L3)", role: "Port + IP Başlığı" },
      { id: "router", label: "Yönlendirici", role: "Rota Seçimi" },
      { id: "server", label: "Web Sunucu", role: "200 OK HTML" },
    ],
    steps: [
      {
        title: "1. DNS Sorgusu",
        activeNodeId: "dns",
        busLabel: "UDP Port 53 → 76.76.21.21",
        narration:
          "Tarayıcı alan adını doğrudan yönlendiremez; önce DNS sunucusundan hedef sitenin IPv4 adresini öğrenir.",
        registers: [
          { label: "Katman", value: "L7 Uygulama", changed: true },
          { label: "Protokol", value: "DNS / UDP 53", changed: true },
          { label: "Hedef IP", value: "76.76.21.21", changed: true },
          { label: "Durum", value: "Çözümlendi" },
        ],
      },
      {
        title: "2. TCP 3'lü El Sıkışma",
        activeNodeId: "tcp",
        busLabel: "SYN → SYN-ACK → ACK",
        narration:
          "Güvenilir aktarım için istemci ve sunucu 443 numaralı portta 3 aşamalı TCP el sıkışmasını tamamlar.",
        registers: [
          { label: "Katman", value: "L4 Taşıma", changed: true },
          { label: "Protokol", value: "TCP :443", changed: true },
          { label: "Başlık", value: "SYN-ACK" },
          { label: "Durum", value: "Bağlı", changed: true },
        ],
      },
      {
        title: "3. HTTP İsteği Kapsülleme",
        activeNodeId: "browser",
        busLabel: "[Eth][IP][TCP][HTTP GET]",
        narration:
          "GET / isteği aşağı inerken sırasıyla TCP segmenti, IP paketi ve Ethernet çerçevesi başlıklarıyla sarılır.",
        registers: [
          { label: "Katman", value: "L7 → L2", changed: true },
          { label: "İstek", value: "GET /index.html", changed: true },
          { label: "TTL", value: "64" },
          { label: "Durum", value: "Gönderildi" },
        ],
      },
      {
        title: "4. Yönlendirici (Router) Geçişi",
        activeNodeId: "router",
        busLabel: "Yönlendirme Tablosu → Sonraki Hop",
        narration:
          "Router yalnızca L3 IP başlığına bakar, en uygun çıkışı seçer ve TTL değerini 1 azaltıp paketi iletir.",
        registers: [
          { label: "Katman", value: "L3 Ağ", changed: true },
          { label: "Hedef IP", value: "76.76.21.21" },
          { label: "TTL", value: "63", changed: true },
          { label: "Durum", value: "Yönlendirildi", changed: true },
        ],
      },
      {
        title: "5. Sunucu Yanıtı (200 OK)",
        activeNodeId: "server",
        busLabel: "HTTP/2 200 OK → Tarayıcı Render",
        narration:
          "Sunucu isteği açar, HTML yanıtını 200 OK durum koduyla geri gönderir ve tarayıcı DOM ağacını çizer.",
        registers: [
          { label: "Katman", value: "L7 Uygulama", changed: true },
          { label: "Durum Kodu", value: "200 OK", changed: true },
          { label: "İçerik", value: "text/html" },
          { label: "Durum", value: "Tamamlandı", changed: true },
        ],
      },
    ],
  },
];

export interface ExecutionStep {
  line: number; // 1-based
  narration: string;
  vars: { name: string; value: string; changed?: boolean }[];
  output: string[];
}

export interface ExecutionTrace {
  id: string;
  lang: LabLanguage;
  title: string;
  gradeTag: string;
  code: string[];
  steps: ExecutionStep[];
}

export const EXECUTION_TRACES: ExecutionTrace[] = [
  {
    id: "py-even-sum",
    lang: "python",
    title: "Python · Çift Sayıların Toplamı",
    gradeTag: "9. Sınıf Programlama Temelleri",
    code: [
      "sayilar = [4, 7, 10, 3]",
      "toplam = 0",
      "for s in sayilar:",
      "    if s % 2 == 0:",
      "        toplam += s",
      "print('Toplam:', toplam)",
    ],
    steps: [
      {
        line: 1,
        narration: "Bellekte 4 elemanlı 'sayilar' listesi oluşturulur.",
        vars: [{ name: "sayilar", value: "[4, 7, 10, 3]", changed: true }],
        output: [],
      },
      {
        line: 2,
        narration: "'toplam' değişkeni başlangıç değeri 0 ile tanımlanır.",
        vars: [
          { name: "sayilar", value: "[4, 7, 10, 3]" },
          { name: "toplam", value: "0", changed: true },
        ],
        output: [],
      },
      {
        line: 3,
        narration: "Döngü 1. turda listeden ilk elemanı alır: s = 4.",
        vars: [
          { name: "s", value: "4", changed: true },
          { name: "toplam", value: "0" },
        ],
        output: [],
      },
      {
        line: 4,
        narration: "4 % 2 == 0 koşulu True döner (4 çift sayıdır), bloğa girilir.",
        vars: [
          { name: "s", value: "4" },
          { name: "s % 2 == 0", value: "True", changed: true },
          { name: "toplam", value: "0" },
        ],
        output: [],
      },
      {
        line: 5,
        narration: "toplam değeri 0 + 4 = 4 olarak güncellenir.",
        vars: [
          { name: "s", value: "4" },
          { name: "toplam", value: "4", changed: true },
        ],
        output: [],
      },
      {
        line: 3,
        narration: "2. turda s = 7 alınır.",
        vars: [
          { name: "s", value: "7", changed: true },
          { name: "toplam", value: "4" },
        ],
        output: [],
      },
      {
        line: 4,
        narration: "7 % 2 == 1 olduğu için koşul False döner; 5. satır atlanır.",
        vars: [
          { name: "s", value: "7" },
          { name: "s % 2 == 0", value: "False", changed: true },
          { name: "toplam", value: "4" },
        ],
        output: [],
      },
      {
        line: 3,
        narration: "3. turda s = 10 alınır; 10 % 2 == 0 True olduğu için 5. satır çalışır.",
        vars: [
          { name: "s", value: "10", changed: true },
          { name: "toplam", value: "14", changed: true },
        ],
        output: [],
      },
      {
        line: 4,
        narration: "4. turda s = 3 tek olduğu için atlanır ve döngü sona erer.",
        vars: [
          { name: "s", value: "3", changed: true },
          { name: "toplam", value: "14" },
        ],
        output: [],
      },
      {
        line: 6,
        narration: "print() fonksiyonu sonucu ekrana yazar.",
        vars: [{ name: "toplam", value: "14" }],
        output: ["Toplam: 14"],
      },
    ],
  },
  {
    id: "js-grade-avg",
    lang: "js",
    title: "JavaScript · Yazılı Ortalaması ve Durum",
    gradeTag: "10. Sınıf Web Tabanlı Uygulama",
    code: [
      "const notlar = [70, 90, 80];",
      "let toplam = 0;",
      "for (let i = 0; i < notlar.length; i++) {",
      "  toplam += notlar[i];",
      "}",
      "const ort = toplam / notlar.length;",
      "const durum = ort >= 50 ? 'Geçti' : 'Kaldı';",
      "console.log(ort, durum);",
    ],
    steps: [
      {
        line: 1,
        narration: "Sabit dizi referansı 'notlar' belleğe yazılır.",
        vars: [{ name: "notlar", value: "[70, 90, 80]", changed: true }],
        output: [],
      },
      {
        line: 2,
        narration: "Değişebilir sayaç 'toplam' let ile 0 olarak açılır.",
        vars: [
          { name: "toplam", value: "0", changed: true },
          { name: "notlar.length", value: "3" },
        ],
        output: [],
      },
      {
        line: 4,
        narration: "i = 0 iken notlar[0] (70) toplama eklenir.",
        vars: [
          { name: "i", value: "0", changed: true },
          { name: "toplam", value: "70", changed: true },
        ],
        output: [],
      },
      {
        line: 4,
        narration: "i = 1 iken notlar[1] (90) toplama eklenir.",
        vars: [
          { name: "i", value: "1", changed: true },
          { name: "toplam", value: "160", changed: true },
        ],
        output: [],
      },
      {
        line: 4,
        narration: "i = 2 iken notlar[2] (80) eklenir; sonra i = 3 olup döngü biter.",
        vars: [
          { name: "i", value: "2", changed: true },
          { name: "toplam", value: "240", changed: true },
        ],
        output: [],
      },
      {
        line: 6,
        narration: "240 / 3 işlemiyle ortalama 80 hesaplanır.",
        vars: [
          { name: "toplam", value: "240" },
          { name: "ort", value: "80", changed: true },
        ],
        output: [],
      },
      {
        line: 7,
        narration: "80 >= 50 doğru olduğu için ternary operatör 'Geçti' seçer.",
        vars: [
          { name: "ort", value: "80" },
          { name: "durum", value: "'Geçti'", changed: true },
        ],
        output: [],
      },
      {
        line: 8,
        narration: "console.log sonucu konsola yazar.",
        vars: [
          { name: "ort", value: "80" },
          { name: "durum", value: "'Geçti'" },
        ],
        output: ["80 Geçti"],
      },
    ],
  },
  {
    id: "sql-join-trace",
    lang: "sql",
    title: "SQL · INNER JOIN + WHERE Adım Adım",
    gradeTag: "11. Sınıf Veri Tabanı",
    code: [
      "SELECT o.ad, b.bolum_adi",
      "FROM ogrenciler o",
      "INNER JOIN bolumler b ON o.bolum_id = b.id",
      "WHERE o.sinif = 11",
      "ORDER BY o.ad ASC;",
    ],
    steps: [
      {
        line: 2,
        narration: "Ana tablo 'ogrenciler' (o) disk/önbellekten okunur.",
        vars: [{ name: "Satırlar (o)", value: "Deniz(10), Zeynep(11), Ayşe(11)", changed: true }],
        output: [],
      },
      {
        line: 3,
        narration: "bolumler (b) tablosu o.bolum_id = b.id anahtarıyla eşleştirilir.",
        vars: [
          { name: "Eşleşen Satır", value: "3 birleşik kayıt", changed: true },
          { name: "Anahtar", value: "o.bolum_id = b.id" },
        ],
        output: [],
      },
      {
        line: 4,
        narration: "WHERE o.sinif = 11 filtresi 10. sınıf kaydını eler; 2 kayıt kalır.",
        vars: [
          { name: "Kalan Kayıt", value: "Zeynep (Yazılım), Ayşe (Ağ)", changed: true },
        ],
        output: [],
      },
      {
        line: 5,
        narration: "ORDER BY o.ad ASC alfabetik sıralama yapar (Ayşe, Zeynep).",
        vars: [{ name: "Sıra", value: "1. Ayşe · 2. Zeynep", changed: true }],
        output: [],
      },
      {
        line: 1,
        narration: "SELECT yansıtması sadece ad ve bolum_adi sütunlarını döndürür.",
        vars: [{ name: "Sonuç", value: "2 satır × 2 sütun", changed: true }],
        output: ["Ayşe   | Ağ İşletmenliği", "Zeynep | Yazılım Geliştirme"],
      },
    ],
  },
];

export interface BugMission {
  id: string;
  lang: LabLanguage;
  title: string;
  difficulty: "Başlangıç" | "Orta";
  description: string;
  hint: string;
  buggyCode: string;
  solutionCode: string;
}

export const BUG_MISSIONS: BugMission[] = [
  {
    id: "sql-join-where",
    lang: "sql",
    title: "SQL 01 · JOIN ve WHERE Sıra Hatası",
    difficulty: "Orta",
    description:
      "Bu sorgu 11. sınıf öğrencilerini bölümleriyle birleştirip ortalamaya göre sıralamak istiyor ama 2 sözdizimi hatası içeriyor.",
    hint: "JOIN sonrasında ON eşleşme koşulu ekle ve WHERE satırını ORDER BY öncesine taşı.",
    buggyCode: `SELECT o.ad, b.bolum_adi
FROM ogrenciler o
INNER JOIN bolumler b
ORDER BY o.ortalama DESC
WHERE o.sinif = 11;`,
    solutionCode: `SELECT o.ad, b.bolum_adi
FROM ogrenciler o
INNER JOIN bolumler b ON o.bolum_id = b.id
WHERE o.sinif = 11
ORDER BY o.ortalama DESC;`,
  },
  {
    id: "sql-null-comma",
    lang: "sql",
    title: "SQL 02 · Eksik Virgül ve NULL Kontrolü",
    difficulty: "Başlangıç",
    description:
      "Danışmanı atanmamış öğrencilerin adını ve soyadını çekmek isteyen sorgudaki iki klasik sınav hatasını düzelt.",
    hint: "Sütun adları arasına virgül koy ve '= NULL' yerine 'IS NULL' yaz.",
    buggyCode: `SELECT ad soyad
FROM ogrenciler
WHERE danisman_id = NULL;`,
    solutionCode: `SELECT ad, soyad
FROM ogrenciler
WHERE danisman_id IS NULL;`,
  },
  {
    id: "js-const-if",
    lang: "js",
    title: "JS 01 · const Atama ve if Koşul Hatası",
    difficulty: "Başlangıç",
    description:
      "Puan hesaplayıp 50'ye eşitse 'Sınırda Geçti' yazan kodda 2 kritik hata var. Bulup düzelt.",
    hint: "'toplam' sonradan değiştiği için let olmalı; if içinde tek '=' yerine '===' kullan.",
    buggyCode: `const toplam = 40;
toplam += 10;
if (toplam = 50) {
  console.log("Sınırda Geçti");
}`,
    solutionCode: `let toplam = 40;
toplam += 10;
if (toplam === 50) {
  console.log("Sınırda Geçti");
}`,
  },
  {
    id: "js-for-dom",
    lang: "js",
    title: "JS 02 · for Döngüsü ve DOM Yazım Hatası",
    difficulty: "Orta",
    description:
      "Sayaç döngüsünü çalıştırıp ekrana basan bu kod parçacığında 2 hata gizli.",
    hint: "for(...) içinde virgül değil ';' kullanılır ve getElementById küçük 'd' ile biter.",
    buggyCode: `const kutu = document.getElementByID("sonuc");
for (let i = 0, i < 5, i++) {
  kutu.textContent = i;
}`,
    solutionCode: `const kutu = document.getElementById("sonuc");
for (let i = 0; i < 5; i++) {
  kutu.textContent = i;
}`,
  },
  {
    id: "py-colon-eq",
    lang: "python",
    title: "Python 01 · Eksik İki Nokta ve Eşitlik Hatası",
    difficulty: "Başlangıç",
    description:
      "Sayının çift olup olmadığını kontrol eden Python kodunda 2 temel sözdizimi hatası var.",
    hint: "if satırının sonunda ':' olmalı ve eşitlik kontrolü '==' ile yapılmalı.",
    buggyCode: `sayi = 12
if sayi % 2 = 0
    print("Çift sayı")`,
    solutionCode: `sayi = 12
if sayi % 2 == 0:
    print("Çift sayı")`,
  },
  {
    id: "py-elif-indent",
    lang: "python",
    title: "Python 02 · elif ve Girinti Hatası",
    difficulty: "Orta",
    description:
      "Not aralığına göre mesaj yazdıran Python kodundaki 'else if' ve girinti hatalarını onar.",
    hint: "'else if' yerine 'elif' yaz ve ':' sonrası satırı 4 boşluk içeriden başlat.",
    buggyCode: `not_degeri = 85
if not_degeri >= 85:
print("Takdir")
else if not_degeri >= 70:
    print("Teşekkür")`,
    solutionCode: `not_degeri = 85
if not_degeri >= 85:
    print("Takdir")
elif not_degeri >= 70:
    print("Teşekkür")`,
  },
];
