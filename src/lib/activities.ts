import type {
  NormalizedSummaryCard,
  NormalizedUnit,
  QuickCheckQuestion,
} from "../types/curriculum";

export interface StudyFlashcard {
  index: number;
  category:
    | "Konu Özü"
    | "Sınav İpucu"
    | "Kritik Bilgi"
    | "Hata Avı"
    | "Hızlı Soru";
  frontTitle: string;
  frontSub?: string;
  backBody: string;
  backTip?: string;
}

export interface TrueFalseItem {
  id: string;
  statement: string;
  isTrue: boolean;
  topicHeading: string;
  explanation: string;
}

export interface FillBlankItem {
  id: string;
  before: string;
  after: string;
  answer: string;
  options: string[];
  topicHeading: string;
  hint: string;
}

export const FLASHCARD_TARGET_COUNT = 20;

const TURKISH_STOPWORDS = new Set([
  "ve",
  "veya",
  "ile",
  "için",
  "gibi",
  "kadar",
  "olan",
  "olarak",
  "ancak",
  "fakat",
  "lakin",
  "çünkü",
  "eğer",
  "ise",
  "daha",
  "çok",
  "bir",
  "bu",
  "şu",
  "her",
  "tüm",
  "bütün",
  "diğer",
  "aynı",
  "farklı",
  "göre",
  "üzerinde",
  "üzerinden",
  "arasında",
  "içinde",
  "sonra",
  "önce",
  "kendi",
  "hem",
  "sadece",
  "yalnızca",
  "genellikle",
  "özellikle",
  "mutlaka",
  "temel",
  "genel",
  "örneğin",
  "kullanılır",
  "kullanılan",
  "sağlar",
  "bulunur",
  "olur",
  "edilir",
  "yapılır",
  "gerektirir",
  "oluşur",
  "ifade",
  "eder",
  "verir",
  "alır",
  "içerir",
  "sahiptir",
  "birlikte",
  "şekilde",
  "biçimde",
  "durumda",
  "zaman",
  "yerine",
  "karşı",
  "doğru",
  "yanlış",
  "sırasında",
  "sayesinde",
  "nedeniyle",
  "amacıyla",
  "üzerine",
  "böylece",
  "ayrıca",
  "hatta",
  "oyun",
  "okul",
  "bilgisayar",
  "program",
  "sistem",
  "uygulama",
  "işlem",
  "işlemi",
  "yapısı",
  "yöntemi",
]);

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = hashString(seedStr) || 1;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function firstSentence(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  const match = cleaned.match(/^.+?[.!?](?=\s|$)/);
  return match ? match[0].trim() : cleaned;
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 30);
}

/**
 * Generates an exact 20-card balanced flashcard deck for any unit
 * using summaryCards, bulletPoints, examTips, commonMistakes, and quickCheck.
 */
export function generateFlashcards20(
  cards: NormalizedSummaryCard[],
  questions: QuickCheckQuestion[],
  unitId: string
): StudyFlashcard[] {
  const deck: Omit<StudyFlashcard, "index">[] = [];
  const seenFronts = new Set<string>();

  const pushUnique = (item: Omit<StudyFlashcard, "index">) => {
    if (deck.length >= FLASHCARD_TARGET_COUNT) return;
    const key = `${item.category}|${item.frontTitle.toLocaleLowerCase("tr-TR")}|${item.backBody.slice(0, 45).toLocaleLowerCase("tr-TR")}`;
    if (seenFronts.has(key)) return;
    seenFronts.add(key);
    deck.push(item);
  };

  // 1. Core concept cards (all summary headings, up to 12 if huge unit)
  for (const card of cards) {
    if (deck.length >= 12) break;
    pushUnique({
      category: "Konu Özü",
      frontTitle: card.heading,
      frontSub: `Konu ${card.index + 1}`,
      backBody: card.coreIdea,
      backTip: card.examTip,
    });
  }

  // 2. QuickCheck exam questions (up to 5)
  for (let i = 0; i < questions.length; i += 1) {
    const q = questions[i];
    const correctOption = q.options[q.correctIndex] ?? "";
    pushUnique({
      category: "Hızlı Soru",
      frontTitle: q.question,
      frontSub: `Yazılı Sorusu ${i + 1}`,
      backBody: `Doğru cevap: ${correctOption}`,
      backTip: q.explanation,
    });
  }

  // 3. Common mistake traps (Hata Avı)
  for (const card of cards) {
    for (const mistake of card.mistakes) {
      pushUnique({
        category: "Hata Avı",
        frontTitle: `${card.heading} — Hangi tuzaktan kaçınmalısın?`,
        frontSub: `Konu ${card.index + 1} · Sık Yapılan Hata`,
        backBody: mistake,
        backTip: firstSentence(card.coreIdea),
      });
    }
  }

  // 4. Exam tips (Sınav İpucu)
  for (const card of cards) {
    if (!card.examTip) continue;
    pushUnique({
      category: "Sınav İpucu",
      frontTitle: `${card.heading} — Yazılıda nasıl sorulur?`,
      frontSub: `Konu ${card.index + 1} · Sınav Odağı`,
      backBody: card.examTip,
      backTip: firstSentence(card.coreIdea),
    });
  }

  // 5. Key bullet points (Kritik Bilgi)
  for (let bIdx = 0; bIdx < 8; bIdx += 1) {
    for (const card of cards) {
      const bp = card.bulletPoints[bIdx];
      if (!bp) continue;
      pushUnique({
        category: "Kritik Bilgi",
        frontTitle: `${card.heading} — Kritik nokta #${bIdx + 1}`,
        frontSub: `Konu ${card.index + 1}`,
        backBody: bp,
        backTip: card.examTip,
      });
    }
  }

  // 6. Remaining core summary cards if unit had > 12 headings
  for (const card of cards.slice(12)) {
    pushUnique({
      category: "Konu Özü",
      frontTitle: card.heading,
      frontSub: `Konu ${card.index + 1}`,
      backBody: card.coreIdea,
      backTip: card.examTip,
    });
  }

  // 7. Sentence-level reinforcement fallback (guarantees exact 20 cards even on minimal custom units)
  let round = 1;
  while (deck.length < FLASHCARD_TARGET_COUNT && cards.length > 0 && round <= 6) {
    for (const card of cards) {
      if (deck.length >= FLASHCARD_TARGET_COUNT) break;
      const sentences = splitSentences(card.coreIdea);
      const sentence =
        sentences[(round - 1) % Math.max(1, sentences.length)] ?? card.coreIdea;
      deck.push({
        category: "Kritik Bilgi",
        frontTitle: `${card.heading} — Pekiştirme #${round}`,
        frontSub: `Konu ${card.index + 1}`,
        backBody: sentence,
        backTip: card.examTip,
      });
    }
    round += 1;
  }

  // Keep first card as Konu Özü, lightly interleave the rest deterministically per unit
  if (deck.length > 2) {
    const first = deck[0];
    const rest = seededShuffle(deck.slice(1), `${unitId}-flash20`);
    return [first, ...rest]
      .slice(0, FLASHCARD_TARGET_COUNT)
      .map((item, idx) => ({ ...item, index: idx }));
  }

  return deck.map((item, idx) => ({ ...item, index: idx }));
}

/**
 * Turns a commonMistake string into a clean, natural Turkish false claim for True/False ("Hata Avı").
 */
function buildFalseClaimFromMistake(
  mistake: string,
  card: NormalizedSummaryCard
): { statement: string; explanation: string } {
  let raw = mistake.replace(/\s+/g, " ").trim();
  let trailingCorrection = "";

  // Extract trailing correction after "; oysa", "; ancak", "; halbuki", "; gerçekte", "; doğru..."
  const semiSplit = raw.split(
    /;\s*(?=(?:oysa|ancak|halbuki|gerçekte|doğru|her |bunun yerine|aksine|fakat))/i
  );
  if (semiSplit.length > 1) {
    raw = semiSplit[0].trim();
    trailingCorrection = semiSplit.slice(1).join("; ").trim();
  }

  // Extract trailing parenthetical correction e.g. "(ağlar seri iletişimle haberleşir)."
  const parenMatch = raw.match(/\(([^()]{14,})\)\.?$/);
  if (parenMatch) {
    if (!trailingCorrection) trailingCorrection = parenMatch[1].trim();
    raw = raw.slice(0, parenMatch.index).trim();
  }

  raw = raw.replace(/[.;:]+$/, "").trim();

  let statement: string;

  // Pattern 1: "...dığını / ...ceğini sanmak / düşünmek / zannetmek / varsaymak"
  const believeMatch = raw.match(
    /^(.+?)\s+(sanmak|düşünmek|zannetmek|varsaymak|zannetmektir|sanmaktır)$/i
  );
  if (believeMatch) {
    const body = believeMatch[1].trim();
    const clauseMatch = body.match(
      /^(.+?)(dığını|diğini|duğunu|düğünü|tığını|tiğini|tuğunu|tüğünü|acağını|eceğini|olduğunu|etmediğini|yapmadığını|gerektiğini)$/i
    );
    if (clauseMatch) {
      const stem = clauseMatch[1];
      const suffix = clauseMatch[2];
      // Convert accusative participle to nominative: -dığını -> -dığı, -ceğini -> -ceği
      const nominative = suffix.replace(/n([ıiuü])$/i, "$1");
      statement = `${stem}${nominative} doğrudur.`;
    } else {
      statement = `${body} şeklinde kabul etmek doğru bir yaklaşımdır.`;
    }
  } else if (/(mak|mek)$/i.test(raw)) {
    // Pattern 2: Action infinitive "... yazmak / atlamak / unutmak / kullanmak"
    statement = `${raw} doğru bir uygulamadır.`;
  } else {
    statement = `${raw}.`;
  }

  // Ensure initial capitalization
  if (statement.length > 0) {
    statement =
      statement.charAt(0).toLocaleUpperCase("tr-TR") + statement.slice(1);
  }

  const explanationParts = [
    `Bu ifade yanlıştır (Sık yapılan hata).`,
    trailingCorrection
      ? trailingCorrection.charAt(0).toLocaleUpperCase("tr-TR") +
        trailingCorrection.slice(1).replace(/\.?$/, ".")
      : mistake.replace(/\.?$/, "."),
  ];

  const coreHint = firstSentence(card.coreIdea);
  if (coreHint && !explanationParts.join(" ").includes(coreHint.slice(0, 24))) {
    explanationParts.push(`Doğru bilgi: ${coreHint}`);
  }

  return {
    statement,
    explanation: explanationParts.join(" "),
  };
}

/**
 * Generates 8–10 True/False ("Hata Avı") questions from commonMistake (False) and bulletPoints/coreIdea (True).
 */
export function generateTrueFalseItems(
  unit: NormalizedUnit
): TrueFalseItem[] {
  const falseItems: TrueFalseItem[] = [];
  const trueItems: TrueFalseItem[] = [];

  for (const card of unit.summaryCards) {
    for (let mIdx = 0; mIdx < card.mistakes.length; mIdx += 1) {
      const mistake = card.mistakes[mIdx];
      if (!mistake || mistake.length < 18) continue;
      const built = buildFalseClaimFromMistake(mistake, card);
      falseItems.push({
        id: `${unit.id}-tf-f-${card.index}-${mIdx}`,
        statement: built.statement,
        isTrue: false,
        topicHeading: card.heading,
        explanation: built.explanation,
      });
    }

    // Collect crisp factual sentences for TRUE statements
    const trueCandidates =
      card.bulletPoints.length > 0
        ? card.bulletPoints
        : splitSentences(card.coreIdea);

    for (let tIdx = 0; tIdx < trueCandidates.length; tIdx += 1) {
      const text = trueCandidates[tIdx].replace(/\s+/g, " ").trim();
      if (text.length < 35 || text.length > 230) continue;
      trueItems.push({
        id: `${unit.id}-tf-t-${card.index}-${tIdx}`,
        statement: /[.!?]$/.test(text) ? text : `${text}.`,
        isTrue: true,
        topicHeading: card.heading,
        explanation: `Bu ifade doğrudur. (${card.heading})`,
      });
    }
  }

  const pickedFalse = seededShuffle(falseItems, `${unit.id}-tf-false`).slice(
    0,
    5
  );
  const pickedTrue = seededShuffle(trueItems, `${unit.id}-tf-true`).slice(
    0,
    Math.max(5, 10 - pickedFalse.length)
  );

  return seededShuffle(
    [...pickedFalse, ...pickedTrue].slice(0, 10),
    `${unit.id}-tf-mix`
  );
}

function extractHeadingKeywords(heading: string): Set<string> {
  const words = heading.match(/[\p{L}\p{N}_+-]{3,}/gu) ?? [];
  const set = new Set<string>();
  for (const w of words) {
    const low = w.toLocaleLowerCase("tr-TR");
    if (!TURKISH_STOPWORDS.has(low)) set.add(low);
  }
  return set;
}

function pickBlankTarget(
  sentence: string,
  headingKeywords: Set<string>
): { start: number; end: number; answer: string } | null {
  // 1. Backticked code/term like `input()` or `SELECT`
  const backtickMatch = /`([^`]{2,26})`/.exec(sentence);
  if (backtickMatch && backtickMatch.index !== undefined) {
    return {
      start: backtickMatch.index,
      end: backtickMatch.index + backtickMatch[0].length,
      answer: backtickMatch[1].trim(),
    };
  }

  // Scan word tokens with exact indices
  const tokenRegex = /[\p{L}][\p{L}\p{N}-]{1,24}/gu;
  let best: { start: number; end: number; answer: string; score: number } | null =
    null;

  let m: RegExpExecArray | null;
  while ((m = tokenRegex.exec(sentence)) !== null) {
    const raw = m[0];
    const start = m.index;
    const end = start + raw.length;

    // Avoid blanking words with apostrophe right after if it makes reading awkward,
    // actually keeping apostrophe suffix after blank (e.g. "_____'da") is great in Turkish!
    const low = raw.toLocaleLowerCase("tr-TR");
    if (TURKISH_STOPWORDS.has(low)) continue;
    if (raw.length < 3 && !/^[A-Z]{2,3}$/.test(raw)) continue;

    let score = 0;

    // Technical acronyms (IP, MAC, LAN, WAN, CPU, RAM, SQL, HTML, HTTP, DNS...)
    if (/^[A-ZÇĞİÖŞÜ]{2,8}$/.test(raw)) {
      score += 55;
    }

    // Appears directly in the topic heading
    if (headingKeywords.has(low)) {
      score += 42;
    }

    // Inside parentheses like (Flowchart), (Switch), (Bus)
    if (
      start > 0 &&
      sentence[start - 1] === "(" &&
      end < sentence.length &&
      sentence[end] === ")"
    ) {
      score += 36;
    }

    // Capitalized mid-sentence technical proper noun (Python, Ethernet, Bluetooth, Yıldız...)
    if (start > 2 && /^[A-ZÇĞİÖŞÜ][\p{Ll}]{2,}$/u.test(raw)) {
      score += 24;
    }

    // Longer domain-specific word
    if (raw.length >= 8 && raw.length <= 18) {
      score += 18;
    } else if (raw.length >= 5) {
      score += 10;
    }

    // Prefer terms not at position 0 so sentence starts clearly
    if (start === 0) score -= 12;

    if (!best || score > best.score) {
      best = { start, end, answer: raw, score };
    }
  }

  if (!best || best.score < 16) return null;
  return { start: best.start, end: best.end, answer: best.answer };
}

/**
 * Generates 6–8 Fill-in-the-Blank ("Boşluk Doldurma") exercises with a 4-option Word Bank
 * plus keyboard input support.
 */
export function generateFillBlankItems(
  unit: NormalizedUnit
): FillBlankItem[] {
  const rawItems: {
    id: string;
    before: string;
    after: string;
    answer: string;
    topicHeading: string;
    hint: string;
  }[] = [];

  const usedAnswers = new Set<string>();

  for (const card of unit.summaryCards) {
    const headingKeys = extractHeadingKeywords(card.heading);
    const sentences = [
      ...card.bulletPoints,
      ...splitSentences(card.coreIdea),
    ].filter((s) => s.length >= 45 && s.length <= 220);

    let addedForCard = 0;
    for (let sIdx = 0; sIdx < sentences.length; sIdx += 1) {
      if (addedForCard >= 2) break;
      const sentence = sentences[sIdx].replace(/\s+/g, " ").trim();
      const target = pickBlankTarget(sentence, headingKeys);
      if (!target) continue;

      const normAns = target.answer.toLocaleLowerCase("tr-TR");
      if (usedAnswers.has(normAns)) continue;
      usedAnswers.add(normAns);

      rawItems.push({
        id: `${unit.id}-fb-${card.index}-${sIdx}`,
        before: sentence.slice(0, target.start),
        after: sentence.slice(target.end),
        answer: target.answer,
        topicHeading: card.heading,
        hint: `Konu: ${card.heading} (${target.answer.length} karakter, "${target.answer[0]}" ile başlar)`,
      });
      addedForCard += 1;
    }
  }

  // Build distractor pool from all unit answers + heading keywords + quickCheck options
  const distractorPool: string[] = [];
  const poolSeen = new Set<string>();
  const addPool = (word: string) => {
    const clean = word.trim();
    if (clean.length < 2 || clean.length > 26) return;
    const low = clean.toLocaleLowerCase("tr-TR");
    if (TURKISH_STOPWORDS.has(low) || poolSeen.has(low)) return;
    poolSeen.add(low);
    distractorPool.push(clean);
  };

  for (const item of rawItems) addPool(item.answer);
  for (const card of unit.summaryCards) {
    for (const kw of card.heading.match(/[\p{L}\p{N}-]{3,20}/gu) ?? []) {
      addPool(kw);
    }
  }
  for (const q of unit.quickCheck) {
    for (const opt of q.options) {
      if (opt.length <= 24) addPool(opt);
    }
  }

  const selected = seededShuffle(rawItems, `${unit.id}-fb-list`).slice(0, 8);

  return selected.map((item) => {
    const ansLow = item.answer.toLocaleLowerCase("tr-TR");
    const distractors = seededShuffle(
      distractorPool.filter((w) => w.toLocaleLowerCase("tr-TR") !== ansLow),
      `${item.id}-dist`
    ).slice(0, 3);

    const options = seededShuffle(
      [item.answer, ...distractors],
      `${item.id}-opts`
    );

    return {
      ...item,
      options,
    };
  });
}
