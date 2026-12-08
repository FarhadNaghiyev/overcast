import type { ReactNode } from "react";

interface FormattedMessageProps {
  content: string;
}

function renderInlineFormatting(text: string, keyPrefix: string): ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key} className="font-semibold text-[var(--foreground)]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-[var(--surface)] border border-[var(--border)] font-mono text-[0.85em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      parts.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

/**
 * Safely renders lightweight markdown (paragraphs, bullet/numbered lists, bold, inline code)
 * into React elements without dangerouslySetInnerHTML.
 */
export function FormattedMessage({ content }: FormattedMessageProps) {
  const blocks = content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className="space-y-2 leading-relaxed">
      {blocks.map((block, blockIdx) => {
        const lines = block.split("\n").map((l) => l.trimEnd());
        const isBulletList = lines.every((l) => /^[-*]\s+/.test(l.trim()));
        const isOrderedList = lines.every((l) => /^\d+\.\s+/.test(l.trim()));

        if (isBulletList) {
          return (
            <ul key={blockIdx} className="list-disc pl-4 space-y-1">
              {lines.map((line, lineIdx) => (
                <li key={lineIdx}>
                  {renderInlineFormatting(
                    line.trim().replace(/^[-*]\s+/, ""),
                    `${blockIdx}-${lineIdx}`
                  )}
                </li>
              ))}
            </ul>
          );
        }

        if (isOrderedList) {
          return (
            <ol key={blockIdx} className="list-decimal pl-4 space-y-1">
              {lines.map((line, lineIdx) => (
                <li key={lineIdx}>
                  {renderInlineFormatting(
                    line.trim().replace(/^\d+\.\s+/, ""),
                    `${blockIdx}-${lineIdx}`
                  )}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={blockIdx}>
            {lines.map((line, lineIdx) => (
              <span key={lineIdx}>
                {lineIdx > 0 && <br />}
                {renderInlineFormatting(line, `${blockIdx}-${lineIdx}`)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
