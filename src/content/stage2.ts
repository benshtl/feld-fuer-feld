/* STUFE 2 – Die Schachregeln verstehen (9 Lektionen) */
import { START_FEN } from '../chess/core';
import type { Lesson } from './types';
import { fenOf } from './fen';

const MATE_DEMO = '3R2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1';
const CASTLE_FEN = 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1';
const CASTLE_BLOCKED = 'r3k2r/p1pppppp/bp6/8/8/8/PPPP1PPP/R3K2R w KQkq - 0 1';

export const STAGE2: Lesson[] = [
  {
    id: 's2-01', stage: 2, n: 1, title: 'Was bedeutet Schach?', topic: 'schach', minutes: 6,
    goal: 'Du erkennst ein Schach und rettest deinen König auf drei Arten.',
    steps: [
      { t: 'info', fen: fenOf('ke8 Re1 Kg1', 'b'), arrows: [{ from: 'e1', to: 'e8', color: 'red' }], text: 'Wird ein König angegriffen, steht er **im Schach**. Hier greift der weiße Turm den schwarzen König an – das rote Leuchten zeigt es.\n\nAm Brett sagt man dann oft „Schach!“. Pflicht ist das aber nicht.' },
      { t: 'move', fen: fenOf('ke8 Ra1 Kg1'), goal: 'check', text: 'Jetzt du: **Gib Schach!** Greife den schwarzen König mit deinem Turm an.', success: 'Schach! Dein Turm greift den König an.', hint: 'Der Turm zieht gerade. Bring ihn auf die 8. Reihe oder auf die e-Linie.' },
      { t: 'move', fen: fenOf('ke8 Ne4 Kg1'), goal: 'check', text: 'Und mit dem **Springer**: Gib Schach!', success: 'Genau – auch ein Springer kann Schach geben.', hint: 'Von d6 oder f6 aus erreicht der Springer das Feld e8.' },
      { t: 'info', fen: fenOf('re8 kg8 Ke1 Nc3 Bb5'), arrows: [{ from: 'e8', to: 'e1', color: 'red' }], text: 'Wer im Schach steht, **muss** das sofort beenden. Es gibt genau drei Möglichkeiten:\n• **Wegziehen** – der König geht auf ein sicheres Feld.\n• **Schlagen** – die angreifende Figur wird geschlagen.\n• **Dazwischenstellen** – eine eigene Figur versperrt den Weg.' },
      { t: 'move', fen: fenOf('re8 kg8 Ke1'), goal: 'escape-king', text: 'Dein König steht im Schach. Rette ihn, indem du ihn **wegziehst**.', success: 'In Sicherheit! Der König steht nicht mehr auf der e-Linie.' },
      { t: 'move', fen: fenOf('re8 kg8 Bb5 Ke1'), goal: 'escape-capture', text: 'Wieder Schach! Diesmal kannst du den Angreifer **schlagen**.', success: 'Stark – der Läufer hat den Turm geschlagen.', hint: 'Der Läufer auf b5 zielt schräg nach e8.' },
      { t: 'move', fen: fenOf('re8 kg8 Nc3 Ke1'), goal: 'escape-block', text: 'Und jetzt: Stelle eine Figur **dazwischen**.', success: 'Richtig – der Springer blockiert den Weg des Turms.', hint: 'Der Springer kann auf ein Feld der e-Linie zwischen Turm und König springen.' },
      { t: 'info', fen: fenOf('re8 kg8 Be2 Ke1'), preview: 'e2', text: 'Ganz wichtig: Du darfst **nie** einen Zug machen, nach dem dein eigener König im Schach steht.\n\nDeshalb kann der Läufer hier **gar nicht** ziehen: Er schützt den König vor dem Turm. Man sagt, er ist **gefesselt**. Das Brett lässt verbotene Züge gar nicht erst zu.' },
      { t: 'check' },
      { t: 'quiz', fen: fenOf('ke8 Bb5 Ke1', 'b'), text: 'Steht der schwarze König im Schach?', options: ['Ja – der Läufer greift ihn an', 'Nein'], answer: 0, explain: 'Richtig: Der Läufer auf b5 greift schräg über c6 und d7 bis e8.' },
      { t: 'quiz', text: 'Wie kann man ein Schach aufheben?', options: ['Wegziehen, schlagen oder dazwischenstellen', 'Wegziehen, rochieren oder aufgeben', 'Nur durch Wegziehen'], answer: 0, explain: 'Genau: **wegziehen, schlagen, dazwischenstellen** – mehr Möglichkeiten gibt es nicht.' },
      { t: 'move', fen: fenOf('ra1 kg8 Bc3 Pg2 Ph2 Kh1'), goal: 'escape', text: 'Dein König steht im Schach und kann nicht wegziehen. Finde einen rettenden Zug!', success: 'Gerettet! Du hast genau richtig gesehen.', hint: 'Dein Läufer kann den Turm schlagen – oder sich dazwischenstellen.' },
    ],
  },
  {
    id: 's2-02', stage: 2, n: 2, title: 'Was bedeutet Schachmatt?', topic: 'matt', minutes: 6,
    goal: 'Du erkennst ein Matt und setzt selbst matt.',
    steps: [
      { t: 'info', fen: MATE_DEMO, arrows: [{ from: 'd8', to: 'g8', color: 'red' }], text: '**Schachmatt** heißt: Der König steht im Schach, und **keine** der drei Möglichkeiten hilft. Er kann nicht weg, niemand kann den Angreifer schlagen und niemand kann sich dazwischenstellen.\n\nDann ist die Partie **sofort vorbei**. Wer mattsetzt, gewinnt.' },
      { t: 'info', fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1', marks: { g8: 'bad', h7: 'bad' }, text: 'Noch ein Matt: Die Dame greift den König an. Schlagen kann er sie nicht, weil der weiße König sie schützt. Und alle Fluchtfelder sind bewacht.\n\nPrüfe bei jedem Schach alle drei Auswege – erst wenn keiner klappt, ist es Matt.' },
      { t: 'quiz', fen: '3R2k1/5pp1/7p/8/8/8/8/6K1 b - - 0 1', text: 'Schwarz steht im Schach. Ist das **Schachmatt**?', options: ['Ja', 'Nein – der König kann nach h7'], answer: 1, explain: 'Richtig! Der Bauer auf h6 hat dem König ein Fluchtfeld geschaffen. Man nennt so ein Feld auch **Luftloch**.', why: ['Schau genau: Gibt es ein freies Feld neben dem König, das niemand angreift?', null] },
      { t: 'move', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', goal: 'mate', text: 'Setze matt in einem Zug!', success: 'Matt! Die eigenen Bauern sperren den König ein – ein **Grundreihenmatt**.', hint: 'Der König kann nicht nach vorn. Greif ihn auf der 8. Reihe an.' },
      { t: 'move', fen: '7k/8/6K1/8/8/8/8/3Q4 w - - 0 1', goal: 'mate', text: 'Setze matt mit der Dame!', success: 'Matt! Dein König bewacht g7 und h7, die Dame die ganze 8. Reihe.', hint: 'Dein König bewacht schon g7 und h7. Die Dame muss nur noch die 8. Reihe übernehmen.' },
      { t: 'move', fen: '6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1', goal: 'mate', text: 'Zwei Türme arbeiten zusammen. Setze matt!', success: 'Matt! Ein Turm sperrt die 7. Reihe, der andere greift auf der 8. an.' },
      { t: 'check' },
      { t: 'quiz', text: 'Was passiert bei Schachmatt?', options: ['Die Partie ist sofort vorbei', 'Der König wird geschlagen und es geht weiter', 'Der König darf noch einen Zug machen'], answer: 0, explain: 'Genau: Bei Matt ist die Partie **sofort beendet**. Der König wird nie wirklich geschlagen.' },
      { t: 'move', fen: '6k1/5ppp/8/8/8/8/1Q6/6K1 w - - 0 1', goal: 'mate', dots: false, text: 'Setze matt – **ohne Hilfspunkte**.', success: 'Matt! Wieder ein Grundreihenmatt.' },
      { t: 'move', fen: '6k1/8/6K1/8/8/8/8/Q7 w - - 0 1', goal: 'mate', dots: false, text: 'Und noch eins: Setze matt!', success: 'Matt! Dein König und deine Dame arbeiten perfekt zusammen.' },
    ],
  },
  {
    id: 's2-03', stage: 2, n: 3, title: 'Was ist ein Patt?', topic: 'patt', minutes: 5,
    goal: 'Du erkennst ein Patt und vermeidest es beim Mattsetzen.',
    steps: [
      { t: 'info', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', marks: { g8: 'bad', g7: 'bad', h7: 'bad' }, text: '**Patt** heißt: Der Spieler am Zug hat **keinen erlaubten Zug** – steht aber **nicht im Schach**.\n\nDann endet die Partie **unentschieden** (remis), egal wie viel Material jemand hat. Hier ist Schwarz am Zug: Jedes Feld neben dem König wird angegriffen, aber der König selbst nicht.' },
      { t: 'quiz', fen: 'k7/2Q5/1K6/8/8/8/8/8 b - - 0 1', text: 'Schwarz ist am Zug. Was ist das?', options: ['Schachmatt', 'Patt', 'Weder noch – Schwarz kann ziehen'], answer: 1, explain: 'Richtig: Der König steht nicht im Schach, hat aber kein freies Feld. **Patt** – remis.', why: ['Matt wäre es nur, wenn der König im Schach stünde. Wird er gerade angegriffen?', null, 'Probier jedes Nachbarfeld: Wird es angegriffen?'] },
      { t: 'quiz', fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1', text: 'Und jetzt? Schwarz ist am Zug.', options: ['Schachmatt', 'Patt', 'Weder noch'], answer: 0, explain: 'Genau – diesmal steht der König **im Schach** und kann sich nicht retten: **Matt**.' },
      { t: 'info', fen: '7k/8/4Q1K1/8/8/8/8/8 w - - 0 1', marks: { f7: 'bad' }, text: 'Die Patt-Falle: Wer viel stärker ist, setzt aus Versehen patt. Zum Beispiel wäre **Df7** hier ein Patt – der schwarze König hätte kein Feld mehr, stünde aber nicht im Schach.\n\nMerke: **Lass dem König immer ein Feld frei**, bis du wirklich mattsetzen kannst.' },
      { t: 'move', fen: '7k/8/4Q1K1/8/8/8/8/8 w - - 0 1', goal: 'mate', text: 'Setze matt – aber **Vorsicht vor dem Patt**!', success: 'Matt! Kein Patt, sondern ein sauberer Sieg.', hint: 'Greif den König auf der 8. Reihe an. Df7 wäre Patt!' },
      { t: 'check' },
      { t: 'quiz', text: 'Wie endet eine Partie bei Patt?', options: ['Der Spieler am Zug verliert', 'Unentschieden (remis)', 'Wer mehr Figuren hat, gewinnt'], answer: 1, explain: 'Richtig: **Patt ist remis** – auch wenn eine Seite viel mehr Material hat.' },
      { t: 'quiz', fen: 'k7/8/1QK5/8/8/8/8/8 b - - 0 1', text: 'Schwarz ist am Zug. Was ist das?', options: ['Schachmatt', 'Patt', 'Schwarz kann noch ziehen'], answer: 1, explain: 'Patt: Der König steht nicht im Schach, aber a7, b7 und b8 werden alle angegriffen.' },
      { t: 'move', fen: '7k/5K2/8/6Q1/8/8/8/8 w - - 0 1', goal: 'mate', dots: false, text: 'Setze matt – ohne Hilfspunkte und **ohne Patt**!', success: 'Matt! Du bist der Patt-Falle ausgewichen.' },
    ],
  },
  {
    id: 's2-04', stage: 2, n: 4, title: 'Wie funktioniert die Rochade?', topic: 'rochade', minutes: 6,
    goal: 'Du rochierst kurz und lang – und weißt, wann es verboten ist.',
    steps: [
      { t: 'info', fen: 'r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1', arrows: [{ from: 'e1', to: 'g1', color: 'gold' }, { from: 'h1', to: 'f1', color: 'gold' }], text: 'Die **Rochade** ist ein besonderer Doppelzug: **König und Turm ziehen gleichzeitig**. Das ist der einzige Zug, bei dem zwei eigene Figuren auf einmal ziehen.\n\nSie bringt den König in Sicherheit an den Rand und holt den Turm ins Spiel.' },
      { t: 'info', fen: CASTLE_FEN, preview: 'e1', text: 'So geht es: Der König zieht **zwei Felder** zur Seite, der Turm springt über ihn auf das Feld daneben.\n• **Kurze Rochade** (zur Königsseite): König nach g1, Turm nach f1. Notation: **O-O**\n• **Lange Rochade** (zur Damenseite): König nach c1, Turm nach d1. Notation: **O-O-O**' },
      { t: 'move', fen: CASTLE_FEN, goal: 'castle-k', text: 'Rochiere **kurz**: Tippe auf den König und dann auf **g1**.', success: 'Perfekt – O-O! Der Turm ist von selbst nach f1 gesprungen.' },
      { t: 'move', fen: CASTLE_FEN, goal: 'castle-q', text: 'Jetzt **lang**: König nach **c1**.', success: 'Richtig – O-O-O! Der Turm steht jetzt auf d1.' },
      { t: 'info', fen: CASTLE_BLOCKED, preview: 'e1', arrows: [{ from: 'a6', to: 'f1', color: 'red' }], text: 'Rochieren darfst du nur, wenn:\n• König und dieser Turm in der Partie **noch nie gezogen** haben,\n• alle Felder **zwischen** ihnen frei sind,\n• dein König gerade **nicht im Schach** steht,\n• der König **nicht über** ein angegriffenes Feld zieht und **nicht im Schach landet**.\n\nHier ist die kurze Rochade verboten: Der König müsste über f1 – und das greift der Läufer an. Lang geht.' },
      { t: 'check' },
      { t: 'quiz', text: 'Wie viele Felder zieht der König bei der Rochade?', options: ['Eins', 'Zwei', 'Drei'], answer: 1, explain: 'Richtig: immer **zwei Felder** – egal ob kurz oder lang.' },
      { t: 'quiz', fen: CASTLE_BLOCKED, text: 'Darf Weiß hier **kurz** rochieren?', options: ['Ja', 'Nein – der König müsste über das angegriffene Feld f1'], answer: 1, explain: 'Genau: Über ein angegriffenes Feld darf der König bei der Rochade nicht ziehen.' },
      { t: 'move', fen: CASTLE_BLOCKED, goal: 'castle', text: 'Bring deinen König mit einer **erlaubten** Rochade in Sicherheit.', success: 'Richtig – die lange Rochade ist hier erlaubt.' },
      { t: 'quiz', text: 'Der König ist schon einmal gezogen und wieder zurückgekehrt. Darf er noch rochieren?', options: ['Ja', 'Nein'], answer: 1, explain: 'Richtig: Hat der König **einmal** gezogen, ist die Rochade für die ganze Partie vorbei.' },
    ],
  },
  {
    id: 's2-05', stage: 2, n: 5, title: 'Was ist en passant?', topic: 'enpassant', minutes: 5,
    goal: 'Du schlägst einen Bauern „im Vorbeigehen“.',
    steps: [
      { t: 'info', fen: 'rnbqkbnr/pppppppp/8/4P3/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2', demo: ['f7f5', 'e5f6'], text: 'Eine Sonderregel für Bauern: **en passant** (französisch: „im Vorbeigehen“).\n\nZieht ein gegnerischer Bauer vom Startfeld **zwei Felder** vor und landet **direkt neben** deinem Bauern, darfst du ihn schlagen, **als wäre er nur ein Feld gezogen**. Schau zu:' },
      { t: 'move', fen: 'rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3', lastMove: ['f7', 'f5'], goal: 'ep', text: 'Schwarz hat gerade **f7–f5** gezogen. Schlage den Bauern **en passant**: dein Bauer von e5 nach f6.', success: 'En passant! Dein Bauer steht auf f6, der schwarze Bauer von f5 ist vom Brett.', hint: 'Dein Bauer zieht schräg auf das Feld, das der schwarze Bauer übersprungen hat: f6.' },
      { t: 'info', text: 'Zwei wichtige Einschränkungen:\n• En passant geht **nur sofort** – im direkt folgenden Zug. Wartest du, ist die Chance vorbei.\n• Es gilt **nur für Bauern**, die vom Startfeld zwei Felder ziehen.\n\nIn der Notation hängt man manchmal **e.p.** an, zum Beispiel exf6 e.p.' },
      { t: 'check' },
      { t: 'quiz', text: 'Wann darfst du en passant schlagen?', options: ['Immer, wenn zwei Bauern nebeneinanderstehen', 'Nur direkt nachdem der gegnerische Bauer zwei Felder neben deinen gezogen ist', 'Nur mit dem König'], answer: 1, explain: 'Genau: **nur im direkt folgenden Zug** nach dem Doppelschritt.' },
      { t: 'move', fen: 'rnbqkbnr/pp1ppppp/8/1Pp5/8/8/P1PPPPPP/RNBQKBNR w KQkq c6 0 3', lastMove: ['c7', 'c5'], goal: 'ep', dots: false, text: 'Schwarz hat **c7–c5** gezogen. Schlage en passant – ohne Hilfspunkte.', success: 'Richtig – b5 schlägt nach c6, der Bauer auf c5 verschwindet.' },
      { t: 'quiz', text: 'Wo landet dein Bauer beim Schlagen en passant?', options: ['Auf dem Feld des geschlagenen Bauern', 'Auf dem Feld, das der gegnerische Bauer übersprungen hat', 'Er bleibt stehen'], answer: 1, explain: 'Richtig: auf dem **übersprungenen Feld** – so, als wäre der Bauer nur ein Feld gezogen.' },
    ],
  },
  {
    id: 's2-06', stage: 2, n: 6, title: 'Wie funktioniert die Bauernumwandlung?', topic: 'umwandlung', minutes: 5,
    goal: 'Du verwandelst Bauern in eine neue Figur.',
    steps: [
      { t: 'info', fen: '8/4P3/8/8/8/8/k7/7K w - - 0 1', arrows: [{ from: 'e7', to: 'e8', color: 'gold' }], text: 'Erreicht ein Bauer die **letzte Reihe**, wird er sofort **umgewandelt**: in eine **Dame**, einen **Turm**, einen **Läufer** oder einen **Springer** deiner Farbe.\n\nMeistens wählt man die Dame – sie ist die stärkste Figur.' },
      { t: 'move', fen: '8/4P3/8/8/8/8/k7/7K w - - 0 1', goal: 'promote-q', text: 'Ziehe den Bauern nach **e8** und wähle die **Dame**.', success: 'Aus dem Bauern ist eine Dame geworden!' },
      { t: 'info', text: 'So kann man sogar **mehrere Damen** gleichzeitig haben. Ein Bauer ist also viel mehr wert, als er aussieht – vor allem gegen Ende der Partie, wenn nur noch wenige Figuren auf dem Brett stehen.' },
      { t: 'move', fen: '4k2r/6P1/8/8/8/8/8/4K3 w - - 0 1', accept: ['g7h8q'], text: 'Auch beim **Schlagen** kann sich ein Bauer umwandeln. Schlage den Turm und mach eine Dame daraus!', success: 'Doppelt gut: Turm geschlagen und eine neue Dame!', wrong: { g7g8q: 'Umgewandelt – aber der Turm steht noch. Schlage ihn dabei!', g7g8r: 'Umgewandelt – aber der Turm steht noch. Schlage ihn dabei!', g7g8b: 'Umgewandelt – aber der Turm steht noch. Schlage ihn dabei!', g7g8n: 'Umgewandelt – aber der Turm steht noch. Schlage ihn dabei!' } },
      { t: 'move', fen: '8/1k1P1q2/8/8/8/8/8/4K3 w - - 0 1', goal: 'promote-n', text: 'Profi-Aufgabe: Mit welcher Umwandlung gewinnst du die schwarze Dame?', success: 'Genial! Der neue Springer gibt Schach und greift zugleich die Dame an. Das nennt man **Unterverwandlung**.', hint: 'Welche Figur könnte von d8 aus König **und** Dame gleichzeitig angreifen?' },
      { t: 'check' },
      { t: 'quiz', text: 'In welche Figuren darf sich ein Bauer verwandeln?', options: ['Nur in eine Dame', 'In Dame, Turm, Läufer oder Springer', 'In jede Figur, auch in einen König'], answer: 1, explain: 'Richtig: **Dame, Turm, Läufer oder Springer** – nur König und Bauer nicht.' },
      { t: 'move', fen: '7k/1P6/8/8/8/8/8/K7 w - - 0 1', goal: 'promote-q', dots: false, text: 'Mach aus dem Bauern eine Dame – ohne Hilfspunkte.', success: 'Richtig – eine neue Dame!' },
      { t: 'quiz', text: 'Darf man mehrere Damen gleichzeitig haben?', options: ['Ja', 'Nein'], answer: 0, explain: 'Ja! Durch Umwandlung kann man sogar mehrere Damen haben.' },
    ],
  },
  {
    id: 's2-07', stage: 2, n: 7, title: 'Was ist eine Remispartie?', topic: 'remis', minutes: 5,
    goal: 'Du kennst alle Wege zum Unentschieden.',
    steps: [
      { t: 'info', text: '**Remis** heißt **unentschieden**. Beide bekommen einen halben Punkt. Das passiert:\n• durch **Patt** (kennst du schon),\n• durch **dreifache Stellungswiederholung**,\n• durch die **50-Züge-Regel**,\n• bei **zu wenig Material**,\n• durch **Einigung** beider Spieler.' },
      { t: 'info', fen: START_FEN, demo: ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'], text: '**Dreifache Stellungswiederholung:** Kommt dieselbe Stellung zum **dritten Mal** vor – mit derselben Seite am Zug –, ist die Partie remis. Hier springen die Springer hin und her, bis die Ausgangsstellung dreimal da war.' },
      { t: 'info', text: '**50-Züge-Regel:** Wurde **50 Züge lang** (von beiden Seiten) **kein Bauer gezogen** und **nichts geschlagen**, ist die Partie remis. So kann niemand endlos weiterspielen, ohne Fortschritte zu machen.' },
      { t: 'info', fen: fenOf('kd6 Bc3 Ke1'), text: '**Zu wenig Material:** Mit König gegen König, König und Läufer gegen König oder König und Springer gegen König kann **niemand** mattsetzen. Die Partie endet sofort remis.\n\nAm echten Brett kann man sich außerdem jederzeit auf ein Remis **einigen**.' },
      { t: 'check' },
      { t: 'quiz', fen: fenOf('kd6 Nc3 Ke1'), text: 'Kann hier noch jemand gewinnen?', options: ['Ja, Weiß', 'Nein – zu wenig Material, remis'], answer: 1, explain: 'Richtig: Mit nur einem Springer kann man nicht mattsetzen.' },
      { t: 'quiz', text: 'Was bedeutet **Remis**?', options: ['Unentschieden', 'Weiß gewinnt', 'Die Partie wird neu gestartet'], answer: 0, explain: 'Genau: **Remis = unentschieden**.' },
      { t: 'quiz', text: 'Wann ist eine Stellungswiederholung remis?', options: ['Beim zweiten Mal', 'Beim dritten Mal', 'Beim zehnten Mal'], answer: 1, explain: 'Richtig: Beim **dritten Mal** dieselbe Stellung ist Schluss.' },
      { t: 'quiz', fen: fenOf('kd6 Rc3 Ke1'), text: 'Ist diese Stellung automatisch remis?', options: ['Ja', 'Nein – mit dem Turm kann Weiß mattsetzen'], answer: 1, explain: 'Genau: König und Turm reichen zum Mattsetzen. Wie das geht, lernst du in Stufe 3.' },
    ],
  },
  {
    id: 's2-08', stage: 2, n: 8, title: 'Wann endet eine Schachpartie?', topic: 'partieende', minutes: 4,
    goal: 'Du weißt, wie eine Partie ausgeht und wie man das Ergebnis schreibt.',
    steps: [
      { t: 'info', text: 'Eine Partie endet auf eine dieser Arten:\n• **Schachmatt** – wer mattsetzt, gewinnt.\n• **Aufgabe** – wer aussichtslos steht, darf aufgeben. Das ist im Schach ganz normal und höflich.\n• **Remis** – durch Patt, Wiederholung, 50 Züge, zu wenig Material oder Einigung.\n• **Zeit** – mit Schachuhr verliert, wessen Zeit abläuft.' },
      { t: 'info', text: 'So schreibt man das Ergebnis:\n• **1–0** – Weiß hat gewonnen,\n• **0–1** – Schwarz hat gewonnen,\n• **½–½** – remis.\n\nDie Zahlen sind die Punkte: Ein Sieg zählt 1, ein Remis ½.' },
      { t: 'quiz', fen: MATE_DEMO, text: 'Wie steht es in dieser Partie? Schwarz ist am Zug.', options: ['Weiß hat gewonnen – Schachmatt', 'Remis durch Patt', 'Die Partie geht weiter'], answer: 0, explain: 'Richtig: Schwarz steht im Schach und kann sich nicht retten – **1–0**.' },
      { t: 'check' },
      { t: 'quiz', text: 'Was bedeutet das Ergebnis **0–1**?', options: ['Schwarz hat gewonnen', 'Weiß hat gewonnen', 'Remis'], answer: 0, explain: 'Genau: Die erste Zahl gehört zu Weiß, die zweite zu Schwarz.' },
      { t: 'quiz', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', text: 'Schwarz ist am Zug. Wie endet diese Partie?', options: ['Weiß gewinnt', 'Remis durch Patt', 'Die Partie geht weiter'], answer: 1, explain: 'Richtig: Kein Schach, aber kein erlaubter Zug – **Patt**, also ½–½.' },
      { t: 'quiz', fen: '3R2k1/5pp1/7p/8/8/8/8/6K1 b - - 0 1', text: 'Schwarz ist am Zug. Und hier?', options: ['Weiß gewinnt durch Matt', 'Remis', 'Die Partie geht weiter – Schwarz muss das Schach aufheben'], answer: 2, explain: 'Genau: Es ist Schach, aber der König kann nach h7 ausweichen. Die Partie geht weiter.' },
      { t: 'quiz', text: 'Darf man eine Partie aufgeben?', options: ['Ja, jederzeit', 'Nein, man muss bis zum Matt spielen'], answer: 0, explain: 'Ja – und es gilt als höflich, eine aussichtslose Partie aufzugeben.' },
    ],
  },
  {
    id: 's2-09', stage: 2, n: 9, title: 'Welche Regeln muss man unbedingt kennen?', topic: 'regeln', minutes: 6,
    goal: 'Du wendest alle Regeln sicher an – die große Abschlussprüfung.',
    steps: [
      { t: 'info', text: 'Die wichtigsten Regeln auf einen Blick:\n• **Weiß beginnt**, dann wird abgewechselt – immer genau ein Zug.\n• Der eigene König darf **nie im Schach** stehen bleiben oder ins Schach ziehen.\n• **Matt** gewinnt, **Patt** ist remis.\n• Bauern: **Doppelschritt** vom Start, **schräg schlagen**, **en passant**, **Umwandlung**.\n• **Rochade** nur unter den vier Bedingungen.' },
      { t: 'info', fen: START_FEN, marks: { e2: 'target' }, text: 'Am echten Brett gilt außerdem: **Berührt – geführt.**\n\nWer eine eigene Figur **absichtlich berührt**, muss mit ihr ziehen. Berührt man eine gegnerische Figur, muss man sie schlagen, wenn es geht. Willst du nur eine Figur zurechtrücken, sag vorher „**Ich rücke zurecht**“.' },
      { t: 'check', text: 'Abschlussprüfung' },
      { t: 'move', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4', goal: 'mate', text: 'Setze matt in einem Zug!', success: 'Matt! Das ist das berühmte **Schäfermatt** – der Läufer deckt die Dame.' },
      { t: 'move', fen: 'rnbqk2r/pppp1ppp/5n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', goal: 'castle-k', text: 'Bring deinen König mit der **kurzen Rochade** in Sicherheit.', success: 'O-O! Dein König steht sicher, dein Turm ist im Spiel.' },
      { t: 'move', fen: 'rnbqkbnr/pppp1ppp/8/3Pp3/8/8/PPP1PPPP/RNBQKBNR w KQkq e6 0 3', lastMove: ['e7', 'e5'], goal: 'ep', text: 'Schwarz hat gerade **e7–e5** gezogen. Nutze die Sonderregel!', success: 'En passant – d5 schlägt nach e6.' },
      { t: 'move', fen: 'rnb1kbnr/pppp1ppp/8/4p3/5P1q/2N5/PPPPP1PP/R1BQKBNR w KQkq - 2 3', goal: 'escape', text: 'Du stehst im Schach! Es gibt **nur einen** rettenden Zug. Finde ihn.', success: 'Gerettet! g3 stellt sich dazwischen – der einzige Zug.' },
      { t: 'quiz', text: 'Was passiert bei Patt?', options: ['Wer am Zug ist, verliert', 'Die Partie endet remis', 'Man muss einen Bauern opfern'], answer: 1, explain: 'Richtig: **Patt ist remis**.' },
    ],
  },
];
