/* STUFE 5 – Taktisches Schach (11 Lektionen) */
import type { Lesson } from './types';
import { fenOf, after, uci, mirror } from './fen';

const PHILIDOR = fenOf('Kg1 Qd5 Ng5 Pf2 Pg2 Ph2 kh8 re8 pg7 ph7 pa7');
const LEGAL = after('e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6');

export const STAGE5: Lesson[] = [
  {
    id: 's5-01', stage: 5, n: 1, title: 'Doppelschach', topic: 'doppelschach', minutes: 6,
    goal: 'Du erkennst Doppelschach und nutzt seine Wucht.',
    steps: [
      { t: 'info', fen: fenOf('Kg1 Re1 Nd6 Pf2 Pg2 Ph2 ke8 qb7 pa7 pf7 pg7 ph7', 'b'), arrows: [{ from: 'e1', to: 'e8', color: 'red' }, { from: 'd6', to: 'e8', color: 'red' }], text: 'Beim **Doppelschach** greifen **zwei Figuren gleichzeitig** den König an.\n\nDas ist so stark, weil Schlagen oder Dazwischenstellen nicht mehr hilft – man kann ja nicht zwei Angreifer auf einmal ausschalten. **Der König muss ziehen.**' },
      { t: 'info', fen: fenOf('Kg1 Re1 Ne4 Pf2 Pg2 Ph2 ke8 qb7 pa7 pf7 pg7 ph7'), arrows: [{ from: 'e1', to: 'e8', color: 'blue' }], text: 'So entsteht ein Doppelschach: Der Springer steht **vor** dem Turm. Zieht er weg und gibt dabei selbst Schach, schlägt zusätzlich der Turm zu.' },
      { t: 'line', fen: fenOf('Kg1 Re1 Ne4 Pf2 Pg2 Ph2 ke8 qb7 pa7 pf7 pg7 ph7'), moves: uci('Nd6+ Kd8 Nxb7+', fenOf('Kg1 Re1 Ne4 Pf2 Pg2 Ph2 ke8 qb7 pa7 pf7 pg7 ph7')), notes: { 0: 'Doppelschach! Springer **und** Turm greifen an.', 1: 'Der König muss fliehen – die Dame bleibt schutzlos.' }, text: 'Gib **Doppelschach** – und gewinne dann die Dame!', success: 'Die Dame ist gewonnen.', hint: 'Der Springer springt so, dass er selbst Schach gibt **und** die Dame angreift.' },
      { t: 'move', fen: fenOf('Kg1 Re1 Ne4 Pf2 Pg2 Ph2 ke8 qd8 bf8 pd7 pf7 pa7 pb7'), goal: 'mate', text: 'Hier ist das Doppelschach sogar **matt**. Finde es!', success: 'Doppelschach und Matt! Der König kann nirgendwohin.', hint: 'Der Springer springt auf ein Feld, von dem er e8 angreift.' },
      { t: 'check' },
      { t: 'quiz', text: 'Was kann man gegen ein Doppelschach tun?', options: ['Nur mit dem König ziehen', 'Eine Figur dazwischenstellen', 'Einen der Angreifer schlagen'], answer: 0, explain: 'Richtig: Gegen zwei Angreifer hilft nur noch **Königszug**.', why: [null, 'Man kann nicht zwei Linien gleichzeitig versperren.', 'Dann greift immer noch die andere Figur an.'] },
      { t: 'play', fen: mirror(fenOf('Kg1 Re1 Ne4 Pf2 Pg2 Ph2 ke8 qb7 pa7 pf7 pg7 ph7')), goal: { material: 5 }, limit: 2, text: 'Gewinne die schwarze Dame – der Computer verteidigt sich.', success: 'Doppelschach – und die Dame gehört dir!' },
    ],
  },
  {
    id: 's5-02', stage: 5, n: 2, title: 'Schachgabel', topic: 'gabel', minutes: 8,
    goal: 'Du greifst mit einer Figur zwei Ziele gleichzeitig an.',
    steps: [
      { t: 'info', fen: fenOf('Kg1 Nc7 Pf2 Pg2 Ph2 ke8 ra8 pa7 pf7 pg7 ph7', 'b'), arrows: [{ from: 'c7', to: 'e8', color: 'red' }, { from: 'c7', to: 'a8', color: 'red' }], text: 'Eine **Gabel** greift **zwei Figuren gleichzeitig** an. Der Gegner kann nur eine retten.\n\nDer **Springer** ist der Gabel-Meister: Hier greift er König und Turm an. Schwarz muss den König retten – dann schlägt der Springer den Turm.' },
      { t: 'play', fen: fenOf('Kg1 Nb5 Pa2 Pf2 Pg2 Ph2 ke8 ra8 pa7 pf7 pg7 ph7'), goal: { material: 2 }, limit: 2, text: 'Finde die **Springergabel** und gewinne Material!', success: 'Gabel! Du hast den Turm gewonnen.', hint: 'Von welchem Feld aus greift der Springer e8 **und** a8 an?' },
      { t: 'info', fen: fenOf('Kg1 Pc4 Pd5 Pf2 Pg2 Ph2 kg8 nc6 be6 pf7 pg7 ph7', 'b'), arrows: [{ from: 'd5', to: 'c6', color: 'red' }, { from: 'd5', to: 'e6', color: 'red' }], text: 'Auch **Bauern** können gabeln! Ein Bauer greift schräg nach links und rechts an.\n\nWeil der Bauer so wenig wert ist, verliert der Gegner fast immer Material.' },
      { t: 'play', fen: fenOf('Kg1 Pc4 Pd4 Pf2 Pg2 Ph2 kg8 nc6 be6 pf7 pg7 ph7'), goal: { material: 2 }, limit: 2, text: 'Finde die **Bauerngabel**!', success: 'Bauerngabel! Ein Bauer gegen eine Figur – ein guter Tausch für dich.', hint: 'Welcher Bauer kann ein Feld vorrücken und dann c6 und e6 angreifen?' },
      { t: 'play', fen: fenOf('Kg1 Qd1 Pf2 Pg2 Ph2 kh8 ra7 pf7 pg6 ph7'), goal: { material: 4 }, limit: 2, text: 'Die **Dame** kann ebenfalls gabeln – am liebsten mit Schach. Finde es!', success: 'Damengabel: Schach und Angriff auf den Turm.', hint: 'Gib auf der langen Diagonale Schach – und greife gleichzeitig den Turm auf a7 an.' },
      { t: 'check' },
      { t: 'play', fen: fenOf('Kg1 Nf5 Pa2 Pf2 Pg2 Ph2 kg8 qc8 pa7 pf7 pg7 ph7'), goal: { material: 5 }, limit: 2, text: 'Gewinne die schwarze Dame mit einer Gabel!', success: 'Königsgabel mit dem Springer – die Dame ist weg.' },
      { t: 'quiz', fen: fenOf('Kg1 Nc7 Pf2 Pg2 Ph2 ke8 ra8 pa7 pf7 pg7 ph7', 'b'), text: 'Warum ist diese Gabel so stark?', options: ['Weil einer der Angegriffenen der König ist – er muss zuerst gerettet werden', 'Weil der Springer gedeckt ist', 'Weil Schwarz keine Züge hat'], answer: 0, explain: 'Genau: Eine Gabel **mit Schach** ist besonders stark – der Gegner hat keine Zeit, die andere Figur zu retten.' },
    ],
  },
  {
    id: 's5-03', stage: 5, n: 3, title: 'Fesselung', topic: 'fesselung', minutes: 8,
    goal: 'Du fesselst gegnerische Figuren und nutzt das aus.',
    steps: [
      { t: 'info', fen: fenOf('Kg1 Bb5 Pf2 Pg2 Ph2 ke8 nc6 pb7 pf7 pg7 ph7', 'b'), preview: 'c6', arrows: [{ from: 'b5', to: 'e8', color: 'red' }], text: 'Eine Figur ist **gefesselt**, wenn sie nicht ziehen kann (oder darf), weil sonst eine wertvollere Figur dahinter angegriffen wird.\n\nHier steht der Springer zwischen Läufer und König. Er darf **gar nicht** ziehen – sonst stünde der König im Schach.' },
      { t: 'info', text: 'Eine gefesselte Figur ist wie festgenagelt. Und eine festgenagelte Figur kann man **noch einmal angreifen** – am besten mit einem Bauern. Sie kann ja nicht ausweichen!' },
      { t: 'play', fen: fenOf('Kg1 Bb5 Pd4 Pf2 Pg2 Ph2 ke8 nc6 pb7 pf7 pg7 ph7'), goal: { material: 2 }, limit: 3, text: 'Der Springer auf c6 ist gefesselt. **Greif ihn noch einmal an** und gewinne ihn!', success: 'Genau so nutzt man eine Fesselung aus.', hint: 'Ein Bauer kann den gefesselten Springer angreifen.' },
      { t: 'play', fen: fenOf('Kg1 Ra1 Bd2 Pf2 Pg2 Ph2 ke8 qe5 pa7 pf7 pg7 ph7'), goal: { material: 3 }, limit: 2, text: 'Fessle die **Dame** an den König und gewinne Material!', success: 'Die Dame war an den König gefesselt – ein riesiger Gewinn.', hint: 'Ein Turm auf der e-Linie fesselt die Dame. Achte darauf, dass er gedeckt ist.' },
      { t: 'check' },
      { t: 'quiz', fen: fenOf('Kg1 Bb5 Pf2 Pg2 Ph2 ke8 nc6 pb7 pf7 pg7 ph7', 'b'), text: 'Schwarz ist am Zug. Darf der Springer auf c6 ziehen?', options: ['Nein – dann stünde der eigene König im Schach', 'Ja, wohin er will'], answer: 0, explain: 'Richtig: Der Springer ist **gefesselt**. Ein Zug, der den eigenen König ins Schach stellt, ist verboten.' },
      { t: 'play', fen: mirror(fenOf('Kg1 Bb5 Pd4 Pf2 Pg2 Ph2 ke8 nc6 pb7 pf7 pg7 ph7')), goal: { material: 2 }, limit: 3, text: 'Nutze eine Fesselung, um Material zu gewinnen.', success: 'Fesselung gemeistert!' },
    ],
  },
  {
    id: 's5-04', stage: 5, n: 4, title: 'Spieß', topic: 'spiess', minutes: 6,
    goal: 'Du greifst durch eine Figur hindurch die dahinterstehende an.',
    steps: [
      { t: 'info', fen: fenOf('Kg1 Rd1 Pf2 Pg2 Ph2 kd5 qd8 pa7', 'b'), arrows: [{ from: 'd1', to: 'd8', color: 'red' }], text: 'Der **Spieß** ist eine umgedrehte Fesselung: Die **wertvollere** Figur steht vorn und wird angegriffen. Weicht sie aus, wird die Figur dahinter geschlagen.\n\nHier gibt der Turm Schach. Der König muss weg – und die Dame auf d8 geht verloren.' },
      { t: 'play', fen: fenOf('Kg1 Ra1 Pf2 Pg2 Ph2 kd5 qd8 pa7'), goal: { material: 5 }, limit: 2, text: 'Spieße König und Dame auf!', success: 'Spieß! Der König weicht, die Dame fällt.', hint: 'Gib Schach auf der d-Linie.' },
      { t: 'play', fen: fenOf('Kg1 Bd1 Pf2 Pg2 Ph2 kc6 qe8 pa7 ph7'), goal: { material: 5 }, limit: 2, text: 'Auch der **Läufer** kann aufspießen. Finde den Spieß!', success: 'Diagonaler Spieß – stark gesehen.', hint: 'Der König und die Dame stehen auf derselben Diagonale.' },
      { t: 'check' },
      { t: 'quiz', text: 'Was ist der Unterschied zwischen Fesselung und Spieß?', options: ['Beim Spieß steht die wertvollere Figur vorn', 'Es gibt keinen Unterschied', 'Ein Spieß geht nur mit dem Springer'], answer: 0, explain: 'Genau: Bei der Fesselung steht die **wertvollere** Figur **hinten**, beim Spieß **vorn**.' },
      { t: 'play', fen: mirror(fenOf('Kg1 Bd1 Pf2 Pg2 Ph2 kc6 qe8 pa7 ph7')), goal: { material: 5 }, limit: 2, text: 'Gewinne die Dame durch einen Spieß.', success: 'Perfekt aufgespießt!' },
    ],
  },
  {
    id: 's5-05', stage: 5, n: 5, title: 'Abzugsangriff', topic: 'abzug', minutes: 7,
    goal: 'Du nutzt Angriffe, die erst durch das Wegziehen einer Figur entstehen.',
    steps: [
      { t: 'info', fen: fenOf('Kg1 Rd1 Bd3 Pf2 Pg2 Ph2 kg8 qd7 pf7 pg7 ph7'), arrows: [{ from: 'd1', to: 'd7', color: 'blue' }], text: 'Beim **Abzugsangriff** steht eine Figur **vor** einer anderen. Zieht die vordere weg, greift plötzlich die hintere an.\n\nHier versperrt der Läufer dem Turm den Weg zur Dame. Zieht der Läufer – und macht dabei selbst eine Drohung – hat Schwarz zwei Probleme auf einmal.' },
      { t: 'line', fen: fenOf('Kg1 Rd1 Bd3 Pf2 Pg2 Ph2 kg8 qd7 pf7 pg7 ph7'), moves: uci('Bxh7+ Kxh7 Rxd7', fenOf('Kg1 Rd1 Bd3 Pf2 Pg2 Ph2 kg8 qd7 pf7 pg7 ph7')), notes: { 0: 'Schach! Gleichzeitig greift der Turm die Dame an.', 1: 'Schwarz muss das Schach beantworten …', 2: '… und die Dame ist weg.' }, text: 'Zieh den Läufer **mit Schach** weg – dann schlägt der Turm die Dame.', success: 'Abzugsangriff! Ein Läufer gegen eine Dame.', hint: 'Der Läufer kann auf h7 schlagen und Schach geben.' },
      { t: 'info', text: 'Gibt die **hintere** Figur Schach, nennt man das **Abzugsschach**. Die vordere Figur darf dann fast alles tun – zum Beispiel eine Dame schlagen.' },
      { t: 'play', fen: fenOf('Kg1 Re1 Ne5 Pf2 Pg2 Ph2 ke8 qd8 pa7 pf7 pg7 ph7'), goal: { material: 5 }, limit: 2, text: 'Der Springer steht vor dem Turm. Zieh ihn mit **Abzugsschach** weg und gewinne Material!', success: 'Abzugsschach – und der Springer schnappt sich die Dame.', hint: 'Der Springer springt auf ein Feld, von dem er die Dame angreift. Der Turm gibt dabei Schach.' },
      { t: 'check' },
      { t: 'quiz', fen: fenOf('Kg1 Rd1 Bd3 Pf2 Pg2 Ph2 kg8 qd7 pf7 pg7 ph7'), text: 'Welche weiße Figur **verdeckt** hier einen Angriff?', options: ['Der Läufer auf d3', 'Der Turm auf d1', 'Der König'], answer: 0, explain: 'Richtig: Der Läufer steht zwischen Turm und Dame. Zieht er weg, ist der Angriff frei.' },
      { t: 'play', fen: mirror(fenOf('Kg1 Re1 Ne5 Pf2 Pg2 Ph2 ke8 qd8 pa7 pf7 pg7 ph7')), goal: { material: 5 }, limit: 2, text: 'Gewinne die Dame mit einem Abzugsangriff.', success: 'Abzugsangriff gemeistert!' },
    ],
  },
  {
    id: 's5-06', stage: 5, n: 6, title: 'Doppelangriff', topic: 'doppelangriff', minutes: 6,
    goal: 'Du schaffst zwei Drohungen auf einmal.',
    steps: [
      { t: 'info', fen: fenOf('Kg1 Qd5 Pf3 Pg2 Ph2 kg8 ra8 nh5 pf7 pg7 ph7', 'b'), arrows: [{ from: 'd5', to: 'a8', color: 'red' }, { from: 'd5', to: 'h5', color: 'red' }], text: 'Ein **Doppelangriff** heißt: **zwei Drohungen mit einem Zug**. Die Gabel ist eine Form davon – aber auch Dame, Turm und Läufer können zwei Ziele gleichzeitig angreifen.\n\nBesonders anfällig sind **ungedeckte Figuren**. Ein guter Trainer-Spruch: **„Lose Figuren fallen.“**' },
      { t: 'play', fen: fenOf('Kg1 Qd1 Pf3 Pg2 Ph2 kg8 ra8 nh5 pf7 pg7 ph7'), goal: { material: 3 }, limit: 3, text: 'Turm a8 und Springer h5 sind ungedeckt. Greif **beide gleichzeitig** an!', success: 'Doppelangriff – eine der losen Figuren fällt.', hint: 'Ein Feld in der Mitte, von dem die Dame a8 und h5 sieht …' },
      { t: 'quiz', text: 'Welche Figuren sind für Doppelangriffe besonders anfällig?', options: ['Ungedeckte Figuren', 'Gedeckte Bauern', 'Der eigene König'], answer: 0, explain: 'Genau: **Lose Figuren** sind die Lieblingsziele jeder Taktik.' },
      { t: 'check' },
      { t: 'play', fen: fenOf('Kg1 Qd1 Pf2 Pg2 Ph2 kh8 ra7 pf7 pg6 ph7'), goal: { material: 4 }, limit: 2, text: 'Finde den Doppelangriff mit Schach!', success: 'Schach und Angriff auf den Turm – sauber.' },
      { t: 'play', fen: mirror(fenOf('Kg1 Qd1 Pf3 Pg2 Ph2 kg8 ra8 nh5 pf7 pg7 ph7')), goal: { material: 3 }, limit: 3, text: 'Gewinne eine lose Figur!', success: 'Lose Figuren fallen!' },
    ],
  },
  {
    id: 's5-07', stage: 5, n: 7, title: 'Ablenkung', topic: 'ablenkung', minutes: 7,
    goal: 'Du lenkst einen wichtigen Verteidiger von seiner Aufgabe ab.',
    steps: [
      { t: 'info', fen: fenOf('Kg1 Re1 Qb5 Pf2 Pg2 Ph2 kg8 rc8 qc2 pf7 pg7 ph7'), arrows: [{ from: 'c8', to: 'e8', color: 'green' }], text: 'Manche Figuren haben eine **wichtige Aufgabe** – zum Beispiel die Grundreihe zu bewachen. Hier passt der Turm auf c8 auf, dass Weiß nicht auf e8 mattsetzt.\n\nBei der **Ablenkung** zwingst du so einen Verteidiger weg – oft mit einem **Opfer**.' },
      { t: 'line', fen: fenOf('Kg1 Re1 Qb5 Pf2 Pg2 Ph2 kg8 rc8 qc2 pf7 pg7 ph7'), moves: uci('Re8+ Rxe8 Qxe8#', fenOf('Kg1 Re1 Qb5 Pf2 Pg2 Ph2 kg8 rc8 qc2 pf7 pg7 ph7')), last: 'mate', notes: { 0: 'Ein Opfer! Der Turm lockt den Verteidiger weg.', 1: 'Schwarz muss schlagen – jetzt ist c8 leer …' }, text: 'Opfere deinen Turm, um den Verteidiger **abzulenken** – dann setzt die Dame matt.', success: 'Matt! Der Verteidiger wurde weggelockt.', hint: 'Turm nach e8 – mit Schach.' },
      { t: 'check' },
      { t: 'quiz', text: 'Was ist das Ziel einer Ablenkung?', options: ['Einen Verteidiger von seiner Aufgabe wegzulocken', 'Den eigenen König zu verstecken', 'Figuren zu tauschen'], answer: 0, explain: 'Richtig: Ist der Verteidiger weg, bricht die Verteidigung zusammen.' },
      { t: 'play', fen: fenOf('Kg1 Rd1 Qa5 Pf2 Pg2 Ph2 kg8 rb8 qh3 pf7 pg7 ph7'), goal: 'mate', limit: 2, text: 'Setze matt in **zwei Zügen** – mit einer Ablenkung!', success: 'Matt! Der Turm auf b8 wurde abgelenkt.', hint: 'Turm d8 mit Schach. Nach dem Schlagen kommt die Dame.' },
    ],
  },
  {
    id: 's5-08', stage: 5, n: 8, title: 'Überlastung', topic: 'ueberlastung', minutes: 6,
    goal: 'Du erkennst Figuren mit zu vielen Aufgaben.',
    steps: [
      { t: 'info', fen: fenOf('Kg1 Re1 Qb3 Pf2 Pg2 Ph2 kg8 rd8 nd5 pf7 pg7 ph7'), arrows: [{ from: 'd8', to: 'd5', color: 'green' }, { from: 'd8', to: 'e8', color: 'green' }], text: 'Eine Figur ist **überlastet**, wenn sie **zwei Aufgaben gleichzeitig** erfüllen muss.\n\nHier muss der schwarze Turm zwei Dinge tun: den Springer auf d5 decken **und** die Grundreihe gegen Te8 matt bewachen. Beides geht nicht.' },
      { t: 'play', fen: fenOf('Kg1 Re1 Qb3 Pf2 Pg2 Ph2 kg8 rd8 nd5 pf7 pg7 ph7'), goal: { material: 3 }, limit: 2, text: 'Nutze die Überlastung des Turms aus!', success: 'Genau: Schlägt der Turm zurück, folgt Te8 matt. Also bleibt der Springer weg.', hint: 'Schlag den Springer auf d5. Was passiert, wenn der Turm zurückschlägt?' },
      { t: 'check' },
      { t: 'quiz', fen: fenOf('Kg1 Re1 Qb3 Pf2 Pg2 Ph2 kg8 rd8 nd5 pf7 pg7 ph7'), text: 'Welche schwarze Figur ist überlastet?', options: ['Der Turm auf d8', 'Der Springer auf d5', 'Der König'], answer: 0, explain: 'Richtig: Der Turm muss den Springer **und** die Grundreihe schützen.' },
      { t: 'play', fen: mirror(fenOf('Kg1 Re1 Qb3 Pf2 Pg2 Ph2 kg8 rd8 nd5 pf7 pg7 ph7')), goal: { material: 3 }, limit: 2, text: 'Gewinne Material durch die Überlastung.', success: 'Überlastung ausgenutzt!' },
    ],
  },
  {
    id: 's5-09', stage: 5, n: 9, title: 'Matt in einem Zug', topic: 'matt1', minutes: 7,
    goal: 'Du findest Matt in einem Zug in vielen Mustern.',
    steps: [
      { t: 'info', text: 'Bevor du einen Zug machst, frag dich immer: **Kann ich mattsetzen?** Prüfe dafür zuerst alle Schachgebote.\n\nHier kommen typische Mattbilder – jedes ist einmal ein bisschen anders.' },
      { t: 'move', fen: fenOf('kh8 pg7 ph7 Qh5 Ng5 Kg1'), goal: 'mate', text: 'Dame und Springer: Setze matt!', success: 'Matt auf h7 – der Springer deckt die Dame.', hint: 'Die Dame schlägt auf h7.' },
      { t: 'move', fen: fenOf('kg8 pf7 ph7 pg6 Pf6 Qh6 Kg1'), goal: 'mate', text: 'Dame und Bauer: Setze matt!', success: 'Matt auf g7 – der Bauer f6 deckt die Dame.' },
      { t: 'move', fen: fenOf('kh8 ph7 Nf6 Rg1 Kb1'), goal: 'mate', text: 'Turm und Springer: Setze matt! (Dieses Muster heißt **Arabisches Matt**.)', success: 'Arabisches Matt!' },
      { t: 'move', fen: fenOf('ke8 rd8 rf8 pa7 Qc4 Kg1'), goal: 'mate', text: 'Die eigenen Türme stehen dem König im Weg. Setze matt! (**Epaulettenmatt**)', success: 'Epaulettenmatt – die Türme sind wie Schulterklappen.' },
      { t: 'check' },
      { t: 'move', fen: '6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', goal: 'mate', dots: false, text: 'Setze matt!', success: 'Grundreihenmatt mit der Dame.' },
      { t: 'move', fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1', goal: 'mate', dots: false, text: 'Setze matt!', success: 'Treppenmatt mit zwei Türmen.' },
      { t: 'move', fen: fenOf('kg8 pf7 ph7 pg6 Qh6 Nf5 Kg1'), goal: 'mate', dots: false, text: 'Setze matt!', success: 'Matt auf g7!' },
      { t: 'move', fen: fenOf('Kg1 Re1 Ne4 Pf2 Pg2 Ph2 ke8 qd8 bf8 pd7 pf7 pa7 pb7'), goal: 'mate', dots: false, text: 'Setze matt!', success: 'Doppelschach und Matt.' },
    ],
  },
  {
    id: 's5-10', stage: 5, n: 10, title: 'Matt in zwei Zügen', topic: 'matt2', minutes: 9,
    goal: 'Du berechnest kurze Mattfolgen.',
    steps: [
      { t: 'info', text: 'Bei **Matt in zwei** machst du einen Zug, der Gegner antwortet – und dann setzt du matt. Egal, was er tut.\n\nTipp: Suche zuerst **Schachgebote**, dann **Schlagzüge**, dann **Drohungen**. Erzwingende Züge lassen dem Gegner wenig Auswahl – das macht das Rechnen leichter.' },
      { t: 'play', fen: fenOf('Kg1 Ra1 Rb2 kg8'), goal: 'mate', limit: 2, text: 'Setze matt in **zwei Zügen**. Der Computer verteidigt sich so gut er kann.', success: 'Matt in zwei! Der eine Turm sperrt, der andere setzt matt.', hint: 'Sperr zuerst mit einem Turm die 7. Reihe.' },
      { t: 'play', fen: fenOf('Kg1 Qd5 Nh6 Pg2 Ph2 kh8 rf8 pg7 ph7'), goal: 'mate', limit: 2, text: 'Matt in zwei – mit einem **Damenopfer**!', success: 'Ersticktes Matt nach Damenopfer – ein Klassiker!', hint: 'Die Dame geht nach g8. Der Turm muss schlagen – und der Springer setzt matt.' },
      { t: 'play', fen: fenOf('Kg1 Re1 Qb5 Pf2 Pg2 Ph2 kg8 rc8 qc2 pf7 pg7 ph7'), goal: 'mate', limit: 2, text: 'Matt in zwei!', success: 'Matt! Die Grundreihe war zu schwach.', hint: 'Ein Schach auf e8 zwingt den Turm, seinen Posten zu verlassen.' },
      { t: 'check' },
      { t: 'play', fen: fenOf('Kd6 Qe2 kd8'), goal: 'mate', limit: 2, text: 'Matt in zwei!', success: 'Matt in zwei mit König und Dame.' },
      { t: 'play', fen: fenOf('Kg1 Rd1 Qa5 Pf2 Pg2 Ph2 kg8 rb8 qh3 pf7 pg7 ph7'), goal: 'mate', limit: 2, text: 'Matt in zwei!', success: 'Ablenkung und Matt!' },
      { t: 'play', fen: mirror(fenOf('Kg1 Qd5 Nh6 Pg2 Ph2 kh8 rf8 pg7 ph7')), goal: 'mate', limit: 2, text: 'Und noch einmal: Matt in zwei!', success: 'Du kennst das erstickte Matt!' },
    ],
  },
  {
    id: 's5-11', stage: 5, n: 11, title: 'Mattkombinationen', topic: 'mattkombi', minutes: 10,
    goal: 'Du verbindest mehrere taktische Ideen zu einem Matt.',
    steps: [
      { t: 'info', text: 'Eine **Kombination** ist eine Zugfolge, oft mit **Opfer**, die zu einem großen Vorteil oder zum Matt führt. Sie verbindet die Motive, die du kennst: Schach, Doppelschach, Ablenkung, Gabel …\n\nDie berühmteste von allen siehst du gleich: das **Philidor-Matt**.' },
      { t: 'line', fen: PHILIDOR, moves: uci('Nf7+ Kg8 Nh6+ Kh8 Qg8+ Rxg8 Nf7#', PHILIDOR), last: 'mate', notes: { 0: 'Schach! Der König muss nach g8.', 2: 'Doppelschach von Springer und Dame! Der König muss zurück in die Ecke.', 4: 'Das Damenopfer! Der König darf nicht schlagen – der Springer deckt g8.', 5: 'Jetzt sperrt der eigene Turm den König ein …' }, text: 'Spiel das **Philidor-Matt**: Springerschach, Doppelschach, Damenopfer – und ersticktes Matt!', success: 'Ersticktes Matt! Eine der schönsten Kombinationen im Schach.', hint: 'Fang mit Sf7+ an.' },
      { t: 'info', fen: LEGAL, text: 'Auch in der Eröffnung lauern Kombinationen. Diese Stellung entsteht nach einem typischen Anfängerfehler: Schwarz hat den Springer auf f3 mit **Lg4** gefesselt.\n\nAber die Fesselung ist nicht echt – hinter dem Springer steht nur die Dame, nicht der König.' },
      { t: 'line', fen: LEGAL, moves: uci('Nxe5 Bxd1 Bxf7+ Ke7 Nd5#', LEGAL), last: 'mate', notes: { 0: 'Der Springer schlägt e5 und gibt die Dame preis!', 1: 'Schwarz schlägt gierig die Dame …', 2: 'Schach!', 3: 'Der König hat nur e7.' }, text: 'Spiel das **Seekadettenmatt**: Opfere deine Dame!', success: 'Matt mit drei Leichtfiguren – obwohl Schwarz eine Dame mehr hat. (Klüger wäre für Schwarz 5…dxe5 oder 5…Le6 gewesen.)', hint: 'Fang mit Sxe5 an.' },
      { t: 'check' },
      { t: 'play', fen: PHILIDOR, goal: 'mate', limit: 4, text: 'Setze matt in höchstens **vier Zügen**.', success: 'Philidor-Matt gegen den Computer – großartig!', hint: 'Sf7+, Sh6+, Dg8+ und Sf7 matt.' },
      { t: 'quiz', text: 'Was ist eine **Kombination**?', options: ['Eine erzwungene Zugfolge, oft mit Opfer, die zu einem Vorteil führt', 'Zwei Figuren, die nebeneinander stehen', 'Ein Remisangebot'], answer: 0, explain: 'Richtig. Kombinationen leben von **erzwingenden Zügen**: Schachs, Schlagzügen und Drohungen.' },
      { t: 'play', fen: mirror(PHILIDOR), goal: 'mate', limit: 4, text: 'Die Kombination noch einmal – diesmal gespiegelt. Setze matt in höchstens vier Zügen.', success: 'Kombiniert wie ein Profi!' },
    ],
  },
];
