import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const MANIFEST_REL_PATH = "public/data/manifest.json";
const MIN_BYTES = 1500; // 1.5 KB minimum limit
const ALLOWED_GRADES = new Set([9, 10, 11, 12]);
const ALLOWED_FIELDS = new Set([
  "Bilişim Teknolojileri",
  "Ortak Mesleki Dersler",
]);
const FIELD_SLUG_TO_NAME = {
  bilisim: "Bilişim Teknolojileri",
  ortak: "Ortak Mesleki Dersler",
};
const FORBIDDEN_TERM_REGEX =
  /(?<![\p{L}\p{N}_])(YKS|TYT|AYT|ÖSYM|ösym)(?![\p{L}\p{N}_])/iu;

const LEGACY_V1_SUBJECTS = [
  { grade: 9, subject: "bilisim-teknolojileri-temelleri" },
  { grade: 9, subject: "programlama-temelleri" },
  { grade: 10, subject: "nesne-tabanli-programlama" },
  { grade: 10, subject: "web-tabanli-uygulama-gelistirme" },
  { grade: 11, subject: "veri-tabani" },
  { grade: 11, subject: "mobil-uygulamalar" },
];

const LEGACY_V1_PATHS = new Set(
  LEGACY_V1_SUBJECTS.flatMap(({ grade, subject }) =>
    [1, 2, 3, 4].map(
      (u) => `public/data/${grade}/bilisim/${subject}/unite-${u}.json`
    )
  )
);

const utf8Decoder = new TextDecoder("utf-8", { fatal: true });

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function toPosixPath(p) {
  return p.split(path.sep).join("/");
}

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

function readUtf8Json(absPath) {
  const buf = fs.readFileSync(absPath);
  let text;
  try {
    text = utf8Decoder.decode(buf);
  } catch (err) {
    throw new Error(`Geçersiz UTF-8 kodlaması: ${err.message}`);
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error(`Geçersiz JSON sözdizimi: ${err.message}`);
  }
  return { buf, text, data };
}

function findForbiddenTerms(value, jsonPath = "$", matches = []) {
  if (typeof value === "string") {
    const match = FORBIDDEN_TERM_REGEX.exec(value);
    if (match) {
      matches.push(`${jsonPath}: yasaklı terim "${match[0]}"`);
    }
    return matches;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      findForbiddenTerms(value[i], `${jsonPath}[${i}]`, matches);
    }
    return matches;
  }
  if (isPlainObject(value)) {
    for (const [k, v] of Object.entries(value)) {
      const keyMatch = FORBIDDEN_TERM_REGEX.exec(k);
      if (keyMatch) {
        matches.push(`${jsonPath}.${k}: anahtarda yasaklı terim "${keyMatch[0]}"`);
      }
      findForbiddenTerms(v, `${jsonPath}.${k}`, matches);
    }
  }
  return matches;
}

function collectJsonFilesInGradeDirs() {
  const found = [];
  for (const grade of [9, 10, 11, 12]) {
    const gradeDir = path.join(ROOT_DIR, "public", "data", String(grade));
    if (!fs.existsSync(gradeDir)) {
      continue;
    }
    const stack = [gradeDir];
    while (stack.length > 0) {
      const current = stack.pop();
      const entries = fs.readdirSync(current, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(current, entry.name);
        if (entry.isDirectory()) {
          stack.push(fullPath);
        } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".json")) {
          found.push(toPosixPath(path.relative(ROOT_DIR, fullPath)));
        }
      }
    }
  }
  found.sort();
  return found;
}

function validateManifest(manifestData) {
  const errors = [];
  const entries = [];
  const seenUnitIds = new Set();
  const seenPaths = new Set();
  const seenGrades = new Set();

  if (!isPlainObject(manifestData)) {
    errors.push("Manifest kök değeri bir JSON nesnesi olmalıdır.");
    return { errors, entries };
  }

  if (!isNonEmptyString(manifestData.schemaVersion)) {
    errors.push("Manifest 'schemaVersion' alanı boş olmayan bir string olmalıdır.");
  }
  if (!isNonEmptyString(manifestData.scope)) {
    errors.push("Manifest 'scope' alanı boş olmayan bir string olmalıdır.");
  }
  if (!Array.isArray(manifestData.grades) || manifestData.grades.length === 0) {
    errors.push("Manifest 'grades' alanı boş olmayan bir dizi olmalıdır.");
    return { errors, entries };
  }

  manifestData.grades.forEach((gradeObj, gIdx) => {
    const gLoc = `grades[${gIdx}]`;
    if (!isPlainObject(gradeObj)) {
      errors.push(`${gLoc} bir nesne olmalıdır.`);
      return;
    }
    if (!Number.isInteger(gradeObj.grade) || !ALLOWED_GRADES.has(gradeObj.grade)) {
      errors.push(`${gLoc}.grade değeri 9, 10, 11 veya 12 olmalıdır.`);
    } else if (seenGrades.has(gradeObj.grade)) {
      errors.push(`${gLoc}.grade (${gradeObj.grade}) yineleniyor.`);
    } else {
      seenGrades.add(gradeObj.grade);
    }

    if (!isNonEmptyString(gradeObj.label)) {
      errors.push(`${gLoc}.label boş olmayan bir string olmalıdır.`);
    }
    if (!Array.isArray(gradeObj.fields) || gradeObj.fields.length === 0) {
      errors.push(`${gLoc}.fields boş olmayan bir dizi olmalıdır.`);
      return;
    }

    const seenFieldSlugs = new Set();
    gradeObj.fields.forEach((fieldObj, fIdx) => {
      const fLoc = `${gLoc}.fields[${fIdx}]`;
      if (!isPlainObject(fieldObj)) {
        errors.push(`${fLoc} bir nesne olmalıdır.`);
        return;
      }
      if (!isNonEmptyString(fieldObj.slug)) {
        errors.push(`${fLoc}.slug boş olmayan bir string olmalıdır.`);
      } else if (!Object.hasOwn(FIELD_SLUG_TO_NAME, fieldObj.slug)) {
        errors.push(
          `${fLoc}.slug değeri "bilisim" veya "ortak" olmalıdır (bulunan: "${fieldObj.slug}").`
        );
      } else if (seenFieldSlugs.has(fieldObj.slug)) {
        errors.push(`${fLoc}.slug ("${fieldObj.slug}") bu sınıf içinde yineleniyor.`);
      } else {
        seenFieldSlugs.add(fieldObj.slug);
      }
      if (!isNonEmptyString(fieldObj.name)) {
        errors.push(`${fLoc}.name boş olmayan bir string olmalıdır.`);
      } else if (!ALLOWED_FIELDS.has(fieldObj.name)) {
        errors.push(
          `${fLoc}.name değeri "Bilişim Teknolojileri" veya "Ortak Mesleki Dersler" olmalıdır (bulunan: "${fieldObj.name}").`
        );
      } else if (
        Object.hasOwn(FIELD_SLUG_TO_NAME, fieldObj.slug) &&
        FIELD_SLUG_TO_NAME[fieldObj.slug] !== fieldObj.name
      ) {
        errors.push(
          `${fLoc}.name ("${fieldObj.name}") alan slug'ı ("${fieldObj.slug}") ile uyuşmuyor.`
        );
      }
      if (!Array.isArray(fieldObj.subjects) || fieldObj.subjects.length === 0) {
        errors.push(`${fLoc}.subjects boş olmayan bir dizi olmalıdır.`);
        return;
      }

      fieldObj.subjects.forEach((subjectObj, sIdx) => {
        const sLoc = `${fLoc}.subjects[${sIdx}]`;
        if (!isPlainObject(subjectObj)) {
          errors.push(`${sLoc} bir nesne olmalıdır.`);
          return;
        }
        if (!isNonEmptyString(subjectObj.slug)) {
          errors.push(`${sLoc}.slug boş olmayan bir string olmalıdır.`);
        }
        if (!isNonEmptyString(subjectObj.name)) {
          errors.push(`${sLoc}.name boş olmayan bir string olmalıdır.`);
        }
        if (!Array.isArray(subjectObj.units) || subjectObj.units.length === 0) {
          errors.push(`${sLoc}.units boş olmayan bir dizi olmalıdır.`);
          return;
        }

        subjectObj.units.forEach((unitObj, uIdx) => {
          const uLoc = `${sLoc}.units[${uIdx}]`;
          if (!isPlainObject(unitObj)) {
            errors.push(`${uLoc} bir nesne olmalıdır.`);
            return;
          }
          if (!isNonEmptyString(unitObj.id)) {
            errors.push(`${uLoc}.id boş olmayan bir string olmalıdır.`);
          } else if (seenUnitIds.has(unitObj.id)) {
            errors.push(`${uLoc}.id ("${unitObj.id}") manifestte yineleniyor.`);
          } else {
            seenUnitIds.add(unitObj.id);
          }

          if (
            !Number.isInteger(unitObj.unitNumber) ||
            unitObj.unitNumber < 1 ||
            unitObj.unitNumber > 30
          ) {
            errors.push(`${uLoc}.unitNumber 1 ile 30 arasında tam sayı olmalıdır.`);
          }
          if (!isNonEmptyString(unitObj.title)) {
            errors.push(`${uLoc}.title boş olmayan bir string olmalıdır.`);
          }
          if (
            !Number.isInteger(unitObj.estimatedMinutes) ||
            unitObj.estimatedMinutes < 10 ||
            unitObj.estimatedMinutes > 120
          ) {
            errors.push(
              `${uLoc}.estimatedMinutes 10 ile 120 arasında tam sayı olmalıdır.`
            );
          }
          if (!isNonEmptyString(unitObj.path)) {
            errors.push(`${uLoc}.path boş olmayan bir string olmalıdır.`);
          } else {
            const normalizedPath = unitObj.path.replace(/\\/g, "/");
            if (seenPaths.has(normalizedPath)) {
              errors.push(`${uLoc}.path ("${normalizedPath}") manifestte yineleniyor.`);
            } else {
              seenPaths.add(normalizedPath);
            }
            const expectedPath = `public/data/${gradeObj.grade}/${fieldObj.slug}/${subjectObj.slug}/unite-${unitObj.unitNumber}.json`;
            if (normalizedPath !== expectedPath) {
              errors.push(
                `${uLoc}.path ("${normalizedPath}") beklenen yolla ("${expectedPath}") eşleşmiyor.`
              );
            }
            entries.push({
              grade: gradeObj.grade,
              fieldSlug: fieldObj.slug,
              fieldName: fieldObj.name,
              subjectSlug: subjectObj.slug,
              subjectName: subjectObj.name,
              unit: {
                id: unitObj.id,
                unitNumber: unitObj.unitNumber,
                title: unitObj.title,
                estimatedMinutes: unitObj.estimatedMinutes,
                path: normalizedPath,
              },
            });
          }
        });
      });
    });
  });

  return { errors, entries };
}

function validateUnitFile(entry, seenFileUnitIds) {
  const errors = [];
  const warnings = [];
  const relPath = entry.unit.path;
  const absPath = path.resolve(ROOT_DIR, relPath);

  if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
    errors.push(`Dosya diskte bulunamadı: ${relPath}`);
    return {
      path: relPath,
      bytes: 0,
      cardCount: 0,
      questionCount: 0,
      errors,
      warnings,
    };
  }

  let buf;
  let data;
  try {
    ({ buf, data } = readUtf8Json(absPath));
  } catch (err) {
    const stat = fs.statSync(absPath);
    errors.push(err.message);
    return {
      path: relPath,
      bytes: stat.size,
      cardCount: 0,
      questionCount: 0,
      errors,
      warnings,
    };
  }

  const bytes = buf.byteLength;
  if (bytes < MIN_BYTES) {
    errors.push(
      `Dosya boyutu çok küçük: ${bytes} byte (${formatKB(bytes)} < ${MIN_BYTES} byte)`
    );
  }

  if (!isPlainObject(data)) {
    errors.push("Ünite dosyası kök düzeyinde bir JSON nesnesi olmalıdır.");
    return {
      path: relPath,
      bytes,
      cardCount: 0,
      questionCount: 0,
      errors,
      warnings,
    };
  }

  // Top-level fields and manifest parity
  if (!isNonEmptyString(data.id)) {
    errors.push("'id' alanı boş olmayan bir string olmalıdır.");
  } else {
    if (seenFileUnitIds.has(data.id)) {
      errors.push(`'id' ("${data.id}") başka bir ünite dosyasında da kullanılmış.`);
    }
    seenFileUnitIds.add(data.id);
    if (data.id !== entry.unit.id) {
      errors.push(
        `'id' ("${data.id}") manifest kaydıyla ("${entry.unit.id}") eşleşmiyor.`
      );
    }
  }

  if (!Number.isInteger(data.grade) || !ALLOWED_GRADES.has(data.grade)) {
    errors.push("'grade' alanı 9, 10, 11 veya 12 olmalıdır.");
  } else if (data.grade !== entry.grade) {
    errors.push(
      `'grade' (${data.grade}) manifest kaydıyla (${entry.grade}) eşleşmiyor.`
    );
  }

  if (!ALLOWED_FIELDS.has(data.field)) {
    errors.push(
      `'field' alanı "Bilişim Teknolojileri" veya "Ortak Mesleki Dersler" olmalıdır.`
    );
  } else if (data.field !== entry.fieldName) {
    errors.push(
      `'field' ("${data.field}") manifest kaydıyla ("${entry.fieldName}") eşleşmiyor.`
    );
  }

  if (!isNonEmptyString(data.subject)) {
    errors.push("'subject' alanı boş olmayan bir string olmalıdır.");
  } else if (data.subject !== entry.subjectName) {
    errors.push(
      `'subject' ("${data.subject}") manifest kaydıyla ("${entry.subjectName}") eşleşmiyor.`
    );
  }

  if (
    !Number.isInteger(data.unitNumber) ||
    data.unitNumber < 1 ||
    data.unitNumber > 30
  ) {
    errors.push("'unitNumber' alanı 1 ile 30 arasında tam sayı olmalıdır.");
  } else if (data.unitNumber !== entry.unit.unitNumber) {
    errors.push(
      `'unitNumber' (${data.unitNumber}) manifest kaydıyla (${entry.unit.unitNumber}) eşleşmiyor.`
    );
  }

  if (!isNonEmptyString(data.title)) {
    errors.push("'title' alanı boş olmayan bir string olmalıdır.");
  } else if (data.title !== entry.unit.title) {
    errors.push(
      `'title' ("${data.title}") manifest kaydıyla ("${entry.unit.title}") eşleşmiyor.`
    );
  }

  if (
    !Number.isInteger(data.estimatedMinutes) ||
    data.estimatedMinutes < 10 ||
    data.estimatedMinutes > 120
  ) {
    errors.push("'estimatedMinutes' alanı 10 ile 120 arasında tam sayı olmalıdır.");
  } else if (data.estimatedMinutes !== entry.unit.estimatedMinutes) {
    errors.push(
      `'estimatedMinutes' (${data.estimatedMinutes}) manifest kaydıyla (${entry.unit.estimatedMinutes}) eşleşmiyor.`
    );
  }

  const isLegacyV1 = LEGACY_V1_PATHS.has(relPath);

  // summaryCards validation
  let cardCount = 0;
  if (!Array.isArray(data.summaryCards)) {
    errors.push("'summaryCards' alanı bir dizi olmalıdır.");
  } else {
    cardCount = data.summaryCards.length;
    if (cardCount < 3) {
      errors.push(
        `'summaryCards' dizisi en az 3 eleman içermelidir (bulunan: ${cardCount}).`
      );
    }
    data.summaryCards.forEach((card, idx) => {
      const cLoc = `summaryCards[${idx}]`;
      if (!isPlainObject(card)) {
        errors.push(`${cLoc} bir nesne olmalıdır.`);
        return;
      }
      if (!isNonEmptyString(card.heading)) {
        errors.push(`${cLoc}.heading boş olmayan bir string olmalıdır.`);
      }
      if (typeof card.coreIdea !== "string" || card.coreIdea.trim().length < 40) {
        errors.push(
          `${cLoc}.coreIdea en az 40 karakterlik bir string olmalıdır.`
        );
      }
      if (typeof card.examTip !== "string" || card.examTip.trim().length < 25) {
        errors.push(
          `${cLoc}.examTip en az 25 karakterlik bir string olmalıdır.`
        );
      }

      if (card.codeExample !== undefined && typeof card.codeExample !== "string") {
        errors.push(`${cLoc}.codeExample tanımlıysa string olmalıdır.`);
      }
      if (card.textDiagram !== undefined && typeof card.textDiagram !== "string") {
        errors.push(`${cLoc}.textDiagram tanımlıysa string olmalıdır.`);
      }
      const hasCode = isNonEmptyString(card.codeExample);
      const hasDiagram = isNonEmptyString(card.textDiagram);
      if (!hasCode && !hasDiagram) {
        errors.push(
          `${cLoc} içinde 'codeExample' veya 'textDiagram' alanlarından en az biri boş olmayan string olmalıdır.`
        );
      }

      if (isLegacyV1) {
        if (!Array.isArray(card.commonMistakes)) {
          errors.push(`${cLoc}.commonMistakes bir dizi olmalıdır.`);
        } else {
          if (card.commonMistakes.length < 1 || card.commonMistakes.length > 4) {
            errors.push(
              `${cLoc}.commonMistakes 1 ile 4 arasında eleman içermelidir (bulunan: ${card.commonMistakes.length}).`
            );
          }
          card.commonMistakes.forEach((mistake, mIdx) => {
            if (typeof mistake !== "string" || mistake.trim().length < 15) {
              errors.push(
                `${cLoc}.commonMistakes[${mIdx}] en az 15 karakterlik bir string olmalıdır.`
              );
            }
          });
        }
      } else {
        if (!Array.isArray(card.bulletPoints)) {
          errors.push(`${cLoc}.bulletPoints (v2 şema) bir dizi olmalıdır.`);
        } else {
          if (card.bulletPoints.length < 2 || card.bulletPoints.length > 8) {
            errors.push(
              `${cLoc}.bulletPoints 2 ile 8 arasında eleman içermelidir (bulunan: ${card.bulletPoints.length}).`
            );
          }
          card.bulletPoints.forEach((bp, bIdx) => {
            if (typeof bp !== "string" || bp.trim().length < 10) {
              errors.push(
                `${cLoc}.bulletPoints[${bIdx}] en az 10 karakterlik bir string olmalıdır.`
              );
            }
          });
        }

        if (
          typeof card.commonMistake !== "string" ||
          card.commonMistake.trim().length < 15
        ) {
          errors.push(
            `${cLoc}.commonMistake (v2 şema) en az 15 karakterlik bir string olmalıdır.`
          );
        }
      }
    });
  }

  // quickCheck validation
  let questionCount = 0;
  if (!Array.isArray(data.quickCheck)) {
    errors.push("'quickCheck' alanı bir dizi olmalıdır.");
  } else {
    questionCount = data.quickCheck.length;
    if (questionCount !== 5) {
      errors.push(
        `'quickCheck' dizisi TAM 5 eleman içermelidir (bulunan: ${questionCount}).`
      );
    }
    data.quickCheck.forEach((q, idx) => {
      const qLoc = `quickCheck[${idx}]`;
      if (!isPlainObject(q)) {
        errors.push(`${qLoc} bir nesne olmalıdır.`);
        return;
      }
      if (!isNonEmptyString(q.question)) {
        errors.push(`${qLoc}.question boş olmayan bir string olmalıdır.`);
      }
      if (!Array.isArray(q.options)) {
        errors.push(`${qLoc}.options bir dizi olmalıdır.`);
      } else {
        if (q.options.length !== 4) {
          errors.push(
            `${qLoc}.options TAM 4 seçenek içermelidir (bulunan: ${q.options.length}).`
          );
        }
        const trimmedOptions = [];
        q.options.forEach((opt, oIdx) => {
          if (!isNonEmptyString(opt)) {
            errors.push(`${qLoc}.options[${oIdx}] boş olmayan bir string olmalıdır.`);
          } else {
            trimmedOptions.push(opt.trim());
          }
        });
        if (
          trimmedOptions.length === q.options.length &&
          new Set(trimmedOptions).size !== q.options.length
        ) {
          errors.push(`${qLoc}.options içindeki tüm seçenekler birbirinden farklı olmalıdır.`);
        }
      }
      if (
        !Number.isInteger(q.correctIndex) ||
        q.correctIndex < 0 ||
        q.correctIndex > 3
      ) {
        errors.push(`${qLoc}.correctIndex 0, 1, 2 veya 3 tam sayısı olmalıdır.`);
      }
      if (!isNonEmptyString(q.explanation)) {
        errors.push(`${qLoc}.explanation boş olmayan bir string olmalıdır.`);
      }
    });
  }

  // Forbidden terms check
  const forbiddenMatches = findForbiddenTerms(data);
  for (const m of forbiddenMatches) {
    errors.push(m);
  }

  return {
    path: relPath,
    bytes,
    cardCount,
    questionCount,
    errors,
    warnings,
  };
}

function validateWorkspaceHygiene() {
  const errors = [];
  const gitignorePath = path.join(ROOT_DIR, ".gitignore");
  if (!fs.existsSync(gitignorePath) || !fs.statSync(gitignorePath).isFile()) {
    errors.push(".gitignore dosyası bulunamadı.");
  } else {
    const content = fs.readFileSync(gitignorePath, "utf8");
    const lines = content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith("#"));
    if (!lines.some((line) => line === ".cache/" || line === ".cache")) {
      errors.push(".gitignore dosyasında '.cache/' kuralı bulunamadı.");
    }
  }

  const stack = [ROOT_DIR];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      const relPath = toPosixPath(path.relative(ROOT_DIR, fullPath));
      if (entry.isDirectory()) {
        if (relPath === ".cache" || relPath === ".git") {
          continue;
        }
        stack.push(fullPath);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".pdf")) {
        errors.push(`.cache/ klasörü dışında PDF dosyası bulundu: ${relPath}`);
      }
    }
  }

  return errors;
}

function main() {
  const hygieneErrors = validateWorkspaceHygiene();
  if (hygieneErrors.length > 0) {
    console.error(`[FAIL] Çalışma dizini hijyen hataları:`);
    for (const err of hygieneErrors) {
      console.error(`  - ${err}`);
    }
  } else {
    console.log(
      `[PASS] .gitignore (.cache/ kuralı mevcut) ve .cache/ dışı PDF yok`
    );
  }

  const manifestAbsPath = path.resolve(ROOT_DIR, MANIFEST_REL_PATH);
  if (!fs.existsSync(manifestAbsPath) || !fs.statSync(manifestAbsPath).isFile()) {
    console.error(`[FAIL] ${MANIFEST_REL_PATH} bulunamadı.`);
    process.exit(1);
  }

  let manifestData;
  try {
    ({ data: manifestData } = readUtf8Json(manifestAbsPath));
  } catch (err) {
    console.error(`[FAIL] ${MANIFEST_REL_PATH}: ${err.message}`);
    process.exit(1);
  }

  const { errors: manifestErrors, entries } = validateManifest(manifestData);
  if (manifestErrors.length > 0) {
    console.error(`[FAIL] ${MANIFEST_REL_PATH} şema hataları:`);
    for (const err of manifestErrors) {
      console.error(`  - ${err}`);
    }
  } else {
    console.log(
      `[PASS] ${MANIFEST_REL_PATH} | ${entries.length} ünite indekslendi`
    );
  }

  const manifestPathSet = new Set(entries.map((e) => e.unit.path));
  const diskJsonFiles = collectJsonFilesInGradeDirs();
  const orphanFiles = diskJsonFiles.filter((p) => !manifestPathSet.has(p));

  if (orphanFiles.length > 0) {
    console.error(`[FAIL] Manifestte tanımlı olmayan sahipsiz JSON dosyaları:`);
    for (const orphan of orphanFiles) {
      console.error(`  - ${orphan}`);
    }
  }

  const seenFileUnitIds = new Set();
  const results = entries.map((entry) => validateUnitFile(entry, seenFileUnitIds));

  let passedCount = 0;
  let failedCount = 0;
  let warningCount = 0;

  for (const res of results) {
    const status = res.errors.length === 0 ? "PASS" : "FAIL";
    if (status === "PASS") {
      passedCount += 1;
    } else {
      failedCount += 1;
    }
    warningCount += res.warnings.length;

    const line = `[${status}] ${res.path} | ${formatKB(res.bytes)} | kart=${res.cardCount} | soru=${res.questionCount}`;
    if (status === "PASS") {
      console.log(line);
    } else {
      console.error(line);
    }

    for (const warn of res.warnings) {
      console.warn(`  [WARN] ${warn}`);
    }
    for (const err of res.errors) {
      console.error(`  [ERR]  ${err}`);
    }
  }

  const totalErrors =
    hygieneErrors.length +
    manifestErrors.length +
    orphanFiles.length +
    results.reduce((acc, r) => acc + r.errors.length, 0);

  console.log("---");
  console.log(
    `Özet: toplam=${results.length}, PASS=${passedCount}, FAIL=${failedCount}, uyarı=${warningCount}, hijyenHatası=${hygieneErrors.length}, manifestHatası=${manifestErrors.length}, sahipsizDosya=${orphanFiles.length}`
  );

  process.exit(totalErrors === 0 ? 0 : 1);
}

main();
