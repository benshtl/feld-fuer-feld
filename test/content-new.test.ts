/* Prüft die Inhalte ab Stufe 3: Legalität, Ziele, Zugfolgen, gefährdete Figuren */
import { Chess, withTurn, sqIndex, F_KCASTLE, F_QCASTLE, F_EP, type Move } from '../src/chess/core';
import { LESSONS } from '../src/content/stages';
import { threatsAgainst } from '../src/chess/facts';
import type { Goal } from '../src/content/types';

const MIN_STAGE = +(process.env.STAGE || 3);
let fails = 0;
const fail = (msg: string) => { fails++; console.log('FAIL ' + msg); };

function mateInOne(c: Chess) { return c.moves().some((m) => { c.move(m.uci); const r = c.isCheckmate(); c.undo(); return r; }); }
export function goalOk(goal: Goal, m: Move, d: Chess): boolean {
  switch (goal) {
    case 'check': return d.inCheck();
    case 'mate': return d.isCheckmate();
    case 'escape': return true;
    case 'escape-king': return m.piece === 'k';
    case 'escape-capture': return !!m.captured;
    case 'escape-block': return m.piece !== 'k' && !m.captured;
    case 'castle': return !!(m.flags & (F_KCASTLE | F_QCASTLE));
    case 'castle-k': return !!(m.flags & F_KCASTLE);
    case 'castle-q': return !!(m.flags & F_QCASTLE);
    case 'ep': return !!(m.flags & F_EP);
    case 'promote': return !!m.promotion;
    case 'promote-q': return m.promotion === 'q';
    case 'promote-n': return m.promotion === 'n';
    case 'safe': return threatsAgainst(d, m.color).every((t) => !t.hanging);
    case 'stop-mate': return !d.isCheckmate() && !mateInOne(d);
  }
}
const hanging = (c: Chess, col: 'w' | 'b') => threatsAgainst(c, col).filter((t) => t.hanging).map((t) => t.square).sort();

for (const l of LESSONS.filter((x) => x.stage >= MIN_STAGE)) {
  let graded = 0, afterCheck = false;
  l.steps.forEach((s, i) => {
    const where = `${l.id} #${i + 1} (${s.t})`;
    if (s.t === 'check') { afterCheck = true; return; }
    if (afterCheck) graded++;
    const fen = 'fen' in s ? s.fen : undefined;
    if (fen) {
      let c: Chess;
      try { c = new Chess(fen); } catch { fail(`${where}: FEN ungültig ${fen}`); return; }
      const side = c.turnColor();
      if (new Chess(withTurn(fen, side === 'w' ? 'b' : 'w')).inCheck()) fail(`${where}: illegal – Seite ohne Zug steht im Schach (${fen})`);
      const kings = c.pieces().filter((p) => p.type === 'k');
      if (!['stars', 'capture'].includes(s.t) && kings.length && kings.length !== 2) fail(`${where}: ${kings.length} Könige`);
      for (const p of c.pieces()) if (p.type === 'p' && (p.square[1] === '1' || p.square[1] === '8')) fail(`${where}: Bauer auf ${p.square}`);
    }
    switch (s.t) {
      case 'move': {
        const c = new Chess(s.fen);
        for (const a of s.accept ?? []) if (c.findMove(a) < 0) fail(`${where}: Zug ${a} nicht legal`);
        for (const w of Object.keys(s.wrong || {})) if (c.findMove(w) < 0) fail(`${where}: Falschzug ${w} nicht legal`);
        if (!s.accept?.length && !s.goal) fail(`${where}: weder accept noch goal`);
        if (c.turnColor() === 'b' && s.orientation !== 'b') fail(`${where}: Schwarz am Zug, aber Brett nicht gedreht`);
        if (s.goal) {
          const hits = c.moves().filter((m) => { const d = c.clone(); d.move(m.uci); return goalOk(s.goal!, m, d); }).map((m) => m.san);
          const n = c.moves().length;
          if (!hits.length) fail(`${where}: kein Zug erfüllt ${s.goal}`);
          else if ((s.goal === 'safe' || s.goal === 'stop-mate') && hits.length === n) fail(`${where}: ${s.goal} – JEDER Zug erfüllt das Ziel (${n})`);
          else console.log(`     ${where}: ${s.goal} → ${hits.length}/${n}: ${hits.slice(0, 12).join(' ')}`);
          if (s.goal === 'safe' && !hanging(c, c.turnColor()).length) fail(`${where}: safe – vorher hängt gar nichts`);
          if (s.goal === 'stop-mate') { const d = withTurn(s.fen, c.turnColor() === 'w' ? 'b' : 'w'); if (!mateInOne(new Chess(d))) fail(`${where}: stop-mate – Gegner droht gar kein Matt`); }
          if (s.goal === 'mate') { const st = c.moves().filter((m) => { const d = c.clone(); d.move(m.uci); return d.isStalemate(); }).map((m) => m.san); if (st.length) console.log(`       Patt-Fallen: ${st.join(' ')}`); }
        } else console.log(`     ${where}: accept ${(s.accept ?? []).join(' ')}`);
        break;
      }
      case 'line': {
        const c = new Chess(s.fen);
        const side = s.side ?? c.turnColor();
        if ((s.orientation ?? side) !== side) console.log(`       Hinweis: Ausrichtung ≠ Seite`);
        let ok = true;
        s.moves.forEach((m, k) => {
          if (!ok) return;
          const mv = c.move(m);
          if (!mv) { fail(`${where}: Zug ${k + 1} (${m}) illegal in ${c.fen()}`); ok = false; return; }
          if (k === s.moves.length - 1 && s.last) { const d = c.clone(); if (!goalOk(s.last, mv, d)) fail(`${where}: letzter Zug erfüllt ${s.last} nicht`); }
        });
        for (const k of Object.keys(s.notes ?? {})) if (+k >= s.moves.length) fail(`${where}: Notiz ${k} ohne Zug`);
        if (ok) console.log(`     ${where}: ${s.moves.length} Züge, Seite ${side}, ${Object.keys(s.notes ?? {}).length} Notizen`);
        break;
      }
      case 'play': {
        const c = new Chess(s.fen);
        if (c.status().over) fail(`${where}: Spiel schon vorbei`);
        console.log(`     ${where}: ${JSON.stringify(s.goal)} Limit ${s.limit ?? '–'} Stufe ${s.level ?? 4}`);
        break;
      }
      case 'tap': {
        if (Array.isArray(s.targets)) for (const q of s.targets) if (sqIndex(q) < 0) fail(`${where}: Feld ${q}`);
        if (s.fen && Array.isArray(s.targets) && /gefahr|hängt|gefahrlos|kannst du schlagen/i.test(s.text)) {
          const c = new Chess(s.fen);
          const white = s.targets.every((q) => c.get(q)?.color === 'w');
          const black = s.targets.every((q) => c.get(q)?.color === 'b');
          const want = [...s.targets].sort().join(',');
          const got = white ? hanging(c, 'w').join(',') : black ? hanging(withTurn ? new Chess(withTurn(s.fen, 'w')) : c, 'b').join(',') : '?';
          if (want !== got) fail(`${where}: Ziele ${want}, gefährdet sind aber ${got}`);
          else console.log(`     ${where}: gefährdet = ${got} ✓`);
        }
        break;
      }
      case 'quiz':
        if (s.answer < 0 || s.answer >= s.options.length) fail(`${where}: Antwortindex`);
        if (s.why && s.why.length !== s.options.length) fail(`${where}: why-Länge`);
        break;
      case 'info':
        if (s.demo) { const c = new Chess(fen!); for (const m of s.demo) if (!c.move(m)) fail(`${where}: Demozug ${m}`); }
        break;
    }
  });
  if (!graded) fail(`${l.id}: keine Lernkontrolle`);
  console.log(`OK   ${l.id} „${l.title}“: ${l.steps.length} Schritte, ${graded} geprüft`);
}
console.log(fails ? `\n${fails} FEHLER` : '\nNeue Inhalte geprüft – alles in Ordnung.');
process.exit(fails ? 1 : 0);
