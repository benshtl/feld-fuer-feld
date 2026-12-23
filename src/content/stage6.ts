/* STUFE 6 – Schacheröffnungen (8 Lektionen): Ideen verstehen statt Züge auswendig lernen */
import { START_FEN } from '../chess/core';
import type { Lesson, Step } from './types';
import { after, uci } from './fen';

type Notes = Record<number, string>;

/** Geführte Eröffnungs-Zugfolge ab der Grundstellung */
function opening(san: string, side: 'w' | 'b', notes: Notes, text: string, success: string, hint?: string): Step {
  return { t: 'line', fen: START_FEN, moves: uci(san), side, orientation: side, notes, text, success, hint };
}

const ITALIAN = 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O';
const SPANISH = 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O';
const LONDON = 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3';
const QGD = 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3';
const SICILIAN = 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6';
const FRENCH = 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6';
const CARO = 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 Nf3 Nd7';
const SLAV = 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4';

const short = (san: string, n: number) => san.split(' ').slice(0, n).join(' ');

export const STAGE6: Lesson[] = [
  {
    id: 's6-01', stage: 6, n: 1, title: 'Italienische Partie', topic: 'italienisch', minutes: 8,
    goal: 'Du spielst die Italienische Partie und kennst ihre Ideen.',
    steps: [
      { t: 'info', fen: after('e4 e5 Nf3 Nc6 Bc4'), arrows: [{ from: 'c4', to: 'f7', color: 'red' }], text: 'Eine **Eröffnung** ist der Anfang einer Partie. Du musst keine langen Zugfolgen auswendig lernen – wichtig sind die **Ideen** dahinter: Zentrum, Entwicklung, Königssicherheit.\n\nDie **Italienische Partie** ist eine der ältesten Eröffnungen. Ihr Markenzeichen: Der Läufer auf **c4** zielt auf **f7** – den schwächsten Punkt bei Schwarz, weil ihn nur der König deckt.' },
      opening(ITALIAN, 'w', {
        0: 'Der e-Bauer besetzt das Zentrum und öffnet Dame und Läufer den Weg.', 1: 'Schwarz antwortet genauso.',
        2: 'Der Springer greift e5 an und macht Platz für die Rochade.', 3: 'Schwarz deckt e5.',
        4: 'Der **italienische Läufer** zielt auf f7.', 5: 'Schwarz stellt seinen Läufer genauso aktiv auf.',
        6: 'Bereitet **d4** vor, um das Zentrum zu erobern.', 7: 'Schwarz entwickelt und greift e4 an.',
        8: 'Ruhig und solide: e4 ist gedeckt.', 9: 'Auch Schwarz baut solide auf.',
        10: 'König in Sicherheit, Turm ins Spiel.', 11: 'Beide Seiten sind entwickelt – jetzt beginnt das Mittelspiel.',
      }, 'Spiel die Italienische Partie mit Weiß. Lies nach jedem Zug, **warum** er gespielt wird.', 'Geschafft! Das ist eine typische Stellung der Italienischen Partie.', 'Folge den Grundsätzen: Zentrum, Springer, Läufer, Rochade.'),
      { t: 'quiz', fen: after('e4 e5 Nf3 Nc6 Bc4'), text: 'Auf welchen Punkt zielt der Läufer auf c4?', options: ['f7', 'h7', 'a7'], answer: 0, explain: 'Richtig: **f7** wird am Anfang nur vom König gedeckt.' },
      { t: 'check' },
      { t: 'move', fen: after('e4 e5 Nf3 Nc6'), accept: ['f1c4'], text: 'Spiel den typischen Zug der **Italienischen Partie**.', success: 'Lc4 – der italienische Läufer!', wrong: { f1b5: 'Auch ein sehr guter Zug – das wäre die **Spanische** Partie. Hier üben wir Italienisch.' } },
      { t: 'quiz', text: 'Wozu dient der Zug **c3** in der Italienischen Partie?', options: ['Er bereitet d4 vor', 'Er greift den Läufer c5 an', 'Er schützt den König'], answer: 0, explain: 'Genau: Mit c3 und d4 will Weiß das Zentrum erobern.' },
      opening(short(ITALIAN, 6), 'w', {}, 'Spiel die ersten drei Züge noch einmal – diesmal ohne Erklärungen.', 'Sitzt!'),
    ],
  },
  {
    id: 's6-02', stage: 6, n: 2, title: 'Spanische Partie', topic: 'spanisch', minutes: 9,
    goal: 'Du verstehst die Ideen der Spanischen Partie.',
    steps: [
      { t: 'info', fen: after('e4 e5 Nf3 Nc6 Bb5'), arrows: [{ from: 'b5', to: 'c6', color: 'red' }, { from: 'c6', to: 'e5', color: 'green' }], text: 'Die **Spanische Partie** (auch Ruy López) gilt als eine der besten Eröffnungen überhaupt.\n\nDie Idee: Der Läufer auf **b5** greift den Springer an, der den Bauern **e5** deckt. Weiß übt so langfristig Druck auf das schwarze Zentrum aus.' },
      opening(SPANISH, 'w', {
        0: 'Zentrum besetzen.', 1: 'Schwarz antwortet symmetrisch.',
        2: 'Angriff auf e5.', 3: 'Schwarz deckt e5.',
        4: 'Der **spanische Läufer** greift den Verteidiger von e5 an.', 5: 'Schwarz fragt den Läufer, was er vorhat.',
        6: 'Der Läufer bleibt auf der Diagonale und hält den Druck.', 7: 'Entwicklung mit Angriff auf e4.',
        8: 'Rochade! e4 ist indirekt gedeckt – nach Sxe4 käme Te1.', 9: 'Schwarz bereitet die eigene Rochade vor.',
        10: 'Der Turm deckt e4 und unterstützt später den Vorstoß d4.', 11: 'Schwarz vertreibt den Läufer.',
        12: 'Der Läufer zielt weiter auf f7.', 13: 'Schwarz stützt e5.',
        14: 'Bereitet d4 vor und gibt dem Läufer ein Rückzugsfeld auf c2.', 15: 'Das ist die klassische Grundstellung der Spanischen Partie.',
      }, 'Spiel die Spanische Partie mit Weiß.', 'Eine der wichtigsten Stellungen im Schach!', 'Läufer nach b5, dann zurück nach a4 und b3. Dazu Rochade, Te1 und c3.'),
      { t: 'quiz', fen: after('e4 e5 Nf3 Nc6 Bb5'), text: 'Warum greift Weiß mit **Lb5** gerade den Springer auf c6 an?', options: ['Weil er den Bauern e5 deckt', 'Weil Springer wertvoller sind als Läufer', 'Um sofort mattzusetzen'], answer: 0, explain: 'Richtig: Der Springer ist der **Verteidiger** von e5. Wer ihn bedrängt, setzt das schwarze Zentrum unter Druck.' },
      { t: 'check' },
      { t: 'move', fen: after('e4 e5 Nf3 Nc6'), accept: ['f1b5'], text: 'Spiel den typischen Zug der **Spanischen Partie**.', success: 'Lb5 – die Spanische Partie!', wrong: { f1c4: 'Auch gut – das wäre die **Italienische** Partie. Hier geht der Läufer nach b5.' } },
      { t: 'quiz', fen: after('e4 e5 Nf3 Nc6 Bb5 a6'), text: 'Schwarz greift mit a6 den Läufer an. Was ist der übliche Rückzug?', options: ['La4 – der Läufer bleibt auf der Diagonale', 'Lxc6 ist Pflicht', 'Le2'], answer: 0, explain: 'Genau: Nach **La4** bleibt der Druck auf den Springer erhalten.' },
      opening(short(SPANISH, 8), 'w', {}, 'Spiel die ersten vier Züge noch einmal ohne Hilfe.', 'Perfekt!'),
    ],
  },
  {
    id: 's6-03', stage: 6, n: 3, title: 'Londoner System', topic: 'london', minutes: 8,
    goal: 'Du baust das Londoner System sicher auf.',
    steps: [
      { t: 'info', fen: after(LONDON), marks: { c3: 'zone', d4: 'zone', e3: 'zone', f4: 'hint' }, text: 'Das **Londoner System** ist ein **Aufbau**: Weiß stellt seine Figuren fast immer gleich auf – egal, was Schwarz spielt. Darum ist es bei Einsteigern so beliebt.\n\nDie Merkmale: Läufer auf **f4**, Bauernpyramide **c3–d4–e3**, Springer auf **f3** und **d2**, Läufer auf **d3**.' },
      opening(LONDON, 'w', {
        0: 'Der d-Bauer besetzt das Zentrum.', 1: 'Schwarz antwortet symmetrisch.',
        2: 'Das Markenzeichen: Der Läufer kommt **vor** e3 heraus, damit er nicht eingesperrt wird.', 3: 'Schwarz entwickelt.',
        4: 'Jetzt stützt e3 den Bauern d4.', 5: 'Schwarz öffnet seinem Läufer f8 den Weg.',
        6: 'Der Königsspringer kommt nach f3.', 7: 'Schwarz greift d4 an.',
        8: 'Die **Pyramide** c3–d4–e3 steht wie ein Fels.', 9: 'Noch mehr Druck auf d4.',
        10: 'Der Springer geht nach d2 – so bleibt c3 für den Bauern frei.', 11: 'Schwarz will den starken Läufer abtauschen.',
        12: 'Der Läufer weicht aus. Nach Lxg3 hxg3 bekäme Weiß die halboffene h-Linie.', 13: 'Schwarz rochiert.',
        14: 'Alle Figuren sind entwickelt – jetzt rochiert Weiß.',
      }, 'Baue das Londoner System auf.', 'Der Londoner Aufbau steht!', 'Läufer f4, dann e3, Sf3, c3, Sbd2.'),
      { t: 'quiz', text: 'Warum zieht der Läufer im Londoner System **vor** dem Zug e3 nach f4?', options: ['Sonst wäre er hinter dem Bauern e3 eingesperrt', 'Weil er f7 angreift', 'Damit die Dame nach f4 kann'], answer: 0, explain: 'Genau: Nach e3 käme der Läufer c1 nicht mehr heraus.' },
      { t: 'check' },
      { t: 'move', fen: after('d4 d5'), accept: ['c1f4'], text: 'Spiel den Markenzug des **Londoner Systems**.', success: 'Lf4 – so beginnt das Londoner System.', wrong: { e2e3: 'Dann sperrst du deinen Läufer c1 ein. Erst Lf4, dann e3!' } },
      { t: 'move', fen: after('d4 d5 Bf4 Nf6 e3 e6 Nf3 c5'), accept: ['c2c3'], dots: false, text: 'Schwarz greift d4 an. Mit welchem Zug stützt du dein Zentrum im Londoner Stil?', success: 'c3 – die Pyramide steht.' },
      opening(short(LONDON, 8), 'w', {}, 'Baue die ersten vier Züge noch einmal auf.', 'Sitzt!'),
    ],
  },
  {
    id: 's6-04', stage: 6, n: 4, title: 'Damengambit', topic: 'damengambit', minutes: 8,
    goal: 'Du kennst die Idee des Damengambits.',
    steps: [
      { t: 'info', fen: after('d4 d5 c4'), arrows: [{ from: 'c4', to: 'd5', color: 'red' }], text: 'Ein **Gambit** ist eine Eröffnung, in der man einen Bauern anbietet. Beim **Damengambit** bietet Weiß den c-Bauern an, um Schwarz vom Zentrum abzulenken.\n\nEin echtes Opfer ist es meist nicht: Nimmt Schwarz, holt Weiß den Bauern fast immer zurück – und hat dann das schönere Zentrum.' },
      opening(QGD, 'w', {
        0: 'Der d-Bauer besetzt das Zentrum.', 1: 'Schwarz antwortet symmetrisch.',
        2: 'Das **Damengambit**: Weiß greift d5 von der Seite an.', 3: 'Schwarz lehnt ab und hält d5 fest – das **Abgelehnte Damengambit**.',
        4: 'Mehr Druck auf d5.', 5: 'Schwarz entwickelt und deckt d5 zusätzlich.',
        6: 'Der Läufer **fesselt** den Springer, der d5 verteidigt.', 7: 'Schwarz hebt die Fesselung auf.',
        8: 'Öffnet den Weg für den Läufer f1.', 9: 'Schwarz bringt den König in Sicherheit.',
        10: 'Weiß ist fast fertig entwickelt und kann rochieren.',
      }, 'Spiel das Damengambit mit Weiß.', 'Eine klassische Stellung des Abgelehnten Damengambits!', 'Nach 1.d4 d5 kommt 2.c4. Dann Springer c3, Läufer g5, e3 und Springer f3.'),
      { t: 'quiz', fen: after('d4 d5 c4 dxc4'), text: 'Schwarz hat den Bauern genommen. Was ist jetzt meist die richtige Einstellung?', options: ['Ruhig weiterentwickeln – den Bauern holt man später mit e3 und Lxc4 zurück', 'Sofort aufgeben', 'Alle Bauern vorrücken'], answer: 0, explain: 'Richtig: Der Bauer auf c4 ist schwer zu halten. Weiß entwickelt sich und holt ihn mit **e3 und Lxc4** zurück.' },
      { t: 'check' },
      { t: 'move', fen: after('d4 d5'), accept: ['c2c4'], text: 'Spiel das **Damengambit**!', success: 'c4 – das Damengambit.' },
      { t: 'move', fen: after('d4 d5 c4 e6 Nc3 Nf6'), accept: ['c1g5'], dots: false, text: 'Fessle den Springer, der d5 verteidigt!', success: 'Lg5 – die klassische Fesselung.' },
      opening(short(QGD, 6), 'w', {}, 'Spiel die ersten drei Züge noch einmal.', 'Gut gemacht!'),
    ],
  },
  {
    id: 's6-05', stage: 6, n: 5, title: 'Sizilianische Verteidigung', topic: 'sizilianisch', minutes: 8,
    goal: 'Du spielst Sizilianisch mit Schwarz und kennst die Idee.',
    steps: [
      { t: 'info', fen: after('e4 c5'), orientation: 'b', arrows: [{ from: 'c5', to: 'd4', color: 'red' }], text: 'Jetzt spielst du **Schwarz**! Gegen 1.e4 ist die **Sizilianische Verteidigung** die beliebteste Antwort der Welt.\n\nDie Idee: Schwarz kämpft mit dem **c-Bauern** von der Seite um das Feld d4. Spielt Weiß später d4, tauscht Schwarz einen Flügelbauern gegen einen Zentrumsbauern.' },
      opening(SICILIAN, 'b', {
        0: 'Weiß beginnt mit e4.', 1: 'Die **Sizilianische Verteidigung**: Kampf um d4 von der Seite.',
        2: 'Weiß entwickelt.', 3: 'Bereitet Sf6 vor und kontrolliert e5.',
        4: 'Weiß öffnet das Zentrum.', 5: 'Schwarz tauscht einen Flügelbauern gegen einen Zentrumsbauern – ein guter Tausch.',
        6: 'Weiß schlägt zurück.', 7: 'Entwicklung mit Angriff auf e4.',
        8: 'Weiß deckt e4.', 9: 'Die berühmte **Najdorf-Variante**: Schwarz nimmt den weißen Figuren das Feld b5.',
      }, 'Spiel Sizilianisch mit **Schwarz**. Weiß zieht zuerst.', 'Das ist die Najdorf-Variante – die Lieblingseröffnung vieler Weltmeister.', 'c5, d6, cxd4, Sf6, a6.'),
      { t: 'quiz', fen: after('e4 c5 Nf3 d6 d4 cxd4'), orientation: 'b', text: 'Warum ist **cxd4** für Schwarz ein guter Tausch?', options: ['Schwarz gibt einen Flügelbauern und bekommt einen Zentrumsbauern', 'Weil Schwarz dadurch matt setzt', 'Weil Bauern auf der c-Linie schwach sind'], answer: 0, explain: 'Richtig: Schwarz behält danach **zwei Zentrumsbauern** (d6 und e7), Weiß nur noch einen.' },
      { t: 'check' },
      { t: 'move', fen: after('e4'), orientation: 'b', accept: ['c7c5'], text: 'Antworte mit der **Sizilianischen Verteidigung**!', success: 'c5 – Sizilianisch!', wrong: { e7e5: 'Auch ein guter Zug – aber hier üben wir Sizilianisch.' } },
      { t: 'move', fen: after('e4 c5 Nf3 d6 d4'), orientation: 'b', accept: ['c5d4'], dots: false, text: 'Weiß hat d4 gezogen. Was ist die typische Antwort?', success: 'cxd4 – der typische Tausch.' },
      opening(short(SICILIAN, 6), 'b', {}, 'Spiel die ersten Züge noch einmal mit Schwarz.', 'Sitzt!'),
    ],
  },
  {
    id: 's6-06', stage: 6, n: 6, title: 'Französische Verteidigung', topic: 'franzoesisch', minutes: 8,
    goal: 'Du verstehst die Bauernkette und den Gegenangriff c5.',
    steps: [
      { t: 'info', fen: after('e4 e6 d4 d5 e5'), orientation: 'b', marks: { d4: 'zone', e5: 'zone', e6: 'hint', d5: 'hint' }, text: 'In der **Französischen Verteidigung** antwortet Schwarz auf 1.e4 mit **e6** und spielt dann **d5**.\n\nOft entstehen **Bauernketten**: Die weißen Bauern d4–e5 stehen den schwarzen d5–e6 gegenüber. Die wichtigste Regel: **Greif eine Bauernkette an ihrer Basis an!** Die Basis der weißen Kette ist d4.' },
      opening(FRENCH, 'b', {
        0: 'Weiß beginnt mit e4.', 1: 'Die **Französische Verteidigung**: e6 bereitet d5 vor.',
        2: 'Weiß besetzt das Zentrum.', 3: 'Jetzt greift Schwarz e4 an.',
        4: 'Weiß rückt vor (Vorstoßvariante) und gewinnt Raum.', 5: 'Schwarz greift die **Basis** der weißen Bauernkette an.',
        6: 'Weiß stützt d4.', 7: 'Mehr Druck auf d4.',
        8: 'Noch eine Stütze für d4.', 9: 'Dame, Springer und Bauer zielen auf d4 – und die Dame greift auch b2 an.',
      }, 'Spiel Französisch mit **Schwarz**.', 'Typisch Französisch: Schwarz belagert d4.', 'e6, d5, dann c5, Sc6 und Db6.'),
      { t: 'quiz', text: 'Was ist der größte Nachteil der Französischen Verteidigung?', options: ['Der Läufer c8 ist hinter dem Bauern e6 eingesperrt', 'Der König kann nicht rochieren', 'Schwarz verliert sofort einen Bauern'], answer: 0, explain: 'Richtig: Der „französische Läufer“ auf c8 hat es oft schwer. Schwarz muss ihn später befreien.' },
      { t: 'check' },
      { t: 'move', fen: after('e4 e6 d4 d5 e5'), orientation: 'b', accept: ['c7c5'], text: 'Greif die weiße Bauernkette an ihrer **Basis** an!', success: 'c5 – genau so wird es gespielt.', hint: 'Die Basis der Kette d4–e5 ist d4.' },
      { t: 'quiz', fen: after('e4 e6 d4 d5 e5'), orientation: 'b', text: 'Wo greift man eine Bauernkette am besten an?', options: ['An ihrer Basis (hier d4)', 'An ihrer Spitze (hier e5)', 'Gar nicht'], answer: 0, explain: 'Genau: Fällt die Basis, wackelt die ganze Kette.' },
      opening(short(FRENCH, 6), 'b', {}, 'Spiel die ersten Züge noch einmal mit Schwarz.', 'Sitzt!'),
    ],
  },
  {
    id: 's6-07', stage: 6, n: 7, title: 'Caro-Kann-Verteidigung', topic: 'carokann', minutes: 8,
    goal: 'Du spielst Caro-Kann und entwickelst den hellen Läufer.',
    steps: [
      { t: 'info', fen: after('e4 c6 d4 d5'), orientation: 'b', arrows: [{ from: 'c8', to: 'f5', color: 'green' }], text: 'Die **Caro-Kann-Verteidigung** ähnelt der Französischen: Schwarz bereitet **d5** vor. Aber mit **c6** statt e6!\n\nDer große Vorteil: Der helle Läufer auf c8 bleibt frei und kann **vor** e6 herauskommen. Caro-Kann gilt als sehr solide.' },
      opening(CARO, 'b', {
        0: 'Weiß beginnt mit e4.', 1: 'Die **Caro-Kann-Verteidigung**: c6 bereitet d5 vor.',
        2: 'Weiß besetzt das Zentrum.', 3: 'Schwarz greift e4 an.',
        4: 'Weiß deckt e4.', 5: 'Schwarz tauscht im Zentrum.',
        6: 'Weiß schlägt zurück.', 7: 'Der helle Läufer kommt **vor** e6 heraus – der große Vorteil von Caro-Kann.',
        8: 'Weiß greift den Läufer an.', 9: 'Der Läufer weicht aus und bleibt aktiv.',
        10: 'Weiß entwickelt.', 11: 'Bereitet Sgf6 vor – ohne Doppelbauern zuzulassen.',
      }, 'Spiel Caro-Kann mit **Schwarz**.', 'Eine solide Caro-Kann-Stellung mit gut entwickeltem Läufer.', 'c6, d5, dxe4, Lf5, Lg6, Sd7.'),
      { t: 'quiz', text: 'Was ist der große Vorteil von Caro-Kann gegenüber der Französischen Verteidigung?', options: ['Der helle Läufer wird nicht eingesperrt', 'Schwarz gewinnt sofort einen Bauern', 'Schwarz kann zweimal rochieren'], answer: 0, explain: 'Richtig: Der Läufer kommt nach f5 heraus, **bevor** e6 gespielt wird.' },
      { t: 'check' },
      { t: 'move', fen: after('e4 c6 d4 d5 Nc3 dxe4 Nxe4'), orientation: 'b', accept: ['c8f5'], text: 'Entwickle den hellen Läufer – **vor** e6!', success: 'Lf5 – typisch Caro-Kann.' },
      { t: 'move', fen: after('e4'), orientation: 'b', accept: ['c7c6'], dots: false, text: 'Antworte mit **Caro-Kann**!', success: 'c6 – Caro-Kann.' },
      opening(short(CARO, 8), 'b', {}, 'Spiel die ersten Züge noch einmal mit Schwarz.', 'Sitzt!'),
    ],
  },
  {
    id: 's6-08', stage: 6, n: 8, title: 'Slawische Verteidigung', topic: 'slawisch', minutes: 8,
    goal: 'Du verteidigst dich mit Slawisch gegen das Damengambit.',
    steps: [
      { t: 'info', fen: after('d4 d5 c4 c6'), orientation: 'b', marks: { c6: 'good', d5: 'zone' }, text: 'Gegen das Damengambit (1.d4 d5 2.c4) ist die **Slawische Verteidigung** eine der beliebtesten Antworten.\n\nMit **c6** stützt Schwarz den Bauern d5 – und anders als nach e6 bleibt der helle Läufer frei. Dieselbe Idee wie bei Caro-Kann!' },
      opening(SLAV, 'b', {
        0: 'Weiß besetzt das Zentrum.', 1: 'Schwarz antwortet symmetrisch.',
        2: 'Das Damengambit.', 3: 'Die **Slawische Verteidigung**: c6 stützt d5.',
        4: 'Weiß entwickelt.', 5: 'Schwarz auch.',
        6: 'Mehr Druck auf d5.', 7: 'Jetzt nimmt Schwarz den Bauern …',
        8: '… und Weiß verhindert b5, mit dem Schwarz ihn festhalten könnte.', 9: 'Der helle Läufer kommt heraus.',
        10: 'Weiß öffnet seinem Läufer den Weg.', 11: 'Erst **jetzt**, wo der Läufer draußen ist, kommt e6.',
        12: 'Weiß holt den Bauern zurück.', 13: 'Schwarz entwickelt mit Fesselung des Springers.',
      }, 'Spiel Slawisch mit **Schwarz**.', 'Eine typische Stellung der Slawischen Verteidigung.', 'c6, Sf6, dxc4, Lf5, e6, Lb4.'),
      { t: 'quiz', fen: after('d4 d5 c4 c6'), orientation: 'b', text: 'Welche Aufgabe hat der Bauer auf c6?', options: ['Er stützt d5', 'Er greift c4 an', 'Er schützt den König'], answer: 0, explain: 'Richtig: c6 deckt d5 – und lässt den Läufer c8 frei.' },
      { t: 'check' },
      { t: 'move', fen: after('d4 d5 c4'), orientation: 'b', accept: ['c7c6'], text: 'Antworte mit der **Slawischen Verteidigung**!', success: 'c6 – Slawisch!', wrong: { e7e6: 'Das wäre das Abgelehnte Damengambit – auch gut, aber dann ist der Läufer c8 eingesperrt.' } },
      { t: 'quiz', text: 'Welche zwei Verteidigungen haben die gleiche Grundidee (c6 statt e6)?', options: ['Caro-Kann und Slawisch', 'Sizilianisch und Französisch', 'Italienisch und Spanisch'], answer: 0, explain: 'Genau: In beiden stützt **c6** den Bauern d5, und der helle Läufer bleibt frei.' },
      opening(short(SLAV, 8), 'b', {}, 'Spiel die ersten Züge noch einmal mit Schwarz.', 'Sitzt!'),
    ],
  },
];
