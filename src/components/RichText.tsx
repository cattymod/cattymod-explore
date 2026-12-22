import type { CSSProperties, ReactNode } from "react";

function safeHref(href: string) {
  try {
    const url = new URL(href);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function renderInline(text: string, linkify: boolean): ReactNode[] {
  const pattern = /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*\*(.+?)\*\*|__(.+?)__|\*(.+?)\*|_(.+?)_|~~(.+?)~~/g;
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text))) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    const key = `${match.index}-${match[0]}`;
    if (match[1]) nodes.push(<code key={key} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">{match[1]}</code>);
    else if (match[2] && match[3]) {
      const href = safeHref(match[3]);
      nodes.push(href && linkify
        ? <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{match[2]}</a>
        : match[2]);
    } else if (match[4] || match[5]) nodes.push(<strong key={key}>{match[4] || match[5]}</strong>);
    else if (match[6] || match[7]) nodes.push(<em key={key}>{match[6] || match[7]}</em>);
    else if (match[8]) nodes.push(<del key={key}>{match[8]}</del>);
    cursor = pattern.lastIndex;
  }

  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

function renderBlocks(markdown: string, linkify: boolean): ReactNode[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index++;
      continue;
    }

    if (/^\s*```/.test(line)) {
      const code: string[] = [];
      index++;
      while (index < lines.length && !/^\s*```/.test(lines[index])) code.push(lines[index++]);
      if (index < lines.length) index++;
      blocks.push(<pre key={`code-${index}`} className="my-2 overflow-x-auto rounded-md bg-muted p-3 text-sm"><code>{code.join("\n")}</code></pre>);
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const Tag = `h${heading[1].length}` as "h1";
      blocks.push(<Tag key={`heading-${index}`} className="my-2 font-bold">{renderInline(heading[2], linkify)}</Tag>);
      index++;
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^\s*>\s?/.test(lines[index])) quote.push(lines[index++].replace(/^\s*>\s?/, ""));
      blocks.push(<blockquote key={`quote-${index}`} className="my-2 border-l-2 border-border pl-3 text-muted-foreground">{renderBlocks(quote.join("\n"), linkify)}</blockquote>);
      continue;
    }

    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items: ReactNode[] = [];
      while (index < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[index])) {
        items.push(<li key={index}>{renderInline(lines[index].replace(/^\s*([-*+]|\d+\.)\s+/, ""), linkify)}</li>);
        index++;
      }
      const List = ordered ? "ol" : "ul";
      blocks.push(<List key={`list-${index}`} className={`my-2 pl-6 ${ordered ? "list-decimal" : "list-disc"}`}>{items}</List>);
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length && lines[index].trim() && !/^\s*```/.test(lines[index]) && !/^(#{1,6})\s+/.test(lines[index]) && !/^\s*>/.test(lines[index]) && !/^\s*([-*+]|\d+\.)\s+/.test(lines[index])) {
      paragraph.push(lines[index++]);
    }
    blocks.push(<p key={`paragraph-${index}`} className="my-1 whitespace-pre-wrap">{paragraph.map((part, partIndex) => <span key={partIndex}>{partIndex > 0 && <br />}{renderInline(part, linkify)}</span>)}</p>);
  }

  return blocks;
}

export default function RichText({ children, className = "", linkify = true, style }: { children: string; className?: string; linkify?: boolean; style?: CSSProperties }) {
  return <div className={`break-words ${className}`} style={style}>{renderBlocks(children, linkify)}</div>;
}
