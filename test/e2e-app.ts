/* Testet Spielen (Sonderregeln, Rücknahme, Matt, Computer, Auswertung) und die übrigen Bereiche im Browser */
import { chromium, type Page } from 'playwright';

const URL = process.env.URL || 'http://localhost:8765/index.html';
const errors: string[] = [];
let fails = 0;
const ok = (name: string, cond: boolean, info = '') => { if (!cond) fails++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`); };

async function boardBox(page: Page) { return (await page.locator('.board').first().boundingBox())!; }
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
async function xy(page: Page, sq: string, _orient: 'w' | 'b' = 'w', aim: 'piece' | 'floor' = 'piece') { return sqPoint(page, sq, aim); }
async function click(page: Page, sq: string, o: 'w' | 'b' = 'w') { const p = await xy(page, sq, o); await page.mouse.click(p.x, p.y); await page.waitForTimeout(80); }
async function drag(page: Page, a: string, b: string, o: 'w' | 'b' = 'w') {
  const p = await xy(page, a, o), q = await xy(page, b, o, 'floor');
  await page.mouse.move(p.x, p.y); await page.mouse.down();
  await page.mouse.move(q.x, q.y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(120);
}
async function mv(page: Page, uci: string, o: 'w' | 'b' = 'w', useDrag = false) {
  if (useDrag) await drag(page, uci.slice(0, 2), uci.slice(2, 4), o);
  else { await click(page, uci.slice(0, 2), o); const q = await xy(page, uci.slice(2, 4), o, 'floor'); await page.mouse.click(q.x, q.y); await page.waitForTimeout(80); }
}
/** Figur auf einem Feld laut ARIA-Beschriftung */
async function pieceOn(page: Page, sq: string) {
  const label = await page.locator(`.board [role="gridcell"][aria-label^="${sq}"]`).first().getAttribute('aria-label');
  return label?.split(', ')[1] ?? '';
}
async function moveList(page: Page) { return (await page.locator('ol.grid').first().innerText()).replace(/\s+/g, ' ').trim(); }

async function run() {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(URL + '#spielen');
  await page.waitForTimeout(700);
  await page.screenshot({ path: '/home/claude/shots/spielen-setup.png' });

  // ---- Zu zweit: en passant, Rochade, Rücknahme ----
  await page.getByRole('radio', { name: 'Zu zweit' }).click();
  await page.getByRole('button', { name: 'Partie starten' }).click();
  await page.waitForTimeout(400);
  for (const [i, m] of ['e2e4', 'a7a6', 'e4e5', 'd7d5'].entries()) await mv(page, m, 'w', i % 2 === 1);
  await mv(page, 'e5d6');
  ok('en passant: Bauer auf d5 geschlagen', (await pieceOn(page, 'd5')) === '' && (await pieceOn(page, 'd6')).includes('weißer Bauer'));
  for (const m of ['c7d6', 'g1f3', 'g8f6', 'f1c4', 'g7g6']) await mv(page, m);
  await mv(page, 'e1g1', 'w', true); // Rochade per Ziehen
  ok('Kurze Rochade: König g1, Turm f1', (await pieceOn(page, 'g1')).includes('König') && (await pieceOn(page, 'f1')).includes('Turm'));
  ok('Zugliste deutsch', (await moveList(page)).includes('exd6') && (await moveList(page)).includes('O-O') && (await moveList(page)).includes('Sf3'), await moveList(page));
  await page.getByRole('button', { name: 'Zug zurücknehmen' }).click();
  await page.waitForTimeout(250);
  ok('Rücknahme: König wieder auf e1', (await pieceOn(page, 'e1')).includes('König') && (await pieceOn(page, 'h1')).includes('Turm'));
  // illegaler Zug wird verhindert: Turm h1 nach h5 (durch Bauern blockiert)
  await mv(page, 'h1h5');
  ok('Illegaler Zug verhindert', (await pieceOn(page, 'h1')).includes('Turm') && (await pieceOn(page, 'h5')) === '');
  await page.getByRole('button', { name: 'Brett drehen' }).click();
  await page.waitForTimeout(250);
  const b1 = await xy(page, 'h8', 'b', 'floor');
  ok('Brett gedreht (h8 unten links)', b1.y > (await boardBox(page)).y + (await boardBox(page)).height * 0.8 && b1.x < (await boardBox(page)).x + 60);
  await page.screenshot({ path: '/home/claude/shots/spielen-zweit.png' });

  // ---- Neue Partie zu zweit: Narrenmatt ----
  await page.getByRole('button', { name: 'Aufgeben' }).click();
  await page.locator('[role="dialog"]').getByRole('button', { name: 'Aufgeben' }).click();
  await page.waitForTimeout(300);
  await page.locator('[role="dialog"]').getByRole('button', { name: 'Brett ansehen' }).click();
  await page.getByRole('button', { name: 'Neue Partie' }).first().click();
  await page.getByRole('radio', { name: 'Zu zweit' }).click();
  await page.getByRole('button', { name: 'Partie starten' }).click();
  await page.waitForTimeout(300);
  for (const m of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) await mv(page, m);
  await page.waitForTimeout(400);
  const dlg = await page.locator('[role="dialog"]').innerText().catch(() => '');
  ok('Matt erkannt (Narrenmatt)', dlg.includes('Schwarz gewinnt') && dlg.includes('Schachmatt'), dlg.replace(/\s+/g, ' ').slice(0, 80));
  await page.screenshot({ path: '/home/claude/shots/spielen-matt.png' });
  await page.locator('[role="dialog"]').getByRole('button', { name: 'Brett ansehen' }).click();

  // ---- Gegen den Computer ----
  await page.getByRole('button', { name: 'Neue Partie' }).first().click();
  await page.getByRole('radio', { name: 'Computer' }).click();
  await page.getByRole('radio', { name: /Anfänger/ }).click();
  await page.getByRole('radio', { name: 'Weiß' }).click();
  await page.getByRole('button', { name: 'Partie starten' }).click();
  await page.waitForTimeout(300);
  await mv(page, 'e2e4');
  await page.waitForTimeout(1600);
  const ml = await moveList(page);
  ok('Computer antwortet (Rechen-Thread)', /1\. e4 \S+/.test(ml), ml);
  await page.getByRole('button', { name: 'Tipp: guten Zug zeigen' }).click();
  await page.waitForTimeout(1200);
  ok('Tipp-Pfeil erscheint', (await page.locator('.board svg.arrows line').count()) > 0);
  await mv(page, 'g1f3');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: '/home/claude/shots/spielen-computer.png' });
  await page.getByRole('button', { name: 'Aufgeben' }).click();
  await page.locator('[role="dialog"]').getByRole('button', { name: 'Aufgeben' }).click();
  await page.waitForTimeout(400);
  await page.locator('[role="dialog"]').getByRole('button', { name: 'Partie auswerten' }).click();
  await page.waitForTimeout(3500);
  ok('Auswertung erscheint', (await page.getByText('Auswertung', { exact: true }).count()) > 0 && (await page.getByText(/Genauigkeit ca\./).count()) > 0);
  await page.screenshot({ path: '/home/claude/shots/spielen-auswertung.png', fullPage: true });

  // ---- Taktik: Mattaufgabe lösen ----
  await page.evaluate(() => { location.hash = 'taktik'; });
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /Grundreihenmatt/ }).click();
  await page.waitForTimeout(300);
  await mv(page, 'd1d8');
  await page.waitForTimeout(300);
  ok('Mattaufgabe gelöst', (await page.getByText('Richtig!').count()) > 0);
  await page.screenshot({ path: '/home/claude/shots/taktik.png' });

  // ---- Schach verstehen: Umwandlung & Rochade ausprobieren ----
  await page.evaluate(() => { location.hash = 'verstehen-regeln'; });
  await page.waitForTimeout(500);
  const boards = page.locator('.board');
  // Umwandlung ist das 6. Brett auf der Seite (Schach, Matt, Patt, Rochade, en passant, Umwandlung)
  const prom = boards.nth(5);
  await prom.scrollIntoViewIfNeeded();
  const pb = (await prom.boundingBox())!;
  const at = (sq: string) => ({ x: pb.x + (sq.charCodeAt(0) - 97 + 0.5) * pb.width / 8, y: pb.y + (7 - (sq.charCodeAt(1) - 49) + 0.5) * pb.height / 8 });
  await page.mouse.click(at('e7').x, at('e7').y); await page.waitForTimeout(80);
  await page.mouse.click(at('e8').x, at('e8').y); await page.waitForTimeout(200);
  ok('Umwandlungsdialog erscheint', (await page.getByRole('dialog', { name: 'Bauernumwandlung' }).count()) > 0);
  await page.getByRole('dialog', { name: 'Bauernumwandlung' }).getByRole('button', { name: 'Springer' }).click();
  await page.waitForTimeout(200);
  ok('In Springer umgewandelt', (await page.getByText(/Umgewandelt in: Springer/).count()) > 0);

  // ---- Lehrer ohne Claude-Laufzeit: ehrlicher Hinweis ----
  await page.evaluate(() => { location.hash = 'lehrer'; });
  await page.waitForTimeout(1500);
  ok('Lehrer zeigt Hinweis ohne KI', (await page.getByText('Der KI-Lehrer ist hier nicht verfügbar').count()) > 0);
  await page.screenshot({ path: '/home/claude/shots/lehrer.png', fullPage: true });

  // ---- Koordinaten-Training ----
  await page.evaluate(() => { location.hash = 'verstehen-koordinaten'; });
  await page.waitForTimeout(300);
  await page.locator('main').getByRole('button', { name: 'Start', exact: true }).click();
  for (let i = 0; i < 4; i++) {
    const t = (await page.locator('.text-\\[40px\\]').first().innerText()).trim();
    await click(page, t);
  }
  ok('Koordinaten-Training zählt Treffer', (await page.locator('.text-\\[22px\\]').first().innerText()).trim() === '4');

  // ---- Statistik & Einstellungen (dunkel) ----
  await page.evaluate(() => { location.hash = 'statistik'; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: '/home/claude/shots/statistik.png', fullPage: true });
  await page.evaluate(() => { location.hash = 'optionen'; });
  await page.waitForTimeout(300);
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  await page.waitForTimeout(300);
  ok('Dunkles Design aktiv', await page.evaluate(() => document.documentElement.classList.contains('dark')));
  await page.evaluate(() => { location.hash = 'start'; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: '/home/claude/shots/start-dunkel.png' });

  // ---- Desktop-Ansicht der Partie ----
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.evaluate(() => { location.hash = 'spielen'; });
  await page.waitForTimeout(500);
  await page.screenshot({ path: '/home/claude/shots/spielen-desktop-dunkel.png' });
  await page.getByRole('radio', { name: 'Hell' }).count();
  await page.evaluate(() => { location.hash = 'lektion-s1-09'; });
  await page.waitForTimeout(600);
  await page.screenshot({ path: '/home/claude/shots/lektion-desktop.png' });

  await browser.close();
  console.log(errors.length ? 'FEHLER IM BROWSER:\n' + errors.join('\n') : 'Keine Browserfehler.');
  console.log(fails ? `${fails} FEHLGESCHLAGEN` : 'Alle App-Tests bestanden.');
}
run().catch((e) => { console.error('ABBRUCH: ' + e.message); console.log(errors.join('\n')); process.exit(1); });
