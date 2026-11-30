import React from 'react';

interface SimpleMarkdownProps {
  content: string;
  className?: string;
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[0.88em] text-[#FDE68A]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const SimpleMarkdown: React.FC<SimpleMarkdownProps> = ({ content, className = '' }) => {
  const lines = (content || '').split('\n');
  const blocks: React.ReactNode[] = [];
  let inCode = false;
  let codeLines: string[] = [];

  const flushCode = (key: string) => {
    blocks.push(
      <pre
        key={key}
        className="my-3 overflow-x-auto rounded-lg border border-white/10 bg-[#0F131C] p-3 font-mono text-xs leading-relaxed text-[#D8E2F0]"
      >
        <code>{codeLines.join('\n')}</code>
      </pre>
    );
    codeLines = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trimEnd();
    if (line.trim().startsWith('```')) {
      if (inCode) {
        flushCode(`code-${index}`);
        inCode = false;
      } else {
        inCode = true;
      }
      return;
    }

    if (inCode) {
      codeLines.push(rawLine);
      return;
    }

    if (!line.trim()) {
      blocks.push(<div key={`sp-${index}`} className="h-2" />);
      return;
    }

    if (line.startsWith('### ')) {
      blocks.push(
        <h4 key={index} className="mt-4 mb-1.5 text-sm font-semibold text-[#F8FAFC]">
          {renderInline(line.slice(4))}
        </h4>
      );
      return;
    }

    if (line.startsWith('## ')) {
      blocks.push(
        <h3 key={index} className="mt-5 mb-2 border-b border-white/10 pb-1 text-base font-semibold text-white">
          {renderInline(line.slice(3))}
        </h3>
      );
      return;
    }

    if (line.startsWith('# ')) {
      blocks.push(
        <h2 key={index} className="mt-2 mb-3 text-lg font-semibold text-[#FFF4DC]">
          {renderInline(line.slice(2))}
        </h2>
      );
      return;
    }

    if (/^[-*]\s+/.test(line)) {
      blocks.push(
        <div key={index} className="flex gap-2 pl-2 text-sm leading-relaxed text-[#CBD5E1]">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#E5A93C]" />
          <span>{renderInline(line.replace(/^[-*]\s+/, ''))}</span>
        </div>
      );
      return;
    }

    if (/^\d+\.\s+/.test(line)) {
      const match = line.match(/^(\d+\.)\s+(.*)$/);
      blocks.push(
        <div key={index} className="flex gap-2 pl-2 text-sm leading-relaxed text-[#CBD5E1]">
          <span className="shrink-0 font-mono text-xs text-[#E5A93C] tabular-nums">{match?.[1]}</span>
          <span>{renderInline(match?.[2] ?? line)}</span>
        </div>
      );
      return;
    }

    blocks.push(
      <p key={index} className="text-sm leading-relaxed text-[#CBD5E1]">
        {renderInline(line)}
      </p>
    );
  });

  if (inCode && codeLines.length > 0) {
    flushCode('code-end');
  }

  return <div className={`space-y-1 ${className}`}>{blocks}</div>;
};
