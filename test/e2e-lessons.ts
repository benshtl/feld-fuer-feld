/* Spielt alle Lektionen im echten Browser durch – so, wie ein Nutzer tippt. */
import { chromium, type Page } from 'playwright';
import { Chess, withTurn, isDarkSquare, EMPTY_FEN, F_KCASTLE, F_QCASTLE, F_EP, type Move } from '../src/chess/core';
import { LESSONS } from '../src/content/stages';
import type { Step } from '../src/content/types';
import { fileSquares, rankSquares } from '../src/content/fen';
import { analyse } from '../src/chess/engine';
import { threatsAgainst } from '../src/chess/facts';

let orient: 'w' | 'b' = 'w';
const FROM = process.env.FROM || '';

const URL = process.env.URL || 'http://localhost:8765/index.html';
const errors: string[] = [];

/** Bildschirmpunkt eines Felds – funktioniert auf dem flachen und dem geneigten 3D-Brett.
    Steht dort eine Figur, wird ihr oberer Teil angetippt (wie ein Mensch es auf dem 3D-Brett tut). */
async function sqPoint(page: Page, sq: string, aim: 'piece' | 'floor' = 'piece') {
  // erst warten, bis keine Figur mehr durch die Luft fliegt
  await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running' && ((a.effect as KeyframeEffect | null)?.target as Element | null)?.classList?.contains('piece')), null, { timeout: 2000 }).catch(() => {});
  const hit = page.locator(`.board .piece[data-sq="${sq}"] .hit`).first();
  if (aim === 'piece' && await hit.count()) {
    const b = (await hit.boundingBox())!;
    return { x: b.x + b.width / 2, y: b.y + b.height * 0.3 };
  }
  const b = (await page.locator(`.board [role="gridcell"][data-sq="${sq}"]`).first().boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}
async function squareXY(page: Page, sq: string, _orientation: 'w' | 'b' = 'w', aim: 'piece' | 'floor' = 'piece') { return sqPoint(page, sq, aim); }
async function tap(page: Page, sq: string) {
  const { x, y } = await squareXY(page, sq, orient);
  await page.mouse.click(x, y);
  await page.waitForTimeout(90);
}
async function dragMove(page: Page, from: string, to: string) {
  const a = await squareXY(page, from, orient), b = await squareXY(page, to, orient, 'floor');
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
  else { await tap(page, uci.slice(0, 2)); const q = await squareXY(page, uci.slice(2, 4), orient, 'floor'); await page.mouse.click(q.x, q.y); await page.waitForTimeout(120); }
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


const NAMES: Record<string, string> = { König: 'k', Dame: 'q', Turm: 'r', Läufer: 'b', Springer: 'n', Bauer: 'p' };
/** Stellung aus den ARIA-Beschriftungen des Bretts lesen */
async function boardFen(page: Page, turn: 'w' | 'b'): Promise<string> {
  const labels = await page.locator('.board [role="gridcell"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || ''));
  const grid: string[][] = Array.from({ length: 8 }, () => Array(8).fill(''));
  for (const l of labels) {
    const [sq, desc] = l.split(', ');
    if (!desc) continue;
    const [col, name] = desc.split(' ');
    const t = NAMES[name];
    const ch = col.startsWith('weiß') ? t.toUpperCase() : t;
    grid[8 - +sq[1]][sq.charCodeAt(0) - 97] = ch;
  }
  const rows = grid.map((r) => { let o = '', e = 0; for (const c of r) { if (!c) e++; else { if (e) { o += e; e = 0; } o += c; } } return o + (e || ''); });
  return `${rows.join('/')} ${turn} - - 0 1`;
}
function mateIn1(c: Chess) { return c.moves().some((m) => { c.move(m.uci); const r = c.isCheckmate(); c.undo(); return r; }); }
async function nextEnabled(page: Page) {
  const btn = page.locator('main button').filter({ hasText: /^(Weiter|Lektion abschließen)/ }).last();
  return (await btn.count()) > 0 && !(await btn.isDisabled());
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

  for (const lesson of LESSONS.filter((l) => (!FROM || l.id >= FROM) && (!process.env.TO || l.id <= process.env.TO))) {
    await page.evaluate((id) => { location.hash = 'lektion-' + id; }, lesson.id);
    await page.waitForTimeout(400);
    for (let i = 0; i < lesson.steps.length; i++) {
      const s = lesson.steps[i];
      const where = `${lesson.id} Schritt ${i + 1} (${s.t})`;
      orient = 'w';
      if ('orientation' in s && s.orientation) orient = s.orientation;
      if (s.t === 'line') orient = s.orientation ?? s.side ?? new Chess(s.fen).turnColor();
      if (s.t === 'play') orient = s.orientation ?? new Chess(s.fen).turnColor();
      try {
        switch (s.t) {
          case 'info': case 'check': break;
          case 'quiz': {
            // falsche Antwort zuerst nur in Lektion 3 testen, sonst direkt richtig
            await page.locator('main button').filter({ hasText: s.options[s.answer] }).first().click();
            break;
          }
          case 'tap': if (s.all && Array.isArray(s.targets)) { for (const q of s.targets) await tap(page, q); } else await tap(page, tapTarget(s)); break;
          case 'line': {
            const c = new Chess(s.fen);
            const side = s.side ?? c.turnColor();
            for (let k = 0; k < s.moves.length; k++) {
              const mover = c.turnColor();
              if (mover === side) { await page.waitForTimeout(150); await move(page, s.moves[k]); }
              c.move(s.moves[k]);
              if (mover !== side || k + 1 < s.moves.length) await page.waitForTimeout(mover !== side ? 400 : 1100);
            }
            await page.waitForTimeout(400);
            break;
          }
          case 'play': {
            const user = new Chess(s.fen).turnColor();
            for (let n = 0; n < 60; n++) {
              if (await nextEnabled(page)) break;
              if (await page.getByRole('button', { name: 'Nochmal' }).filter({ hasText: 'Nochmal' }).count() && (await page.locator('text=Nicht geschafft').count())) throw new Error('Spielaufgabe verloren');
              const fen = await boardFen(page, user);
              const c = new Chess(fen);
              const a = analyse(c, 400);
              let pick = a.best;
              if (s.goal === 'promote') {
                const pm = c.moves().filter((m) => m.promotion === 'q');
                if (pm.length) pick = pm[0].uci;
                else for (const m of c.moves().filter((x) => x.piece === 'p' && !x.captured).sort((x, y) => (user === 'w' ? +y.to[1] - +x.to[1] : +x.to[1] - +y.to[1]))) { const d = c.clone(); d.move(m.uci); if (-analyse(d, 150).score >= a.score - 100) { pick = m.uci; break; } }
              }
              const d = c.clone();
              const mv = d.move(pick)!;
              await move(page, pick.length === 4 && mv.promotion ? pick + 'q' : pick);
              const mine = d.fen().split(' ')[0];
              // auf die Antwort des Computers warten (Brett ändert sich nach unserem Zug noch einmal)
              for (let w = 0; w < 60; w++) {
                await page.waitForTimeout(150);
                if (await nextEnabled(page)) break;
                if (await page.locator('text=Nicht geschafft').count()) break;
                const f2 = (await boardFen(page, user)).split(' ')[0];
                if (f2 !== mine && f2 !== fen.split(' ')[0]) { await page.waitForTimeout(100); break; }
              }
            }
            if (!(await nextEnabled(page))) throw new Error('Spielaufgabe nicht geschafft');
            break;
          }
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
                  case 'safe': return threatsAgainst(d, m.color).every((t) => !t.hanging);
                  case 'stop-mate': return !d.isCheckmate() && !mateIn1(d);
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
  const prof = await page.evaluate(() => JSON.parse(localStorage.getItem('feldfuerfeld-profil-v1-3d') || '{}'));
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
