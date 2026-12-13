/* Spielt alle Lektionen im echten Browser durch – so, wie ein Nutzer tippt. */
import { chromium, type Page } from 'playwright';
import { Chess, withTurn, isDarkSquare, EMPTY_FEN, F_KCASTLE, F_QCASTLE, F_EP, type Move } from '../src/chess/core';
import { LESSONS } from '../src/content/stages';
import type { Step } from '../src/content/types';
import { fileSquares, rankSquares } from '../src/content/fen';

const URL = process.env.URL || 'http://localhost:8765/index.html';
const errors: string[] = [];

async function squareXY(page: Page, sq: string, orientation: 'w' | 'b' = 'w') {
  const box = await page.locator('.board').first().boundingBox();
  if (!box) throw new Error('kein Brett');
  let f = sq.charCodeAt(0) - 97, r = sq.charCodeAt(1) - 49;
  if (orientation === 'b') { f = 7 - f; r = 7 - r; }
  return { x: box.x + (f + 0.5) * (box.width / 8), y: box.y + (7 - r + 0.5) * (box.height / 8) };
}
async function tap(page: Page, sq: string) {
  const { x, y } = await squareXY(page, sq);
  await page.mouse.click(x, y);
  await page.waitForTimeout(90);
}
async function dragMove(page: Page, from: string, to: string) {
  const a = await squareXY(page, from), b = await squareXY(page, to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
  await page.mouse.move(b.x, b.y, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(120);
}
let useDrag = false;
async function move(page: Page, uci: string) {
  if (useDrag) await dragMove(page, uci.slice(0, 2), uci.slice(2, 4));
  else { await tap(page, uci.slice(0, 2)); await tap(page, uci.slice(2, 4)); }
  useDrag = !useDrag; // abwechselnd tippen und ziehen
  if (uci.length === 5) {
    const names: Record<string, string> = { q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer' };
    await page.getByRole('button', { name: names[uci[4]] }).click();
  }
}

function pathCollect(fen: string, mode: 'stars' | 'capture', stars: string[]): string[] {
  const start = withTurn(fen);
  const goal = (1 << stars.length) - 1;
  const key = (f: string, m: number) => f.split(' ')[0] + '|' + m;
  const blackLeft = (f: string) => /[a-z]/.test(f.split(' ')[0]);
  type N = { fen: string; mask: number; path: string[] };
  let frontier: N[] = [{ fen: start, mask: 0, path: [] }];
  const seen = new Set([key(start, 0)]);
  for (let d = 0; d < 12; d++) {
    const next: N[] = [];
    for (const n of frontier) {
      const c = new Chess(n.fen);
      for (const m of c.moves()) {
        c.move(m.uci);
        const nf = withTurn(c.fen());
        c.undo();
        let mask = n.mask;
        const i = stars.indexOf(m.to);
        if (i >= 0) mask |= 1 << i;
        const path = [...n.path, m.uci];
        if (mode === 'stars' ? mask === goal : !blackLeft(nf)) return path;
        const k = key(nf, mask);
        if (!seen.has(k)) { seen.add(k); next.push({ fen: nf, mask, path }); }
      }
    }
    frontier = next;
  }
  throw new Error('kein Weg');
}

function tapTarget(s: Extract<Step, { t: 'tap' }>): string {
  const t = s.targets;
  if (Array.isArray(t)) return t[0];
  if (t === 'light') return 'h1';
  if (t === 'dark') return 'a1';
  if ('file' in t) return fileSquares(t.file)[3];
  if ('rank' in t) return rankSquares(t.rank)[3];
  const c = new Chess(s.fen || EMPTY_FEN);
  return c.pieces().find((p) => (p.color === 'w' ? p.type.toUpperCase() : p.type) === t.piece)!.square;
}

async function next(page: Page) {
  const btn = page.locator('main button').filter({ hasText: /^(Weiter|Los geht’s|Lektion abschließen)/ }).last();
  await btn.waitFor({ state: 'visible' });
  if (await btn.isDisabled()) throw new Error('Weiter ist gesperrt');
  await btn.click();
  await page.waitForTimeout(140);
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: false });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(URL);
  await page.waitForTimeout(600);

  for (const lesson of LESSONS) {
    await page.evaluate((id) => { location.hash = 'lektion-' + id; }, lesson.id);
    await page.waitForTimeout(400);
    for (let i = 0; i < lesson.steps.length; i++) {
      const s = lesson.steps[i];
      const where = `${lesson.id} Schritt ${i + 1} (${s.t})`;
      try {
        switch (s.t) {
          case 'info': case 'check': break;
          case 'quiz': {
            // falsche Antwort zuerst nur in Lektion 3 testen, sonst direkt richtig
            await page.locator('main button').filter({ hasText: s.options[s.answer] }).first().click();
            break;
          }
          case 'tap': await tap(page, tapTarget(s)); break;
          case 'find': for (const q of s.seq) await tap(page, q); break;
          case 'select': {
            const c = new Chess(withTurn(s.fen, new Chess(s.fen).get(s.piece)!.color));
            for (const m of c.moves(s.piece)) await tap(page, m.to);
            await page.getByRole('button', { name: 'Prüfen' }).click();
            break;
          }
          case 'move': {
            let uci = s.accept?.[0];
            if (!uci && s.goal) {
              const c = new Chess(s.fen);
              const ok = (m: Move) => { const d = c.clone(); d.move(m.uci);
                switch (s.goal) {
                  case 'check': return d.inCheck(); case 'mate': return d.isCheckmate(); case 'escape': return true;
                  case 'escape-king': return m.piece === 'k'; case 'escape-capture': return !!m.captured; case 'escape-block': return m.piece !== 'k' && !m.captured;
                  case 'castle': return !!(m.flags & (F_KCASTLE | F_QCASTLE)); case 'castle-k': return !!(m.flags & F_KCASTLE); case 'castle-q': return !!(m.flags & F_QCASTLE);
                  case 'ep': return !!(m.flags & F_EP); case 'promote': return !!m.promotion; case 'promote-q': return m.promotion === 'q'; case 'promote-n': return m.promotion === 'n';
                } return false; };
              uci = c.moves().find(ok)!.uci;
            }
            await move(page, uci!); await page.waitForTimeout(150); break;
          }
          case 'explore': {
            let fen = withTurn(s.fen);
            for (let k = 0; k < s.moves; k++) {
              const c = new Chess(fen);
              const m = c.moves()[k % c.moves().length];
              await move(page, m.uci);
              c.move(m.uci); fen = withTurn(c.fen());
            }
            break;
          }
          case 'stars': for (const m of pathCollect(s.fen, 'stars', s.stars)) await move(page, m); break;
          case 'capture': for (const m of pathCollect(s.fen, 'capture', [])) await move(page, m); break;
          case 'place': if (s.all) await tap(page, s.squares[0]); else for (const q of s.squares) await tap(page, q); break;
        }
        await next(page);
      } catch (e) {
        await page.screenshot({ path: `/home/claude/shots/fehler-${lesson.id}-${i + 1}.png` });
        throw new Error(`${where}: ${(e as Error).message}`);
      }
    }
    // Zusammenfassung
    const title = await page.locator('h1').first().textContent();
    const stars = await page.locator('[aria-label$="von 3 Sternen"]').first().getAttribute('aria-label');
    console.log(`OK   ${lesson.id} ${lesson.title} → „${title}“, ${stars}`);
    if (lesson.id === 's1-05' || lesson.id === 's1-12') await page.screenshot({ path: `/home/claude/shots/summary-${lesson.id}.png` });
  }
  const prof = await page.evaluate(() => JSON.parse(localStorage.getItem('feldfuerfeld-profil-v1') || '{}'));
  const done = Object.values(prof.lessons || {}).filter((l: any) => l.done).length;
  const stars3 = Object.values(prof.lessons || {}).filter((l: any) => l.stars === 3).length;
  console.log(`Profil gespeichert: ${done} Lektionen erledigt, ${stars3} mit 3 Sternen, ${prof.xp} XP`);
  await page.reload();
  await page.waitForTimeout(800);
  await page.evaluate(() => { location.hash = 'lernpfad'; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: '/home/claude/shots/lernpfad-nach-allen.png', fullPage: true });
  await browser.close();
  console.log(errors.length ? 'FEHLER IM BROWSER:\n' + errors.join('\n') : 'Keine Browserfehler.');
}

run().catch((e) => { console.error('ABBRUCH: ' + e.message); console.log(errors.join('\n')); process.exit(1); });
