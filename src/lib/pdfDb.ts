import type { ExportedPdfEntry, StoredPdfMeta } from "../types/curriculum";

const DB_NAME = "bozkiredu-pdf-library-v1";
const STORE_NAME = "pdfs";
const DB_VERSION = 1;
const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB safety cap

function isValidPdfBytes(bytes: Uint8Array): boolean {
  // Official PDF magic header: "%PDF-"
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

interface StoredPdfRecord extends StoredPdfMeta {
  blob: Blob;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Bu tarayıcı yerel PDF deposunu (IndexedDB) desteklemiyor."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error ?? new Error("PDF veritabanı açılamadı."));
  });
}

export async function listStoredPdfs(): Promise<StoredPdfMeta[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const records = (req.result as StoredPdfRecord[]) ?? [];
      const metas: StoredPdfMeta[] = records
        .map(({ blob: _blob, ...meta }) => meta)
        .sort((a, b) => b.addedAt - a.addedAt);
      resolve(metas);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function savePdfFile(
  file: File,
  grade: number,
  subjectLabel: string,
  note = ""
): Promise<StoredPdfMeta> {
  if (file.size === 0 || file.size > MAX_PDF_BYTES) {
    throw new Error("PDF dosyası boş olamaz ve 25 MB sınırını aşamaz.");
  }
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  if (!isValidPdfBytes(bytes)) {
    throw new Error(`"${file.name}" geçerli bir PDF dosyası değil (%PDF başlığı yok).`);
  }
  const safeBlob = new Blob([bytes], { type: "application/pdf" });

  const db = await openDb();
  const id = `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const record: StoredPdfRecord = {
    id,
    name: file.name,
    size: safeBlob.size,
    grade,
    subjectLabel: subjectLabel.trim() || "Genel Ders Notu",
    note: note.trim(),
    addedAt: Date.now(),
    blob: safeBlob,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => {
      const { blob: _blob, ...meta } = record;
      resolve(meta);
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function updatePdfMeta(
  id: string,
  patch: Partial<Pick<StoredPdfMeta, "grade" | "subjectLabel" | "note">>
): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const rec = getReq.result as StoredPdfRecord | undefined;
      if (!rec) {
        resolve();
        return;
      }
      store.put({ ...rec, ...patch });
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPdfBlob(id: string): Promise<Blob | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => {
      const rec = req.result as StoredPdfRecord | undefined;
      resolve(rec?.blob ?? null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteStoredPdf(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllStoredPdfs(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result ?? "");
      const idx = res.indexOf(",");
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64ToPdfBlob(base64: string): Blob | null {
  try {
    const binary = atob(base64);
    if (binary.length === 0 || binary.length > MAX_PDF_BYTES) return null;
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    if (!isValidPdfBytes(bytes)) return null;
    return new Blob([bytes], { type: "application/pdf" });
  } catch {
    return null;
  }
}

export async function exportPdfsAsEntries(): Promise<ExportedPdfEntry[]> {
  const db = await openDb();
  const records: StoredPdfRecord[] = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as StoredPdfRecord[]) ?? []);
    req.onerror = () => reject(req.error);
  });

  const out: ExportedPdfEntry[] = [];
  for (const rec of records) {
    const dataBase64 = await blobToBase64(rec.blob);
    const { blob: _b, ...meta } = rec;
    out.push({ ...meta, dataBase64 });
  }
  return out;
}

export async function importPdfEntries(entries: ExportedPdfEntry[]): Promise<number> {
  if (!Array.isArray(entries) || entries.length === 0) return 0;
  const db = await openDb();
  let count = 0;

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    for (const item of entries) {
      if (!item || typeof item.id !== "string" || typeof item.dataBase64 !== "string") {
        continue;
      }
      const blob = base64ToPdfBlob(item.dataBase64);
      if (!blob) continue;
      const record: StoredPdfRecord = {
        id: item.id,
        name: item.name || "Ders-Notu.pdf",
        size: blob.size,
        grade: Number(item.grade) || 9,
        subjectLabel: item.subjectLabel || "Genel Ders Notu",
        note: item.note || "",
        addedAt: Number(item.addedAt) || Date.now(),
        blob,
      };
      store.put(record);
      count += 1;
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return count;
}
