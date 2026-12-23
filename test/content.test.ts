import { Chess, withTurn, sqIndex, F_KCASTLE, F_QCASTLE, F_EP } from '../src/chess/core';
import { LESSONS } from '../src/content/stages';
import { minMoves } from '../src/content/solver';

let fails = 0;
const fail = (msg: string) => { fails++; console.log('FAIL ' + msg); };

for (const l of LESSONS.filter((x) => x.stage <= 2)) {
  let graded = 0, afterCheck = false;
  l.steps.forEach((s, i) => {
    const where = `${l.id} Schritt ${i + 1} (${s.t})`;
    if (s.t === 'check') { afterCheck = true; return; }
    if (afterCheck) graded++;
    const fen = 'fen' in s ? s.fen : undefined;
    if (fen) {
      try { new Chess(fen); } catch { fail(`${where}: FEN ungültig ${fen}`); return; }
      const side = new Chess(fen).turnColor();
      if (new Chess(withTurn(fen, side === 'w' ? 'b' : 'w')).inCheck()) fail(`${where}: Stellung illegal – die Seite, die nicht am Zug ist, steht im Schach (${fen})`);
    }
    switch (s.t) {
      case 'stars': {
        const par = minMoves(s.fen, 'stars', s.stars);
        if (par < 0) fail(`${where}: Sterne nicht erreichbar`); else console.log(`     ${where}: Sterne, kürzester Weg ${par}`);
        break;
      }
      case 'capture': {
        const par = minMoves(s.fen, 'capture');
        if (par < 0) fail(`${where}: nicht alle schlagbar`); else console.log(`     ${where}: Schlagen, kürzester Weg ${par}`);
        break;
      }
      case 'select': {
        const c = new Chess(withTurn(s.fen, (new Chess(s.fen).get(s.piece)?.color) || 'w'));
        const ans = c.moves(s.piece).map((m) => m.to);
        if (!ans.length) fail(`${where}: keine Zielfelder`); else console.log(`     ${where}: Lösung ${ans.join(' ')}`);
        break;
      }
      case 'move': {
        const c = new Chess(s.fen);
        if (c.turnColor() !== 'w') fail(`${where}: Weiß muss am Zug sein`);
        for (const a of s.accept ?? []) if (c.findMove(a) < 0) fail(`${where}: Zug ${a} nicht legal`);
        for (const w of Object.keys(s.wrong || {})) if (c.findMove(w) < 0) fail(`${where}: Falschzug ${w} nicht legal`);
        if (!s.accept?.length && !s.goal) fail(`${where}: weder accept noch goal`);
        if (s.goal) {
          if (s.goal.startsWith('escape') && !c.inCheck()) fail(`${where}: Ziel ${s.goal}, aber kein Schach`);
          const hits = c.moves().filter((m) => {
            const d = c.clone(); d.move(m.uci);
            switch (s.goal) {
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
            }
            return false;
          }).map((m) => m.san);
          if (!hits.length) fail(`${where}: kein Zug erfüllt ${s.goal}`);
          else console.log(`     ${where}: Ziel ${s.goal} → ${hits.join(', ')} (von ${c.moves().length} legalen Zügen)`);
          if (s.goal === 'mate') {
            const stale = c.moves().filter((m) => { const d = c.clone(); d.move(m.uci); return d.isStalemate(); }).map((m) => m.san);
            if (stale.length) console.log(`       Patt-Fallen: ${stale.join(', ')}`);
          }
        }
        break;
      }
      case 'quiz':
        if (s.answer < 0 || s.answer >= s.options.length) fail(`${where}: Antwortindex`);
        if (s.fen && l.stage >= 2) { const c = new Chess(s.fen); const st = c.status(); console.log(`     ${where}: Stellung ${c.inCheck() ? 'Schach, ' : ''}${st.over ? st.reason : 'läuft'} → Antwort „${s.options[s.answer]}“`); }
        if (s.why && s.why.length !== s.options.length) fail(`${where}: why-Länge`);
        break;
      case 'find':
        for (const q of s.seq) if (sqIndex(q) < 0) fail(`${where}: Feld ${q}`);
        break;
      case 'tap':
        if (Array.isArray(s.targets)) for (const q of s.targets) if (sqIndex(q) < 0) fail(`${where}: Feld ${q}`);
        if (typeof s.targets === 'object' && !Array.isArray(s.targets) && 'piece' in s.targets) {
          const c = new Chess(s.fen!);
          const ch = s.targets.piece;
          const hits = c.pieces().filter((p) => (p.color === 'w' ? p.type.toUpperCase() : p.type) === ch);
          if (!hits.length) fail(`${where}: Figur ${ch} nicht auf dem Brett`);
        }
        break;
      case 'place': {
        const c = new Chess(s.fen);
        for (const q of s.squares) if (c.get(q)) fail(`${where}: Feld ${q} schon besetzt`);
        break;
      }
      case 'info':
        if (s.demo) { const c = new Chess(fen!); for (const m of s.demo) if (!c.move(m)) fail(`${where}: Demozug ${m}`); }
        if (s.preview) {
          const p = new Chess(fen!).get(s.preview);
          if (!p) fail(`${where}: Vorschau-Feld leer`);
          else { const c = new Chess(withTurn(fen!, p.color)); if (!c.moves(s.preview).length) console.log(`     ${where}: Hinweis – Figur auf ${s.preview} hat absichtlich keine Züge`); }
        }
        break;
    }
  });
  if (!graded) fail(`${l.id}: keine Lernkontrolle`);
  console.log(`OK   ${l.id} „${l.title}“: ${l.steps.length} Schritte, ${graded} in der Lernkontrolle`);
}
console.log(fails ? `\n${fails} FEHLER` : '\nInhalte geprüft – alles in Ordnung.');
process.exit(fails ? 1 : 0);
