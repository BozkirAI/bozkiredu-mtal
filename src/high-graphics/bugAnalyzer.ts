export type LabLanguage = "sql" | "js" | "python";

export interface CodeDiagnostic {
  id: string;
  line: number;
  severity: "error" | "warning";
  title: string;
  message: string;
  fix: string;
}

const MAX_CODE_LENGTH = 2000;

function checkBalancedDelimiters(
  lines: string[],
  quoteChars: string[]
): CodeDiagnostic[] {
  const issues: CodeDiagnostic[] = [];
  const stack: { ch: string; line: number }[] = [];
  const pairs: Record<string, string> = { "(": ")", "{": "}", "[": "]" };
  const closers = new Set([")", "}", "]"]);

  lines.forEach((rawLine, idx) => {
    const lineNo = idx + 1;
    let inQuote: string | null = null;
    let escaped = false;

    for (let i = 0; i < rawLine.length; i += 1) {
      const ch = rawLine[i];
      const next = rawLine[i + 1];

      // Skip line comments outside quotes
      if (!inQuote) {
        if ((ch === "/" && next === "/") || (ch === "-" && next === "-") || ch === "#") {
          break;
        }
      }

      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === "\\" && inQuote) {
        escaped = true;
        continue;
      }

      if (inQuote) {
        if (ch === inQuote) inQuote = null;
        continue;
      }

      if (quoteChars.includes(ch)) {
        inQuote = ch;
        continue;
      }

      if (ch in pairs) {
        stack.push({ ch, line: lineNo });
      } else if (closers.has(ch)) {
        const top = stack.pop();
        if (!top || pairs[top.ch] !== ch) {
          issues.push({
            id: `delim-close-${lineNo}-${i}`,
            line: lineNo,
            severity: "error",
            title: `Eşleşmeyen "${ch}" kapatma işareti`,
            message: `${lineNo}. satırdaki "${ch}" karakterinin karşılık gelen bir açılışı bulunmuyor.`,
            fix: `Açılış ve kapanış parantez/süslü parantez çiftlerini kontrol et.`,
          });
        }
      }
    }

    if (inQuote) {
      issues.push({
        id: `quote-${lineNo}`,
        line: lineNo,
        severity: "error",
        title: `Kapatılmamış metin tırnağı (${inQuote})`,
        message: `${lineNo}. satırda açılan ${inQuote} tırnak işareti satır sonunda kapatılmamış.`,
        fix: `Metnin bittiği yere eşleşen ${inQuote} işaretini ekle.`,
      });
    }
  });

  for (const unclosed of stack) {
    issues.push({
      id: `delim-open-${unclosed.line}-${unclosed.ch}`,
      line: unclosed.line,
      severity: "error",
      title: `Kapatılmamış "${unclosed.ch}" parantezi`,
      message: `${unclosed.line}. satırda açılan "${unclosed.ch}" için kapanış "${pairs[unclosed.ch]}" eksik.`,
      fix: `İlgili bloğun veya ifadenin sonuna "${pairs[unclosed.ch]}" ekle.`,
    });
  }

  return issues;
}

function analyzeSql(code: string, lines: string[]): CodeDiagnostic[] {
  const issues = checkBalancedDelimiters(lines, ["'", '"']);
  const joined = lines
    .map((l) => l.replace(/--.*$/, ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  if (!joined) return issues;

  // 1. Common SELECT typo
  const typoIdx = lines.findIndex((l) =>
    /^\s*(SELCT|SLECT|SELEC|SEELCT)\b/i.test(l)
  );
  if (typoIdx >= 0) {
    issues.push({
      id: "sql-select-typo",
      line: typoIdx + 1,
      severity: "error",
      title: "SELECT anahtar kelimesinde yazım hatası",
      message: `${typoIdx + 1}. satırdaki sorgu komutu yanlış yazılmış.`,
      fix: "Komutu SELECT olarak düzelt.",
    });
  }

  // 2. SELECT without FROM
  if (/^SELECT\b/i.test(joined) && !/\bFROM\b/i.test(joined)) {
    issues.push({
      id: "sql-missing-from",
      line: 1,
      severity: "error",
      title: "FROM ifadesi eksik",
      message: "SELECT sorgusunda hangi tablodan veri çekileceği belirtilmemiş.",
      fix: "Sütun adlarından sonra FROM tablo_adi ekle.",
    });
  }

  // 3. Missing comma between column names in SELECT list
  const selectMatch = joined.match(/^SELECT\s+(.+?)\s+FROM\b/i);
  if (selectMatch) {
    const colList = selectMatch[1].trim();
    const parts = colList.split(",");
    for (const part of parts) {
      const tokens = part
        .trim()
        .replace(/\bDISTINCT\b/i, "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      if (
        tokens.length === 2 &&
        !/\bAS\b/i.test(part) &&
        !/\(/.test(part) &&
        /^[a-zA-Z_][a-zA-Z0-9_.]*$/.test(tokens[0]) &&
        /^[a-zA-Z_][a-zA-Z0-9_.]*$/.test(tokens[1])
      ) {
        const lineIdx = lines.findIndex((l) =>
          l.includes(`${tokens[0]} ${tokens[1]}`)
        );
        issues.push({
          id: `sql-missing-comma-${tokens[0]}`,
          line: lineIdx >= 0 ? lineIdx + 1 : 1,
          severity: "error",
          title: `Sütun adları arasında virgül eksik (${tokens[0]}, ${tokens[1]})`,
          message: `"${tokens[0]} ${tokens[1]}" arasında virgül olmadığı için SQL ikinci sütunu takma ad (alias) gibi yorumlar.`,
          fix: `İki sütun arasına virgül koy: ${tokens[0]}, ${tokens[1]}`,
        });
      }
    }
  }

  // 4. JOIN without ON
  if (/\b(INNER|LEFT|RIGHT|FULL)?\s*JOIN\b/i.test(joined) && !/\bON\b/i.test(joined)) {
    const joinLine = lines.findIndex((l) => /\bJOIN\b/i.test(l));
    issues.push({
      id: "sql-join-missing-on",
      line: joinLine >= 0 ? joinLine + 1 : 1,
      severity: "error",
      title: "JOIN ifadesinde ON koşulu eksik",
      message: "İki tablo birleştirilirken hangi ortak sütun üzerinden eşleşecekleri (ON) belirtilmemiş.",
      fix: "JOIN tablo_adi ON tablo1.anahtar = tablo2.anahtar şeklinde eşleşme koşulu ekle.",
    });
  }

  // 5. Clause ordering: WHERE after ORDER BY or LIMIT
  const wherePos = joined.search(/\bWHERE\b/i);
  const orderPos = joined.search(/\bORDER\s+BY\b/i);
  const limitPos = joined.search(/\bLIMIT\b/i);
  if (wherePos >= 0 && ((orderPos >= 0 && wherePos > orderPos) || (limitPos >= 0 && wherePos > limitPos))) {
    const whereLine = lines.findIndex((l) => /\bWHERE\b/i.test(l));
    issues.push({
      id: "sql-where-order",
      line: whereLine >= 0 ? whereLine + 1 : 1,
      severity: "error",
      title: "WHERE ifadesi yanlış sırada",
      message: "SQL yazım sırasına göre WHERE her zaman ORDER BY ve LIMIT ifadelerinden önce gelmelidir.",
      fix: "WHERE bloğunu FROM/JOIN satırının hemen altına, ORDER BY öncesine taşı.",
    });
  }

  // 6. = NULL or != NULL
  lines.forEach((line, idx) => {
    if (/(?:=|!=|<>)\s*NULL\b/i.test(line)) {
      issues.push({
        id: `sql-eq-null-${idx}`,
        line: idx + 1,
        severity: "error",
        title: "NULL kontrolü = ile yapılmaz",
        message: "SQL'de NULL bilinmeyen değerdir; = NULL veya != NULL karşılaştırması her zaman boş sonuç döner.",
        fix: "= NULL yerine IS NULL, != NULL yerine IS NOT NULL yaz.",
      });
    }
  });

  // 7. Missing semicolon hint only if no errors and query is long? Keep strictly real errors!
  void code;
  return issues;
}

function analyzeJs(lines: string[]): CodeDiagnostic[] {
  const issues = checkBalancedDelimiters(lines, ["'", '"', "`"]);
  const constNames = new Set<string>();

  lines.forEach((rawLine, idx) => {
    const lineNo = idx + 1;
    const line = rawLine.replace(/\/\/.*$/, "");

    // Track const declarations
    const constDecl = line.match(/\bconst\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=/);
    if (constDecl) {
      constNames.add(constDecl[1]);
    } else {
      // Check reassignment to a const variable
      for (const name of constNames) {
        const escapedName = name.replace(/\$/g, "\\$");
        const assignPattern = new RegExp(
          `(?:^|[;\\s])${escapedName}\\s*(\\+=|-=|\\*=|\\/=|=)(?!=)`
        );
        if (assignPattern.test(line)) {
          issues.push({
            id: `js-const-reassign-${lineNo}-${name}`,
            line: lineNo,
            severity: "error",
            title: `const değişkenine ("${name}") yeniden değer atanamaz`,
            message: `"${name}" daha önce const ile sabit tanımlandı; sonradan değiştirildiğinde TypeError oluşur.`,
            fix: `Tanımlamayı "const ${name}" yerine "let ${name}" olarak değiştir.`,
          });
        }
      }
    }

    // Assignment inside if (...) or while (...)
    const condMatch = line.match(/\b(if|while)\s*\(([^)]+)\)/);
    if (condMatch) {
      const condExpr = condMatch[2];
      // Single '=' not part of ==, ===, !=, !==, <=, >=, =>
      if (/(?<![=!<>])=(?![=>])/.test(condExpr)) {
        issues.push({
          id: `js-cond-assign-${lineNo}`,
          line: lineNo,
          severity: "error",
          title: `${condMatch[1]} koşulunda karşılaştırma yerine atama (=) kullanılmış`,
          message: `"${condExpr.trim()}" ifadesindeki tek "=" değer karşılaştırmaz, değişkenin değerini değiştirir.`,
          fix: `Eşitlik kontrolü için "===" (veya ">=" / "<=") kullan.`,
        });
      }
    }

    // Comma instead of semicolon inside for(...)
    const forMatch = line.match(/\bfor\s*\(([^)]+)\)/);
    if (forMatch && !forMatch[1].includes(";") && forMatch[1].split(",").length >= 3) {
      issues.push({
        id: `js-for-comma-${lineNo}`,
        line: lineNo,
        severity: "error",
        title: "for döngüsünde noktalı virgül (;) yerine virgül (,) kullanılmış",
        message: "JavaScript for döngüsünün başlangıç, koşul ve artış bölümleri ';' ile ayrılır.",
        fix: "for (let i = 0; i < 5; i++) şeklinde noktalı virgül kullan.",
      });
    }

    // Common DOM / console typos
    if (/\bdocument\.getElementByID\b/.test(line)) {
      issues.push({
        id: `js-dom-case-${lineNo}`,
        line: lineNo,
        severity: "error",
        title: "getElementByID büyük/küçük harf hatası",
        message: "JavaScript büyük-küçük harfe duyarlıdır; sondaki 'd' küçük yazılmalıdır.",
        fix: "document.getElementById(...) şeklinde düzelt.",
      });
    }

    if (/\b(consol\.log|console\.lg)\b/.test(line)) {
      issues.push({
        id: `js-console-typo-${lineNo}`,
        line: lineNo,
        severity: "error",
        title: "console.log yazım hatası",
        message: `${lineNo}. satırdaki konsol yazdırma komutu hatalı yazılmış.`,
        fix: "console.log(...) şeklinde düzelt.",
      });
    }
  });

  // Infinite while(true) without break
  const full = lines.map((l) => l.replace(/\/\/.*$/, "")).join("\n");
  if (/\bwhile\s*\(\s*true\s*\)/.test(full) && !/\bbreak\b/.test(full)) {
    const wLine = lines.findIndex((l) => /\bwhile\s*\(\s*true\s*\)/.test(l));
    issues.push({
      id: "js-infinite-while",
      line: wLine >= 0 ? wLine + 1 : 1,
      severity: "warning",
      title: "Sonsuz döngü riski: while(true) içinde break yok",
      message: "Döngüden çıkacak bir break veya return ifadesi bulunamadı; tarayıcı sekmesini dondurabilir.",
      fix: "Uygun bir koşulla döngü içine break; ekle veya koşullu while kullan.",
    });
  }

  return issues;
}

function analyzePython(lines: string[]): CodeDiagnostic[] {
  const issues = checkBalancedDelimiters(lines, ["'", '"']);

  lines.forEach((rawLine, idx) => {
    const lineNo = idx + 1;
    const strippedComment = rawLine.replace(/#.*$/, "");
    const trimmed = strippedComment.trim();
    if (!trimmed) return;

    // 1. else if instead of elif
    if (/^else\s+if\b/.test(trimmed)) {
      issues.push({
        id: `py-elseif-${lineNo}`,
        line: lineNo,
        severity: "error",
        title: "Python'da 'else if' yerine 'elif' kullanılır",
        message: `${lineNo}. satırda C/JS tarzı 'else if' yazılmış; Python sözdiziminde geçersizdir.`,
        fix: "'else if' ifadesini 'elif' olarak değiştir.",
      });
    }

    // 2. Missing colon on block openers
    if (
      /^(if|elif|else|for|while|def|class)\b/.test(trimmed) &&
      !trimmed.endsWith(":")
    ) {
      issues.push({
        id: `py-missing-colon-${lineNo}`,
        line: lineNo,
        severity: "error",
        title: "Blok başlangıcında iki nokta (:) eksik",
        message: "Python'da if, elif, else, for, while ve def satırları ':' ile bitmek zorundadır.",
        fix: `${lineNo}. satırın sonuna ':' ekle.`,
      });
    }

    // 3. Single '=' inside if / elif / while condition
    const pyCond = trimmed.match(/^(?:if|elif|while)\s+(.+?):?$/);
    if (pyCond) {
      const expr = pyCond[1];
      if (/(?<![=!<>:])=(?!=)/.test(expr)) {
        issues.push({
          id: `py-cond-assign-${lineNo}`,
          line: lineNo,
          severity: "error",
          title: "Koşul içinde '=' yerine '==' kullanılmalı",
          message: `Python koşul ifadesinde tek '=' atama anlamına gelir ve SyntaxError üretir.`,
          fix: "Eşitlik kontrolü için tek '=' yerine çift '==' yaz.",
        });
      }
    }

    // 4. Python 2 print without parentheses
    if (/^print\s+['"a-zA-Z0-9_]/.test(trimmed)) {
      issues.push({
        id: `py-print-parens-${lineNo}`,
        line: lineNo,
        severity: "error",
        title: "print() fonksiyonunda parantez eksik",
        message: "Python 3'te print bir fonksiyondur, parantezsiz çağrılamaz.",
        fix: `print(...) şeklinde parantez içine al.`,
      });
    }

    // 5. Missing indentation right after a ':' block header
    if (trimmed.endsWith(":")) {
      const currentIndent = rawLine.match(/^(\s*)/)?.[1].length ?? 0;
      for (let j = idx + 1; j < lines.length; j += 1) {
        const nextClean = lines[j].replace(/#.*$/, "");
        if (!nextClean.trim()) continue;
        const nextIndent = lines[j].match(/^(\s*)/)?.[1].length ?? 0;
        if (nextIndent <= currentIndent) {
          issues.push({
            id: `py-indent-${j + 1}`,
            line: j + 1,
            severity: "error",
            title: "Girinti (IndentationError) eksik",
            message: `${lineNo}. satırdaki ':' sonrası gelen ${j + 1}. satır içeriden başlamalıdır.`,
            fix: `${j + 1}. satırın başına en az 2 veya 4 boşluk girinti ekle.`,
          });
        }
        break;
      }
    }
  });

  return issues;
}

export function analyzeCode(lang: LabLanguage, rawCode: string): CodeDiagnostic[] {
  if (rawCode.length > MAX_CODE_LENGTH) {
    return [
      {
        id: "max-length",
        line: 1,
        severity: "error",
        title: "Kod uzunluk sınırı aşıldı",
        message: `Güvenli tarama için en fazla ${MAX_CODE_LENGTH} karakter incelenebilir.`,
        fix: "Kodu kısaltıp tekrar dene.",
      },
    ];
  }

  const normalized = rawCode.replace(/\r\n/g, "\n");
  if (!normalized.trim()) {
    return [
      {
        id: "empty",
        line: 1,
        severity: "warning",
        title: "İncelenecek kod yok",
        message: "Analiz başlatmak için pencereye SQL, JavaScript veya Python kodu yaz.",
        fix: "Hazır görevlerden birini seçebilir veya kendi kodunu yapıştırabilirsin.",
      },
    ];
  }

  const lines = normalized.split("\n");
  if (lang === "sql") return analyzeSql(normalized, lines);
  if (lang === "js") return analyzeJs(lines);
  return analyzePython(lines);
}
