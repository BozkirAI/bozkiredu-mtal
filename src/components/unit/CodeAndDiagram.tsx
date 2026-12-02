import { useEffect, useState } from "react";
import { Check, Code2, Copy, Maximize2, Network, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

interface CodeAndDiagramProps {
  kind: "code" | "diagram";
  content: string;
}

const KEYWORD_REGEX =
  /\b(if|else|elif|for|while|do|switch|case|break|continue|return|def|class|struct|interface|abstract|virtual|override|public|private|protected|internal|static|readonly|void|int|float|double|decimal|bool|boolean|string|str|char|var|let|const|function|async|await|try|catch|finally|throw|new|this|base|super|import|from|export|default|using|namespace|true|false|null|None|True|False|and|or|not|in|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|ALTER|DROP|TABLE|DATABASE|PRIMARY|FOREIGN|KEY|REFERENCES|JOIN|INNER|LEFT|RIGHT|ON|GROUP|BY|HAVING|ORDER|ASC|DESC|LIMIT|DISTINCT|AS|COUNT|SUM|AVG|MIN|MAX|AND|OR|NOT|NULL|CHECK|UNIQUE|DEFAULT|BEGIN|END|BAŞLA|BİTİR|OKU|YAZ|EĞER|İSE|DEĞİLSE|TEKRARLA|HESAPLA)\b/g;

function renderMonochromeCodeLine(line: string, lineIdx: number) {
  const trimmed = line.trimStart();
  const isFullComment =
    trimmed.startsWith("//") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("--") ||
    trimmed.startsWith("/*") ||
    trimmed.startsWith("*");

  if (isFullComment) {
    return (
      <span key={lineIdx} className="italic" style={{ color: "var(--ink-muted)" }}>
        {line || " "}
      </span>
    );
  }

  // Split inline comment if present (avoid breaking URLs like http://)
  let codePart = line;
  let commentPart = "";
  const commentMatch = line.match(/(\s(?:\/\/|#|--)\s.*)$/);
  if (commentMatch && commentMatch.index !== undefined) {
    codePart = line.slice(0, commentMatch.index);
    commentPart = line.slice(commentMatch.index);
  }

  // Tokenize strings and keywords in pure monochrome (weight & style only)
  const parts: React.ReactNode[] = [];
  const tokenRegex = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  const pushCodeChunk = (chunk: string) => {
    let kLast = 0;
    KEYWORD_REGEX.lastIndex = 0;
    let km: RegExpExecArray | null;
    while ((km = KEYWORD_REGEX.exec(chunk)) !== null) {
      if (km.index > kLast) {
        parts.push(
          <span key={`t-${keyCounter++}`}>{chunk.slice(kLast, km.index)}</span>
        );
      }
      parts.push(
        <strong
          key={`k-${keyCounter++}`}
          className="font-bold"
          style={{ color: "var(--ink-primary)" }}
        >
          {km[0]}
        </strong>
      );
      kLast = km.index + km[0].length;
    }
    if (kLast < chunk.length) {
      parts.push(<span key={`t-${keyCounter++}`}>{chunk.slice(kLast)}</span>);
    }
  };

  while ((match = tokenRegex.exec(codePart)) !== null) {
    if (match.index > last) {
      pushCodeChunk(codePart.slice(last, match.index));
    }
    parts.push(
      <span
        key={`s-${keyCounter++}`}
        className="underline decoration-dotted underline-offset-2"
        style={{ color: "var(--ink-secondary)" }}
      >
        {match[0]}
      </span>
    );
    last = match.index + match[0].length;
  }
  if (last < codePart.length) {
    pushCodeChunk(codePart.slice(last));
  }

  if (commentPart) {
    parts.push(
      <span
        key={`c-${keyCounter++}`}
        className="italic"
        style={{ color: "var(--ink-muted)" }}
      >
        {commentPart}
      </span>
    );
  }

  return parts.length > 0 ? parts : " ";
}

export function CodeAndDiagram({ kind, content }: CodeAndDiagramProps) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const reduced = useReducedMotion();

  const isCode = kind === "code";
  const label = isCode ? "Kod Örneği" : "Şema / Görsel Özet";
  const lines = content.replace(/\r\n/g, "\n").split("\n");

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setExpanded(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const renderBody = (large: boolean) => {
    if (!isCode) {
      return (
        <pre
          className={`thin-scroll font-mono-code overflow-x-auto leading-relaxed ${
            large ? "p-6 text-sm" : "p-4 text-xs sm:text-[13px]"
          }`}
        >
          <code>{content}</code>
        </pre>
      );
    }

    return (
      <div
        className={`thin-scroll font-mono-code overflow-x-auto ${
          large ? "p-6 text-sm" : "p-4 text-xs sm:text-[13px]"
        }`}
      >
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx}>
                <td
                  className="select-none pr-4 text-right align-top tabular-nums"
                  style={{
                    color: "var(--ink-muted)",
                    width: "2.25rem",
                    borderRight: "1px solid var(--border-hairline)",
                  }}
                >
                  {idx + 1}
                </td>
                <td className="whitespace-pre pl-4 align-top leading-relaxed">
                  {renderMonochromeCodeLine(line, idx)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <>
      <div
        className="overflow-hidden border"
        style={{
          borderColor: "var(--border-hairline)",
          backgroundColor: "var(--surface-subtle)",
        }}
      >
        <div
          className="flex items-center justify-between gap-2 border-b px-3.5 py-2 text-xs font-semibold"
          style={{
            borderColor: "var(--border-hairline)",
            color: "var(--ink-secondary)",
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            {isCode ? (
              <Code2 className="h-3.5 w-3.5" />
            ) : (
              <Network className="h-3.5 w-3.5" />
            )}
            <span>{label}</span>
            {isCode && (
              <span
                className="text-[11px] font-normal tabular-nums"
                style={{ color: "var(--ink-muted)" }}
              >
                ({lines.length} satır)
              </span>
            )}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="pressable inline-flex items-center gap-1 border px-2 py-0.5 text-xs font-semibold"
              style={{
                borderColor: "var(--border-hairline)",
                backgroundColor: "var(--surface-page)",
                color: "var(--ink-primary)",
              }}
              aria-label={`${label} tam ekran büyüt`}
            >
              <Maximize2 className="h-3 w-3" />
              <span className="hidden sm:inline">Büyüt</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="pressable inline-flex items-center gap-1.5 border px-2 py-0.5 text-xs font-semibold"
              style={{
                borderColor: copied
                  ? "var(--border-strong)"
                  : "var(--border-hairline)",
                backgroundColor: copied ? "var(--inv-bg)" : "var(--surface-page)",
                color: copied ? "var(--inv-ink)" : "var(--ink-primary)",
              }}
            >
              <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                <AnimatePresence mode="popLayout" initial={false}>
                  {copied ? (
                    <motion.span
                      key="check"
                      initial={
                        reduced
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.25, filter: "blur(4px)" }
                      }
                      animate={
                        reduced
                          ? { opacity: 1 }
                          : { opacity: 1, scale: 1, filter: "blur(0px)" }
                      }
                      exit={
                        reduced
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.25, filter: "blur(4px)" }
                      }
                      transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                      className="inline-flex"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="copy"
                      initial={
                        reduced
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.25, filter: "blur(4px)" }
                      }
                      animate={
                        reduced
                          ? { opacity: 1 }
                          : { opacity: 1, scale: 1, filter: "blur(0px)" }
                      }
                      exit={
                        reduced
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.25, filter: "blur(4px)" }
                      }
                      transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                      className="inline-flex"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
              <span>{copied ? "Kopyalandı" : "Kopyala"}</span>
            </button>
          </div>
        </div>

        {renderBody(false)}
      </div>

      {/* Fullscreen inspection modal */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            key="diagram-fullscreen"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--ink-primary) 55%, transparent)",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            onClick={() => setExpanded(false)}
            role="dialog"
            aria-modal="true"
            aria-label={`${label} tam ekran görünüm`}
          >
            <motion.div
              className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden border-2"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--surface-page)",
              }}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="flex items-center justify-between border-b px-4 py-3"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--surface-subtle)",
                }}
              >
                <span className="inline-flex items-center gap-2 text-sm font-bold">
                  {isCode ? (
                    <Code2 className="h-4 w-4" />
                  ) : (
                    <Network className="h-4 w-4" />
                  )}
                  <span>{label} — Tam Ekran</span>
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="pressable btn-subtle inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copied ? "Kopyalandı" : "Kopyala"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    className="pressable btn-ink inline-flex h-8 w-8 items-center justify-center"
                    aria-label="Tam ekranı kapat"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div
                className="thin-scroll overscroll-contain flex-1 overflow-auto"
                style={{ backgroundColor: "var(--surface-subtle)" }}
              >
                {renderBody(true)}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
