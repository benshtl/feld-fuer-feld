/* Erste Taktikaufgaben. Bei Mattaufgaben zählt jeder Zug, der sofort mattsetzt. */
export interface Puzzle {
  id: string;
  theme: 'matt1' | 'gewinn';
  title: string;
  fen: string;
  level: number; // 1 = sehr leicht
  task: string;
  hint: string;
  explain: string;
  solutions?: string[]; // nur für Gewinnaufgaben (UCI)
}

export const PUZZLES: Puzzle[] = [
  { id: 'm1-01', theme: 'matt1', level: 1, title: 'Grundreihenmatt', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', task: 'Weiß am Zug. Setze matt in einem Zug.', hint: 'Der schwarze König ist hinter seinen eigenen Bauern eingesperrt.', explain: 'Td8# – der Turm greift den König auf der 8. Reihe an. Die eigenen Bauern versperren ihm jede Flucht.' },
  { id: 'm1-02', theme: 'matt1', level: 1, title: 'Matt mit der Dame', fen: '3k4/8/3K4/8/8/8/8/Q7 w - - 0 1', task: 'Weiß am Zug. Setze matt in einem Zug.', hint: 'Dein König bewacht schon alle Felder der 7. Reihe. Fehlt nur noch die 8. Reihe.', explain: 'Da8# (oder Dh8#): Die Dame kontrolliert die ganze 8. Reihe, dein König die Felder davor.' },
  { id: 'm1-03', theme: 'matt1', level: 1, title: 'Narrenmatt', fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', task: 'Schwarz am Zug. Setze matt in einem Zug.', hint: 'Weiß hat zwei Bauern vor seinem König gezogen. Welche Diagonale ist jetzt offen?', explain: 'Dh4# – das kürzeste Matt im Schach. Die Diagonale h4–e1 ist offen, und nichts kann dazwischen ziehen.' },
  { id: 'm1-04', theme: 'matt1', level: 2, title: 'Zwei Türme', fen: 'k7/7R/8/8/8/8/8/6RK w - - 0 1', task: 'Weiß am Zug. Setze matt in einem Zug.', hint: 'Ein Turm sperrt schon die 7. Reihe. Der andere muss nur noch die 8. Reihe übernehmen.', explain: 'Tg8# – die „Treppe“: Ein Turm sperrt die 7. Reihe, der andere gibt auf der 8. Reihe Matt.' },
  { id: 'm1-05', theme: 'matt1', level: 2, title: 'Schäfermatt', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4', task: 'Weiß am Zug. Setze matt in einem Zug.', hint: 'Der Bauer auf f7 wird nur vom König verteidigt. Deine Dame und dein Läufer zielen beide darauf.', explain: 'Dxf7# – der Läufer auf c4 deckt die Dame, deshalb kann der König sie nicht schlagen.' },
  { id: 'm1-06', theme: 'matt1', level: 2, title: 'Turm am Rand', fen: 'r5k1/8/8/8/8/8/5PPP/6K1 b - - 0 1', task: 'Schwarz am Zug. Setze matt in einem Zug.', hint: 'Auch Weiß hat sich hinter seinen Bauern eingesperrt.', explain: 'Ta1# – das Grundreihenmatt funktioniert für beide Seiten.' },
  { id: 'm1-07', theme: 'matt1', level: 3, title: 'Erstickt', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', task: 'Weiß am Zug. Setze matt in einem Zug.', hint: 'Der König ist von seinen eigenen Figuren umzingelt. Welche Figur kann über alles hinwegspringen?', explain: 'Sf7# – ein „ersticktes Matt“: Der König hat keinen Platz, weil eigene Figuren alle Fluchtfelder blockieren.' },
  { id: 'm1-08', theme: 'matt1', level: 3, title: 'Dame mit Partner', fen: '7k/3Q4/6K1/8/8/8/8/8 w - - 0 1', task: 'Weiß am Zug. Setze matt in einem Zug.', hint: 'Dein König bewacht schon g7 und h7. Die Dame darf sogar direkt neben den schwarzen König – dein König beschützt sie.', explain: 'Hier setzen gleich mehrere Züge matt, zum Beispiel Dg7# (dein König deckt die Dame) oder Dd8# (die Dame beherrscht die 8. Reihe, dein König sperrt g7 und h7).' },
  { id: 'm1-09', theme: 'matt1', level: 3, title: 'Dame und Turm', fen: 'k7/8/1Q6/8/8/8/8/K6R w - - 0 1', task: 'Weiß am Zug. Setze matt in einem Zug.', hint: 'Die Dame bewacht die Fluchtfelder vor dem König. Wer greift ihn an?', explain: 'Th8# – die Dame sperrt a7 und b7, der Turm gibt auf der 8. Reihe Matt.' },
  { id: 'g-01', theme: 'gewinn', level: 1, title: 'Freie Figur', fen: '4k3/8/8/3n4/8/8/8/3QK3 w - - 0 1', task: 'Weiß am Zug. Gewinne eine Figur.', hint: 'Welche schwarze Figur ist ungedeckt?', explain: 'Dxd5 – der Springer war ungedeckt. Prüfe in jeder Partie, ob der Gegner etwas „hängen lässt“.', solutions: ['d1d5'] },
  { id: 'g-02', theme: 'gewinn', level: 2, title: 'Springergabel', fen: 'r3k3/8/8/1N6/8/8/7P/4K3 w - - 0 1', task: 'Weiß am Zug. Gewinne den Turm.', hint: 'Suche ein Feld, von dem aus der Springer König und Turm gleichzeitig angreift.', explain: 'Sc7+ – eine Gabel: Der Springer greift König und Turm an. Der König muss weg, danach schlägt der Springer den Turm.', solutions: ['b5c7'] },
  { id: 'g-03', theme: 'gewinn', level: 3, title: 'Spieß', fen: '4q3/8/2k5/8/8/8/8/3B2K1 w - - 0 1', task: 'Weiß am Zug. Gewinne die Dame.', hint: 'König und Dame stehen auf derselben Diagonale. Greife zuerst den König an.', explain: 'La4+ – ein Spieß: Der König muss ausweichen, dann schlägt der Läufer die Dame dahinter.', solutions: ['d1a4'] },
  { id: 'g-04', theme: 'gewinn', level: 3, title: 'Fesselung', fen: '4k3/8/8/4n3/8/8/5P2/4R1K1 w - - 0 1', task: 'Weiß am Zug. Gewinne den Springer.', hint: 'Der Springer darf nicht wegziehen – sonst stünde sein König im Schach. Greife ihn einfach an.', explain: 'f4 – der Springer ist gefesselt: Zieht er weg, stünde sein König im Schach des Turms. Im nächsten Zug fällt er.', solutions: ['f2f4'] },
];
