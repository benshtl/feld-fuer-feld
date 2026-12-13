import React from 'react';
import { pieceUri, PIECE_NAMES } from './pieces';
import type { Color, PieceType } from '../chess/core';

/* Kleine, sichere Textauszeichnung für Lektionen und Lehrer-Antworten:
 * **fett**, {wK} = Figurensymbol, Zeilen mit "• " = Aufzählung, Leerzeile = neuer Absatz.
 * Es wird nie HTML eingefügt – alles wird als Text gerendert. */

function inline(text: string, keyBase: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\{[wb][KQRBNP]\})/g;
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) out.push(<strong key={keyBase + i++} className="font-bold text-ink">{tok.slice(2, -2)}</strong>);
    else {
      const color = tok[1] as Color, type = tok[2].toLowerCase() as PieceType;
      out.push(<span key={keyBase + i++} className="piece-inline" role="img" aria-label={PIECE_NAMES[type]} style={{ backgroundImage: `url("${pieceUri(color, type)}")` }} />);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const paras = text.trim().split(/\n\s*\n/);
  return (
    <div className={className}>
      {paras.map((p, pi) => {
        const lines = p.split('\n');
        if (lines.every((l) => /^\s*[•-]\s/.test(l))) {
          return (
            <ul key={pi} className="my-2 space-y-1">
              {lines.map((l, li) => (
                <li key={li} className="flex gap-2"><span className="text-brand-2 dark:text-accent font-bold">•</span><span>{inline(l.replace(/^\s*[•-]\s/, ''), `${pi}-${li}-`)}</span></li>
              ))}
            </ul>
          );
        }
        return (
          <p key={pi} className={pi ? 'mt-3' : ''}>
            {lines.map((l, li) => <React.Fragment key={li}>{li > 0 && <br />}{inline(l, `${pi}-${li}-`)}</React.Fragment>)}
          </p>
        );
      })}
    </div>
  );
}
