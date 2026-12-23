/* Spielt alle Spielaufgaben mit der eigenen Engine durch: Ist das Ziel im Limit erreichbar? */
import { Chess } from '../src/chess/core';
import { analyse, chooseMove } from '../src/chess/engine';
import { LESSONS } from '../src/content/stages';
import { judgeUser, judgeOpp, matDiff } from '../src/content/playrules';

const MIN_STAGE = +(process.env.STAGE || 3);
const ONLY = process.env.ONLY;
const USER_MS = +(process.env.USER_MS || 500);
const RUNS = +(process.env.RUNS || 1);
let fails = 0;

for (const l of LESSONS.filter((x) => x.stage >= MIN_STAGE && (!ONLY || x.id.startsWith(ONLY)))) {
  l.steps.forEach((s, i) => {
    if (s.t !== 'play') return;
    const where = `${l.id} #${i + 1}`;
    for (let run = 0; run < RUNS; run++) {
      const c = new Chess(s.fen);
      const user = c.turnColor();
      const startDiff = matDiff(c, user);
      const moves: string[] = [];
      let n = 0, verdict: ReturnType<typeof judgeUser> = null;
      const t0 = Date.now();
      while (!verdict && n < 80) {
        const a = analyse(c, USER_MS);
        let pick = a.best;
        if (s.goal === 'promote') {
          // zielstrebig wie ein Mensch: umwandeln, sonst den am weitesten vorgerückten Bauern schieben, wenn das nicht schlechter ist
          const pm = c.moves().filter((m) => m.promotion === 'q');
          if (pm.length) pick = pm[0].uci;
          else {
            const pushes = c.moves().filter((m) => m.piece === 'p' && !m.captured).sort((x, y) => (user === 'w' ? +y.to[1] - +x.to[1] : +x.to[1] - +y.to[1]));
            for (const m of pushes) { const d = c.clone(); d.move(m.uci); const r = analyse(d, 200); if (-r.score >= a.score - 100) { pick = m.uci; break; } }
          }
        }
        const mv = c.move(pick);
        if (!mv) { verdict = { kind: 'lose', text: 'kein Zug' }; break; }
        moves.push(mv.san); n++;
        verdict = judgeUser(c, mv, s.goal, user, startDiff);
        if (verdict) break;
        const r = chooseMove(c, s.level ?? 4, []);
        const om = c.move(r.uci);
        if (!om) { verdict = { kind: 'lose', text: 'Gegner ohne Zug' }; break; }
        moves.push(om.san);
        verdict = judgeOpp(c, om, s.goal, user, startDiff, n, s.limit);
      }
      const ok = verdict?.kind === 'win';
      if (!ok) fails++;
      console.log(`${ok ? 'OK  ' : 'FAIL'} ${where} ${JSON.stringify(s.goal)} Limit ${s.limit ?? '–'}: ${verdict?.kind} nach ${n} Zügen (${((Date.now() - t0) / 1000).toFixed(1)} s) ${verdict?.text ?? ''}`);
      if (!ok || process.env.V) console.log('       ' + moves.join(' '));
    }
  });
}
console.log(fails ? `\n${fails} Spielaufgaben nicht geschafft` : '\nAlle Spielaufgaben lösbar.');
process.exit(fails ? 1 : 0);
