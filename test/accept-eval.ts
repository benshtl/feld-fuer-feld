/* Engine-Prüfung: Sind die akzeptierten Züge vernünftig – und lehnen wir keinen klar besseren Zug ab? */
import { Chess } from '../src/chess/core';
import { Engine } from '../src/chess/engine';
import { LESSONS } from '../src/content/stages';
const MIN_STAGE = +(process.env.STAGE || 3);
const DEPTH = +(process.env.DEPTH || 6);
let warn = 0;
for (const l of LESSONS.filter((x) => x.stage >= MIN_STAGE)) {
  l.steps.forEach((s, i) => {
    if (s.t !== 'move' || s.goal || !s.accept) return;
    const c = new Chess(s.fen);
    const sc = new Engine(c).scoreRootMoves(DEPTH, false).map((x) => ({ uci: c.uciOf(x.move), san: c.sanOf(x.move), score: x.score }));
    const best = sc[0];
    const acc = sc.filter((x) => s.accept!.includes(x.uci));
    const bestAcc = Math.max(...acc.map((x) => x.score));
    const better = sc.filter((x) => !s.accept!.includes(x.uci) && x.score > bestAcc + 120);
    const badAcc = acc.filter((x) => x.score < best.score - 150);
    const flag = better.length || badAcc.length;
    if (flag) warn++;
    console.log(`${flag ? 'WARN' : 'ok  '} ${l.id} #${i + 1}: bester ${best.san} ${best.score} | akzeptiert ${acc.map((x) => x.san + ' ' + x.score).join(', ')}${better.length ? ' | BESSER: ' + better.map((x) => x.san + ' ' + x.score).join(', ') : ''}${badAcc.length ? ' | SCHWACH: ' + badAcc.map((x) => x.san).join(', ') : ''}`);
  });
}
console.log(`\n${warn} Warnungen`);
