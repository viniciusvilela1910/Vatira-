import React, { useState } from 'react';
import { Check, Copy, CheckCircle2, XCircle } from 'lucide-react';
import { SimpleBarChart, SimpleLineChart } from './Charts';
import type { AiPendingAction } from '../types/vatira';

interface MarkdownRendererProps {
  content: string;
  pendingActions?: AiPendingAction[];
  onConfirmAction?: (action: AiPendingAction) => void;
  onRejectAction?: (actionId: string) => void;
}

const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-[#27362E] bg-[#0B120F]">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#223029] text-xs text-[#93A89C]">
        <span>{language || 'código'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-[#E8F0EB] hover:text-[#36C98A] transition-colors whitespace-nowrap shrink-0"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#36C98A]" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copiado' : 'Copiar'}</span>
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs leading-relaxed font-mono text-[#E8F0EB]">
        <code>{code}</code>
      </pre>
    </div>
  );
};

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={match.index} className="font-semibold text-[#111A15] dark:text-[#E8F0EB]">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={match.index}
          className="px-1.5 py-0.5 rounded bg-[#E2EAE5] dark:bg-[#223029] font-mono text-[12px] text-[#078A5B] dark:text-[#36C98A]"
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(
        <em key={match.index} className="italic">
          {raw.slice(1, -1)}
        </em>
      );
    } else if (match[2] && match[3]) {
      tokens.push(
        <a
          key={match.index}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-[#078A5B] dark:text-[#36C98A] hover:opacity-80"
        >
          {match[2]}
        </a>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  pendingActions,
  onConfirmAction,
  onRejectAction,
}) => {
  const blocks: React.ReactNode[] = [];
  const fencedRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let blockKey = 0;

  const renderProseChunk = (prose: string, keyPrefix: string) => {
    const lines = prose.split('\n');
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];

      // Markdown table detection
      if (
        line.trim().startsWith('|') &&
        i + 1 < lines.length &&
        /^\|?[\s:-]+\|/.test(lines[i + 1].trim())
      ) {
        const headerCells = line
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim());
        i += 2; // skip header & separator
        const bodyRows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          bodyRows.push(
            lines[i]
              .trim()
              .replace(/^\||\|$/g, '')
              .split('|')
              .map((c) => c.trim())
          );
          i++;
        }
        blocks.push(
          <div
            key={`${keyPrefix}_tbl_${i}`}
            className="my-3 overflow-x-auto rounded-xl border border-[#D4DFD8] dark:border-[#26352E]"
          >
            <table className="w-full text-xs text-left">
              <thead className="bg-[#EAF1EC] dark:bg-[#141E19] text-[#111A15] dark:text-[#E8F0EB]">
                <tr>
                  {headerCells.map((hc, ci) => (
                    <th key={ci} className="px-3 py-2 font-semibold border-b border-[#D4DFD8] dark:border-[#26352E]">
                      {hc}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bodyRows.map((row, ri) => (
                  <tr key={ri} className="border-b last:border-0 border-[#E3ECE6] dark:border-[#1E2B24]">
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 text-[#33463B] dark:text-[#C5D4CB]">
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      if (line.startsWith('### ')) {
        blocks.push(
          <h4 key={`${keyPrefix}_h3_${i}`} className="text-sm font-semibold mt-3 mb-1 text-[#111A15] dark:text-[#E8F0EB]">
            {renderInline(line.slice(4))}
          </h4>
        );
      } else if (line.startsWith('## ')) {
        blocks.push(
          <h3 key={`${keyPrefix}_h2_${i}`} className="text-base font-semibold mt-3.5 mb-1.5 text-[#111A15] dark:text-[#E8F0EB]">
            {renderInline(line.slice(3))}
          </h3>
        );
      } else if (line.startsWith('# ')) {
        blocks.push(
          <h2 key={`${keyPrefix}_h1_${i}`} className="text-lg font-bold mt-4 mb-2 text-[#111A15] dark:text-[#E8F0EB]">
            {renderInline(line.slice(2))}
          </h2>
        );
      } else if (/^\s*[-*]\s+/.test(line)) {
        const listItems: string[] = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          listItems.push(lines[i].replace(/^\s*[-*]\s+/, ''));
          i++;
        }
        blocks.push(
          <ul key={`${keyPrefix}_ul_${i}`} className="list-disc pl-5 my-2 space-y-1 text-sm">
            {listItems.map((item, li) => (
              <li key={li}>{renderInline(item)}</li>
            ))}
          </ul>
        );
        continue;
      } else if (/^\s*\d+\.\s+/.test(line)) {
        const listItems: string[] = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          listItems.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
          i++;
        }
        blocks.push(
          <ol key={`${keyPrefix}_ol_${i}`} className="list-decimal pl-5 my-2 space-y-1 text-sm">
            {listItems.map((item, li) => (
              <li key={li}>{renderInline(item)}</li>
            ))}
          </ol>
        );
        continue;
      } else if (line.trim().length > 0) {
        blocks.push(
          <p key={`${keyPrefix}_p_${i}`} className="text-sm leading-relaxed my-1.5">
            {renderInline(line)}
          </p>
        );
      }
      i++;
    }
  };

  while ((match = fencedRegex.exec(content)) !== null) {
    if (match.index > lastIdx) {
      renderProseChunk(content.slice(lastIdx, match.index), `prose_${blockKey++}`);
    }
    const lang = match[1].trim().toLowerCase();
    const code = match[2].trim();

    if (lang === 'vatira-chart') {
      try {
        const spec = JSON.parse(code) as {
          type?: 'bar' | 'line';
          title?: string;
          labels?: string[];
          values?: number[];
          unit?: 'R$' | '%' | 'un';
        };
        if (Array.isArray(spec.labels) && Array.isArray(spec.values)) {
          blocks.push(
            <div
              key={`chart_${blockKey++}`}
              className="my-3 p-4 rounded-xl border border-[#D4DFD8] dark:border-[#26352E] bg-[#F7FAF8] dark:bg-[#111A16]"
            >
              {spec.title && (
                <div className="text-xs font-semibold mb-2 text-[#111A15] dark:text-[#E8F0EB]">
                  {spec.title}
                </div>
              )}
              {spec.type === 'line' ? (
                <SimpleLineChart labels={spec.labels} values={spec.values} unit={spec.unit ?? 'R$'} height={150} />
              ) : (
                <SimpleBarChart labels={spec.labels} values={spec.values} unit={spec.unit ?? 'R$'} height={150} />
              )}
            </div>
          );
        }
      } catch {
        blocks.push(<CodeBlock key={`code_${blockKey++}`} language={lang} code={code} />);
      }
    } else if (lang === 'vatira-action') {
      // Rendered below via pendingActions prop for explicit confirmation
    } else {
      blocks.push(<CodeBlock key={`code_${blockKey++}`} language={lang} code={code} />);
    }

    lastIdx = fencedRegex.lastIndex;
  }

  if (lastIdx < content.length) {
    renderProseChunk(content.slice(lastIdx), `prose_${blockKey++}`);
  }

  return (
    <div className="space-y-1">
      {blocks}
      {pendingActions && pendingActions.length > 0 && (
        <div className="mt-3 space-y-2">
          {pendingActions.map((act) => (
            <div
              key={act.id}
              className="p-3.5 rounded-xl border border-[#078A5B]/40 bg-[#078A5B]/10 dark:bg-[#078A5B]/15"
            >
              <div className="text-xs font-semibold text-[#078A5B] dark:text-[#36C98A] mb-1">
                Sugestão de alteração no VATIRA
              </div>
              <div className="text-sm text-[#111A15] dark:text-[#E8F0EB] mb-3">{act.summary}</div>
              {act.status === 'pendente' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onConfirmAction?.(act)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#078A5B] hover:bg-[#06754D] text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Confirmar e registrar
                  </button>
                  <button
                    type="button"
                    onClick={() => onRejectAction?.(act.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#C6D4CC] dark:border-[#2D3E35] text-[#455A4F] dark:text-[#C5D4CB] hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Cancelar
                  </button>
                </div>
              ) : (
                <div className="text-xs font-medium text-[#60756A] dark:text-[#93A89C]">
                  {act.status === 'confirmada'
                    ? 'Alteração confirmada e salva nos seus registros.'
                    : 'Alteração descartada pelo usuário.'}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
