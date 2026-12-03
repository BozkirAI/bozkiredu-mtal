import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Cpu,
  Database,
  ExternalLink,
  Network,
  Package,
  Palette,
  Search,
  ShieldCheck,
  Terminal,
  Wrench,
  X,
} from "lucide-react";
import { normalizeTurkish } from "../lib/data";
import type { AppRoute } from "../lib/router";

interface SoftwareGuideViewProps {
  selectedGrade?: number;
  onNavigate: (route: AppRoute) => void;
}

type SoftwareCategoryId =
  | "kod"
  | "ag"
  | "veritabani"
  | "donanim"
  | "tasarim";

interface SoftwareItem {
  id: string;
  name: string;
  vendor: string;
  category: SoftwareCategoryId;
  grades: number[];
  licenseBadge: string;
  platforms: string;
  summary: string;
  subjects: string[];
  officialUrl: string;
  officialDomain: string;
  secondaryLink?: {
    label: string;
    url: string;
  };
  setupSteps: string[];
  verifyCommand?: string;
}

const CATEGORIES: {
  id: SoftwareCategoryId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "kod", label: "Kod & IDE", icon: Code2 },
  { id: "ag", label: "Ağ & Sistem", icon: Network },
  { id: "veritabani", label: "Veri Tabanı", icon: Database },
  { id: "donanim", label: "Donanım & IoT", icon: Cpu },
  { id: "tasarim", label: "Tasarım & Oyun", icon: Palette },
];

const CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.id, c]));

const SOFTWARE_LIST: SoftwareItem[] = [
  // --- KOD & IDE ---
  {
    id: "vscode",
    name: "Visual Studio Code",
    vendor: "Microsoft",
    category: "kod",
    grades: [9, 10, 11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (MIT tabanlı)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Hafif, hızlı ve eklenti ekosistemi çok geniş kod düzenleyici. Python, HTML/CSS/JS, C#, SQL ve Markdown dosyalarını tek ortamda rahatça yazmanı sağlar.",
    subjects: [
      "Programlama Temelleri",
      "Web Tabanlı Uygulama Geliştirme",
      "Nesne Tabanlı Programlama",
      "Veri Tabanı",
    ],
    officialUrl: "https://code.visualstudio.com/",
    officialDomain: "code.visualstudio.com",
    setupSteps: [
      "Resmi siteden işletim sistemine uygun User Installer paketini indir ve çalıştır.",
      "Kurulum ekranında 'PATH'e ekle (Add to PATH)' ve 'Code ile Aç (Open with Code)' kutucuklarını işaretle.",
      "İlk açılışta Sol Menü -> Eklentiler (Ctrl+Shift+X) bölümünden şu temel eklentileri kur: Turkish Language Pack, Python (Microsoft), Live Server ve Prettier.",
      "Kod kaybını önlemek için Dosya -> Otomatik Kaydet (Auto Save) seçeneğini aç.",
    ],
    verifyCommand: "code --version",
  },
  {
    id: "vs-community",
    name: "Visual Studio Community",
    vendor: "Microsoft",
    category: "kod",
    grades: [10, 11, 12],
    licenseBadge: "Öğrencilere Ücretsiz (Topluluk Sürümü)",
    platforms: "Windows",
    summary:
      "C# Windows Forms, ASP.NET Core ve Unity projeleri için yerleşik form tasarımcısı ve güçlü hata ayıklayıcı sunan tam donanımlı geliştirme ortamı (IDE).",
    subjects: [
      "Nesne Tabanlı Programlama",
      "Web Programcılığı",
      "Oyun Programlama",
      "Yazılım Projesi",
    ],
    officialUrl: "https://visualstudio.microsoft.com/vs/community/",
    officialDomain: "visualstudio.microsoft.com",
    setupSteps: [
      "Visual Studio Installer açıldığında İş Yükleri (Workloads) ekranından yalnızca ihtiyacın olan paketleri seç.",
      "C# masaüstü dersleri için '.NET masaüstü geliştirme' iş yükünü mutlaka işaretle; web için 'ASP.NET ve web geliştirme', Unity için 'Unity ile oyun geliştirme' ekleyebilirsin.",
      "Kurulum boyutu seçtiğin iş yüklerine göre 8-15 GB arası olabilir; disk alanını önceden kontrol et.",
      "İlk açılışta ücretsiz kişisel Microsoft hesabınla giriş yaparak Topluluk lisansını süresiz etkinleştir.",
    ],
  },
  {
    id: "python",
    name: "Python",
    vendor: "Python Software Foundation",
    category: "kod",
    grades: [9, 10, 11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (PSF)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Sade ve anlaşılır sözdizimiyle algoritma mantığını öğrenmenin temel dili. Otomasyon, veri analizi, web backend ve yapay zekâ uygulamalarında kullanılır.",
    subjects: [
      "Programlama Temelleri",
      "Bilişim Teknolojilerinin Temelleri",
      "Yapay Zekâ ve Veri",
      "Yazılım Projesi",
    ],
    officialUrl: "https://www.python.org/downloads/",
    officialDomain: "python.org",
    setupSteps: [
      "Resmi sayfadaki güncel Python 3.x kurucusunu indir ve başlat.",
      "ÖNEMLİ: İlk ekranda en alttaki 'Add python.exe to PATH' kutucuğunu mutlaka işaretle, ardından 'Install Now' düğmesine bas.",
      "Kurulum bitince Komut İstemi (CMD) veya PowerShell açıp aşağıdaki doğrulama komutunu çalıştır.",
      "Hızlı denemeler için beraberinde gelen IDLE editörünü veya VS Code + Python eklentisini kullan.",
    ],
    verifyCommand: "python --version && pip --version",
  },
  {
    id: "nodejs",
    name: "Node.js LTS",
    vendor: "OpenJS Foundation",
    category: "kod",
    grades: [11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (MIT)",
    platforms: "Windows · macOS · Linux",
    summary:
      "JavaScript kodunu tarayıcı dışında çalıştıran ortam ve npm paket yöneticisi. React, Vite ve REST API tabanlı modern web projeleri geliştirmek için gerekir.",
    subjects: [
      "Web Tabanlı Uygulama Geliştirme",
      "Web Programcılığı",
      "Yazılım Projesi",
    ],
    officialUrl: "https://nodejs.org/",
    officialDomain: "nodejs.org",
    setupSteps: [
      "Ana sayfada Current yerine kararlı ve uzun destekli 'LTS' sürümünü indir.",
      "Kurulum sihirbazında varsayılan seçeneklerle ilerle (Add to PATH otomatik seçilidir).",
      "Kurulum sonrası yeni bir terminal açıp sürüm numaralarını kontrol et.",
      "PowerShell'de npm betik çalıştırma kısıtı alırsan CMD (Komut İstemi) üzerinden çalıştırabilir veya kendi kullanıcın için betik izni verebilirsin.",
    ],
    verifyCommand: "node -v && npm -v",
  },
  {
    id: "git",
    name: "Git",
    vendor: "Git Project",
    category: "kod",
    grades: [10, 11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (GPLv2)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Dağıtık sürüm kontrol sistemi. Projedeki tüm değişiklikleri tarihçeyle kaydetmeni, eski sürüme güvenle dönmeni ve ekip projelerini GitHub üzerinde yönetmeni sağlar.",
    subjects: [
      "Nesne Tabanlı Programlama",
      "Web Programcılığı",
      "Yazılım Projesi",
      "Mobil Uygulamalar",
    ],
    officialUrl: "https://git-scm.com/downloads",
    officialDomain: "git-scm.com",
    setupSteps: [
      "İşletim sistemine uygun kurucuyu indir; varsayılan ayarlarla ilerlerken varsayılan dal adını 'main' ve editörü 'Visual Studio Code' seçmen pratik olur.",
      "Kurulum bitince Git Bash veya terminalde ad-soyad ve e-posta kimliğini tek seferlik kaydet.",
      "Boş bir klasörde 'git init', 'git status', 'git add .' ve 'git commit -m \"ilk kayit\"' komutlarıyla temel akışı dene.",
    ],
    verifyCommand:
      'git config --global user.name "Ad Soyad" && git config --global user.email "eposta@ornek.com"',
  },
  {
    id: "android-studio",
    name: "Android Studio",
    vendor: "Google",
    category: "kod",
    grades: [11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (Apache 2.0)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Android mobil uygulamaları geliştirmek için resmi IDE. Kotlin/Java kod editörü, görsel ekran tasarımcısı, Android SDK ve yerleşik telefon emülatörü içerir.",
    subjects: ["Mobil Uygulamalar", "Yazılım Projesi"],
    officialUrl: "https://developer.android.com/studio",
    officialDomain: "developer.android.com",
    setupSteps: [
      "Kurulum öncesi en az 8 GB RAM (tercihen 16 GB) ve 10+ GB boş SSD alanı bulunduğundan emin ol.",
      "İlk açılış sihirbazında 'Standard' kurulumu seçerek Android SDK ve araçların otomatik inmesini bekle.",
      "Bilgisayarın sanal emülatörde zorlanıyorsa Android telefonunda Geliştirici Seçenekleri -> USB Hata Ayıklama açarak doğrudan kablo üzerinden test et.",
      "Emülatör hızlandırması için BIOS/UEFI ayarlarında Intel VT-x veya AMD-V sanallaştırmanın açık olması gerekir.",
    ],
  },
  {
    id: "flutter",
    name: "Flutter SDK",
    vendor: "Google",
    category: "kod",
    grades: [11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (BSD-3)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Dart programlama diliyle tek kod tabanından Android, iOS, Web ve Masaüstü uygulamaları üretmeni sağlayan modern arayüz geliştirme çerçevesi.",
    subjects: ["Mobil Uygulamalar", "Yazılım Projesi"],
    officialUrl: "https://docs.flutter.dev/get-started/install",
    officialDomain: "docs.flutter.dev",
    setupSteps: [
      "Resmi kurulum sayfasından işletim sistemini ve hedef platformu seçip Flutter SDK arşivini indir.",
      "Arşivi Türkçe karakter ve boşluk içermeyen kısa bir klasöre çıkar (örneğin C:\\src\\flutter).",
      "Sistem Ortam Değişkenleri -> Path listesine C:\\src\\flutter\\bin yolunu ekle.",
      "Terminalde 'flutter doctor' çalıştırıp eksik bileşenleri gör; VS Code kullanacaksan Flutter ve Dart eklentilerini yükle.",
    ],
    verifyCommand: "flutter doctor",
  },

  // --- AĞ & SİSTEM ---
  {
    id: "packet-tracer",
    name: "Cisco Packet Tracer",
    vendor: "Cisco Networking Academy",
    category: "ag",
    grades: [10, 11, 12],
    licenseBadge: "Ücretsiz (NetAcad Öğrenci Hesabı Gerekir)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Router, Switch, sunucu ve istemci bilgisayarları sanal laboratuvarda bağlayıp VLAN, yönlendirme, DHCP ve paket akışını deneyebileceğin ağ simülatörü.",
    subjects: [
      "Ağ Sistemleri ve Yönlendirme",
      "Sistem Bakım ve Onarım",
      "Ağ Projesi",
    ],
    officialUrl: "https://www.netacad.com/cisco-packet-tracer",
    officialDomain: "netacad.com",
    setupSteps: [
      "Resmi Cisco Networking Academy sayfasında ücretsiz öğrenci hesabı oluştur ve indirme sayfasından sürümünü indir.",
      "Kurulum tamamlanınca uygulamayı aç ve aynı hesapla giriş yap ('Keep me logged in' seçeneği tekrar giriş zahmetini azaltır).",
      "İlk denemede 2 PC ve 1 Switch ekleyip düz bakır kabloyla bağla; aynı alt ağdan IP verip (192.168.1.10 ve 192.168.1.11) ping testi yap.",
      "Paketlerin OSI katmanlarındaki yolculuğunu adım adım izlemek için sağ alttaki 'Simulation' moduna geç.",
    ],
  },
  {
    id: "wireshark",
    name: "Wireshark",
    vendor: "Wireshark Foundation",
    category: "ag",
    grades: [10, 11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (GPLv2)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Ağ kartından geçen TCP, UDP, DNS, HTTP, ARP ve ICMP paketlerini gerçek zamanlı yakalayıp protokol başlıklarını incelemeni sağlayan ağ analiz aracı.",
    subjects: [
      "Ağ Sistemleri ve Yönlendirme",
      "Sunucu İşletim Sistemleri",
      "Ağ Projesi",
    ],
    officialUrl: "https://www.wireshark.org/download.html",
    officialDomain: "wireshark.org",
    setupSteps: [
      "Resmi indirme sayfasından işletim sistemine uygun 64-bit kurucuyu indir.",
      "Kurulum sırasında önerilen 'Npcap' paket yakalama sürücüsünü mutlaka yükle (Npcap olmadan trafik yakalanamaz).",
      "Açılış ekranında trafik çizgisi hareket eden aktif arayüze (Ethernet veya Wi-Fi) çift tıkla.",
      "Üstteki Display Filter kutusuna 'dns', 'icmp' veya 'http' yazarak sadece incelemek istediğin paketleri filtrele. Yalnızca kendi ağında veya laboratuvar ortamında kullan.",
    ],
  },
  {
    id: "virtualbox",
    name: "VirtualBox",
    vendor: "Oracle",
    category: "ag",
    grades: [10, 11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (GPLv3)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Ana işletim sistemini bozmadan bilgisayarının içinde Ubuntu Linux, Windows Server veya istemci işletim sistemleri çalıştırmanı sağlayan sanallaştırma yazılımı.",
    subjects: [
      "Sunucu İşletim Sistemleri",
      "Bilişim Teknolojilerinin Temelleri",
      "Ağ Sistemleri ve Yönlendirme",
      "Ağ Projesi",
    ],
    officialUrl: "https://www.virtualbox.org/wiki/Downloads",
    officialDomain: "virtualbox.org",
    setupSteps: [
      "Platform paketlerinden kendi işletim sistemine uygun kurucuyu indir ve yükle (kurulumda ağ bağlantısı birkaç saniye kesilip geri gelebilir).",
      "64-bit sanal makine seçenekleri görünmüyorsa BIOS/UEFI menüsünden Intel VT-x veya AMD-V (SVM) sanallaştırma özelliğini aç.",
      "Sanal makineye ana bilgisayarın RAM'inin en fazla yarısını ayır (örneğin 8 GB RAM'li PC'de 2-3 GB).",
      "Büyük sistem değişikliklerinden önce Anlık Görüntü (Snapshot) al; bir ayar bozulursa saniyeler içinde geri dönebilirsin.",
    ],
  },

  // --- VERİ TABANI ---
  {
    id: "sql-server-ssms",
    name: "SQL Server Express & SSMS",
    vendor: "Microsoft",
    category: "veritabani",
    grades: [11, 12],
    licenseBadge: "Ücretsiz (Express + SSMS)",
    platforms: "Windows",
    summary:
      "İlişkisel veri tabanı derslerinin temel motoru SQL Server Express ile tabloları, ilişkileri ve T-SQL sorgularını yönetmeni sağlayan SSMS yönetim arayüzü.",
    subjects: [
      "Veri Tabanı",
      "Nesne Tabanlı Programlama",
      "Web Programcılığı",
    ],
    officialUrl:
      "https://www.microsoft.com/en-us/sql-server/sql-server-downloads",
    officialDomain: "microsoft.com",
    secondaryLink: {
      label: "SSMS Resmi İndirme",
      url: "https://learn.microsoft.com/en-us/ssms/download-sql-server-management-studio-ssms",
    },
    setupSteps: [
      "Önce SQL Server Express kurucusunu indirip çalıştır ve hızlı kurulum için 'Basic (Temel)' seçeneğini seç.",
      "Kurulum tamamlanınca ekranda çıkan 'Install SSMS' düğmesiyle veya yukarıdaki resmi bağlantıdan SQL Server Management Studio'yu ayrıca kur.",
      "SSMS ilk açıldığında Server Name alanına '.\\SQLEXPRESS' (veya 'localhost\\SQLEXPRESS'), Authentication kısmına 'Windows Authentication' seçip bağlan.",
      "Sertifika uyarısı çıkarsa bağlantı penceresindeki 'Trust server certificate' kutusunu işaretle.",
    ],
  },
  {
    id: "mysql-workbench",
    name: "MySQL / Workbench",
    vendor: "Oracle / MySQL",
    category: "veritabani",
    grades: [11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (GPLv2)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Açık kaynaklı MySQL ilişkisel veri tabanı motoru ve ER diyagramı çizme, tablo tasarlama, SQL sorgusu çalıştırma arayüzü MySQL Workbench.",
    subjects: [
      "Veri Tabanı",
      "Web Tabanlı Uygulama Geliştirme",
      "Web Programcılığı",
    ],
    officialUrl: "https://dev.mysql.com/downloads/workbench/",
    officialDomain: "dev.mysql.com",
    setupSteps: [
      "İndirme ekranında hesap oluşturma sorulursa alttaki 'No thanks, just start my download.' bağlantısına tıklayarak giriş yapmadan indir.",
      "Bilgisayarında MySQL sunucusu kurulu değilse Windows için MySQL Installer (Community) paketinden hem MySQL Server hem Workbench'i birlikte seç.",
      "Kurulum sırasında belirlediğin 'root' parolasını güvenli bir yere not et; yerel port varsayılan olarak 3306 kalabilir.",
      "Workbench açılınca yerel bağlantıya gir ve ilk 'CREATE DATABASE okul;' sorgunu Ctrl+Enter ile dene.",
    ],
  },
  {
    id: "xampp",
    name: "XAMPP",
    vendor: "Apache Friends",
    category: "veritabani",
    grades: [11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (GPL)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Apache web sunucusu, MariaDB (MySQL uyumlu), PHP ve phpMyAdmin'i tek pakette toplayan yerel sunucu ortamı. PHP ve veri tabanı projelerini hızla çalıştırır.",
    subjects: [
      "Web Tabanlı Uygulama Geliştirme",
      "Veri Tabanı",
      "Web Tabanlı İçerik Yönetimi",
    ],
    officialUrl: "https://www.apachefriends.org/download.html",
    officialDomain: "apachefriends.org",
    setupSteps: [
      "Windows yazma izni sorunları yaşamamak için Program Files yerine varsayılan 'C:\\xampp' klasörüne kur.",
      "XAMPP Control Panel'i açıp Apache ve MySQL servislerini 'Start' ile başlat; yeşil yandığında tarayıcıda 'http://localhost/phpmyadmin' adresini aç.",
      "Port Çakışması Notu: Apache başlamazsa 80 portu başka bir uygulama tarafından kullanılıyordur. Apache -> Config -> httpd.conf içinde 'Listen 80' satırını 'Listen 8080' yapıp 'http://localhost:8080' adresinden bağlanabilirsin.",
      "PHP proje klasörlerini 'C:\\xampp\\htdocs\\' içine yerleştir.",
    ],
  },
  {
    id: "sqlite-browser",
    name: "DB Browser for SQLite",
    vendor: "DB4S Topluluğu",
    category: "veritabani",
    grades: [10, 11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (MPLv2 / GPLv3)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Sunucu servisi gerektirmeyen tek dosyalık SQLite (.db) veri tabanlarını oluşturmak, verileri incelemek ve SQL pratiği yapmak için hafif görsel araç.",
    subjects: [
      "Veri Tabanı",
      "Mobil Uygulamalar",
      "Programlama Temelleri",
    ],
    officialUrl: "https://sqlitebrowser.org/dl/",
    officialDomain: "sqlitebrowser.org",
    setupSteps: [
      "Okul bilgisayarında kurulum yetkin yoksa indirme sayfasındaki 'ZIP (no installer)' taşınabilir sürümünü indirip doğrudan çalıştırabilirsin.",
      "Açılışta 'Yeni Veritabanı' düğmesiyle .db dosyanı oluştur, ardından görsel arayüzden tablolarını ekle.",
      "'SQL Çalıştır' sekmesinde SELECT, INSERT, UPDATE ve JOIN sorgularını anında test et.",
      "Veri tabanındaki değişikliklerin dosyaya kalıcı yazılması için üst çubuktaki 'Değişiklikleri Yaz (Write Changes)' butonuna basmayı unutma.",
    ],
  },

  // --- DONANIM & IOT ---
  {
    id: "arduino-ide",
    name: "Arduino IDE",
    vendor: "Arduino",
    category: "donanim",
    grades: [9, 10, 11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (AGPLv3)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Arduino Uno, Nano ve ESP32 gibi mikrodenetleyici kartlarına C/C++ kodu yazmak, derlemek, seri porttan veri okumak ve karta yüklemek için resmi geliştirme ortamı.",
    subjects: [
      "Robotik Kodlama",
      "Elektronik Uygulamaları",
      "Mikrodenetleyici",
    ],
    officialUrl: "https://www.arduino.cc/en/software",
    officialDomain: "arduino.cc",
    setupSteps: [
      "Resmi siteden Arduino IDE 2.x sürümünü seç; bağış ekranında 'Just Download' düğmesiyle ücretsiz indirebilirsin.",
      "Kartını USB ile bağladıktan sonra Araçlar -> Kart bölümünden kart modelini (örn. Arduino Uno) ve Port bölümünden ilgili COM portunu seç.",
      "Klon kartlarda COM portu görünmezse kartın USB dönüştürücüsüne uygun CH340 sürücüsünün kurulu olup olmadığını Aygıt Yöneticisi'nden kontrol et.",
      "İlk kontrol için Dosya -> Örnekler -> 01.Basics -> Blink örneğini karta yükleyip yerleşik LED'in yanıp söndüğünü doğrula.",
    ],
  },
  {
    id: "tinkercad",
    name: "Tinkercad",
    vendor: "Autodesk",
    category: "donanim",
    grades: [9, 10, 11, 12],
    licenseBadge: "Ücretsiz (Tarayıcı Tabanlı · Kurulumsuz)",
    platforms: "Web (Chrome · Edge · Firefox)",
    summary:
      "Fiziksel devre elemanı olmadan tarayıcıda Arduino, breadboard, sensör ve motor devrelerini bağlayıp canlı simüle etmeni ve 3B modeller tasarlamanı sağlayan platform.",
    subjects: [
      "Robotik Kodlama",
      "Elektronik Uygulamaları",
      "Mikrodenetleyici",
    ],
    officialUrl: "https://www.tinkercad.com/",
    officialDomain: "tinkercad.com",
    setupSteps: [
      "Bilgisayara hiçbir şey kurman gerekmez; tarayıcıdan resmi siteye girip ücretsiz kişisel hesapla veya öğretmenin verdiği Sınıf Kodu ile oturum aç.",
      "Sol menüden Devreler (Circuits) -> Yeni Oluştur yolunu izle.",
      "Sağ panelden Arduino Uno R3, breadboard, LED ve 220 Ohm direnç ekleyip kabloları bağla (dirençsiz LED bağlarsan simülasyon akım uyarısı verir).",
      "Sağ üstteki Kod (Code) panelini 'Metin (Text)' moduna geçirerek gerçek Arduino C++ kodunu yaz ve 'Simülasyonu Başlat' ile canlı test et.",
    ],
  },

  // --- TASARIM & OYUN ---
  {
    id: "unity-hub",
    name: "Unity Hub",
    vendor: "Unity Technologies",
    category: "tasarim",
    grades: [11, 12],
    licenseBadge: "Ücretsiz (Personal / Öğrenci Planı)",
    platforms: "Windows · macOS · Linux",
    summary:
      "2B ve 3B oyun geliştirme motoru Unity'nin sürüm ve proje yöneticisi. C# betikleriyle masaüstü, mobil ve tarayıcı oyunları üretmek için kullanılır.",
    subjects: [
      "Oyun Programlama (Kod Tabanlı)",
      "Oyun Programlama (Blueprint)",
      "Grafik ve Canlandırma",
      "Yazılım Projesi",
    ],
    officialUrl: "https://unity.com/download",
    officialDomain: "unity.com",
    setupSteps: [
      "Önce Unity Hub'ı indirip kur, ücretsiz hesapla giriş yap ve Personal (Ücretsiz) lisansı etkinleştir.",
      "Installs -> Install Editor menüsünden derslerde kararlılık için önerilen güncel LTS (Long Term Support) sürümünü yükle.",
      "Kurulum modüllerinde C# kod düzenleme için Visual Studio Community (veya VS Code) ve istersen WebGL / Android Build Support ekle.",
      "Proje klasörü oluştururken Türkçe karakter ve boşluk içermeyen bir yol seç (örneğin C:\\UnityProjeleri\\IlkOyun).",
    ],
  },
  {
    id: "blender",
    name: "Blender",
    vendor: "Blender Foundation",
    category: "tasarim",
    grades: [11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (GPLv3)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Profesyonel 3B modelleme, kaplama, iskeletleme, animasyon ve render yazılımı. Oyun karakterleri, sahneler ve 3B canlandırma projeleri için güçlü açık kaynak araç.",
    subjects: [
      "Grafik ve Canlandırma",
      "Dijital Tasarım",
      "Oyun Programlama",
    ],
    officialUrl: "https://www.blender.org/download/",
    officialDomain: "blender.org",
    setupSteps: [
      "Resmi siteden güncel kararlı sürümü veya uzun destekli LTS sürümünü indirip kur.",
      "İlk açılışta Edit -> Preferences -> System ekranından ekran kartın destekliyorsa CUDA / OptiX / HIP donanım hızlandırmasını aç.",
      "Dizüstü touchpad veya 2 tuşlu fare kullanıyorsan Input -> 'Emulate 3 Button Mouse' seçeneğini işaretle.",
      "İlk alıştırma olarak temel kısayolları dene: G (Taşı), R (Döndür), S (Ölçekle) ve Tab (Object / Edit Mod geçişi).",
    ],
  },
  {
    id: "figma",
    name: "Figma",
    vendor: "Figma",
    category: "tasarim",
    grades: [10, 11, 12],
    licenseBadge: "Ücretsiz (Starter + Öğrenci Education Planı)",
    platforms: "Web · Windows · macOS",
    summary:
      "Web siteleri ve mobil uygulamalar için arayüz (UI/UX) tasarımı, bileşen sistemi ve tıklanabilir prototip hazırlamaya yarayan bulut tabanlı vektör tasarım aracı.",
    subjects: [
      "Web Tabanlı Uygulama Geliştirme",
      "Dijital Tasarım",
      "Mobil Uygulamalar",
      "Grafik ve Canlandırma",
    ],
    officialUrl: "https://www.figma.com/downloads/",
    officialDomain: "figma.com",
    setupSteps: [
      "İstersen masaüstü uygulamasını indir ya da hiç kurulum yapmadan doğrudan tarayıcıda (figma.com) çalış.",
      "Öğrenci belgenle Figma for Education planına başvurarak gelişmiş takım ve kütüphane özelliklerini ücretsiz açabilirsin.",
      "F tuşuyla ekran çerçevesi (Frame) oluştur ve Shift+A ile Auto Layout kullanarak CSS Flexbox mantığında düzenli arayüzler tasarla.",
      "Koda geçerken sağ paneldeki piksel, boşluk ve yazı tipi değerlerini doğrudan CSS dosyana aktar.",
    ],
  },
  {
    id: "gimp",
    name: "GIMP",
    vendor: "The GIMP Team",
    category: "tasarim",
    grades: [10, 11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (GPLv3)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Katmanlı görsel düzenleme, fotoğraf rötuşu, arka plan temizleme ve web grafikleri hazırlama için açık kaynak piksel (raster) grafik editörü.",
    subjects: [
      "Grafik ve Canlandırma",
      "Dijital Tasarım",
      "Web Tabanlı Uygulama Geliştirme",
      "Sosyal Medya",
    ],
    officialUrl: "https://www.gimp.org/downloads/",
    officialDomain: "gimp.org",
    setupSteps: [
      "Resmi sitedeki 'Download GIMP directly' düğmesini kullan; arama motorlarındaki reklamlı indirme sitelerinden uzak dur.",
      "İlk açılışta araç panelleri ayrı pencerelerde görünürse Pencereler -> 'Tek Pencere Kipi (Single-Window Mode)' seçeneğini işaretle.",
      "Katmanlı proje dosyanı kaybetmemek için .xcf biçiminde Kaydet; ödev veya web yayını için Dosya -> Dışa Aktar (Export As) ile .png / .jpg al.",
    ],
  },
  {
    id: "inkscape",
    name: "Inkscape",
    vendor: "Inkscape Project",
    category: "tasarim",
    grades: [10, 11, 12],
    licenseBadge: "Ücretsiz · Açık Kaynak (GPLv2+)",
    platforms: "Windows · macOS · Linux",
    summary:
      "Logo, simge (ikon), afiş ve yakınlaştırıldığında bozulmayan SVG vektör çizimleri üretmek için açık kaynak profesyonel vektör grafik editörü.",
    subjects: [
      "Grafik ve Canlandırma",
      "Dijital Tasarım",
      "Web Tabanlı Uygulama Geliştirme",
    ],
    officialUrl: "https://inkscape.org/release/",
    officialDomain: "inkscape.org",
    setupSteps: [
      "Resmi sürüm sayfasından işletim sistemine uygun güncel kurucuyu indirip kur.",
      "İlk açılış sihirbazında arayüz görünümünü ve klavye kısayol düzenini seçip 'Kaydet' düğmesine bas.",
      "Web projelerine ekleyeceğin ikonları Dosya -> Farklı Kaydet -> 'Eniyilenmiş SVG (Optimized SVG)' formatında kaydederek dosya boyutunu küçült.",
      "Bezier kalem (B) ve Yol -> Birleştir / Fark komutlarıyla temiz geometrik logolar çizmeye başla.",
    ],
  },
];

export function SoftwareGuideView({
  selectedGrade: initialGrade,
  onNavigate,
}: SoftwareGuideViewProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<
    SoftwareCategoryId | "ALL"
  >("ALL");
  const [gradeFilter, setGradeFilter] = useState<number | "ALL">("ALL");
  const [openGuides, setOpenGuides] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleGuide = (id: string) => {
    setOpenGuides((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyCommand = async (id: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 1800);
    } catch {
      // Clipboard API unavailable in some non-secure contexts
    }
  };

  // Pre-category filtering (search + grade) to show accurate category counts
  const gradeAndSearchList = useMemo(() => {
    const normQ = normalizeTurkish(query);
    return SOFTWARE_LIST.filter((item) => {
      if (gradeFilter !== "ALL" && !item.grades.includes(gradeFilter)) {
        return false;
      }
      if (!normQ) return true;
      const catLabel = CATEGORY_MAP.get(item.category)?.label ?? "";
      return (
        normalizeTurkish(item.name).includes(normQ) ||
        normalizeTurkish(item.vendor).includes(normQ) ||
        normalizeTurkish(item.summary).includes(normQ) ||
        normalizeTurkish(item.licenseBadge).includes(normQ) ||
        normalizeTurkish(catLabel).includes(normQ) ||
        item.subjects.some((s) => normalizeTurkish(s).includes(normQ)) ||
        item.setupSteps.some((step) => normalizeTurkish(step).includes(normQ))
      );
    });
  }, [query, gradeFilter]);

  const categoryCounts = useMemo(() => {
    const map = new Map<SoftwareCategoryId, number>();
    for (const item of gradeAndSearchList) {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    }
    return map;
  }, [gradeAndSearchList]);

  const filteredList = useMemo(() => {
    if (activeCategory === "ALL") return gradeAndSearchList;
    return gradeAndSearchList.filter(
      (item) => item.category === activeCategory
    );
  }, [gradeAndSearchList, activeCategory]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    activeCategory !== "ALL" ||
    gradeFilter !== "ALL";

  const resetFilters = () => {
    setQuery("");
    setActiveCategory("ALL");
    setGradeFilter("ALL");
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Top back bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ kind: "home" })}
          className="pressable btn-subtle inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kampüse dön</span>
        </button>

        {typeof initialGrade === "number" && (
          <button
            type="button"
            onClick={() =>
              setGradeFilter((prev) =>
                prev === initialGrade ? "ALL" : initialGrade
              )
            }
            className={`pressable px-3 py-1.5 text-xs font-bold ${
              gradeFilter === initialGrade ? "btn-ink" : "btn-subtle"
            }`}
          >
            {gradeFilter === initialGrade
              ? `${initialGrade}. Sınıf Filtresi Açık (Tümü için tıkla)`
              : `Sadece ${initialGrade}. Sınıf Programlarını Göster`}
          </button>
        )}
      </div>

      {/* Header */}
      <header
        className="mb-6 border-b pb-6"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-2">
            <div
              className="inline-flex items-center gap-1.5 text-xs font-bold"
              style={{ color: "var(--ink-muted)" }}
            >
              <Package className="h-4 w-4" />
              <span>MTAL 9–12. Sınıf Bilişim · {SOFTWARE_LIST.length} Temel Araç</span>
            </div>
            <h1 className="text-3xl tracking-tight sm:text-4xl">
              <span className="brand-light">Programlar &amp; </span>
              <span className="brand-emphasis">Resmi İndirme Kılavuzu</span>
            </h1>
            <p
              className="prose-measure text-sm sm:text-base"
              style={{ color: "var(--ink-secondary)" }}
            >
              Atölye derslerinde ve evde kullandığın tüm temel Bilişim
              programları tek listede. Her kartta yalnızca geliştiricinin %100
              resmi adresi ve adım adım kurulum notları yer alır.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div>
              <div className="text-2xl font-extrabold tabular-nums">
                {filteredList.length}
              </div>
              <div style={{ color: "var(--ink-muted)" }}>Gösterilen araç</div>
            </div>
            <div
              className="h-8 w-px"
              style={{ backgroundColor: "var(--border-hairline)" }}
              aria-hidden="true"
            />
            <div>
              <div className="text-2xl font-extrabold tabular-nums">
                {CATEGORIES.length}
              </div>
              <div style={{ color: "var(--ink-muted)" }}>Kategori</div>
            </div>
          </div>
        </div>
      </header>

      {/* Safe download notice */}
      <section
        aria-label="Güvenli indirme uyarısı"
        className="mb-6 flex items-start gap-3 border-l-4 p-4 text-xs sm:text-sm"
        style={{
          borderColor: "var(--border-strong)",
          backgroundColor: "var(--surface-subtle)",
          color: "var(--ink-secondary)",
        }}
      >
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0"
          style={{ color: "var(--ink-primary)" }}
        />
        <p className="leading-relaxed">
          <strong style={{ color: "var(--ink-primary)" }}>
            Güvenli İndirme Kuralı:
          </strong>{" "}
          Aşağıdaki tüm bağlantılar doğrudan yazılımın resmi geliştirici
          sitesine gider. Arama motorlarında en üstte çıkan reklamlı veya
          "hızlı indir" yazan üçüncü parti sitelerden kurulum dosyası indirme.
        </p>
      </section>

      {/* Search + Grade filter + Category tabs */}
      <section aria-label="Program filtreleme" className="mb-6 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          {/* Search box */}
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
              style={{ color: "var(--ink-muted)" }}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Program, ders, kategori veya kurulum adımı ara (örn. Python, PATH, SQL, Ağ)..."
              aria-label="Program veya ders ara"
              className="w-full border py-2.5 pr-9 pl-9 text-sm outline-none"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-page)",
                color: "var(--ink-primary)",
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="pressable absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center"
                aria-label="Aramayı temizle"
                style={{ color: "var(--ink-muted)" }}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Grade filter */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Sınıf filtresi"
          >
            {(["ALL", 9, 10, 11, 12] as const).map((g) => {
              const active = gradeFilter === g;
              return (
                <button
                  key={String(g)}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`pressable px-3 py-2 text-xs font-bold tabular-nums ${
                    active ? "btn-ink" : "btn-subtle"
                  }`}
                  aria-pressed={active}
                >
                  {g === "ALL" ? "Tüm Sınıflar" : `${g}. Sınıf`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category pills */}
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Kategori filtresi"
        >
          <button
            type="button"
            onClick={() => setActiveCategory("ALL")}
            className={`pressable inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold ${
              activeCategory === "ALL" ? "btn-ink" : "btn-subtle"
            }`}
            aria-pressed={activeCategory === "ALL"}
          >
            <span>Tümü</span>
            <span className="tabular-nums opacity-75">
              ({gradeAndSearchList.length})
            </span>
          </button>

          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = activeCategory === cat.id;
            const count = categoryCounts.get(cat.id) ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`pressable inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold ${
                  active ? "btn-ink" : "btn-subtle"
                }`}
                aria-pressed={active}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{cat.label}</span>
                <span className="tabular-nums opacity-75">({count})</span>
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="pressable ml-auto text-xs font-bold underline underline-offset-4"
              style={{ color: "var(--ink-secondary)" }}
            >
              Filtreleri sıfırla
            </button>
          )}
        </div>
      </section>

      {/* Cards grid */}
      {filteredList.length === 0 ? (
        <section
          className="surface-card flex flex-col items-center justify-center px-6 py-14 text-center"
        >
          <Package
            className="mb-3 h-8 w-8"
            style={{ color: "var(--ink-muted)" }}
          />
          <h2 className="text-base font-extrabold">
            Bu filtreyle eşleşen program bulunamadı
          </h2>
          <p
            className="mt-1 text-xs sm:text-sm"
            style={{ color: "var(--ink-secondary)" }}
          >
            Arama kelimesini değiştirebilir veya sınıf/kategori filtrelerini
            temizleyebilirsin.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="pressable btn-ink mt-4 px-4 py-2 text-xs font-bold"
          >
            Tüm programları göster
          </button>
        </section>
      ) : (
        <section
          aria-label="Program listesi"
          className="grid grid-cols-1 gap-4 lg:grid-cols-2"
        >
          {filteredList.map((item) => {
            const cat = CATEGORY_MAP.get(item.category);
            const CatIcon = cat?.icon ?? Package;
            const isOpen = Boolean(openGuides[item.id]);
            const guidePanelId = `setup-guide-${item.id}`;

            return (
              <article
                key={item.id}
                className="surface-card flex flex-col justify-between p-5"
              >
                <div className="space-y-4">
                  {/* Top meta row */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center border"
                        style={{
                          borderColor: "var(--border-strong)",
                          backgroundColor: "var(--surface-subtle)",
                          color: "var(--ink-primary)",
                        }}
                        aria-hidden="true"
                      >
                        <CatIcon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-base font-extrabold leading-snug tracking-tight sm:text-lg">
                          {item.name}
                        </h2>
                        <p
                          className="text-xs font-medium"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          {item.vendor} · {item.platforms}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="border px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          borderColor: "var(--border-hairline)",
                          backgroundColor: "var(--surface-subtle)",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        {cat?.label}
                      </span>
                      <span
                        className="border px-2 py-0.5 text-[11px] font-bold tabular-nums"
                        style={{
                          borderColor: "var(--border-strong)",
                          backgroundColor: "var(--surface-page)",
                          color: "var(--ink-primary)",
                        }}
                      >
                        {item.grades.join(", ")}. Sınıf
                      </span>
                    </div>
                  </div>

                  {/* Description */}
                  <p
                    className="text-xs leading-relaxed sm:text-sm"
                    style={{ color: "var(--ink-secondary)" }}
                  >
                    {item.summary}
                  </p>

                  {/* License badge & Subjects */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="inline-flex items-center px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: "var(--inv-bg)",
                          color: "var(--inv-ink)",
                        }}
                      >
                        {item.licenseBadge}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        Dersler:
                      </span>
                      {item.subjects.map((subj) => (
                        <span
                          key={subj}
                          className="border px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            borderColor: "var(--border-hairline)",
                            backgroundColor: "var(--surface-subtle)",
                            color: "var(--ink-primary)",
                          }}
                        >
                          {subj}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Actions + Expandable Setup Guide */}
                <div
                  className="mt-5 space-y-3 border-t pt-4"
                  style={{ borderColor: "var(--border-hairline)" }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={item.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pressable btn-ink inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
                    >
                      <span>Resmi İndirme ({item.officialDomain})</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>

                    {item.secondaryLink && (
                      <a
                        href={item.secondaryLink.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pressable btn-outline inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold"
                      >
                        <span>{item.secondaryLink.label}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleGuide(item.id)}
                      aria-expanded={isOpen}
                      aria-controls={guidePanelId}
                      className="pressable btn-subtle ml-auto inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold"
                    >
                      <Wrench className="h-3.5 w-3.5 shrink-0" />
                      <span>Kurulum &amp; İlk Ayar</span>
                      {isOpen ? (
                        <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                      )}
                    </button>
                  </div>

                  {isOpen && (
                    <div
                      id={guidePanelId}
                      className="space-y-3 border p-4"
                      style={{
                        borderColor: "var(--border-strong)",
                        backgroundColor: "var(--surface-subtle)",
                      }}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <Wrench className="h-3.5 w-3.5 shrink-0" />
                        <span>Kurulum &amp; İlk Ayar Kılavuzu</span>
                      </div>

                      <ol
                        className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed"
                        style={{ color: "var(--ink-secondary)" }}
                      >
                        {item.setupSteps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>

                      {item.verifyCommand && (
                        <div className="space-y-1.5 pt-1">
                          <div
                            className="flex items-center justify-between text-[11px] font-bold"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            <span className="inline-flex items-center gap-1">
                              <Terminal className="h-3 w-3" />
                              <span>Hızlı Terminal Komutu</span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyCommand(
                                  item.id,
                                  item.verifyCommand!
                                )
                              }
                              className="pressable inline-flex items-center gap-1 font-bold"
                              style={{ color: "var(--ink-primary)" }}
                            >
                              {copiedId === item.id ? (
                                <>
                                  <Check className="h-3 w-3" />
                                  <span>Kopyalandı</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  <span>Kopyala</span>
                                </>
                              )}
                            </button>
                          </div>
                          <pre
                            className="font-mono-code overflow-x-auto border px-3 py-2 text-[11px] leading-relaxed"
                            style={{
                              borderColor: "var(--border-hairline)",
                              backgroundColor: "var(--surface-page)",
                              color: "var(--ink-primary)",
                            }}
                          >
                            <code>{item.verifyCommand}</code>
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
