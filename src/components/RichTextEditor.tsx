import { useRef } from "react";
import { Bold, Code, Heading1, Italic, Link2, List, ListOrdered, Quote, Strikethrough } from "lucide-react";

type Format = "bold" | "italic" | "strike" | "link" | "code" | "codeblock" | "heading" | "bullets" | "numbers" | "quote";

const controls: { format: Format; label: string; icon: typeof Bold }[] = [
  { format: "bold", label: "Bold", icon: Bold },
  { format: "italic", label: "Italic", icon: Italic },
  { format: "strike", label: "Strikethrough", icon: Strikethrough },
  { format: "link", label: "Link", icon: Link2 },
  { format: "code", label: "Inline code", icon: Code },
  { format: "codeblock", label: "Code block", icon: Code },
  { format: "heading", label: "Heading", icon: Heading1 },
  { format: "bullets", label: "Bulleted list", icon: List },
  { format: "numbers", label: "Numbered list", icon: ListOrdered },
  { format: "quote", label: "Quote", icon: Quote },
];

function formatSelection(format: Format, selected: string) {
  if (format === "link") {
    const label = selected || "link text";
    return { text: `[${label}](https://example.com)`, selection: [label.length + 3, label.length + 22] as const };
  }
  if (format === "heading" || format === "bullets" || format === "numbers" || format === "quote") {
    const prefix = format === "heading" ? "### " : format === "bullets" ? "- " : format === "numbers" ? "1. " : "> ";
    const lines = (selected || "text").split("\n");
    const text = lines.map(line => `${prefix}${line}`).join("\n");
    return { text, selection: [0, text.length] as const };
  }
  const wrappers: Record<Exclude<Format, "link" | "heading" | "bullets" | "numbers" | "quote">, [string, string, string]> = {
    bold: ["**", "**", "bold text"],
    italic: ["*", "*", "italic text"],
    strike: ["~~", "~~", "strikethrough text"],
    code: ["`", "`", "code"],
    codeblock: ["```\n", "\n```", "code"],
  };
  const [before, after, placeholder] = wrappers[format];
  const content = selected || placeholder;
  return { text: `${before}${content}${after}`, selection: [before.length, before.length + content.length] as const };
}

export default function RichTextEditor({
  value,
  onChange,
  maxLength,
  placeholder,
  className = "",
  "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const applyFormat = (format: Format) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const result = formatSelection(format, value.slice(start, end));
    const updated = `${value.slice(0, start)}${result.text}${value.slice(end)}`;
    onChange(maxLength ? updated.slice(0, maxLength) : updated);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + result.selection[0],
        Math.min(start + result.selection[1], maxLength ?? Infinity),
      );
    });
  };

  return (
    <div className={`overflow-hidden rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring ${className}`}>
      <textarea
        ref={textareaRef}
        aria-label={ariaLabel}
        value={value}
        onChange={event => onChange(event.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        className="block min-h-24 w-full resize-y bg-transparent p-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
      />
      <div role="toolbar" aria-label="Text formatting" className="flex flex-wrap gap-1 border-t border-input bg-muted/40 p-1.5">
        {controls.map(({ format, label, icon: Icon }) => (
          <button
            key={format}
            type="button"
            title={label}
            aria-label={label}
            onMouseDown={event => event.preventDefault()}
            onClick={() => applyFormat(format)}
            className="inline-flex h-8 w-8 items-center justify-center rounded text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Icon size={16} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}
