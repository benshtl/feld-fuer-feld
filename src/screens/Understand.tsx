import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, START_FEN, withTurn, F_KCASTLE, F_QCASTLE, F_EP, ALL_SQUARES, type Move, type PieceType, type Color } from '../chess/core';
import { Board } from '../ui/Board';
import { Button, Card, Chip, PieceIcon, Segmented, Toggle, cx } from '../ui/kit';
import { Icon } from '../ui/icons';
import { RichText } from '../ui/RichText';
import { navigate } from '../app/router';
import { useProfile, updateProfile, addXp } from '../app/store';
import { sound } from '../app/sound';
import { GLOSSARY } from '../content/glossary';
import { fenOf } from '../content/fen';
import { sanDe, NAME } from '../chess/german';
import { PageHeader } from './shared';

const SECTIONS = [
  { id: 'figuren', title: 'Die Figuren', desc: 'Wie jede Figur zieht – zum Ausprobieren.', icon: 'grid' },
  { id: 'koordinaten', title: 'Koordinaten-Training', desc: 'Felder blitzschnell finden. 30 Sekunden.', icon: 'target' },
  { id: 'regeln', title: 'Regeln und Sonderregeln', desc: 'Schach, Matt, Patt, Rochade, en passant, Umwandlung, Remis.', icon: 'book' },
  { id: 'notation', title: 'Schachnotation', desc: 'Züge lesen und aufschreiben: Sf3, Lxc6, O-O.', icon: 'list' },
  { id: 'glossar', title: 'Schach-Lexikon', desc: 'Fachbegriffe einfach erklärt.', icon: 'help' },
];

export function UnderstandScreen({ sub }: { sub: string }) {
  const sec = SECTIONS.find((s) => s.id === sub);
  if (!sec) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-12">
        <PageHeader title="Schach verstehen" sub="Zum Nachschlagen und Üben – unabhängig vom Lernpfad." />
        <div className="grid gap-3 sm:grid-cols-2">
          {SECTIONS.map((s) => (
            <button key={s.id} onClick={() => navigate('verstehen-' + s.id)} className="text-left rounded-2xl border border-line bg-surface p-4 flex gap-4 items-center hover:border-brand-2">
              <span className="size-12 rounded-xl bg-brand-soft text-brand-2 dark:text-accent grid place-items-center shrink-0"><Icon name={s.icon} size={24} /></span>
              <span className="min-w-0 flex-1"><span className="block font-bold text-[17px]">{s.title}</span><span className="block text-[14px] text-muted">{s.desc}</span></span>
              <Icon name="right" className="text-muted" />
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
      <button onClick={() => navigate('verstehen')} className="mt-5 text-[14px] text-muted hover:text-ink inline-flex items-center gap-1"><Icon name="left" size={16} />Schach verstehen</button>
      {sub === 'figuren' && <PiecesSection />}
      {sub === 'koordinaten' && <CoordTrainer />}
      {sub === 'regeln' && <RulesSection />}
      {sub === 'notation' && <NotationSection />}
      {sub === 'glossar' && <GlossarySection />}
    </div>
  );
}

/* ---------- Figuren ---------- */
const PIECE_INFO: Record<PieceType, { text: string; value: string; fen: string; lesson: string }> = {
  k: { text: 'Zieht **ein Feld in jede Richtung**. Er darf nie auf ein angegriffenes Feld. Wird er schachmatt gesetzt, ist die Partie verloren.', value: 'unbezahlbar', fen: fenOf('Kd4'), lesson: 's1-10' },
  q: { text: 'Zieht **gerade und schräg**, so weit sie will – wie Turm und Läufer zusammen. Die stärkste Figur.', value: '9', fen: fenOf('Qd4'), lesson: 's1-08' },
  r: { text: 'Zieht **gerade** (vor, zurück, seitwärts), so weit er will. Kann nicht über Figuren springen.', value: '5', fen: fenOf('Rd4'), lesson: 's1-06' },
  b: { text: 'Zieht **schräg**, so weit er will, und bleibt immer auf seiner Feldfarbe.', value: '3', fen: fenOf('Bd4'), lesson: 's1-07' },
  n: { text: 'Zieht **wie ein L**: zwei Felder gerade, eins zur Seite. Die einzige Figur, die über andere springt.', value: '3', fen: fenOf('Nd4'), lesson: 's1-09' },
  p: { text: 'Zieht **ein Feld geradeaus** (beim ersten Zug auch zwei). Schlägt **schräg nach vorn**. Wird auf der letzten Reihe umgewandelt.', value: '1', fen: fenOf('Pd2 pc4 pe4'), lesson: 's1-05' },
};

function PiecesSection() {
  const p = useProfile();
  const [t, setT] = useState<PieceType>('n');
  const info = PIECE_INFO[t];
  const [fen, setFen] = useState(info.fen);
  const [rk, setRk] = useState(0);
  useEffect(() => { setFen(info.fen); setRk((k) => k + 1); }, [t]); // eslint-disable-line
  const chess = useMemo(() => new Chess(withTurn(fen)), [fen]);
  const dests = useMemo(() => chess.legalTargets(), [chess]);
  return (
    <>
      <PageHeader title="Die Figuren" sub="Wähle eine Figur und zieh sie über das Brett." />
      <div className="grid grid-cols-6 gap-2 mb-4 max-w-xl">
        {(['k', 'q', 'r', 'b', 'n', 'p'] as PieceType[]).map((x) => (
          <button key={x} onClick={() => setT(x)} aria-pressed={t === x} className={cx('rounded-xl border-2 p-1.5 grid justify-items-center', t === x ? 'border-brand-2 bg-brand-soft' : 'border-line bg-surface')}>
            <PieceIcon color="w" type={x} size={40} />
            <span className="text-[12px] font-semibold">{NAME[x]}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] lg:items-start">
        <div className="mx-auto w-full" style={{ maxWidth: 'min(100%, max(280px, calc(100svh - 320px)), 600px)' }}>
          <Board fen={withTurn(fen)} interactive movable="w" dests={dests} resetKey={rk} coords={p.settings.coords} showDests
            onMove={(from, to, promotion) => { const c = new Chess(withTurn(fen)); const mv = c.move({ from, to, promotion }); if (mv) { sound(mv.captured ? 'capture' : 'move'); setFen(withTurn(c.fen())); } }}
            isPromotion={(f, tt) => chess.isPromotion(f, tt)} />
        </div>
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-2"><PieceIcon color="w" type={t} size={48} /><div><h2 className="text-[24px] font-bold leading-tight">{NAME[t]}</h2><div className="text-[14px] text-muted">Wert: {info.value}</div></div></div>
          <RichText text={info.text} className="text-[16px] mb-4" />
          <div className="flex flex-wrap gap-2">
            <Button small kind="secondary" icon="refresh" onClick={() => { setFen(info.fen); setRk((k) => k + 1); }}>Zurücksetzen</Button>
            <Button small kind="secondary" icon="map" onClick={() => navigate('lektion-' + info.lesson)}>Zur Lektion</Button>
          </div>
        </Card>
      </div>
    </>
  );
}

/* ---------- Koordinaten-Training ---------- */
function CoordTrainer() {
  const p = useProfile();
  const [orientation, setOrientation] = useState<Color>('w');
  const [coords, setCoords] = useState(true);
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(30);
  const [score, setScore] = useState(0);
  const [miss, setMiss] = useState(0);
  const [target, setTarget] = useState('e4');
  const [flash, setFlash] = useState<{ square: string; kind: 'good' | 'bad'; n: number } | null>(null);
  const [result, setResult] = useState<null | { score: number; best: boolean; xp: number }>(null);
  const scoreRef = useRef(0);
  const rnd = (prev?: string) => { let s = prev; while (s === prev) s = ALL_SQUARES[Math.floor(Math.random() * 64)]; return s!; };

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => {
    if (running && left <= 0) {
      setRunning(false);
      const sc = scoreRef.current;
      const xp = Math.min(10, Math.floor(sc / 3));
      const best = sc > p.coordBest;
      updateProfile((pp) => { if (sc > pp.coordBest) pp.coordBest = sc; addXp(pp, xp); });
      setResult({ score: sc, best, xp });
      sound(best ? 'win' : 'good');
    }
  }, [left, running]); // eslint-disable-line

  const start = () => { setScore(0); scoreRef.current = 0; setMiss(0); setLeft(30); setTarget(rnd()); setResult(null); setRunning(true); };
  const tap = (sq: string) => {
    if (!running) return;
    if (sq === target) { scoreRef.current++; setScore(scoreRef.current); setFlash({ square: sq, kind: 'good', n: Date.now() }); setTarget((t) => rnd(t)); sound('tap'); }
    else { setMiss((m) => m + 1); setFlash({ square: sq, kind: 'bad', n: Date.now() }); sound('bad'); }
  };
  return (
    <>
      <PageHeader title="Koordinaten-Training" sub="Tippe so schnell wie möglich auf das genannte Feld." aside={<Chip tone="accent">Rekord: {p.coordBest || '–'}</Chip>} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:items-start">
        <div className="mx-auto w-full" style={{ maxWidth: 'min(100%, max(280px, calc(100svh - 300px)), 620px)' }}>
          <div className="flex items-center justify-between mb-2 px-1 min-h-14">
            {running ? <span className="text-[40px] font-bold leading-none tnum text-brand-2 dark:text-accent">{target}</span>
              : <Button onClick={start} icon="play">{result ? 'Nochmal' : 'Start'}</Button>}
            <span className="text-right"><span className="block text-[22px] font-bold tnum">{score}</span><span className="text-[13px] text-muted tnum">{running ? `noch ${left} s` : '30 Sekunden'}</span></span>
          </div>
          <Board fen={START_FEN.replace(/^[^ ]+/, '8/8/8/8/8/8/8/8')} orientation={orientation} onSquareTap={tap} coords={coords} flash={flash} />
        </div>
        <Card className="p-5 grid gap-4">
          {result ? (
            <div className="rounded-xl bg-good-soft p-4">
              <div className="font-bold text-[20px]">{result.score} Felder in 30 Sekunden</div>
              <div className="text-[15px]">{result.best ? 'Neuer Rekord! ' : ''}{miss ? `${miss} daneben. ` : 'Fehlerfrei! '}+{result.xp} XP</div>
            </div>
          ) : <p className="text-[15px] text-muted">Erst der Buchstabe (Linie), dann die Zahl (Reihe). Mit ausgeschalteten Koordinaten wird es richtig knifflig.</p>}
          <div>
            <div className="font-semibold mb-2 text-[15px]">Brett aus Sicht von</div>
            <Segmented label="Brettansicht" value={orientation} onChange={setOrientation} options={[{ value: 'w', label: 'Weiß' }, { value: 'b', label: 'Schwarz' }]} />
          </div>
          <Toggle id="coord-show" checked={coords} onChange={setCoords} label="Koordinaten anzeigen" />
        </Card>
      </div>
    </>
  );
}

/* ---------- Regeln ---------- */
interface TryProps { fen: string; prompt: string; accept: (m: Move, c: Chess) => string | null; lastMove?: [string, string]; orientation?: Color }
function TryBoard({ fen, prompt, accept, lastMove, orientation = 'w' }: TryProps) {
  const p = useProfile();
  const [cur, setCur] = useState(fen);
  const [last, setLast] = useState<[string, string] | null>(lastMove ?? null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [rk, setRk] = useState(0);
  const chess = useMemo(() => new Chess(cur), [cur]);
  const dests = useMemo(() => (msg?.ok ? new Map<string, string[]>() : chess.legalTargets()), [chess, msg]);
  const reset = () => { setCur(fen); setLast(lastMove ?? null); setMsg(null); setRk((k) => k + 1); };
  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,260px)_1fr] items-start">
      <Board fen={cur} orientation={orientation} interactive={!msg?.ok} movable={chess.turnColor()} dests={dests} lastMove={last} check={chess.checkSquare()}
        coords={p.settings.coords} resetKey={rk} isPromotion={(f, t) => chess.isPromotion(f, t)}
        onMove={(from, to, promotion) => {
          const c = new Chess(cur);
          const mv = c.move({ from, to, promotion });
          if (!mv) return;
          sound(c.inCheck() ? 'check' : mv.captured ? 'capture' : 'move');
          setCur(c.fen()); setLast([from, to]);
          const ok = accept(mv, c);
          if (ok) { setMsg({ ok: true, text: ok }); sound('good'); }
          else { setMsg({ ok: false, text: 'Das war ein erlaubter Zug – aber nicht der gesuchte. Probier es noch einmal.' }); setTimeout(reset, 1300); }
        }} />
      <div className="text-[15px]">
        <p className="mb-2"><strong>Probier es aus:</strong> {prompt}</p>
        {msg && <p className={cx('rounded-xl px-3 py-2', msg.ok ? 'bg-good-soft' : 'bg-bad-soft')}>{msg.text}</p>}
        {msg?.ok && <Button small kind="ghost" icon="refresh" onClick={reset} className="mt-2">Nochmal</Button>}
      </div>
    </div>
  );
}

function RuleCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <Card className="p-4 sm:p-5"><h2 className="text-[20px] font-bold mb-2">{title}</h2>{children}</Card>;
}

function RulesSection() {
  return (
    <>
      <PageHeader title="Regeln und Sonderregeln" sub="Alles Wichtige kompakt. Ausführlich und mit Übungen: Stufe 2 im Lernpfad." />
      <div className="grid gap-4">
        <RuleCard title="Schach">
          <RichText className="text-[16px] mb-3" text={'Wird der König angegriffen, steht er **im Schach**. Das muss sofort beendet werden – auf eine von drei Arten:\n• den König **wegziehen**,\n• die angreifende Figur **schlagen**,\n• eine Figur **dazwischenstellen**.\n\nEin Zug, nach dem der eigene König im Schach stünde, ist verboten.'} />
          <TryBoard fen={fenOf('ka8 re8 Bd2 Ke1')} prompt="Dein König auf e1 steht im Schach durch den Turm auf e8. Rette ihn!" accept={(m) => m.piece === 'k' ? 'Richtig: Der König ist weggezogen.' : m.captured ? 'Richtig: Angreifer geschlagen.' : 'Richtig: Du hast eine Figur dazwischengestellt.'} />
        </RuleCard>
        <RuleCard title="Schachmatt">
          <RichText className="text-[16px] mb-3" text={'Steht der König im Schach und **keiner** der drei Auswege funktioniert, ist er **schachmatt**. Die Partie ist sofort vorbei – wer mattsetzt, gewinnt. Der König wird dabei nie wirklich geschlagen.'} />
          <TryBoard fen="6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1" prompt="Setze den schwarzen König mit deinem Turm matt." accept={(_, c) => c.isCheckmate() ? 'Matt! Der König kann nicht entkommen – seine eigenen Bauern versperren den Weg.' : null} />
        </RuleCard>
        <RuleCard title="Patt">
          <RichText className="text-[16px] mb-3" text={'Hat der Spieler am Zug **keinen erlaubten Zug**, steht aber **nicht im Schach**, ist das **Patt**. Die Partie endet unentschieden (remis) – auch wenn eine Seite viel mehr Figuren hat. Vorsicht also beim Mattsetzen: Lass dem gegnerischen König immer einen Zug, bis du wirklich mattsetzen kannst.'} />
          <div className="max-w-[260px]"><Board fen="7k/5Q2/6K1/8/8/8/8/8 b - - 0 1" coords={false} marks={{ h8: 'target' }} /></div>
          <p className="text-[14px] text-muted mt-2">Schwarz ist am Zug: Der König steht nicht im Schach, aber jedes Nachbarfeld wird angegriffen. Patt – remis.</p>
        </RuleCard>
        <RuleCard title="Rochade">
          <RichText className="text-[16px] mb-3" text={'Einmal pro Partie dürfen König und Turm gemeinsam ziehen: Der König geht **zwei Felder** zur Seite, der Turm springt über ihn auf das Feld daneben. Kurze Rochade: **O-O**, lange Rochade: **O-O-O**.\n\nErlaubt nur, wenn:\n• König und dieser Turm noch nie gezogen haben,\n• alle Felder dazwischen frei sind,\n• der König nicht im Schach steht, über kein angegriffenes Feld zieht und nicht im Schach landet.'} />
          <TryBoard fen="r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1" prompt="Rochiere! Ziehe deinen König zwei Felder nach rechts (g1) oder nach links (c1)." accept={(m) => (m.flags & F_KCASTLE) ? 'Kurze Rochade (O-O)! Der König steht jetzt sicher auf g1, der Turm auf f1.' : (m.flags & F_QCASTLE) ? 'Lange Rochade (O-O-O)! König auf c1, Turm auf d1.' : null} />
        </RuleCard>
        <RuleCard title="En passant">
          <RichText className="text-[16px] mb-3" text={'„Im Vorbeigehen“: Zieht ein Bauer vom Startfeld **zwei Felder** vor und landet **direkt neben** einem gegnerischen Bauern, darf dieser ihn schlagen, als wäre er nur ein Feld gezogen. Das geht **nur im direkt folgenden Zug**.'} />
          <TryBoard fen="rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3" lastMove={['f7', 'f5']} prompt="Schwarz hat gerade f7–f5 gespielt. Schlage den Bauern en passant: Ziehe deinen Bauern von e5 nach f6." accept={(m) => (m.flags & F_EP) ? 'En passant! Der schwarze Bauer auf f5 ist vom Brett, obwohl dein Bauer auf f6 gelandet ist.' : null} />
        </RuleCard>
        <RuleCard title="Bauernumwandlung">
          <RichText className="text-[16px] mb-3" text={'Erreicht ein Bauer die **letzte Reihe**, wird er sofort in eine **Dame, einen Turm, Läufer oder Springer** derselben Farbe verwandelt. Meist wählt man die Dame – man kann also mehrere Damen haben.'} />
          <TryBoard fen="8/4P3/8/8/8/8/k7/7K w - - 0 1" prompt="Ziehe den Bauern nach e8 und wähle eine Figur." accept={(m) => m.promotion ? `Umgewandelt in: ${NAME[m.promotion]}. ${m.promotion === 'q' ? 'Die beste Wahl in fast allen Fällen.' : 'Erlaubt – meistens ist aber die Dame am stärksten.'}` : null} />
        </RuleCard>
        <RuleCard title="Remis (unentschieden)">
          <RichText className="text-[16px]" text={'Eine Partie endet unentschieden bei:\n• **Patt** – kein erlaubter Zug, aber kein Schach,\n• **dreifacher Stellungswiederholung** – dieselbe Stellung kommt dreimal vor,\n• der **50-Züge-Regel** – 50 Züge lang kein Bauernzug und kein Schlagen,\n• **zu wenig Material** – z. B. nur noch zwei Könige oder König und Läufer gegen König,\n• **Einigung** – beide Spieler sind einverstanden.\n\nIn dieser App werden Patt, Wiederholung, 50-Züge-Regel und zu wenig Material automatisch erkannt.'} />
        </RuleCard>
        <RuleCard title="Wann endet eine Partie?">
          <RichText className="text-[16px]" text={'• durch **Schachmatt** (gewonnen/verloren),\n• durch **Aufgabe** – ein Spieler gibt auf,\n• durch **Remis** (siehe oben),\n• bei Partien mit Schachuhr auch durch **Zeitüberschreitung**.\n\nAm echten Brett gilt außerdem: **Berührt – geführt.** Wer eine eigene Figur absichtlich berührt, muss mit ihr ziehen.'} />
        </RuleCard>
      </div>
    </>
  );
}

/* ---------- Notation ---------- */
const NOTATION_GAME = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1', 'g8f6', 'd2d3', 'd7d6'];
function NotationSection() {
  const p = useProfile();
  const [idx, setIdx] = useState(0);
  const moves = useMemo(() => { const c = new Chess(); return NOTATION_GAME.map((m) => c.move(m)!); }, []);
  const fen = useMemo(() => { const c = new Chess(); for (let i = 0; i < idx; i++) c.move(NOTATION_GAME[i]); return c.fen(); }, [idx]);
  const lastMv = idx > 0 ? moves[idx - 1] : null;
  return (
    <>
      <PageHeader title="Schachnotation" sub="So schreibt man Züge auf – und liest sie in Büchern und Apps." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <RichText className="text-[16px] mb-4" text={'Ein Zug wird mit dem **Buchstaben der Figur** und dem **Zielfeld** notiert. Bauernzüge haben keinen Buchstaben – nur das Zielfeld.\n\nBeispiele: **Sf3** = Springer zieht nach f3. **e4** = Bauer zieht nach e4. **Lxc6** = Läufer schlägt auf c6.'} />
          <div className="overflow-x-auto">
            <table className="w-full text-[15px]">
              <thead><tr className="text-left text-muted"><th className="py-1.5 pr-3 font-semibold">Figur</th><th className="py-1.5 pr-3 font-semibold">Deutsch</th><th className="py-1.5 font-semibold">Englisch</th></tr></thead>
              <tbody>
                {([['k', 'K', 'K'], ['q', 'D', 'Q'], ['r', 'T', 'R'], ['b', 'L', 'B'], ['n', 'S', 'N'], ['p', '–', '–']] as [PieceType, string, string][]).map(([t, de, en]) => (
                  <tr key={t} className="border-t border-line"><td className="py-1.5 pr-3"><span className="inline-flex items-center gap-2"><PieceIcon color="w" type={t} size={24} />{NAME[t]}</span></td><td className="py-1.5 pr-3 font-bold">{de}</td><td className="py-1.5 text-muted">{en}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[15px]">
            {[['x', 'schlägt (Lxc6)'], ['+', 'Schach (Dh5+)'], ['#', 'Schachmatt (Dxf7#)'], ['O-O', 'kurze Rochade'], ['O-O-O', 'lange Rochade'], ['=D', 'Umwandlung in eine Dame (e8=D)'], ['e.p.', 'en passant geschlagen']].map(([a, b]) => (
              <React.Fragment key={a}><span className="font-bold tnum">{a}</span><span>{b}</span></React.Fragment>
            ))}
          </div>
          <p className="text-[14px] text-muted mt-3">Können zwei gleiche Figuren auf dasselbe Feld, kommt die Linie oder Reihe dazu: <strong>Tad1</strong> = der Turm von der a-Linie zieht nach d1.</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <h2 className="text-[19px] font-bold mb-1">Notation lesen</h2>
          <p className="text-[15px] text-muted mb-3">Tippe auf einen Zug oder blättere mit den Pfeilen.</p>
          <div className="max-w-[420px] mx-auto"><Board fen={fen} lastMove={lastMv ? [lastMv.from, lastMv.to] : null} coords={p.settings.coords} /></div>
          <div className="flex items-center justify-center gap-2 mt-3">
            <Button small kind="secondary" onClick={() => setIdx(0)} aria-label="Zum Anfang">«</Button>
            <Button small kind="secondary" onClick={() => setIdx((i) => Math.max(0, i - 1))} aria-label="Ein Zug zurück"><Icon name="left" size={18} /></Button>
            <Button small kind="secondary" onClick={() => setIdx((i) => Math.min(moves.length, i + 1))} aria-label="Ein Zug vor"><Icon name="right" size={18} /></Button>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-3 text-[16px] tnum justify-center">
            {moves.map((m, i) => (
              <button key={i} onClick={() => setIdx(i + 1)} className={cx('rounded-md px-1.5', idx === i + 1 ? 'bg-accent text-[#2b1d00] font-bold' : 'hover:bg-surface-2')}>
                {i % 2 === 0 ? `${i / 2 + 1}. ` : ''}{sanDe(m.san)}
              </button>
            ))}
          </div>
          {lastMv && <p className="text-[15px] mt-3 text-center">{lastMv.color === 'w' ? 'Weiß' : 'Schwarz'}: {lastMv.san.startsWith('O-O') ? 'Rochade' : `${NAME[lastMv.piece]} von ${lastMv.from} nach ${lastMv.to}`}.</p>}
        </Card>
      </div>
    </>
  );
}

/* ---------- Glossar ---------- */
function GlossarySection() {
  const [q, setQ] = useState('');
  const list = GLOSSARY.filter((g) => (g.term + ' ' + g.text).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <PageHeader title="Schach-Lexikon" sub={`${GLOSSARY.length} Begriffe, einfach erklärt.`} />
      <label htmlFor="glossar-suche" className="sr-only">Begriff suchen</label>
      <input id="glossar-suche" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Begriff suchen …"
        className="w-full max-w-md rounded-xl border border-line bg-surface px-4 min-h-12 text-[16px] mb-4 outline-none focus:border-brand-2" />
      <div className="grid gap-2 sm:grid-cols-2">
        {list.map((g) => (
          <Card key={g.term} className="p-4"><div className="font-bold mb-0.5">{g.term}</div><div className="text-[15px] text-muted">{g.text}</div></Card>
        ))}
        {!list.length && <p className="text-muted">Nichts gefunden.</p>}
      </div>
    </>
  );
}
