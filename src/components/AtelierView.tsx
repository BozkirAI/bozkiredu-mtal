import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Binary,
  Code2,
  Database,
  Download,
  Network,
  Play,
  RotateCcw,
} from "lucide-react";
import type { AppRoute } from "../lib/router";

interface AtelierViewProps {
  onNavigate: (route: AppRoute) => void;
}

type AtelierTab = "web" | "sql" | "calc";

const WEB_PRESETS = [
  {
    id: "card",
    label: "1. Web Kartı",
    html: `<div class="kart">\n  <span class="rozet">MTAL Bilişim</span>\n  <h1>Merhaba BozkırEdu</h1>\n  <p>HTML ve CSS ile modern bir öğrenci kartı tasarlıyoruz.</p>\n  <button id="btn">Tıkla (0)</button>\n</div>`,
    css: `body {\n  font-family: system-ui, sans-serif;\n  padding: 24px;\n  background: #f5f5f5;\n}\n.kart {\n  max-width: 360px;\n  background: #fff;\n  border: 2px solid #000;\n  padding: 20px;\n}\n.rozet {\n  display: inline-block;\n  background: #000;\n  color: #fff;\n  font-size: 12px;\n  font-weight: 700;\n  padding: 3px 8px;\n}\nbutton {\n  margin-top: 12px;\n  background: #000;\n  color: #fff;\n  border: none;\n  padding: 8px 14px;\n  font-weight: 700;\n  cursor: pointer;\n}`,
    js: `let sayac = 0;\nconst btn = document.getElementById("btn");\nbtn.addEventListener("click", () => {\n  sayac += 1;\n  btn.textContent = "Tıkla (" + sayac + ")";\n});`,
  },
  {
    id: "calc",
    label: "2. Ortalama Hesapla (JS)",
    html: `<div class="kutu">\n  <h2>Yazılı Ortalama Hesaplayıcı</h2>\n  <input id="n1" type="number" value="75" placeholder="1. Yazılı" />\n  <input id="n2" type="number" value="85" placeholder="2. Yazılı" />\n  <button onclick="hesapla()">Hesapla</button>\n  <p id="sonuc">Sonuç burada görünür.</p>\n</div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 20px; }\n.kutu { max-width: 340px; border: 2px solid #000; padding: 18px; display: grid; gap: 10px; }\ninput, button { padding: 8px; border: 1px solid #000; font-size: 14px; }\nbutton { background: #000; color: #fff; font-weight: 700; cursor: pointer; }`,
    js: `function hesapla() {\n  const a = Number(document.getElementById("n1").value);\n  const b = Number(document.getElementById("n2").value);\n  const ort = ((a + b) / 2).toFixed(1);\n  const durum = ort >= 50 ? "GEÇTİ" : "KALDI";\n  document.getElementById("sonuc").textContent = "Ortalama: " + ort + " (" + durum + ")";\n}`,
  },
  {
    id: "flex",
    label: "3. Flexbox Izgara",
    html: `<div class="izgara">\n  <div class="oge">01 · HTML</div>\n  <div class="oge">02 · CSS</div>\n  <div class="oge">03 · JS</div>\n  <div class="oge">04 · SQL</div>\n</div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 20px; }\n.izgara {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 12px;\n}\n.oge {\n  flex: 1 1 140px;\n  border: 2px solid #000;\n  padding: 20px;\n  font-weight: 800;\n  text-align: center;\n}`,
    js: `// Flexbox yerleşimi yalnızca CSS ile çalışır.`,
  },
];

// Built-in MTAL relational sample tables for the in-browser SQL playground
type SqlRow = Record<string, string | number>;
const SQL_TABLES: Record<string, SqlRow[]> = {
  ogrenciler: [
    { id: 101, ad: "Deniz", soyad: "Yılmaz", sinif: 10, dal: "Yazılım", ortalama: 88 },
    { id: 102, ad: "Ahmet", soyad: "Kaya", sinif: 10, dal: "Ağ İşletmenliği", ortalama: 74 },
    { id: 103, ad: "Zeynep", soyad: "Demir", sinif: 11, dal: "Yazılım", ortalama: 94 },
    { id: 104, ad: "Emre", soyad: "Şahin", sinif: 9, dal: "Bilişim", ortalama: 67 },
    { id: 105, ad: "Ayşe", soyad: "Çelik", sinif: 11, dal: "Ağ İşletmenliği", ortalama: 91 },
    { id: 106, ad: "Kerem", soyad: "Arslan", sinif: 12, dal: "Yazılım", ortalama: 82 },
    { id: 107, ad: "Elif", soyad: "Koç", sinif: 10, dal: "Yazılım", ortalama: 96 },
  ],
  dersler: [
    { kod: "PT9", ad: "Programlama Temelleri", sinif: 9, saat: 4 },
    { kod: "BTT9", ad: "Bilişim Teknolojileri Temelleri", sinif: 9, saat: 3 },
    { kod: "NTP10", ad: "Nesne Tabanlı Programlama", sinif: 10, saat: 6 },
    { kod: "WEB10", ad: "Web Tabanlı Uygulama Geliştirme", sinif: 10, saat: 6 },
    { kod: "VT11", ad: "Veri Tabanı", sinif: 11, saat: 4 },
    { kod: "MOB11", ad: "Mobil Uygulamalar", sinif: 11, saat: 5 },
  ],
  notlar: [
    { ogrenci_id: 101, ders: "NTP10", yazili1: 85, yazili2: 91 },
    { ogrenci_id: 102, ders: "NTP10", yazili1: 70, yazili2: 78 },
    { ogrenci_id: 103, ders: "VT11", yazili1: 92, yazili2: 96 },
    { ogrenci_id: 105, ders: "VT11", yazili1: 88, yazili2: 94 },
    { ogrenci_id: 107, ders: "WEB10", yazili1: 95, yazili2: 97 },
  ],
};

const SQL_EXAMPLES = [
  "SELECT * FROM ogrenciler WHERE ortalama >= 85 ORDER BY ortalama DESC;",
  "SELECT ad, soyad, dal, ortalama FROM ogrenciler WHERE sinif = 10;",
  "SELECT * FROM ogrenciler WHERE ad LIKE 'A%';",
  "SELECT COUNT(*) FROM ogrenciler WHERE dal = 'Yazılım';",
  "SELECT kod, ad, saat FROM dersler ORDER BY saat DESC LIMIT 3;",
];

function executeMiniSql(rawQuery: string): {
  columns: string[];
  rows: SqlRow[];
  error?: string;
} {
  if (rawQuery.length > 500) {
    return {
      columns: [],
      rows: [],
      error: "Sorgu çok uzun (maksimum 500 karakter).",
    };
  }
  const query = rawQuery.trim().replace(/;+$/, "").replace(/\s+/g, " ");
  if (!query) return { columns: [], rows: [], error: "Lütfen bir SQL sorgusu yaz." };

  const match = query.match(
    /^SELECT\s+(.+?)\s+FROM\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+WHERE\s+(.+?))?(?:\s+ORDER\s+BY\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i
  );

  if (!match) {
    return {
      columns: [],
      rows: [],
      error:
        "Sorgu sözdizimi tanınamadı. Desteklenen biçim: SELECT ... FROM tablo [WHERE koşul] [ORDER BY sütun ASC|DESC] [LIMIT sayı]",
    };
  }

  const [, selectPart, tableRaw, wherePart, orderCol, orderDir, limitRaw] =
    match;
  const tableName = tableRaw.toLowerCase();
  if (!Object.hasOwn(SQL_TABLES, tableName)) {
    return {
      columns: [],
      rows: [],
      error: `Tablo bulunamadı: "${tableRaw}". Mevcut tablolar: ${Object.keys(SQL_TABLES).join(", ")}`,
    };
  }
  const source = SQL_TABLES[tableName];

  let rows = [...source];

  // WHERE evaluation (supports AND, =, !=, <>, >=, <=, >, <, LIKE)
  if (wherePart) {
    const conditions = wherePart.split(/\s+AND\s+/i);
    for (const cond of conditions) {
      const cMatch = cond
        .trim()
        .match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*(=|!=|<>|>=|<=|>|<|LIKE)\s*(.+)$/i);
      if (!cMatch) {
        return {
          columns: [],
          rows: [],
          error: `WHERE koşulu çözümlenemedi: "${cond}"`,
        };
      }
      const [, col, opRaw, valRaw] = cMatch;
      const op = opRaw.toUpperCase();
      const cleanedVal = valRaw.trim().replace(/^['"]|['"]$/g, "");
      const numVal = Number(cleanedVal);
      const isNum = cleanedVal !== "" && !Number.isNaN(numVal);

      rows = rows.filter((row) => {
        if (!Object.hasOwn(row, col)) return false;
        const cell = row[col];
        if (cell === undefined) return false;
        if (op === "LIKE") {
          // Collapse consecutive '%' wildcards to prevent catastrophic regex backtracking (ReDoS)
          const pattern = cleanedVal
            .slice(0, 80)
            .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
            .replace(/%+/g, ".*")
            .replace(/_/g, ".");
          return new RegExp(`^${pattern}$`, "i").test(String(cell));
        }
        if (typeof cell === "number" && isNum) {
          if (op === "=") return cell === numVal;
          if (op === "!=" || op === "<>") return cell !== numVal;
          if (op === ">") return cell > numVal;
          if (op === ">=") return cell >= numVal;
          if (op === "<") return cell < numVal;
          if (op === "<=") return cell <= numVal;
        }
        const sCell = String(cell).toLocaleLowerCase("tr-TR");
        const sVal = cleanedVal.toLocaleLowerCase("tr-TR");
        if (op === "=") return sCell === sVal;
        if (op === "!=" || op === "<>") return sCell !== sVal;
        if (op === ">") return sCell > sVal;
        if (op === ">=") return sCell >= sVal;
        if (op === "<") return sCell < sVal;
        if (op === "<=") return sCell <= sVal;
        return false;
      });
    }
  }

  // ORDER BY
  if (orderCol) {
    const dir = (orderDir ?? "ASC").toUpperCase() === "DESC" ? -1 : 1;
    rows.sort((a, b) => {
      const av = a[orderCol];
      const bv = b[orderCol];
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * dir;
      }
      return String(av ?? "").localeCompare(String(bv ?? ""), "tr-TR") * dir;
    });
  }

  // LIMIT
  if (limitRaw) {
    rows = rows.slice(0, Number(limitRaw));
  }

  // COUNT(*)
  if (/^COUNT\s*\(\s*\*\s*\)$/i.test(selectPart.trim())) {
    return {
      columns: ["COUNT(*)"],
      rows: [{ "COUNT(*)": rows.length }],
    };
  }

  const allCols = Object.keys(source[0] ?? {});
  const columns =
    selectPart.trim() === "*"
      ? allCols
      : selectPart
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean);

  for (const col of columns) {
    if (!allCols.includes(col)) {
      return {
        columns: [],
        rows: [],
        error: `"${tableName}" tablosunda "${col}" sütunu yok. Sütunlar: ${allCols.join(", ")}`,
      };
    }
  }

  const projected = rows.map((r) => {
    const out: SqlRow = {};
    for (const c of columns) out[c] = r[c];
    return out;
  });

  return { columns, rows: projected };
}

function ipToInt(ip: string): number | null {
  const parts = ip.trim().split(".");
  if (parts.length !== 4) return null;
  let val = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    val = (val << 8) | n;
  }
  return val >>> 0;
}

function intToIp(num: number): string {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255,
  ].join(".");
}

function intToBinIp(num: number): string {
  return [
    ((num >>> 24) & 255).toString(2).padStart(8, "0"),
    ((num >>> 16) & 255).toString(2).padStart(8, "0"),
    ((num >>> 8) & 255).toString(2).padStart(8, "0"),
    (num & 255).toString(2).padStart(8, "0"),
  ].join(".");
}

export function AtelierView({ onNavigate }: AtelierViewProps) {
  const [tab, setTab] = useState<AtelierTab>("web");

  // Web sandbox state
  const [html, setHtml] = useState(WEB_PRESETS[0].html);
  const [css, setCss] = useState(WEB_PRESETS[0].css);
  const [js, setJs] = useState(WEB_PRESETS[0].js);
  const [runCounter, setRunCounter] = useState(0);

  const srcDoc = useMemo(() => {
    const safeCss = css.replace(/<\/style/gi, "<\\/style");
    const safeJs = js.replace(/<\/script/gi, "<\\/script");
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8" /><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:;" /><style>${safeCss}</style></head><body>${html}<script>try{${safeJs}}catch(e){var p=document.createElement("pre");p.style.cssText="color:#b91c1c;margin-top:12px;border:1px solid #b91c1c;padding:8px";p.textContent="JS Hatası: "+e.message;document.body.appendChild(p);}</script></body></html>`;
  }, [html, css, js]);

  // SQL state
  const [sqlInput, setSqlInput] = useState(SQL_EXAMPLES[0]);
  const [sqlResult, setSqlResult] = useState(() =>
    executeMiniSql(SQL_EXAMPLES[0])
  );

  // Base converter state
  const [decValue, setDecValue] = useState<number>(192);
  const [baseError, setBaseError] = useState<string | null>(null);

  // IPv4 Subnet state
  const [ipInput, setIpInput] = useState("192.168.10.25");
  const [cidr, setCidr] = useState(24);

  const subnetInfo = useMemo(() => {
    const ipInt = ipToInt(ipInput);
    if (ipInt === null) return null;
    const mask = cidr === 0 ? 0 : (~0 << (32 - cidr)) >>> 0;
    const wildcard = (~mask) >>> 0;
    const network = (ipInt & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const totalAddresses = Math.pow(2, 32 - cidr);
    const usableHosts = cidr >= 31 ? 0 : Math.max(0, totalAddresses - 2);
    const firstHost = cidr >= 31 ? network : (network + 1) >>> 0;
    const lastHost = cidr >= 31 ? broadcast : (broadcast - 1) >>> 0;
    const firstOctet = (ipInt >>> 24) & 255;
    const ipClass =
      firstOctet < 128
        ? "A Sınıfı"
        : firstOctet < 192
          ? "B Sınıfı"
          : firstOctet < 224
            ? "C Sınıfı"
            : firstOctet < 240
              ? "D Sınıfı (Multicast)"
              : "E Sınıfı";

    return {
      ipInt,
      mask,
      wildcard,
      network,
      broadcast,
      usableHosts,
      firstHost,
      lastHost,
      ipClass,
    };
  }, [ipInput, cidr]);

  const handleBaseInput = (raw: string, radix: 2 | 8 | 10 | 16) => {
    const cleaned = raw.trim();
    if (!cleaned) {
      setDecValue(0);
      setBaseError(null);
      return;
    }
    const regexes = {
      2: /^[01]+$/,
      8: /^[0-7]+$/,
      10: /^\d+$/,
      16: /^[0-9a-fA-F]+$/,
    };
    if (!regexes[radix].test(cleaned)) {
      setBaseError(`${radix} tabanı için geçersiz karakter girdin.`);
      return;
    }
    const parsed = parseInt(cleaned, radix);
    if (parsed > 0xffffffff) {
      setBaseError("Maksimum 32-bit pozitif tam sayı desteklenir.");
      return;
    }
    setBaseError(null);
    setDecValue(parsed);
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([srcDoc], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bozkiredu-atolye.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate({ kind: "home" })}
          className="pressable btn-subtle inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kampüse dön</span>
        </button>
      </div>

      <header
        className="mb-6 border-b pb-6"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <h1 className="text-3xl tracking-tight sm:text-4xl">
          <span className="brand-light">Bilişim </span>
          <span className="brand-emphasis">Atölyesi</span>
        </h1>
        <p
          className="prose-measure mt-2 text-sm sm:text-base"
          style={{ color: "var(--ink-secondary)" }}
        >
          Kurulum gerektirmeden tarayıcı içinde HTML/CSS/JS dene, SQL sorgusu çalıştır ve ikilik sayı / IPv4 alt ağ (subnet) hesaplamalarını canlı gör.
        </p>

        <div
          role="tablist"
          aria-label="Atölye araçları"
          className="mt-5 grid grid-cols-1 gap-1 p-1 sm:grid-cols-3"
          style={{
            backgroundColor: "var(--surface-subtle)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          {(
            [
              {
                id: "web",
                label: "HTML / CSS / JS Editörü",
                icon: <Code2 className="h-4 w-4" />,
              },
              {
                id: "sql",
                label: "SQL Sorgu Deneyicisi",
                icon: <Database className="h-4 w-4" />,
              },
              {
                id: "calc",
                label: "Binary / Hex & IPv4 Subnet",
                icon: <Binary className="h-4 w-4" />,
              },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`pressable flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold sm:text-sm ${
                  active ? "btn-ink" : ""
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* TAB 1: HTML/CSS/JS LIVE SANDBOX */}
      {tab === "web" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {WEB_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setHtml(p.html);
                    setCss(p.css);
                    setJs(p.js);
                    setRunCounter((c) => c + 1);
                  }}
                  className="pressable btn-subtle px-3 py-1.5 text-xs font-semibold"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRunCounter((c) => c + 1)}
                className="pressable btn-ink inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Yenile</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadHtml}
                className="pressable btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
              >
                <Download className="h-3.5 w-3.5" />
                <span>HTML İndir</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              {[
                { label: "HTML", val: html, set: setHtml, rows: 6 },
                { label: "CSS", val: css, set: setCss, rows: 6 },
                { label: "JavaScript", val: js, set: setJs, rows: 5 },
              ].map((editor) => (
                <div
                  key={editor.label}
                  className="border"
                  style={{ borderColor: "var(--border-hairline)" }}
                >
                  <div
                    className="border-b px-3 py-1.5 text-xs font-bold"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                    }}
                  >
                    {editor.label}
                  </div>
                  <textarea
                    rows={editor.rows}
                    value={editor.val}
                    onChange={(e) => editor.set(e.target.value)}
                    spellCheck={false}
                    className="w-full resize-y p-3 font-mono text-xs leading-relaxed outline-none"
                    style={{
                      backgroundColor: "var(--surface-page)",
                      color: "var(--ink-primary)",
                    }}
                  />
                </div>
              ))}
            </div>

            <div
              className="flex min-h-[420px] flex-col border-2"
              style={{ borderColor: "var(--border-strong)" }}
            >
              <div
                className="flex items-center justify-between border-b px-3 py-2 text-xs font-bold"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <span>Canlı Önizleme (Korumalı Sandbox)</span>
                <span style={{ color: "var(--ink-muted)" }}>anlık güncellenir</span>
              </div>
              <iframe
                key={runCounter}
                title="HTML CSS JS Canlı Önizleme"
                sandbox="allow-scripts"
                srcDoc={srcDoc}
                className="h-full min-h-[380px] w-full flex-1 bg-white"
              />
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: MINI SQL PLAYGROUND */}
      {tab === "sql" && (
        <section className="space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {Object.entries(SQL_TABLES).map(([tName, rows]) => (
              <div
                key={tName}
                className="border p-3.5 text-xs"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <div className="font-mono font-extrabold">
                  {tName}{" "}
                  <span
                    className="font-sans font-normal"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    ({rows.length} kayıt)
                  </span>
                </div>
                <div
                  className="mt-1 font-mono text-[11px]"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  {Object.keys(rows[0]).join(", ")}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {SQL_EXAMPLES.map((ex, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSqlInput(ex);
                    setSqlResult(executeMiniSql(ex));
                  }}
                  className="pressable btn-subtle px-2.5 py-1 text-xs font-semibold"
                >
                  Örnek {idx + 1}
                </button>
              ))}
            </div>

            <div
              className="border-2"
              style={{ borderColor: "var(--border-strong)" }}
            >
              <textarea
                rows={3}
                value={sqlInput}
                onChange={(e) => setSqlInput(e.target.value)}
                spellCheck={false}
                placeholder="SELECT * FROM ogrenciler WHERE ortalama >= 80;"
                className="w-full p-3.5 font-mono text-sm outline-none"
                style={{
                  backgroundColor: "var(--surface-page)",
                  color: "var(--ink-primary)",
                }}
              />
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-t px-3.5 py-2.5"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Desteklenen: SELECT, FROM, WHERE (AND, =, !=, &gt;, &lt;, LIKE),
                  ORDER BY, LIMIT, COUNT(*)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSqlInput(SQL_EXAMPLES[0]);
                      setSqlResult(executeMiniSql(SQL_EXAMPLES[0]));
                    }}
                    className="pressable btn-subtle inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Sıfırla</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSqlResult(executeMiniSql(sqlInput))}
                    className="pressable btn-ink inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Sorguyu Çalıştır</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {sqlResult.error ? (
            <div
              className="border-l-4 p-4 text-sm font-semibold"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--surface-subtle)",
              }}
            >
              {sqlResult.error}
            </div>
          ) : (
            <div
              className="overflow-x-auto border"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div
                className="border-b px-3.5 py-2 text-xs font-bold"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                Sonuç: {sqlResult.rows.length} satır döndü
              </div>
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr
                    className="border-b"
                    style={{
                      borderColor: "var(--border-strong)",
                      backgroundColor: "var(--surface-subtle)",
                    }}
                  >
                    {sqlResult.columns.map((col) => (
                      <th key={col} className="px-3.5 py-2 font-mono font-bold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sqlResult.rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={sqlResult.columns.length}
                        className="px-3.5 py-6 text-center text-xs"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        Koşula uyan kayıt bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    sqlResult.rows.map((row, idx) => (
                      <tr
                        key={idx}
                        className="border-b last:border-b-0"
                        style={{ borderColor: "var(--border-hairline)" }}
                      >
                        {sqlResult.columns.map((col) => (
                          <td
                            key={col}
                            className="px-3.5 py-2 font-mono tabular-nums"
                          >
                            {String(row[col])}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: BINARY / HEX & IPV4 SUBNET CALCULATOR */}
      {tab === "calc" && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Base Converter */}
          <div
            className="space-y-4 border p-5"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-page)",
            }}
          >
            <div className="flex items-center gap-2">
              <Binary className="h-5 w-5" />
              <h2 className="text-lg font-extrabold">
                Sayı Sistemleri Dönüştürücü
              </h2>
            </div>

            {baseError && (
              <p
                className="border-l-4 px-3 py-2 text-xs font-semibold"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                {baseError}
              </p>
            )}

            <div className="space-y-3">
              {(
                [
                  { label: "Onluk (Decimal — Taban 10)", radix: 10, val: decValue.toString(10) },
                  { label: "İkilik (Binary — Taban 2)", radix: 2, val: decValue.toString(2) },
                  { label: "Sekizlik (Octal — Taban 8)", radix: 8, val: decValue.toString(8) },
                  {
                    label: "Onaltılık (Hexadecimal — Taban 16)",
                    radix: 16,
                    val: decValue.toString(16).toUpperCase(),
                  },
                ] as const
              ).map((item) => (
                <div key={item.radix}>
                  <label className="mb-1 block text-xs font-bold">
                    {item.label}
                  </label>
                  <input
                    type="text"
                    value={item.val}
                    onChange={(e) => handleBaseInput(e.target.value, item.radix)}
                    className="w-full border px-3 py-2 font-mono text-sm font-bold outline-none"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                      color: "var(--ink-primary)",
                    }}
                  />
                </div>
              ))}
            </div>

            {/* 8-bit educational weight table when <= 255 */}
            {decValue <= 255 && (
              <div
                className="border p-3"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <div className="mb-2 text-xs font-bold">
                  8-Bit Ağırlık Tablosu (2⁷ … 2⁰)
                </div>
                <div className="grid grid-cols-8 gap-1 text-center font-mono text-xs">
                  {[128, 64, 32, 16, 8, 4, 2, 1].map((w, idx) => {
                    const bit = decValue.toString(2).padStart(8, "0")[idx];
                    const on = bit === "1";
                    return (
                      <div
                        key={w}
                        className="border py-1.5"
                        style={{
                          borderColor: on
                            ? "var(--inv-bg)"
                            : "var(--border-hairline)",
                          backgroundColor: on
                            ? "var(--inv-bg)"
                            : "var(--surface-page)",
                          color: on ? "var(--inv-ink)" : "var(--ink-muted)",
                        }}
                      >
                        <div className="text-[10px] opacity-80">{w}</div>
                        <div className="font-extrabold">{bit}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* IPv4 Subnet Calculator */}
          <div
            className="space-y-4 border p-5"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--surface-page)",
            }}
          >
            <div className="flex items-center gap-2">
              <Network className="h-5 w-5" />
              <h2 className="text-lg font-extrabold">
                IPv4 Alt Ağ (Subnet / CIDR) Hesaplayıcı
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-bold">IPv4 Adresi</label>
                <input
                  type="text"
                  value={ipInput}
                  onChange={(e) => setIpInput(e.target.value)}
                  placeholder="192.168.10.25"
                  className="w-full border px-3 py-2 font-mono text-sm font-bold outline-none"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--surface-subtle)",
                    color: "var(--ink-primary)",
                  }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">
                  CIDR (/{cidr})
                </label>
                <input
                  type="number"
                  min={0}
                  max={32}
                  value={cidr}
                  onChange={(e) =>
                    setCidr(
                      Math.max(0, Math.min(32, Number(e.target.value) || 0))
                    )
                  }
                  className="w-full border px-3 py-2 font-mono text-sm font-bold outline-none"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--surface-subtle)",
                    color: "var(--ink-primary)",
                  }}
                />
              </div>
            </div>

            {!subnetInfo ? (
              <p className="text-xs font-semibold">
                Geçerli bir IPv4 adresi gir (örn. 192.168.1.10).
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {[
                  { k: "Ağ Adresi (Network)", v: `${intToIp(subnetInfo.network)}/${cidr}` },
                  { k: "Alt Ağ Maskesi (Subnet Mask)", v: intToIp(subnetInfo.mask) },
                  { k: "Yayın Adresi (Broadcast)", v: intToIp(subnetInfo.broadcast) },
                  { k: "İlk Kullanılabilir IP", v: intToIp(subnetInfo.firstHost) },
                  { k: "Son Kullanılabilir IP", v: intToIp(subnetInfo.lastHost) },
                  {
                    k: "Kullanılabilir Host Sayısı",
                    v: subnetInfo.usableHosts.toLocaleString("tr-TR"),
                  },
                  { k: "IP Sınıfı", v: subnetInfo.ipClass },
                  { k: "Wildcard Maskesi", v: intToIp(subnetInfo.wildcard) },
                ].map((row) => (
                  <div
                    key={row.k}
                    className="flex items-center justify-between gap-2 border px-3 py-2"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--surface-subtle)",
                    }}
                  >
                    <span style={{ color: "var(--ink-secondary)" }}>{row.k}</span>
                    <span className="font-mono font-extrabold tabular-nums">
                      {row.v}
                    </span>
                  </div>
                ))}

                <div
                  className="border p-3 font-mono text-[11px] leading-relaxed"
                  style={{ borderColor: "var(--border-hairline)" }}
                >
                  <div>
                    <strong>IP (2'lik):</strong> {intToBinIp(subnetInfo.ipInt)}
                  </div>
                  <div>
                    <strong>Mask:</strong> {intToBinIp(subnetInfo.mask)}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
