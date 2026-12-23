/* STUFE 3 – Die ersten eigenen Partien (7 Lektionen) */
import type { Lesson } from './types';
import { fenOf, zone, after } from './fen';

const PAWN_WAR = fenOf('Ke1 Pc2 Pd2 Pe2 Pf2 ke8 pc7 pd7 pe7 pf7');
const PAWN_WAR_2 = fenOf('Ke1 Pa2 Pb2 Pg2 Ph2 ke8 pa7 pb7 pg7 ph7');
const BOX = fenOf('Kc1 Qc4 ke5');
const BOX_ZONE = zone(['e5', 'f5', 'g5', 'h5', 'e6', 'f6', 'g6', 'h6', 'd7', 'e7', 'f7', 'g7', 'h7', 'd8', 'e8', 'f8', 'h8', 'd6']);

export const STAGE3: Lesson[] = [
  {
    id: 's3-01', stage: 3, n: 1, title: 'Kleine Übungspartien', topic: 'partie', minutes: 8,
    goal: 'Du spielst deine ersten Mini-Partien gegen den Computer.',
    steps: [
      { t: 'info', fen: PAWN_WAR, text: 'Jetzt spielst du zum ersten Mal **richtig** – gegen den Computer. Wir fangen mit **Mini-Partien** an: wenige Figuren, schnelle Entscheidungen.\n\nDas erste Spiel heißt **Bauernkrieg**: Jede Seite hat nur König und Bauern. **Wer zuerst einen Bauern umwandelt, gewinnt.**' },
      { t: 'info', fen: fenOf('Ke1 Pc3 Pd4 ke8 pd7'), arrows: [{ from: 'c3', to: 'd4', color: 'green' }], text: 'Das Geheimnis im Bauernkrieg: **Bauern schützen sich gegenseitig.** Ein Bauer, der schräg hinter einem anderen steht, deckt ihn.\n\nEin einzelner Bauer, der allein losrennt, wird dagegen leicht geschlagen – vom gegnerischen König oder von einem Bauern.' },
      { t: 'quiz', fen: fenOf('Ke1 Pd4 Pe2 ke8 pd7 pe5'), text: 'Weiß ist am Zug. Der schwarze Bauer auf e5 greift deinen Bauern auf d4 an. Was ist klug?', options: ['dxe5 – den Bauern schlagen', 'd5 – einfach vorbeiziehen', 'Den König nach f1 ziehen'], answer: 0, explain: 'Richtig: **Schlagen** ist hier am besten. Danach hast du einen Bauern mehr.', why: [null, 'Dann schlägt Schwarz auch nicht – aber du verpasst einen kostenlosen Bauern. Schau, wer wen schlagen kann.', 'Dann schlägt Schwarz deinen Bauern auf d4.'] },
      { t: 'play', fen: PAWN_WAR, goal: 'promote', level: 1, text: '**Bauernkrieg!** Du spielst Weiß. Wandle als Erster einen Bauern um – und pass auf, dass der Computer nicht schneller ist.', success: 'Umgewandelt! Du hast deine erste Mini-Partie gewonnen.', hint: 'Schiebe die Bauern als Kette vor, sodass sie sich gegenseitig decken. Schlage ungedeckte gegnerische Bauern.' },
      { t: 'info', fen: fenOf('Kg1 Ra1 kh8 pa6 pb6 pc6'), text: 'Zweites Spiel: **Turm gegen Bauern.** Die schwarzen Bauern wollen nach unten laufen und sich umwandeln. Dein Turm soll sie **alle schlagen**, bevor einer ankommt.\n\nTipp: Ein Turm greift Bauern am besten **von hinten oder von der Seite** an.' },
      { t: 'play', fen: fenOf('Kg1 Ra1 kh8 pa6 pb6 pc6'), goal: 'capture-all', level: 3, limit: 14, text: 'Schlage alle schwarzen Bauern, bevor sich einer umwandelt!', success: 'Alle Bauern geschlagen – der Turm hat aufgeräumt.', hint: 'Der Bauer auf a6 ist ungedeckt. Danach jagst du die anderen von der Seite.' },
      { t: 'check' },
      { t: 'quiz', text: 'Wann hast du den Bauernkrieg gewonnen?', options: ['Wenn sich einer deiner Bauern umwandelt', 'Wenn du mehr Bauern hast', 'Wenn dein König in der Mitte steht'], answer: 0, explain: 'Genau: Wer zuerst die letzte Reihe erreicht und **umwandelt**, gewinnt.' },
      { t: 'play', fen: PAWN_WAR_2, goal: 'promote', level: 1, text: 'Noch ein Bauernkrieg – diesmal mit Randbauern. Wandle als Erster um!', success: 'Gewonnen! Du verstehst, wie Bauern zusammenarbeiten.', hint: 'Auf jedem Flügel stehen zwei Bauern. Bring sie gemeinsam nach vorn.' },
    ],
  },
  {
    id: 's3-02', stage: 3, n: 2, title: 'Spielerische Aufgaben mit wenigen Figuren', topic: 'wenige-figuren', minutes: 7,
    goal: 'Du lenkst einzelne Figuren sicher über das Brett.',
    steps: [
      { t: 'info', fen: fenOf('Nb1'), text: 'Mit **wenigen Figuren** siehst du genau, wie jede Figur arbeitet. In dieser Lektion löst du kleine Rätsel – mal mit Sternen, mal gegen den Computer.' },
      { t: 'stars', fen: fenOf('Ng1'), stars: ['e5', 'c6', 'd8'], text: 'Sammle alle Sterne mit dem **Springer** – mit so wenigen Zügen wie möglich.', hint: 'Der Springer springt immer im L: zwei Felder gerade, eins zur Seite.' },
      { t: 'capture', fen: fenOf('Qd1 pa4 pd7 ph5 pg2'), text: 'Die **Dame** soll alle schwarzen Bauern schlagen. Finde einen kurzen Weg!' },
      { t: 'move', fen: fenOf('Kg1 Nd4 Pg2 Ph2 kg8 pe5 pg7 ph7'), goal: 'safe', text: 'Der schwarze Bauer greift deinen Springer an. **Bring ihn in Sicherheit!**', success: 'Gut! Der Springer steht jetzt sicher.', hint: 'Der Bauer auf e5 schlägt schräg nach d4 und f4. Such ein Feld, das er nicht angreift.' },
      { t: 'play', fen: fenOf('Ke1 Qd1 kh8 pa5 pc5 pe5'), goal: 'capture-all', level: 3, limit: 10, text: '**Dame gegen drei Bauern:** Schlage alle Bauern, bevor sich einer umwandelt.', success: 'Sauber! Die Dame ist schnell und stark.', hint: 'Greif ungedeckte Bauern an. Die Dame kann oft zwei Bauern gleichzeitig bedrohen.' },
      { t: 'check' },
      { t: 'stars', fen: fenOf('Bc1'), stars: ['h6', 'e7', 'a3'], text: 'Sammle die Sterne mit dem **Läufer**.', hint: 'Der Läufer bleibt immer auf seiner Feldfarbe.' },
      { t: 'capture', fen: fenOf('Ra1 pa6 pd6 pd2 ph2'), text: 'Der **Turm** schlägt alle Bauern. So kurz wie möglich!' },
      { t: 'play', fen: fenOf('Kg1 Rb1 kh8 pd5 pe5'), goal: 'capture-all', level: 3, limit: 14, text: '**Turm gegen zwei Bauern:** Schlage beide, bevor einer durchkommt.', success: 'Geschafft – kein Bauer ist durchgekommen.', hint: 'Greif die Bauern von der Seite an, zum Beispiel über die 4. Reihe.' },
    ],
  },
  {
    id: 's3-03', stage: 3, n: 3, title: 'König und Dame gegen König', topic: 'kdk', minutes: 10,
    goal: 'Du setzt mit König und Dame sicher matt – ohne Patt.',
    steps: [
      { t: 'info', fen: fenOf('Kd1 Qd2 ke5'), text: 'Mit **König und Dame** gewinnst du gegen einen einzelnen König **immer**. Du musst nur wissen, wie.\n\nDas Matt passiert immer **am Rand** des Bretts. Also drängst du den König zuerst dorthin.' },
      { t: 'info', fen: BOX, marks: BOX_ZONE, arrows: [{ from: 'c4', to: 'h4', color: 'blue' }, { from: 'c4', to: 'c8', color: 'blue' }], text: 'Der Trick heißt **Kasten**: Die Dame steht einen **Springersprung** vom König entfernt. So sperrt sie eine Reihe und eine Linie ab – der König sitzt im gelben Kasten.\n\nZieht der König, folgt die Dame ihm wieder im Springersprung-Abstand. Der Kasten wird kleiner und kleiner.' },
      { t: 'info', fen: fenOf('Kc1 Qf7 kh8', 'b'), marks: { g8: 'bad', h7: 'bad', g7: 'bad' }, text: 'Steht der König am Rand, **Vorsicht!** Hier ist Schwarz am Zug – aber er hat keinen Zug und steht nicht im Schach: **Patt**.\n\nDeshalb: Ist der König am Rand, macht die Dame **Pause** und dein **König** kommt näher. Erst dann wird mattgesetzt.' },
      { t: 'move', fen: fenOf('kh8 Qf7 Kf6'), goal: 'mate', text: 'Dein König hat geholfen. Setze jetzt matt!', success: 'Matt! Die Dame wird vom König gedeckt.', hint: 'Die Dame kann direkt neben den König – dein König deckt sie.' },
      { t: 'move', fen: fenOf('ka8 Kb6 Qh2'), goal: 'mate', text: 'Und hier? Setze matt.', success: 'Matt auf der Grundreihe – dein König bewacht a7 und b7.', hint: 'Die Dame muss die 8. Reihe angreifen.' },
      { t: 'play', fen: fenOf('Kd6 Qe2 kd8'), goal: 'mate', limit: 4, text: 'Jetzt gegen den Computer: **Setze matt in höchstens 4 Zügen.**', success: 'Matt! Das war schon richtige Endspieltechnik.', hint: 'Der König steht am Rand. Sperre ihn mit der Dame ein – aber lass ihm ein Feld, bis du mattsetzen kannst.' },
      { t: 'play', fen: fenOf('Kc3 Qd1 ke5'), goal: 'mate', limit: 15, text: 'Die große Aufgabe: Der König steht in der Mitte. Dränge ihn an den Rand und setze matt – **in höchstens 15 Zügen**.', success: 'Hervorragend – du beherrschst das Damen-Matt!', hint: 'Kasten bauen: Dame im Springersprung-Abstand. Ist der König am Rand, kommt dein König dazu.' },
      { t: 'check' },
      { t: 'quiz', fen: fenOf('Kc1 Qf7 kh8', 'b'), text: 'Schwarz ist am Zug. Was ist das?', options: ['Schachmatt', 'Patt – remis', 'Schwarz kann noch ziehen'], answer: 1, explain: 'Richtig: Kein Schach, aber kein Zug – **Patt**. Genau das musst du vermeiden.', why: ['Steht der König gerade im Schach?', null, 'Probier jedes Nachbarfeld: Alle werden von der Dame angegriffen.'] },
      { t: 'move', fen: fenOf('kh1 Qf2 Kf3'), goal: 'mate', dots: false, text: 'Setze matt – ohne Hilfspunkte.', success: 'Matt in der Ecke!' },
      { t: 'play', fen: fenOf('Ke2 Qd4 kg5'), goal: 'mate', limit: 15, text: 'Setze matt in höchstens 15 Zügen.', success: 'Matt! Du kannst das Damen-Matt jetzt sicher.' },
    ],
  },
  {
    id: 's3-04', stage: 3, n: 4, title: 'König und Turm gegen König', topic: 'ktk', minutes: 12,
    goal: 'Du setzt mit König und Turm matt.',
    steps: [
      { t: 'info', fen: fenOf('Ke1 Ra4 ke6'), arrows: [{ from: 'a4', to: 'h4', color: 'blue' }], text: 'Auch mit **König und Turm** gewinnst du gegen einen einzelnen König immer. Es dauert nur etwas länger.\n\nDer Turm **schneidet den König ab**: Hier darf der schwarze König nicht unter die 4. Reihe – der Turm sperrt sie.' },
      { t: 'info', fen: fenOf('ke8 Ke6 Ra8', 'b'), arrows: [{ from: 'a8', to: 'e8', color: 'red' }], marks: { d7: 'bad', e7: 'bad', f7: 'bad' }, text: 'So sieht das Matt aus: Der schwarze König steht am Rand, der weiße König steht ihm **direkt gegenüber** – mit einem Feld Abstand. Man nennt das **Opposition**.\n\nDann gibt der Turm auf der Randreihe Schach – und es ist matt.' },
      { t: 'move', fen: fenOf('ke8 Ke6 Rh1'), goal: 'mate', text: 'Setze matt!', success: 'Matt! König und Turm haben perfekt zusammengearbeitet.', hint: 'Die Könige stehen sich gegenüber. Der Turm muss auf die 8. Reihe.' },
      { t: 'move', fen: fenOf('kh4 Kf4 Ra1'), goal: 'mate', text: 'Diesmal steht der König am rechten Rand. Setze matt!', success: 'Matt am Rand – genau dasselbe Muster, nur gedreht.', hint: 'Dein König sperrt die g-Linie. Der Turm greift auf der h-Linie an.' },
      { t: 'quiz', fen: fenOf('Ke1 Ra4 ke6'), text: 'Was macht der Turm auf a4?', options: ['Er sperrt die 4. Reihe – der König kommt nicht nach unten', 'Er gibt Schach', 'Er bereitet die Rochade vor'], answer: 0, explain: 'Genau: Der Turm **schneidet den König ab**. Jetzt kommt dein König näher.' },
      { t: 'play', fen: fenOf('Kd6 Rh1 ke8'), goal: 'mate', limit: 6, text: '**Setze matt in höchstens 6 Zügen.** Der Computer verteidigt sich.', success: 'Matt! Du hast die Opposition richtig genutzt.', hint: 'Warte mit dem Turm, bis die Könige sich gegenüberstehen. Dann Schach auf der 8. Reihe.' },
      { t: 'play', fen: fenOf('Ke2 Ra1 ke5'), goal: 'mate', limit: 30, text: 'Die große Aufgabe: Setze mit König und Turm matt – **in höchstens 30 Zügen**.', success: 'Großartig – das Turm-Matt sitzt!', hint: 'Turm schneidet ab, König kommt näher, der Kasten wird kleiner. Gibt es nichts zu tun, mach einen Wartezug mit dem Turm.' },
      { t: 'check' },
      { t: 'quiz', fen: fenOf('ke8 Ke6 Ra8', 'b'), text: 'Warum ist das Matt?', options: ['Der Turm gibt Schach und der weiße König bewacht d7, e7 und f7', 'Weil der Turm in der Ecke steht', 'Weil Schwarz keine Figuren mehr hat'], answer: 0, explain: 'Richtig: Turm auf der Randreihe + König in Opposition = **Matt**.' },
      { t: 'move', fen: fenOf('ka5 Kc5 Rh8'), goal: 'mate', dots: false, text: 'Setze matt – ohne Hilfspunkte.', success: 'Matt auf der a-Linie!' },
      { t: 'play', fen: fenOf('Kc2 Rd1 ke4'), goal: 'mate', limit: 30, text: 'Setze matt in höchstens 30 Zügen.', success: 'Matt! Du kannst jetzt beide wichtigen Grundmatts.' },
    ],
  },
  {
    id: 's3-05', stage: 3, n: 5, title: 'Einfache Mattaufgaben', topic: 'matt-aufgaben', minutes: 7,
    goal: 'Du erkennst typische Mattbilder und setzt in einem Zug matt.',
    steps: [
      { t: 'info', text: 'Viele Partien enden mit einem von wenigen **Mattbildern**. Wer sie kennt, sieht sie sofort.\n\nIn dieser Lektion lernst du die wichtigsten kennen: das **Grundreihenmatt**, das **Damenmatt mit Unterstützung**, das **erstickte Matt** und das **Matt mit Dame und Läufer**.' },
      { t: 'move', fen: fenOf('kg8 pf7 pg7 ph7 Ra1 Kg1 Pf2 Pg2 Ph2'), goal: 'mate', text: '**Grundreihenmatt:** Die eigenen Bauern sperren den König ein. Setze matt!', success: 'Matt! Merke: Ein König hinter drei Bauern braucht ein **Luftloch**.', hint: 'Der Turm muss auf die 8. Reihe.' },
      { t: 'move', fen: fenOf('kg8 pf7 pg6 ph7 Qf6 Bh6 Kg1'), goal: 'mate', text: '**Dame mit Unterstützung:** Setze matt!', success: 'Matt! Die Dame ist durch einen Freund gedeckt.', hint: 'Der Läufer auf h6 deckt das Feld g7.' },
      { t: 'move', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', goal: 'mate', text: '**Ersticktes Matt:** Der König ist von seinen eigenen Figuren eingesperrt. Nur ein Springer kann so mattsetzen!', success: 'Ersticktes Matt! Der König erstickt an seinen eigenen Figuren.', hint: 'Ein Springerschach auf f7.' },
      { t: 'move', fen: '7k/6pp/8/7Q/8/3B4/8/6K1 w - - 0 1', goal: 'mate', text: '**Dame und Läufer:** Der Läufer zielt auf h7. Setze matt!', success: 'Matt! Der Läufer deckt die Dame von weitem.', hint: 'Die Dame schlägt auf h7 – der Läufer auf d3 schützt sie.' },
      { t: 'check' },
      { t: 'move', fen: fenOf('kh8 pg7 ph7 Re1 Kg1 Pf2 Pg2 Ph2'), goal: 'mate', dots: false, text: 'Setze matt!', success: 'Grundreihenmatt!' },
      { t: 'move', fen: fenOf('kh8 rg8 pg7 ph7 Nd6 Kg1'), goal: 'mate', dots: false, text: 'Setze matt!', success: 'Ersticktes Matt!' },
      { t: 'move', fen: fenOf('kg8 rf8 pf7 pg7 Qd3 Bc2 Kg1'), goal: 'mate', dots: false, text: 'Setze matt!', success: 'Matt mit Dame und Läufer!' },
      { t: 'move', fen: after('e4 e5 Bc4 Nc6 Qh5 Nf6'), goal: 'mate', dots: false, text: 'Eine Falle aus echten Partien: Schwarz hat gerade **Sf6** gespielt. Setze matt!', success: 'Matt! Das ist das berühmte **Schäfermatt** – der Punkt f7 ist am Anfang nur vom König gedeckt.' },
    ],
  },
  {
    id: 's3-06', stage: 3, n: 6, title: 'Bedrohte Figuren erkennen', topic: 'bedroht', minutes: 7,
    goal: 'Du siehst auf einen Blick, welche Figuren in Gefahr sind.',
    steps: [
      { t: 'info', fen: fenOf('Kg1 Nc3 Pg2 kg8 bb4 pg7'), arrows: [{ from: 'b4', to: 'c3', color: 'red' }], marks: { c3: 'bad' }, text: 'Eine Figur ist **in Gefahr**, wenn sie angegriffen wird und **niemand sie deckt**. Man sagt auch: Sie **hängt**.\n\nHier greift der schwarze Läufer deinen Springer an – und kein weißer Stein schützt ihn.' },
      { t: 'info', fen: fenOf('Kg1 Nc3 Pb2 Pg2 kg8 bb4 pg7'), arrows: [{ from: 'b4', to: 'c3', color: 'red' }, { from: 'b2', to: 'c3', color: 'green' }], text: 'Jetzt **deckt** der Bauer auf b2 den Springer. Schlägt der Läufer, schlägt der Bauer zurück – ein fairer Tausch.\n\nAber Vorsicht: Greift eine **billigere** Figur an (zum Beispiel ein Bauer einen Springer), hilft die Deckung nicht. Dann verlierst du trotzdem Material.' },
      { t: 'tap', fen: fenOf('Kg1 Rd1 Nf3 Bg5 Pf2 Pg2 Ph2 kg8 re8 pf7 pg7 ph6'), targets: ['g5'], text: 'Welche weiße Figur ist **in Gefahr**? Tippe sie an.', hint: 'Schau, was der Bauer auf h6 angreift.' },
      { t: 'tap', fen: fenOf('Kg1 Nc3 Bg5 Pf2 Pg2 Ph2 kg8 ne4 pf7 pg7 ph7'), targets: ['c3', 'g5'], all: true, text: 'Der schwarze Springer greift gleich **zwei** Figuren an. Tippe **beide** an.', hint: 'Der Springer auf e4 springt im L in alle Richtungen.' },
      { t: 'quiz', fen: fenOf('Kg1 Nd4 Pc3 Pg2 kg8 pe5 pg7'), text: 'Der Springer auf d4 ist vom Bauern c3 gedeckt. Ist er trotzdem in Gefahr?', options: ['Ja – ein Bauer ist billiger als ein Springer', 'Nein – er ist ja gedeckt'], answer: 0, explain: 'Genau! Schlägt der Bauer (Wert 1) den Springer (Wert 3), verlierst du auch mit Zurückschlagen 2 Punkte.', why: [null, 'Rechne nach: Bauer schlägt Springer, du schlägst den Bauern zurück. Wer hat mehr verloren?'] },
      { t: 'tap', fen: fenOf('Kg1 Re1 Pf2 Pg2 Ph2 kg8 be5 nb4 pf7 pg7 ph7'), targets: ['e5'], text: 'Jetzt umgekehrt: Welche **schwarze** Figur kannst du **gefahrlos schlagen**? Tippe sie an.', hint: 'Welche schwarze Figur wird angegriffen und von niemandem gedeckt?' },
      { t: 'move', fen: fenOf('Kg1 Re1 Pf2 Pg2 Ph2 kg8 be5 nb4 pf7 pg7 ph7'), accept: ['e1e5'], text: 'Dann schlag sie!', success: 'Ein ganzer Läufer gewonnen – kostenlos.', hint: 'Der Turm schaut die e-Linie hinauf.' },
      { t: 'check' },
      { t: 'tap', fen: fenOf('Kg1 Qd2 Bc4 Pf2 Pg2 Ph2 kg8 qd8 pd5 pf7 pg7 ph7'), targets: ['c4'], text: 'Welche weiße Figur ist in Gefahr?', hint: 'Achte auf die Bauern.' },
      { t: 'tap', fen: fenOf('Kg1 Rc1 Na4 Pf2 Pg2 Ph2 kg8 qd7 pf7 pg7 ph7'), targets: ['a4'], text: 'Welche weiße Figur hängt?', hint: 'Die schwarze Dame greift schräg an.' },
      { t: 'tap', fen: fenOf('Kg1 Qd1 Pf2 Pg2 Ph2 kg8 nd4 bg4 pf7 pg7 ph7'), targets: ['d4', 'g4'], all: true, text: 'Welche **schwarzen** Figuren kannst du schlagen? Tippe **beide** an.', hint: 'Die Dame schaut gerade und schräg.' },
    ],
  },
  {
    id: 's3-07', stage: 3, n: 7, title: 'Eigene Figuren schützen', topic: 'schuetzen', minutes: 7,
    goal: 'Du rettest angegriffene Figuren.',
    steps: [
      { t: 'info', fen: fenOf('Kg1 Ra1 Bd3 Pg2 kg8 rd8 pg7'), arrows: [{ from: 'd8', to: 'd3', color: 'red' }], text: 'Wird eine Figur angegriffen, hast du meist drei Möglichkeiten:\n• **Wegziehen** – auf ein sicheres Feld.\n• **Decken** – eine andere Figur schützt sie.\n• **Dazwischenstellen** – bei einem Angriff aus der Ferne.\n\nGanz wichtig: Prüfe **vor jedem Zug**, ob der Gegner gerade etwas angreift.' },
      { t: 'move', fen: fenOf('Kg1 Ra1 Bd3 Pg2 Ph2 kg8 rd8 pg7 ph7'), goal: 'safe', text: 'Der Turm greift deinen Läufer an. **Rette ihn** – wegziehen oder decken.', success: 'Gerettet! Der Läufer ist nicht mehr in Gefahr.', hint: 'Der Turm auf a1 kann nach d1 ziehen und den Läufer decken – oder der Läufer zieht weg.' },
      { t: 'move', fen: fenOf('Kg1 Nf3 Pa2 Pg2 Ph2 kg8 pe4 pg7 ph7'), goal: 'safe', text: 'Der Bauer greift deinen Springer an. Hier hilft **Decken nicht** – warum? Rette den Springer!', success: 'Richtig – gegen einen Bauernangriff hilft nur Wegziehen.', hint: 'Ein Bauer ist billiger als ein Springer. Zieh den Springer auf ein sicheres Feld.' },
      { t: 'move', fen: fenOf('Kg1 Ne4 Pd2 Pf2 Pg2 Ph2 kg8 nc5 pf7 pg7 ph7'), goal: 'safe', text: 'Der schwarze Springer greift deinen Springer an. Rette ihn – zum Beispiel, indem du ihn mit einem Bauern **deckst**.', success: 'Gut gemacht! Jetzt wäre ein Tausch Springer gegen Springer fair.', hint: 'Der Bauer auf d2 oder f2 kann ein Feld vorrücken und e4 decken.' },
      { t: 'quiz', text: 'Ein Bauer greift deinen Turm an. Der Turm ist gedeckt. Was solltest du tun?', options: ['Den Turm wegziehen', 'Nichts – er ist ja gedeckt', 'Den Bauern ignorieren und angreifen'], answer: 0, explain: 'Richtig: Gegen einen **billigeren Angreifer** hilft Decken nicht. Turm (5) gegen Bauer (1) wäre ein schlechter Tausch.' },
      { t: 'check' },
      { t: 'move', fen: fenOf('Kg1 Rc4 Pf2 Pg2 Ph2 kg8 pb5 pd6 pg7 ph7'), goal: 'safe', dots: false, text: 'Rette den angegriffenen Turm!', success: 'Der Turm ist in Sicherheit.' },
      { t: 'move', fen: fenOf('Kg1 Bf4 Pg3 Ph2 kg8 pe5 pg7 ph7'), goal: 'safe', dots: false, text: 'Rette den Läufer!', success: 'Gut gesehen!' },
      { t: 'move', fen: fenOf('Kg1 Qe2 Re1 Pf2 Pg2 Ph2 kg8 bc4 pf7 pg7 ph7'), goal: 'safe', dots: false, text: 'Die Dame wird angegriffen. Rette sie!', success: 'Die Dame ist sicher.' },
    ],
  },
];
