/* STUFE 7 – Fortgeschrittenes Schach (9 Lektionen) */
import { Chess } from '../chess/core';
import type { Lesson } from './types';
import { fenOf, after, uci, mirror } from './fen';

/** Zielfelder aller Züge, die Schach geben */
function checkSquares(fen: string): string[] {
  const c = new Chess(fen);
  return [...new Set(c.moves().filter((m) => { const d = c.clone(); d.move(m.uci); return d.inCheck(); }).map((m) => m.to))].sort();
}
/** Felder gegnerischer Figuren, die geschlagen werden können */
function captureSquares(fen: string): string[] {
  return [...new Set(new Chess(fen).moves().filter((m) => m.captured).map((m) => m.to))].sort();
}

const ITALIAN_MIDDLE = after('e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Nbd2 Ba7');
const OUTPOST = fenOf('Kg1 Nc3 Pc4 Pe4 Pf2 Pg2 Ph2 kg8 be7 pc5 pd6 pe5 pf7 pg7 ph7');
const CANDIDATES = fenOf('Kg1 Qd2 Re1 Nd5 Bc4 Pf2 Pg2 Ph2 ke8 qd8 bf8 ra8 nb8 pa7 pb7 pe7 pf7 pg7 ph7');
const CANDIDATES_2 = fenOf('Kg1 Qe2 Rd1 Nf5 Bb3 Pf2 Pg2 Ph2 kg8 qc7 rf8 bd6 pa7 pb7 pf7 pg7 ph7');
const LUCENA = fenOf('Kd8 Pd7 Re1 kf7 rc2');
const BLACKBURNE = after('e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5');
const THREAT_F2 = after('e4 e5 Bc4 Bc5 d3 Qh4');

export const STAGE7: Lesson[] = [
  {
    id: 's7-01', stage: 7, n: 1, title: 'Mittelspiel verstehen', topic: 'mittelspiel', minutes: 8,
    goal: 'Du findest im Mittelspiel einen sinnvollen Plan.',
    steps: [
      { t: 'info', fen: ITALIAN_MIDDLE, text: 'Nach der Eröffnung beginnt das **Mittelspiel**. Die Figuren sind entwickelt – jetzt brauchst du einen **Plan**.\n\nStell dir bei jedem Zug drei Fragen:\n• **Was will mein Gegner?**\n• **Gibt es eine Taktik** – für mich oder für ihn?\n• **Welche meiner Figuren steht am schlechtesten**, und wie verbessere ich sie?' },
      { t: 'quiz', fen: ITALIAN_MIDDLE, marks: { d2: 'hint' }, text: 'Welche weiße Figur steht hier am **schlechtesten**?', options: ['Der Springer auf d2 – er versperrt den Läufer c1', 'Die Dame auf d1', 'Der Turm auf e1'], answer: 0, explain: 'Richtig. Typisch für diese Stellung ist das Manöver **Sd2–f1–g3**: Der Springer wird aktiv, und der Läufer c1 bekommt freie Bahn.' },
      { t: 'move', fen: ITALIAN_MIDDLE, accept: ['d2f1'], text: 'Starte das typische Springermanöver Richtung **g3**.', success: 'Sf1! Als Nächstes kommt Sg3 – und der Läufer c1 ist frei.', hint: 'Der Springer geht über f1.' },
      { t: 'info', text: 'Weitere typische Pläne im Mittelspiel:\n• **Schwächen angreifen** – zum Beispiel einen isolierten oder rückständigen Bauern.\n• **Offene Linien besetzen** – mit Türmen.\n• **Königsangriff** – wenn der gegnerische König schlecht geschützt ist.\n• **Bauernmehrheit nutzen** – um einen Freibauern zu schaffen.' },
      { t: 'check' },
      { t: 'quiz', text: 'Der gegnerische König hat sein Bauernschild schon vorgezogen und kaum Verteidiger. Welcher Plan liegt nahe?', options: ['Königsangriff', 'Alle Figuren tauschen', 'Die Dame in die Ecke stellen'], answer: 0, explain: 'Genau: Ein geschwächter König ist das lohnendste Ziel.' },
      { t: 'quiz', text: 'Du weißt nicht, was du ziehen sollst. Was ist fast immer sinnvoll?', options: ['Die schlechteste eigene Figur verbessern', 'Einen Randbauern vorziehen', 'Die Dame hin- und herziehen'], answer: 0, explain: 'Richtig – eine bewährte Faustregel großer Spieler.' },
    ],
  },
  {
    id: 's7-02', stage: 7, n: 2, title: 'Positionsspiel', topic: 'positionsspiel', minutes: 7,
    goal: 'Du erkennst Vorposten und starke Felder.',
    steps: [
      { t: 'info', fen: OUTPOST, marks: { d5: 'good' }, arrows: [{ from: 'c4', to: 'd5', color: 'green' }, { from: 'e4', to: 'd5', color: 'green' }], text: 'Beim **Positionsspiel** geht es nicht um schnelle Taktik, sondern um kleine, dauerhafte Vorteile.\n\nEin besonders wichtiger: der **Vorposten**. Das ist ein Feld, das **kein gegnerischer Bauer** mehr angreifen kann – am besten von einem eigenen Bauern gedeckt. Hier ist **d5** so ein Feld.' },
      { t: 'tap', fen: OUTPOST, targets: ['d5'], text: 'Tippe den **Vorposten** für deinen Springer an.', hint: 'Ein Feld in der Mitte, das von deinen Bauern gedeckt wird und das Schwarz mit keinem Bauern mehr angreifen kann.' },
      { t: 'move', fen: OUTPOST, accept: ['c3d5'], text: 'Bring deinen Springer auf den Vorposten!', success: 'Der Springer auf d5 ist ein Monster: Er steht sicher, und kein Bauer kann ihn je vertreiben.' },
      { t: 'info', text: 'Weitere Begriffe des Positionsspiels:\n• **Raumvorteil** – deine Bauern stehen weiter vorn, deine Figuren haben mehr Platz.\n• **Schwache Felder** – Felder, die der Gegner nicht mehr mit Bauern schützen kann.\n• **Läuferpaar** – zwei Läufer gegen Läufer und Springer sind in offenen Stellungen ein kleiner Vorteil.' },
      { t: 'check' },
      { t: 'tap', fen: mirror(OUTPOST), targets: ['e5'], text: 'Wo ist hier der Vorposten? Tippe ihn an.' },
      { t: 'move', fen: mirror(OUTPOST), accept: ['f3e5'], dots: false, text: 'Stell den Springer auf den Vorposten.', success: 'Perfekt platziert!' },
      { t: 'quiz', text: 'Was macht einen Vorposten aus?', options: ['Kein gegnerischer Bauer kann das Feld angreifen', 'Das Feld liegt am Rand', 'Dort stand am Anfang eine Figur'], answer: 0, explain: 'Genau: Eine Figur auf einem Vorposten kann nicht von Bauern vertrieben werden.' },
    ],
  },
  {
    id: 's7-03', stage: 7, n: 3, title: 'Bauernendspiele', topic: 'bauernendspiel', minutes: 10,
    goal: 'Du kennst die Quadratregel und die Opposition.',
    steps: [
      { t: 'info', fen: fenOf('Kh1 Pa4 kf6'), marks: { a4: 'hint', a8: 'zone', b8: 'zone', c8: 'zone', d8: 'zone', e8: 'zone', e4: 'zone', e5: 'zone', e6: 'zone', e7: 'zone', b4: 'zone', c4: 'zone', d4: 'zone', a5: 'zone', a6: 'zone', a7: 'zone' }, text: 'Die **Quadratregel**: Zeichne gedanklich ein Quadrat vom Bauern bis zur Umwandlungsreihe. Kann der gegnerische König **in das Quadrat** ziehen, holt er den Bauern ein. Sonst läuft der Bauer durch.\n\nHier: Ist Weiß am Zug, läuft der Bauer los – der König auf f6 kommt nicht mehr ins Quadrat.' },
      { t: 'quiz', fen: fenOf('Kh1 Pa4 kf6', 'b'), text: 'Jetzt ist **Schwarz** am Zug. Holt der König den Bauern ein?', options: ['Ja – mit Ke5 betritt er das Quadrat', 'Nein, der Bauer läuft durch'], answer: 0, explain: 'Richtig: Ke5 – und der König ist im Quadrat. Ein einziges Tempo entscheidet!' },
      { t: 'play', fen: fenOf('Kh1 Pa4 kf6'), goal: 'promote', limit: 5, text: 'Weiß am Zug: Lauf mit dem Bauern los und wandle um!', success: 'Der König kam zu spät – die Quadratregel hat recht behalten.' },
      { t: 'info', fen: fenOf('Ke4 ke6'), arrows: [{ from: 'e4', to: 'e6', color: 'blue' }], text: 'Die **Opposition**: Zwei Könige stehen sich mit **einem Feld Abstand** gegenüber. Wer **nicht** am Zug ist, „hat die Opposition“ – der andere muss ausweichen und dem Gegner Platz machen.\n\nIm Bauernendspiel entscheidet die Opposition oft über Sieg oder Remis.' },
      { t: 'play', fen: fenOf('Ke6 Pe5 ke8'), goal: 'promote', limit: 8, text: 'König auf der 6. Reihe vor dem Bauern: Das ist **gewonnen**. Zeig es!', success: 'Umgewandelt! Mit dem König vor dem Bauern gewinnt man.', hint: 'Hol dir die Opposition oder geh mit dem König zur Seite und schieb den Bauern nach.' },
      { t: 'check' },
      { t: 'quiz', text: 'Wer hat die **Opposition**, wenn sich die Könige gegenüberstehen?', options: ['Der Spieler, der **nicht** am Zug ist', 'Der Spieler, der am Zug ist', 'Immer Weiß'], answer: 0, explain: 'Richtig: Der Gegner muss ausweichen – das ist der Vorteil.' },
      { t: 'play', fen: fenOf('Kf4 Pe4 ke6', 'b'), goal: 'hold', limit: 8, text: 'Du spielst **Schwarz** und verteidigst dich. Halte das Remis **8 Züge** lang – lass den Bauern nicht durch!', success: 'Gehalten! Mit der Opposition kommt der weiße König nicht vorbei.', hint: 'Stell deinen König dem weißen König gegenüber – mit einem Feld Abstand.' },
      { t: 'play', fen: mirror(fenOf('Ke6 Pe5 ke8')), goal: 'promote', limit: 8, text: 'Gewinne dieses Bauernendspiel!', success: 'Endspieltechnik sitzt!' },
    ],
  },
  {
    id: 's7-04', stage: 7, n: 4, title: 'Turmendspiele', topic: 'turmendspiel', minutes: 10,
    goal: 'Du kennst die wichtigsten Regeln im Turmendspiel.',
    steps: [
      { t: 'info', text: '**Turmendspiele** sind die häufigsten Endspiele überhaupt. Zwei Regeln helfen fast immer:\n• **Türme gehören hinter Freibauern** – hinter die eigenen und hinter die gegnerischen.\n• **Der Turm muss aktiv sein.** Ein passiver Turm, der nur verteidigt, verliert oft.' },
      { t: 'move', fen: fenOf('Kf2 Rh1 Pb5 Pg2 Ph2 kg8 rb8 pg7 ph7'), accept: ['h1b1'], text: 'Dein Freibauer auf b5 wird angegriffen. Stell den Turm **hinter** ihn!', success: 'Rb1! Von hinten deckt der Turm den Bauern und schiebt ihn später an.' },
      { t: 'info', fen: LUCENA, arrows: [{ from: 'e1', to: 'e8', color: 'blue' }], text: 'Die **Lucena-Stellung** ist der wichtigste Gewinn im Turmendspiel: Der Bauer steht auf der 7. Reihe, der eigene König davor, der gegnerische König ist abgeschnitten.\n\nDer Trick heißt **„Brücke bauen“**: Der Turm geht auf die 4. Reihe. Später stellt er sich dazwischen, wenn der gegnerische Turm von der Seite Schach gibt.' },
      { t: 'play', fen: LUCENA, goal: 'promote', limit: 12, text: 'Gewinne die Lucena-Stellung – **wandle in höchstens 12 Zügen um**.', success: 'Brücke gebaut – Bauer umgewandelt!', hint: 'Erst Schach mit dem Turm, dann Turm auf die 4. Reihe. Dann kommt der König heraus.' },
      { t: 'info', text: 'Und als Verteidiger? Die **Philidor-Verteidigung**: Der verteidigende Turm bleibt auf der **6. Reihe** (aus Sicht des Verteidigers: der dritten), damit der gegnerische König nicht vorrücken kann. Erst wenn der Bauer vorrückt, gibt der Turm von hinten Schach.' },
      { t: 'check' },
      { t: 'quiz', text: 'Wohin gehört ein Turm in Bezug auf einen Freibauern?', options: ['Hinter den Freibauern', 'Vor den Freibauern', 'Möglichst weit weg'], answer: 0, explain: 'Richtig – die berühmte **Tarrasch-Regel**.' },
      { t: 'quiz', text: 'Wie nennt man den Trick in der Lucena-Stellung?', options: ['Brücke bauen', 'Treppe bauen', 'Mauer bauen'], answer: 0, explain: 'Genau: Der Turm baut eine **Brücke**, hinter der sich der König vor Schachs versteckt.' },
      { t: 'play', fen: mirror(LUCENA), goal: 'promote', limit: 12, text: 'Noch einmal Lucena – gespiegelt. Wandle um!', success: 'Lucena gemeistert!' },
    ],
  },
  {
    id: 's7-05', stage: 7, n: 5, title: 'König aktiv einsetzen', topic: 'aktiver-koenig', minutes: 7,
    goal: 'Im Endspiel machst du deinen König zur Kampffigur.',
    steps: [
      { t: 'info', text: 'Im Mittelspiel versteckt sich der König. Im **Endspiel**, wenn die Damen weg sind, wird er zu einer **starken Kampffigur** – fast so stark wie ein Turm.\n\nMerke: **Im Endspiel gehört der König ins Zentrum.**' },
      { t: 'move', fen: fenOf('Kg1 Nc3 Pa2 Pb2 Pf2 Pg2 Ph2 kg8 nc6 pa7 pb7 pf7 pg7 ph7'), accept: ['g1f1'], text: 'Die Damen sind getauscht. Mach den ersten Schritt mit deinem König **Richtung Zentrum**.', success: 'Genau – der König macht sich auf den Weg.' },
      { t: 'play', fen: fenOf('Kd5 Pa2 Pb2 Pg2 Ph2 kg8 pa6 pb7 pg7 ph7'), goal: { material: 1 }, limit: 4, text: 'Dein König ist aktiv, der schwarze noch weit weg. **Gewinne einen Bauern!**', success: 'Der aktive König hat zugeschlagen.', hint: 'Marschiere mit dem König zu den schwarzen Damenflügel-Bauern.' },
      { t: 'check' },
      { t: 'quiz', text: 'Wann sollte der König aktiv ins Spiel eingreifen?', options: ['Im Endspiel, wenn wenige Figuren übrig sind', 'Gleich in der Eröffnung', 'Nie'], answer: 0, explain: 'Richtig – im Endspiel droht kaum noch Matt, dann ist der König stark.' },
      { t: 'play', fen: mirror(fenOf('Kd5 Pa2 Pb2 Pg2 Ph2 kg8 pa6 pb7 pg7 ph7')), goal: { material: 1 }, limit: 4, text: 'Gewinne einen Bauern mit deinem König!', success: 'Aktiver König, gewonnener Bauer!' },
    ],
  },
  {
    id: 's7-06', stage: 7, n: 6, title: 'Berechnung von Zugfolgen', topic: 'berechnung', minutes: 9,
    goal: 'Du rechnest Zugfolgen von mehreren Zügen voraus.',
    steps: [
      { t: 'info', text: '**Berechnen** heißt: Züge im Kopf ausführen, ohne die Figuren zu berühren.\n\nSo geht es:\n• Fang mit **erzwingenden Zügen** an: **Schach, Schlagen, Drohungen**.\n• Stell dir nach jedem Zug die **neue Stellung** vor.\n• Überlege die **beste Antwort** des Gegners – nicht die, die du dir wünschst.' },
      { t: 'play', fen: fenOf('Ke6 Rb1 kg8'), goal: 'mate', limit: 3, text: 'Setze matt in **drei Zügen**. Rechne zuerst!', success: 'Matt in drei – sauber berechnet.', hint: 'Bring zuerst den König in Opposition. Der Turm setzt am Ende auf der 8. Reihe matt.' },
      { t: 'line', fen: fenOf('Kg1 Qd5 Ng5 Pf2 Pg2 Ph2 kh8 re8 pg7 ph7 pa7'), moves: uci('Nf7+ Kg8 Nh6+ Kh8 Qg8+ Rxg8 Nf7#', fenOf('Kg1 Qd5 Ng5 Pf2 Pg2 Ph2 kh8 re8 pg7 ph7 pa7')), last: 'mate', text: 'Erinnerst du dich an die Kombination aus Stufe 5? Spiel sie noch einmal – diesmal **ohne Erklärungen**.', success: 'Vier Züge im Voraus – du rechnest wie ein Profi.' },
      { t: 'check' },
      { t: 'quiz', text: 'Mit welchen Zügen beginnst du beim Berechnen?', options: ['Schach, Schlagen, Drohungen', 'Bauernzüge am Rand', 'Königszüge'], answer: 0, explain: 'Richtig: Erzwingende Züge lassen dem Gegner wenig Auswahl – darum kann man sie gut berechnen.' },
      { t: 'play', fen: fenOf('Kf5 Ra1 kh7'), goal: 'mate', limit: 3, text: 'Matt in drei Zügen!', success: 'Exakt berechnet!' },
    ],
  },
  {
    id: 's7-07', stage: 7, n: 7, title: 'Kandidatenzüge erkennen', topic: 'kandidaten', minutes: 8,
    goal: 'Du suchst systematisch nach den besten Zügen.',
    steps: [
      { t: 'info', text: '**Kandidatenzüge** sind die zwei bis vier Züge, die du dir genauer ansiehst, bevor du dich entscheidest.\n\nDer beste Weg, sie zu finden: Schau dir **zuerst alle Schachs** an, **dann alle Schlagzüge**, **dann alle Drohungen**. So übersiehst du nichts Wichtiges.' },
      { t: 'tap', fen: CANDIDATES, targets: checkSquares(CANDIDATES), all: true, text: 'Schritt 1: Auf welche Felder kann Weiß ziehen, um **Schach** zu geben? Tippe **alle** an.', hint: 'Prüfe jede Figur: Springer, Läufer, Turm, Dame.' },
      { t: 'move', fen: CANDIDATES, accept: ['d5f6'], text: 'Jetzt vergleiche die Kandidaten. Welches Schach ist am stärksten?', success: 'Sf6+! Nach gxf6 ist die Diagonale frei: Lxf7+ und dann Dxd8. Du hast die Schachs verglichen und das beste gefunden.', wrong: { d5c7: 'Sc7+ sieht nach einer Gabel aus – aber die Dame auf d8 schlägt einfach auf c7.', e1e7: 'Txe7+ gewinnt nur einen Bauern – und Lxe7 schlägt den Turm zurück.', c4b5: 'Lb5+ ist ein Schach, aber Schwarz kann einfach Sd7 dazwischenstellen.' }, hint: 'Ein Springerschach öffnet die Diagonale deines Läufers.' },
      { t: 'tap', fen: CANDIDATES_2, targets: captureSquares(CANDIDATES_2), all: true, text: 'Schritt 2: Welche schwarzen Figuren kann Weiß **schlagen**? Tippe alle an.' },
      { t: 'check' },
      { t: 'quiz', text: 'In welcher Reihenfolge suchst du Kandidatenzüge?', options: ['Schachs, Schlagzüge, Drohungen', 'Drohungen, Bauernzüge, Königszüge', 'Ich nehme immer den ersten Zug, der mir einfällt'], answer: 0, explain: 'Richtig – so übersiehst du nichts Wichtiges.' },
      { t: 'tap', fen: CANDIDATES_2, targets: checkSquares(CANDIDATES_2), all: true, text: 'Auf welche Felder kann Weiß ziehen, um Schach zu geben? Tippe alle an.' },
      { t: 'move', fen: CANDIDATES_2, accept: ['f5d6', 'd1d6'], dots: false, text: 'Und jetzt: Welcher Zug gewinnt Material?', success: 'Richtig! Der Läufer auf d6 wird zweimal angegriffen, aber nur einmal gedeckt – du gewinnst Material.', hint: 'Der Läufer auf d6 ist nur von der Dame gedeckt – und Springer **und** Turm greifen ihn an.' },
    ],
  },
  {
    id: 's7-08', stage: 7, n: 8, title: 'Gegnerische Pläne verstehen', topic: 'gegnerplan', minutes: 7,
    goal: 'Du erkennst, was dein Gegner vorhat.',
    steps: [
      { t: 'info', fen: THREAT_F2, arrows: [{ from: 'h4', to: 'f2', color: 'red' }, { from: 'c5', to: 'f2', color: 'red' }], text: 'Die wichtigste Frage nach **jedem** gegnerischen Zug: **Was will er damit?**\n\nEin guter Trick: Stell dir vor, dein Gegner dürfte **noch einmal** ziehen. Was würde er dann tun? Genau das ist seine Drohung.\n\nHier hat Schwarz gerade **Dh4** gespielt. Siehst du die Drohung?' },
      { t: 'quiz', fen: THREAT_F2, text: 'Was droht Schwarz?', options: ['Dxf2 matt', 'Dxe4+', 'Nichts Besonderes'], answer: 0, explain: 'Richtig: Dame und Läufer zielen gemeinsam auf f2 – **Dxf2** wäre matt.', why: [null, 'Das ist auch eine Drohung – aber es gibt eine noch viel schlimmere.', 'Schau genau auf f2.'] },
      { t: 'move', fen: THREAT_F2, goal: 'stop-mate', text: 'Verhindere das Matt!', success: 'Gerettet! Du hast den Plan deines Gegners durchschaut.', hint: 'Decke f2 – zum Beispiel mit der Dame. Oder greif die schwarze Dame an.' },
      { t: 'move', fen: after('e4 e5 Nf3 Nc6 Bc4 Nf6 Nc3 Na5'), goal: 'safe', text: 'Schwarz hat gerade **Sa5** gespielt. Was will er? Reagiere richtig!', success: 'Gut erkannt: Der Springer wollte deinen Läufer schlagen.', hint: 'Welche weiße Figur greift der Springer auf a5 an?' },
      { t: 'check' },
      { t: 'quiz', text: 'Welche Frage stellst du dir nach jedem gegnerischen Zug?', options: ['Was will er damit – was droht er?', 'Wie viel Zeit hat er noch?', 'Welche Figur hat er zuletzt bewegt?'], answer: 0, explain: 'Genau. Wer die Drohung kennt, kann sie verhindern.' },
      { t: 'move', fen: mirror(fenOf('Kh1 Rf1 Pf2 Pg2 Ph2 Pa2 kg8 qb7 rg6 pa7 pf7 ph7')), goal: 'stop-mate', dots: false, text: 'Was droht Schwarz? Verhindere es!', success: 'Drohung erkannt und abgewehrt!' },
    ],
  },
  {
    id: 's7-09', stage: 7, n: 9, title: 'Eigene Partien analysieren', topic: 'analyse', minutes: 8,
    goal: 'Du lernst aus deinen eigenen Partien.',
    steps: [
      { t: 'info', text: 'Die besten Spieler lernen am meisten aus ihren **eigenen Partien** – vor allem aus den verlorenen.\n\nSo gehst du vor:\n• **Zuerst selbst nachdenken:** Wo wurde es kritisch? Was hast du dir dabei gedacht?\n• **Dann die Auswertung nutzen:** Unter **Spielen** gibt es nach jeder Partie **„Partie auswerten“**. Die App zeigt dir starke Züge, Ungenauigkeiten, Fehler und Patzer.\n• **Eine Lehre mitnehmen:** Was machst du beim nächsten Mal anders?' },
      { t: 'info', fen: BLACKBURNE, demo: uci('Nxf7 Qxg2 Rf1 Qxe4+ Be2 Nf3#', BLACKBURNE), text: 'Ein Beispiel aus einer typischen Partie: Weiß hat den Bauern e5 geschlagen. Schwarz antwortet mit **Dg5** und greift gleichzeitig den Springer e5 **und** den Bauern g2 an.\n\nIn der Partie griff Weiß gierig zu: **Sxf7?** – eine Gabel gegen Dame und Turm. Schau, was dann passierte.' },
      { t: 'move', fen: BLACKBURNE, accept: ['c4f7', 'e5g4'], text: 'Analyse: Was hätte Weiß hier **statt Sxf7** spielen sollen? Finde den besseren Zug.', success: 'Richtig! Erst die Drohung auf g2 entschärfen – nicht gierig die Gabel spielen.', wrong: { e5f7: 'Genau das war der Patzer: Nach Dxg2 bricht die weiße Stellung zusammen.' }, hint: 'Gib selbst Schach (Lxf7+) oder rette den Springer so, dass er g2 schützt (Sg4).' },
      { t: 'quiz', text: 'Was ist der Unterschied zwischen einem **Fehler** und einem **Patzer**?', options: ['Ein Patzer ist ein besonders schwerer Fehler, der oft die Partie kostet', 'Es gibt keinen Unterschied', 'Ein Patzer ist ein guter Zug'], answer: 0, explain: 'Richtig. Die Auswertung in der App unterscheidet Ungenauigkeiten, Fehler und Patzer.' },
      { t: 'check' },
      { t: 'quiz', text: 'Welche Frage hilft beim Analysieren am meisten?', options: ['Was habe ich übersehen – und warum?', 'Hatte ich Pech?', 'War mein Gegner besser?'], answer: 0, explain: 'Genau: Wer versteht, **warum** er etwas übersehen hat, macht den Fehler seltener wieder.' },
      { t: 'move', fen: BLACKBURNE, accept: ['c4f7', 'e5g4'], dots: false, text: 'Noch einmal: Welcher Zug ist hier gut – und welcher wäre ein Patzer?', success: 'Sicher gespielt! Du lässt dich nicht ködern.', wrong: { e5f7: 'Das ist der Patzer: Dxg2 – und Weiß wird bald mattgesetzt.' } },
      { t: 'info', text: '**Herzlichen Glückwunsch!** Du hast den ganzen Lernpfad von „Feld für Feld“ geschafft – vom ersten Zug bis zu Endspielen, Eröffnungen und Kombinationen.\n\nJetzt heißt es: **Spielen, spielen, spielen** – und nach jeder Partie analysieren. Dein Schachlehrer hilft dir jederzeit weiter.' },
    ],
  },
];
