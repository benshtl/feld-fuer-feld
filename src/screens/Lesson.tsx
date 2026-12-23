import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, withTurn, isDarkSquare, EMPTY_FEN, F_KCASTLE, F_QCASTLE, F_EP, type PieceType, type Color, type Move } from '../chess/core';
import { Board, type Arrow, type MarkKind } from '../ui/Board';
import { Button, Card, Chip, Modal, Progress, Stars, PieceIcon, Confetti, cx } from '../ui/kit';
import { Icon } from '../ui/icons';
import { RichText } from '../ui/RichText';
import { lessonById, LESSONS, STAGES, nextLesson, STAGE_DONE_TEXT } from '../content/stages';
import type { Step, TapTarget, Goal, PlayGoal } from '../content/types';
import { engine } from '../chess/engineClient';
import { threatsAgainst } from '../chess/facts';
import { judgeUser, judgeOpp, goalLabel, matDiff, type Verdict } from '../content/playrules';
import { minMoves } from '../content/solver';
import { fileSquares, rankSquares } from '../content/fen';
import { navigate } from '../app/router';
import { sound } from '../app/sound';
import { updateProfile, addXp, noteTopic, noteMistake, useProfile, levelInfo, getProfile } from '../app/store';
import { nomIndef, akkDef, nomDef, NAME, sanDe } from '../chess/german';
import { setTeacherContext } from '../app/teacherContext';

type Feedback = { tone: 'good' | 'bad' | 'info'; text: string } | null;
interface StepApi {
  graded: boolean;
  complete: (firstTry: boolean) => void;
  setFeedback: (f: Feedback) => void;
  mistake: () => void;
  done: boolean;
  coords: boolean;
  dests: boolean;
  hint: boolean;
}

const ALL = (() => { const o: string[] = []; for (const f of 'abcdefgh') for (let r = 1; r <= 8; r++) o.push(f + r); return o; })();

function resolveTargets(t: TapTarget, fen?: string): string[] {
  if (Array.isArray(t)) return t;
  if (t === 'light') return ALL.filter((s) => !isDarkSquare(s));
  if (t === 'dark') return ALL.filter((s) => isDarkSquare(s));
  if ('file' in t) return fileSquares(t.file);
  if ('rank' in t) return rankSquares(t.rank);
  const c = new Chess(fen || EMPTY_FEN);
  return c.pieces().filter((p) => (p.color === 'w' ? p.type.toUpperCase() : p.type) === t.piece).map((p) => p.square);
}

function pieceColorAt(fen: string, sq: string): Color {
  return new Chess(fen).get(sq)?.color ?? 'w';
}

/* ---------- Einzelne Schritt-Arten ---------- */

const GALLERY: { t: PieceType; n: number; d: string }[] = [
  { t: 'k', n: 1, d: 'Trägt ein Kreuz. Die wichtigste Figur.' },
  { t: 'q', n: 1, d: 'Krone mit Kugeln. Die stärkste Figur.' },
  { t: 'r', n: 2, d: 'Sieht aus wie ein Burgturm.' },
  { t: 'b', n: 2, d: 'Spitzer Kopf mit schrägem Schlitz.' },
  { t: 'n', n: 2, d: 'Ein Pferdekopf.' },
  { t: 'p', n: 8, d: 'Klein und rund – davon gibt es die meisten.' },
];
const VALUES: { t: PieceType; v: string }[] = [
  { t: 'p', v: '1' }, { t: 'n', v: '3' }, { t: 'b', v: '3' }, { t: 'r', v: '5' }, { t: 'q', v: '9' }, { t: 'k', v: '–' },
];

function InfoStep({ step }: { step: Extract<Step, { t: 'info' }> }) {
  if (step.gallery) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {GALLERY.map((g) => (
          <div key={g.t} className="rounded-2xl bg-surface-2 p-3 flex gap-3 items-center">
            <div className="flex -space-x-3 shrink-0">
              <PieceIcon color="w" type={g.t} size={44} />
              <PieceIcon color="b" type={g.t} size={44} />
            </div>
            <div className="min-w-0">
              <div className="font-bold leading-tight">{NAME[g.t]} <span className="text-muted font-semibold">×{g.n}</span></div>
              <div className="text-[13px] text-muted leading-snug">{g.d}</div>
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (step.values) {
    return (
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {VALUES.map((v) => (
          <div key={v.t} className="rounded-2xl bg-surface-2 py-3 grid justify-items-center gap-1">
            <PieceIcon color="w" type={v.t} size={46} />
            <div className="text-[13px] text-muted font-semibold">{NAME[v.t]}</div>
            <div className="text-[26px] font-bold leading-none tnum">{v.v}</div>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

function infoBoard(step: Extract<Step, { t: 'info' }>) { return !step.gallery && !step.values; }

/* Board-basierter Info-Schritt (eigene Komponente, damit die Demo das Brett steuern kann) */
function InfoBoard({ step, coords }: { step: Extract<Step, { t: 'info' }>; coords: boolean }) {
  const [fen, setFen] = useState(step.fen ?? EMPTY_FEN);
  const [last, setLast] = useState<[string, string] | null>(null);
  const [playing, setPlaying] = useState(false);
  const timers = useRef<number[]>([]);
  const play = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (!step.demo || !step.fen) return;
    setFen(step.fen); setLast(null); setPlaying(true);
    const c = new Chess(step.fen);
    step.demo.forEach((m, i) => {
      timers.current.push(window.setTimeout(() => {
        const mv = c.move(m);
        if (mv) { setFen(c.fen()); setLast([mv.from, mv.to]); sound('move'); }
        if (i === step.demo!.length - 1) setPlaying(false);
      }, 800 + i * 1000));
    });
  };
  useEffect(() => { play(); return () => timers.current.forEach(clearTimeout); }, []); // eslint-disable-line
  const chess = useMemo(() => new Chess(fen), [fen]);
  const dests = useMemo(() => {
    if (!step.preview || !step.fen) return undefined;
    return new Chess(withTurn(step.fen, pieceColorAt(step.fen, step.preview))).legalTargets();
  }, [step.fen, step.preview]);
  return (
    <div className="relative">
      <Board fen={fen} coords={step.coords ?? coords} marks={step.marks} arrows={step.arrows} labels={step.labels}
        check={chess.checkSquare()} lastMove={last} dests={dests} preview={step.preview} orientation={step.orientation} />
      {step.demo && (
        <div className="mt-2 flex justify-center">
          <Button kind="ghost" small icon="play" onClick={play} disabled={playing}>{playing ? 'Läuft …' : 'Nochmal ansehen'}</Button>
        </div>
      )}
    </div>
  );
}

function ExploreStep({ step, api }: { step: Extract<Step, { t: 'explore' }>; api: StepApi }) {
  const [fen, setFen] = useState(withTurn(step.fen));
  const [last, setLast] = useState<[string, string] | null>(null);
  const [count, setCount] = useState(0);
  const chess = useMemo(() => new Chess(fen), [fen]);
  const dests = useMemo(() => chess.legalTargets(), [chess]);
  const onMove = (from: string, to: string, promotion?: PieceType) => {
    const c = new Chess(fen);
    const mv = c.move({ from, to, promotion });
    if (!mv) return;
    sound(mv.captured ? 'capture' : 'move');
    setFen(withTurn(c.fen()));
    setLast([from, to]);
    const n = count + 1;
    setCount(n);
    if (n >= step.moves && !api.done) {
      api.setFeedback({ tone: 'good', text: 'Prima! Du hast den Dreh raus.' });
      api.complete(true);
    } else if (!api.done) api.setFeedback({ tone: 'info', text: `Züge: ${n} von ${step.moves}` });
  };
  const onIllegal = (from: string) => {
    const p = chess.get(from);
    if (!p) return;
    api.setFeedback({ tone: 'bad', text: `Dorthin kann ${p.type === 'q' ? 'die' : 'der'} ${NAME[p.type]} nicht ziehen. Die Punkte zeigen dir die erlaubten Felder.` });
    sound('bad');
  };
  return (
    <Board fen={fen} interactive movable="w" dests={dests} onMove={onMove} onIllegal={onIllegal} lastMove={last}
      coords={api.coords} showDests={api.dests} check={chess.checkSquare()} isPromotion={(f, t) => chess.isPromotion(f, t)} />
  );
}

function CollectStep({ step, api, mode }: { step: Extract<Step, { t: 'stars' | 'capture' }>; api: StepApi; mode: 'stars' | 'capture' }) {
  const stars0 = mode === 'stars' ? (step as Extract<Step, { t: 'stars' }>).stars : [];
  const par = useMemo(() => minMoves(step.fen, mode, stars0), [step.fen]); // eslint-disable-line
  const [fen, setFen] = useState(withTurn(step.fen));
  const [stars, setStars] = useState<string[]>(stars0);
  const [moves, setMoves] = useState(0);
  const [illegal, setIllegal] = useState(0);
  const [last, setLast] = useState<[string, string] | null>(null);
  const [rk, setRk] = useState(0);
  const chess = useMemo(() => new Chess(fen), [fen]);
  const dests = useMemo(() => chess.legalTargets(), [chess]);
  const reset = () => { setFen(withTurn(step.fen)); setStars(stars0); setMoves(0); setIllegal(0); setLast(null); setRk((k) => k + 1); api.setFeedback(null); };
  const showDots = step.dots !== false && api.dests;

  const onMove = (from: string, to: string, promotion?: PieceType) => {
    if (api.done) return;
    const c = new Chess(fen);
    const mv = c.move({ from, to, promotion });
    if (!mv) return;
    const nf = withTurn(c.fen());
    const n = moves + 1;
    const left = stars.filter((s) => s !== to);
    const blackLeft = c.pieces().some((p) => p.color === 'b');
    if (mode === 'stars' && left.length < stars.length) sound('star'); else sound(mv.captured ? 'capture' : 'move');
    setFen(nf); setLast([from, to]); setMoves(n); setStars(left);
    const finished = mode === 'stars' ? left.length === 0 : !blackLeft;
    if (finished) {
      const perfect = par > 0 && n <= par;
      const ok = api.graded ? illegal === 0 && n <= par + 1 : illegal === 0;
      api.setFeedback({
        tone: 'good',
        text: perfect ? `Perfekt – ${n} ${n === 1 ? 'Zug' : 'Züge'}, kürzer geht es nicht!` : `Geschafft in ${n} Zügen. Es geht sogar in ${par} – probier es gern noch einmal.`,
      });
      api.complete(ok);
      sound('good');
    } else {
      api.setFeedback({ tone: 'info', text: mode === 'stars' ? `Noch ${left.length} ${left.length === 1 ? 'Stern' : 'Sterne'} · ${n} ${n === 1 ? 'Zug' : 'Züge'}` : `${n} ${n === 1 ? 'Zug' : 'Züge'} · noch ${c.pieces().filter((p) => p.color === 'b').length} zu schlagen` });
    }
  };
  const onIllegal = (from: string, to: string) => {
    const p = chess.get(from);
    if (!p) return;
    setIllegal((x) => x + 1);
    api.mistake();
    const own = chess.get(to);
    api.setFeedback({ tone: 'bad', text: own && own.color === p.color ? 'Eigene Figuren kannst du nicht schlagen oder überspringen.' : `So kann ${p.type === 'q' ? 'die' : 'der'} ${NAME[p.type]} nicht ziehen. Versuch es anders.` });
    sound('bad');
  };
  return (
    <div>
      <Board fen={fen} interactive={!api.done} movable="w" dests={dests} onMove={onMove} onIllegal={onIllegal} lastMove={last}
        stars={stars} coords={api.coords} showDests={showDots} resetKey={rk} isPromotion={(f, t) => chess.isPromotion(f, t)} />
      {(api.done ? moves > par : moves > 0) && (
        <div className="mt-2 flex justify-center"><Button kind="ghost" small icon="refresh" onClick={reset}>Nochmal von vorn</Button></div>
      )}
    </div>
  );
}

function describeSquare(sq: string, t: TapTarget, fen?: string): string {
  if (t === 'light' || t === 'dark') return `Das ist ein ${isDarkSquare(sq) ? 'dunkles' : 'helles'} Feld.`;
  if (!Array.isArray(t) && 'file' in t) return `Das ist ${sq} – es liegt auf der ${sq[0]}-Linie.`;
  if (!Array.isArray(t) && 'rank' in t) return `Das ist ${sq} – es liegt auf der ${sq[1]}. Reihe.`;
  if (!Array.isArray(t) && 'piece' in t) {
    const p = new Chess(fen || EMPTY_FEN).get(sq);
    if (!p) return 'Auf diesem Feld steht keine Figur.';
    const wantWhite = t.piece === t.piece.toUpperCase();
    const sameType = p.type === t.piece.toLowerCase();
    if (sameType && (p.color === 'w') !== wantWhite) return `Richtige Figur – aber die ${p.color === 'w' ? 'weiße' : 'schwarze'}. Gesucht ist die ${wantWhite ? 'weiße' : 'schwarze'}.`;
    return `Das ist ${nomIndef(p.type)}.`;
  }
  return `Das ist ${sq}.`;
}

function TapStep({ step, api }: { step: Extract<Step, { t: 'tap' }>; api: StepApi }) {
  const targets = useMemo(() => resolveTargets(step.targets, step.fen), [step]);
  const [mistakes, setMistakes] = useState(0);
  const [flash, setFlash] = useState<{ square: string; kind: 'good' | 'bad'; n: number } | null>(null);
  const [found, setFound] = useState<string[]>([]);
  const onTap = (sq: string) => {
    if (api.done) return;
    if (step.all && found.includes(sq)) return;
    if (targets.includes(sq)) {
      const now = [...found, sq];
      setFound(now);
      setFlash({ square: sq, kind: 'good', n: Date.now() });
      if (step.all && now.length < targets.length) {
        const left = targets.length - now.length;
        api.setFeedback({ tone: 'good', text: `Richtig! Noch ${left} ${left === 1 ? 'Feld' : 'Felder'}.` });
        sound('tap');
        return;
      }
      api.setFeedback({ tone: 'good', text: step.all ? (mistakes ? 'Alle gefunden!' : 'Alle gefunden – fehlerfrei!') : mistakes ? 'Jetzt stimmt es!' : 'Richtig!' });
      api.complete(mistakes === 0);
      sound('good');
    } else {
      setMistakes((m) => m + 1);
      api.mistake();
      setFlash({ square: sq, kind: 'bad', n: Date.now() });
      api.setFeedback({ tone: 'bad', text: describeSquare(sq, step.targets, step.fen) + ' Versuch es noch einmal.' });
      sound('bad');
    }
  };
  const marks: Record<string, MarkKind> = { ...(step.marks || {}) };
  for (const f of found) marks[f] = 'found';
  return <Board fen={step.fen ?? EMPTY_FEN} onSquareTap={onTap} coords={step.coords ?? api.coords} marks={marks} flash={flash} orientation={step.orientation} />;
}

function FindStep({ step, api }: { step: Extract<Step, { t: 'find' }>; api: StepApi }) {
  const [idx, setIdx] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrongHere, setWrongHere] = useState(0);
  const [flash, setFlash] = useState<{ square: string; kind: 'good' | 'bad'; n: number } | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const target = step.seq[Math.min(idx, step.seq.length - 1)];
  const onTap = (sq: string) => {
    if (api.done) return;
    if (sq === target) {
      setFlash({ square: sq, kind: 'good', n: Date.now() });
      setDone((d) => [...d, sq]);
      setWrongHere(0);
      if (idx + 1 >= step.seq.length) {
        api.setFeedback({ tone: 'good', text: mistakes ? `Geschafft! ${mistakes} ${mistakes === 1 ? 'kleiner Fehler' : 'kleine Fehler'} – beim nächsten Mal klappt es noch sicherer.` : 'Alle Felder gefunden – fehlerfrei!' });
        api.complete(mistakes === 0);
        sound('good');
      } else {
        api.setFeedback({ tone: 'good', text: `Richtig, das ist ${sq}.` });
        sound('tap');
      }
      setIdx((i) => i + 1);
    } else {
      setMistakes((m) => m + 1);
      setWrongHere((w) => w + 1);
      api.mistake();
      setFlash({ square: sq, kind: 'bad', n: Date.now() });
      api.setFeedback({ tone: 'bad', text: `Das war ${sq}. Gesucht ist ${target}: Buchstabe ${target[0]} unten, Zahl ${target[1]} links.` });
      sound('bad');
    }
  };
  const marks: Record<string, MarkKind> = {};
  for (const d of done) marks[d] = 'found';
  if (!api.done && wrongHere >= 2) { for (const s of fileSquares(target[0])) marks[s] = 'zone'; for (const s of rankSquares(+target[1])) marks[s] = 'zone'; }
  return (
    <div>
      <div className="mb-3 flex items-center justify-center gap-3">
        <span className="text-muted text-[15px]">Tippe auf</span>
        <span className="text-[34px] font-bold leading-none tnum text-brand-2 dark:text-accent">{api.done ? '✓' : target}</span>
        <span className="text-muted text-[14px] tnum">{Math.min(idx + 1, step.seq.length)}/{step.seq.length}</span>
      </div>
      <Board fen={step.fen ?? EMPTY_FEN} onSquareTap={onTap} coords={step.coords ?? true} marks={marks} flash={flash} />
    </div>
  );
}

function SelectStep({ step, api }: { step: Extract<Step, { t: 'select' }>; api: StepApi }) {
  const answer = useMemo(() => new Chess(withTurn(step.fen, pieceColorAt(step.fen, step.piece))).moves(step.piece).map((m) => m.to), [step]);
  const [picked, setPicked] = useState<string[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [result, setResult] = useState<{ missing: string[]; wrong: string[] } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const toggle = (sq: string) => {
    if (api.done || sq === step.piece) return;
    setResult(null);
    sound('tap');
    setPicked((p) => (p.includes(sq) ? p.filter((x) => x !== sq) : [...p, sq]));
  };
  const check = () => {
    const missing = answer.filter((s) => !picked.includes(s));
    const wrong = picked.filter((s) => !answer.includes(s));
    const n = attempts + 1;
    setAttempts(n);
    if (!missing.length && !wrong.length) {
      api.setFeedback({ tone: 'good', text: `Richtig! Genau diese ${answer.length} Felder.` });
      api.complete(n === 1);
      sound('good');
    } else {
      api.mistake();
      setResult({ missing, wrong });
      const parts: string[] = [];
      if (missing.length) parts.push(`${missing.length} ${missing.length === 1 ? 'Feld fehlt' : 'Felder fehlen'}`);
      if (wrong.length) parts.push(`${wrong.length} ${wrong.length === 1 ? 'Feld ist' : 'Felder sind'} falsch (rot)`);
      api.setFeedback({ tone: 'bad', text: `Fast! ${parts.join(', ')}. Verbessere deine Auswahl und prüfe nochmal.` });
      sound('bad');
    }
  };
  const reveal = () => {
    setRevealed(true);
    setPicked(answer);
    api.setFeedback({ tone: 'info', text: `So sieht es aus: ${answer.length} Felder. Schau sie dir in Ruhe an.` });
    api.complete(false);
  };
  const marks: Record<string, MarkKind> = { [step.piece]: 'sel' };
  for (const s of picked) marks[s] = api.done ? 'found' : 'picked';
  if (result) for (const s of result.wrong) marks[s] = 'bad';
  return (
    <div>
      <Board fen={step.fen} onSquareTap={toggle} coords={step.coords ?? api.coords} marks={marks} />
      {!api.done && (
        <div className="mt-3 flex gap-2 justify-center">
          <Button onClick={check} disabled={!picked.length} icon="check">Prüfen</Button>
          {attempts >= 2 && !revealed && <Button kind="secondary" onClick={reveal} icon="eye">Lösung zeigen</Button>}
        </div>
      )}
    </div>
  );
}

function QuizBoard({ step, coords }: { step: Extract<Step, { t: 'quiz' }>; coords: boolean }) {
  const chess = useMemo(() => new Chess(step.fen!), [step.fen]);
  return <Board fen={step.fen!} coords={step.coords ?? coords} marks={step.marks} arrows={step.arrows} check={chess.checkSquare()} orientation={step.orientation} />;
}

function QuizOptions({ step, api }: { step: Extract<Step, { t: 'quiz' }>; api: StepApi }) {
  const [wrong, setWrong] = useState<number[]>([]);
  const [right, setRight] = useState(false);
  const [shake, setShake] = useState(-1);
  const pick = (i: number) => {
    if (right || wrong.includes(i)) return;
    if (i === step.answer) {
      setRight(true);
      api.setFeedback({ tone: 'good', text: step.explain });
      api.complete(wrong.length === 0);
      sound('good');
    } else {
      setWrong((w) => [...w, i]);
      setShake(i);
      api.mistake();
      api.setFeedback({ tone: 'bad', text: step.why?.[i] || 'Leider nicht ganz. Überleg noch einmal.' });
      sound('bad');
      setTimeout(() => setShake(-1), 400);
    }
  };
  return (
    <div className="grid gap-2 mt-3" role="list">
      {step.options.map((o, i) => {
        const isRight = right && i === step.answer, isWrong = wrong.includes(i);
        return (
          <button key={i} onClick={() => pick(i)} disabled={right || isWrong}
            className={cx('text-left min-h-12 px-4 py-3 rounded-xl border-2 font-semibold transition-colors flex items-center gap-3',
              isRight ? 'border-good bg-good-soft text-ink' : isWrong ? 'border-bad/60 bg-bad-soft text-muted' : 'border-line bg-surface hover:border-brand-2',
              shake === i && 'shake')}>
            <span className={cx('size-7 rounded-full grid place-items-center text-[13px] font-bold shrink-0',
              isRight ? 'bg-good text-white' : isWrong ? 'bg-bad text-white' : 'bg-surface-2 text-muted')}>
              {isRight ? <Icon name="check" size={16} /> : isWrong ? <Icon name="x" size={16} /> : String.fromCharCode(65 + i)}
            </span>
            <span>{o}</span>
          </button>
        );
      })}
    </div>
  );
}

const GOAL_WRONG: Partial<Record<Goal, string>> = {
  check: 'Dieser Zug greift den König nicht an. Suche ein Feld, von dem aus deine Figur den König bedroht.',
  'escape-king': 'Das rettet den König auch – gesucht war aber: den König **wegziehen**.',
  'escape-capture': 'Das rettet den König auch – gesucht war aber: den Angreifer **schlagen**.',
  'escape-block': 'Das rettet den König auch – gesucht war aber: eine Figur **dazwischenstellen**.',
  castle: 'Das war keine Rochade. Tippe auf den König und dann auf das Feld **zwei Felder** daneben.',
  'castle-k': 'Das war nicht die kurze Rochade. Tippe auf den König und dann auf **g1**.',
  'castle-q': 'Das war nicht die lange Rochade. Tippe auf den König und dann auf **c1**.',
  ep: 'Das war kein Schlag en passant. Dein Bauer zieht schräg auf das Feld, das der gegnerische Bauer **übersprungen** hat.',
  'promote-q': 'Gesucht war die **Dame** – die stärkste Figur.',
  'promote-n': 'Mit dieser Figur gewinnst du hier nichts. Welche Figur greift von d8 aus König **und** Dame an?',
  'stop-mate': 'Vorsicht – danach kann dein Gegner **sofort mattsetzen**. Welches Feld oder welche Linie musst du absichern?',
};

function mateInOne(c: Chess): string | null {
  for (const m of c.moves()) {
    c.move(m.uci);
    const mate = c.isCheckmate();
    c.undo();
    if (mate) return m.san;
  }
  return null;
}

function goalMet(goal: Goal, mv: Move, after: Chess): boolean {
  switch (goal) {
    case 'check': return after.inCheck();
    case 'mate': return after.isCheckmate();
    case 'escape': return true;
    case 'escape-king': return mv.piece === 'k';
    case 'escape-capture': return !!mv.captured;
    case 'escape-block': return mv.piece !== 'k' && !mv.captured;
    case 'castle': return !!(mv.flags & (F_KCASTLE | F_QCASTLE));
    case 'castle-k': return !!(mv.flags & F_KCASTLE);
    case 'castle-q': return !!(mv.flags & F_QCASTLE);
    case 'ep': return !!(mv.flags & F_EP);
    case 'promote': return !!mv.promotion;
    case 'promote-q': return mv.promotion === 'q';
    case 'promote-n': return mv.promotion === 'n';
    case 'safe': return threatsAgainst(after, mv.color).every((t) => !t.hanging);
    case 'stop-mate': return !after.isCheckmate() && mateInOne(after) === null;
  }
}

function wrongText(goal: Goal | undefined, mv: Move, after: Chess): string {
  if (goal === 'mate') {
    if (after.isStalemate()) return 'Oh nein – **Patt**! Der König hat keinen Zug, steht aber nicht im Schach. Das wäre nur remis. Versuch es noch einmal.';
    if (after.inCheck()) return 'Schach – aber kein Matt: Der König kann sich noch retten. Versuch es noch einmal.';
    return 'Kein Schach. Ein Matt beginnt immer mit einem Angriff auf den König.';
  }
  if (goal === 'promote-q' && mv.promotion) return `Umgewandelt in: ${NAME[mv.promotion]}. ${GOAL_WRONG['promote-q']}`;
  if (goal === 'safe') {
    const t = threatsAgainst(after, mv.color).find((x) => x.hanging);
    if (t) return `Danach steht ${nomDef(t.type)} auf **${t.square}** noch gefährdet. ${t.defenders.length ? 'Er wird von einer billigeren Figur angegriffen – Deckung allein reicht hier nicht.' : 'Niemand deckt ihn.'} Versuch es noch einmal.`.replace(/Er wird|ihn\./g, (m) => t.type === 'q' ? (m === 'Er wird' ? 'Sie wird' : 'sie.') : m);
  }
  return (goal && GOAL_WRONG[goal]) || 'Das ist ein erlaubter Zug, aber nicht die Lösung. Versuch es noch einmal.';
}

function MoveStep({ step, api }: { step: Extract<Step, { t: 'move' }>; api: StepApi }) {
  const start = step.fen;
  const [fen, setFen] = useState(start);
  const [last, setLast] = useState<[string, string] | null>(step.lastMove ?? null);
  const [tries, setTries] = useState(0);
  const [rk, setRk] = useState(0);
  const [busy, setBusy] = useState(false);
  const chess = useMemo(() => new Chess(fen), [fen]);
  const dests = useMemo(() => {
    const all = chess.legalTargets();
    if (!step.only) return all;
    return new Map([...all].filter(([k]) => step.only!.includes(k)));
  }, [chess, step.only]);
  const onMove = (from: string, to: string, promotion?: PieceType) => {
    if (api.done) return;
    const c = new Chess(fen);
    const mv = c.move({ from, to, promotion });
    if (!mv) return;
    sound(c.inCheck() ? 'check' : mv.captured ? 'capture' : 'move');
    setFen(c.fen()); setLast([from, to]);
    const uci = mv.uci;
    const accepted = (step.accept ?? []).includes(uci) || (step.accept ?? []).includes(uci.slice(0, 4)) || (!!step.goal && goalMet(step.goal, mv, c));
    if (accepted) {
      api.setFeedback({ tone: 'good', text: step.success });
      api.complete(tries === 0);
      setTimeout(() => sound('good'), 150);
    } else {
      setTries((t) => t + 1);
      api.mistake();
      api.setFeedback({ tone: 'bad', text: step.wrong?.[uci] || wrongText(step.goal, mv, c) });
      setTimeout(() => sound('bad'), 150);
      setBusy(true);
      setTimeout(() => { setFen(start); setLast(step.lastMove ?? null); setRk((k) => k + 1); setBusy(false); }, 1500);
    }
  };
  return (
    <Board fen={fen} interactive={!api.done && !busy} movable={new Chess(start).turnColor()} dests={dests} onMove={onMove} lastMove={last}
      arrows={api.done ? undefined : step.arrows} marks={step.marks} coords={api.coords} showDests={step.dots !== false && api.dests}
      resetKey={rk} isPromotion={(f, t) => chess.isPromotion(f, t)} check={chess.checkSquare()}
      mated={chess.status().reason === 'matt' ? chess.checkSquare() : null} orientation={step.orientation} />
  );
}

function PlaceStep({ step, api }: { step: Extract<Step, { t: 'place' }>; api: StepApi }) {
  const [placed, setPlaced] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [flash, setFlash] = useState<{ square: string; kind: 'good' | 'bad'; n: number } | null>(null);
  const fen = useMemo(() => {
    const c = new Chess(step.fen);
    const parts = c.fen().split(' ');
    const grid: string[][] = parts[0].split('/').map((row) => { const out: string[] = []; for (const ch of row) { if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) out.push(''); else out.push(ch); } return out; });
    for (const sq of placed) grid[8 - +sq[1]][sq.charCodeAt(0) - 97] = step.piece;
    const rows = grid.map((r) => { let s = '', e = 0; for (const ch of r) { if (!ch) e++; else { if (e) { s += e; e = 0; } s += ch; } } return s + (e ? e : ''); });
    return `${rows.join('/')} w - - 0 1`;
  }, [placed, step]);
  const onTap = (sq: string) => {
    if (api.done) return;
    if (step.squares.includes(sq) && !placed.includes(sq)) {
      const next = step.all ? step.squares : [...placed, sq];
      setPlaced(next);
      setFlash({ square: sq, kind: 'good', n: Date.now() });
      sound('tap');
      if (next.length >= step.squares.length) {
        api.setFeedback({ tone: 'good', text: 'Richtig platziert!' });
        api.complete(mistakes === 0);
        sound('good');
      } else api.setFeedback({ tone: 'good', text: `Gut! Noch ${step.squares.length - next.length}.` });
    } else {
      setMistakes((m) => m + 1);
      api.mistake();
      setFlash({ square: sq, kind: 'bad', n: Date.now() });
      const occupied = new Chess(fen).get(sq);
      api.setFeedback({ tone: 'bad', text: occupied ? 'Dort steht schon eine Figur.' : `Nicht ganz – ${akkDef(step.piece.toLowerCase() as PieceType)} gehört woanders hin.${step.hint ? ' ' + step.hint : ''}` });
      sound('bad');
    }
  };
  return <Board fen={fen} onSquareTap={onTap} coords={api.coords} flash={flash} />;
}

/* ---------- Geführte Zugfolge ---------- */

function moverAt(startTurn: Color, ply: number): Color { return ply % 2 === 0 ? startTurn : startTurn === 'w' ? 'b' : 'w'; }
function sameMove(played: string, expected: string) { return played === expected || (expected.length === 4 && played.slice(0, 4) === expected); }

function LineStep({ step, api }: { step: Extract<Step, { t: 'line' }>; api: StepApi }) {
  const startTurn = useMemo(() => new Chess(step.fen).turnColor(), [step.fen]);
  const side: Color = step.side ?? startTurn;
  const [ply, setPly] = useState(0);
  const [fen, setFen] = useState(step.fen);
  const [last, setLast] = useState<[string, string] | null>(null);
  const [busy, setBusy] = useState(false);
  const [rk, setRk] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [shown, setShown] = useState(false);
  const timers = useRef<number[]>([]);
  const chess = useMemo(() => new Chess(fen), [fen]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = (text: string) => {
    api.setFeedback({ tone: 'good', text });
    api.complete(mistakes === 0 && !shown);
    setTimeout(() => sound('good'), 200);
  };

  // Gegnerzüge automatisch ausführen
  const autoplay = (fromFen: string, fromPly: number, prevNote?: string) => {
    if (fromPly >= step.moves.length || moverAt(startTurn, fromPly) === side) return;
    setBusy(true);
    timers.current.push(window.setTimeout(() => {
      const c = new Chess(fromFen);
      const mv = c.move(step.moves[fromPly]);
      if (!mv) { setBusy(false); return; }
      sound(c.inCheck() ? 'check' : mv.captured ? 'capture' : 'move');
      const nf = c.fen();
      setFen(nf); setLast([mv.from, mv.to]); setPly(fromPly + 1); setBusy(false);
      const note = step.notes?.[fromPly];
      const text = [prevNote, note ? `**${sanDe(mv.san)}** – ${note}` : `Antwort: **${sanDe(mv.san)}**.`].filter(Boolean).join('\n\n');
      if (fromPly + 1 >= step.moves.length) finish([text, step.success].join('\n\n'));
      else { api.setFeedback({ tone: 'info', text }); autoplay(nf, fromPly + 1); }
    }, prevNote ? 900 : 700));
  };
  useEffect(() => { autoplay(step.fen, 0); }, []); // eslint-disable-line

  const expected = step.moves[ply];
  const onMove = (from: string, to: string, promotion?: PieceType) => {
    if (api.done || busy || ply >= step.moves.length) return;
    const c = new Chess(fen);
    const mv = c.move({ from, to, promotion });
    if (!mv) return;
    const final = ply === step.moves.length - 1;
    const ok = sameMove(mv.uci, expected) || (final && !!step.last && goalMet(step.last, mv, c));
    sound(c.inCheck() ? 'check' : mv.captured ? 'capture' : 'move');
    setFen(c.fen()); setLast([from, to]);
    if (ok) {
      setShown(false);
      const note = step.notes?.[ply];
      const text = note ? `**${sanDe(mv.san)}** – ${note}` : `**${sanDe(mv.san)}** – richtig!`;
      if (final) { finish([note ? text : '', step.success].filter(Boolean).join('\n\n')); setPly(ply + 1); return; }
      api.setFeedback({ tone: 'good', text });
      setPly(ply + 1);
      autoplay(c.fen(), ply + 1, text);
    } else {
      setMistakes((m) => m + 1);
      api.mistake();
      const generic = final && step.last ? wrongText(step.last, mv, c)
        : `**${sanDe(mv.san)}** ist erlaubt, passt hier aber nicht zum Plan. ${step.hint ? 'Schau dir den Tipp an.' : 'Versuch es noch einmal.'}`;
      api.setFeedback({ tone: 'bad', text: step.wrong?.[mv.uci] || generic });
      setTimeout(() => sound('bad'), 150);
      setBusy(true);
      const back = fen;
      timers.current.push(window.setTimeout(() => { setFen(back); setLast(null); setRk((k) => k + 1); setBusy(false); }, 1300));
    }
  };

  const yourTurn = !api.done && !busy && ply < step.moves.length && moverAt(startTurn, ply) === side;
  const arrows = [...(ply === 0 && step.arrows ? step.arrows : []), ...(yourTurn && (shown || api.hint) && expected && (shown || !step.hint) ? [{ from: expected.slice(0, 2), to: expected.slice(2, 4), color: 'blue' as const }] : [])];
  const userPlies = step.moves.filter((_, k) => moverAt(startTurn, k) === side).length;
  const userDone = step.moves.slice(0, ply).filter((_, k) => moverAt(startTurn, k) === side).length;
  return (
    <div>
      <Board fen={fen} orientation={step.orientation ?? side} interactive={yourTurn} movable={side} dests={chess.legalTargets()} onMove={onMove}
        lastMove={last} arrows={arrows.length ? arrows : undefined} marks={ply === 0 ? step.marks : undefined} coords={api.coords} showDests={api.dests}
        resetKey={rk} isPromotion={(f, t) => chess.isPromotion(f, t)} check={chess.checkSquare()}
        mated={chess.status().reason === 'matt' ? chess.checkSquare() : null} />
      <div className="mt-2 px-3 sm:px-1 flex items-center justify-between gap-2 text-[14px] text-muted min-h-9">
        <span className="tnum">{api.done ? 'Zugfolge geschafft' : busy && moverAt(startTurn, ply) !== side ? 'Der Gegner antwortet …' : `Dein Zug · ${Math.min(userDone + 1, userPlies)} von ${userPlies}`}</span>
        {!api.done && mistakes > 0 && !shown && <Button kind="ghost" small icon="eye" onClick={() => { setShown(true); api.mistake(); }}>Zug zeigen</Button>}
      </div>
    </div>
  );
}

/* ---------- Spielaufgabe gegen den Computer ---------- */

function PlayStep({ step, api }: { step: Extract<Step, { t: 'play' }>; api: StepApi }) {
  const user = useMemo(() => new Chess(step.fen).turnColor(), [step.fen]);
  const startDiff = useMemo(() => matDiff(new Chess(step.fen), user), [step.fen, user]);
  const [moves, setMoves] = useState<string[]>([]);
  const [last, setLast] = useState<[string, string] | null>(null);
  const [state, setState] = useState<'play' | 'won' | 'lost'>('play');
  const [thinking, setThinking] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [helped, setHelped] = useState(false);
  const [suggest, setSuggest] = useState<string | null>(null);
  const [rk, setRk] = useState(0);
  const gen = useRef(0);
  const fen = useMemo(() => { const c = new Chess(step.fen); for (const m of moves) c.move(m); return c.fen(); }, [moves, step.fen]);
  const chess = useMemo(() => new Chess(fen), [fen]);
  const userMoves = Math.ceil(moves.length / 2);
  const goal = step.goal;
  const limit = step.limit;

  useEffect(() => { api.setFeedback({ tone: 'info', text: goalLabel(goal, limit) }); return () => { gen.current++; }; }, []); // eslint-disable-line

  const lose = (text: string) => {
    setState('lost');
    setAttempts((a) => a + 1);
    api.mistake();
    api.setFeedback({ tone: 'bad', text: text + ' Tippe auf „Nochmal“ und versuch es erneut.' });
    setTimeout(() => sound('bad'), 200);
  };
  const win = (text?: string) => {
    setState('won');
    api.setFeedback({ tone: 'good', text: text ? `${text}\n\n${step.success}` : step.success });
    api.complete(attempts === 0 && !helped);
    setTimeout(() => sound('good'), 250);
  };
  const restart = () => {
    gen.current++;
    setMoves([]); setLast(null); setState('play'); setThinking(false); setSuggest(null); setRk((k) => k + 1);
    api.setFeedback({ tone: 'info', text: goalLabel(goal, limit) });
  };

  const apply = (v: Verdict): boolean => {
    if (!v) return false;
    if (v.kind === 'win') win(v.text); else lose(v.text ?? '');
    return true;
  };
  const checkAfterUser = (c: Chess, mv: Move) => apply(judgeUser(c, mv, goal, user, startDiff));
  const checkAfterOpp = (c: Chess, mv: Move, n: number) => apply(judgeOpp(c, mv, goal, user, startDiff, n, limit));

  const onMove = (from: string, to: string, promotion?: PieceType) => {
    if (state !== 'play' || thinking) return;
    const c = new Chess(fen);
    const mv = c.move({ from, to, promotion });
    if (!mv) return;
    sound(c.inCheck() ? 'check' : mv.captured ? 'capture' : 'move');
    const list = [...moves, mv.uci];
    setMoves(list); setLast([from, to]); setSuggest(null);
    const n = Math.ceil(list.length / 2);
    if (checkAfterUser(c, mv)) return;
    if (state === 'play') api.setFeedback({ tone: 'info', text: `${goalLabel(goal, limit)} · Zug ${n}${limit && goal !== 'hold' ? ` von ${limit}` : ''}` });
    setThinking(true);
    const my = ++gen.current;
    const t0 = Date.now();
    engine.bestMove(step.fen, list, step.level ?? 4).then((r) => {
      const res = r as { uci: string };
      const wait = Math.max(0, 450 - (Date.now() - t0));
      setTimeout(() => {
        if (gen.current !== my) return;
        setThinking(false);
        if (!res.uci) return;
        const c2 = new Chess(step.fen);
        for (const m of list) c2.move(m);
        const om = c2.move(res.uci);
        if (!om) return;
        sound(c2.inCheck() ? 'check' : om.captured ? 'capture' : 'move');
        setMoves([...list, om.uci]); setLast([om.from, om.to]);
        checkAfterOpp(c2, om, n);
      }, wait);
    }).catch(() => { if (gen.current === my) setThinking(false); });
  };

  const askSuggestion = () => {
    setHelped(true);
    api.mistake();
    engine.analyse(fen, [], 700).then((r) => {
      const res = r as { best: string };
      if (res.best) setSuggest(res.best);
    }).catch(() => {});
  };

  return (
    <div>
      <Board fen={fen} orientation={step.orientation ?? user} interactive={state === 'play' && !thinking} movable={user}
        dests={chess.legalTargets()} onMove={onMove} lastMove={last} coords={api.coords} showDests={api.dests}
        marks={moves.length === 0 ? step.marks : undefined} resetKey={rk}
        arrows={suggest && state === 'play' ? [{ from: suggest.slice(0, 2), to: suggest.slice(2, 4), color: 'blue' }] : undefined}
        isPromotion={(f, t) => chess.isPromotion(f, t)} check={chess.checkSquare()}
        mated={chess.status().reason === 'matt' ? chess.checkSquare() : null} />
      <div className="mt-2 px-3 sm:px-1 flex items-center justify-between gap-2 text-[14px] text-muted min-h-9">
        <span className="tnum">{state === 'won' ? 'Geschafft!' : state === 'lost' ? 'Nicht geschafft' : thinking ? 'Der Computer überlegt …' : `Zug ${userMoves + 1}${limit && goal !== 'hold' ? ` von ${limit}` : ''}`}</span>
        <span className="flex gap-1">
          {state === 'play' && !thinking && <Button kind="ghost" small icon="bulb" onClick={askSuggestion}>Zugvorschlag</Button>}
          {(state === 'lost' || (state === 'play' && moves.length > 0)) && <Button kind={state === 'lost' ? 'primary' : 'ghost'} small icon="refresh" onClick={restart}>Nochmal</Button>}
        </span>
      </div>
    </div>
  );
}

/* ---------- Lektion ---------- */

interface Result { graded: boolean; firstTry: boolean }

export function LessonScreen({ id }: { id: string }) {
  const lesson = lessonById(id);
  const profile = useProfile();
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [hint, setHint] = useState(false);
  const [exit, setExit] = useState(false);
  const [summary, setSummary] = useState<null | { stars: number; xp: number; first: number; graded: number; stageDone: boolean }>(null);
  const results = useRef<Record<number, Result>>({});
  const stepFirst = useRef(true);
  const [confetti, setConfetti] = useState(0);

  useEffect(() => { setI(0); setDone(false); setFeedback(null); setSummary(null); results.current = {}; }, [id]);

  // Lehrer kennt die aktuelle Übung
  useEffect(() => {
    if (!lesson) return;
    const st = lesson.steps[i];
    if (!st) return;
    const fen = 'fen' in st && st.fen ? st.fen : undefined;
    setTeacherContext({ kind: 'lektion', title: `Lektion ${lesson.stage}.${lesson.n}: ${lesson.title}`, fen, task: 'text' in st ? st.text : undefined });
  }, [i, lesson]);

  if (!lesson) {
    return (
      <div className="p-6 max-w-lg mx-auto">
        <p className="mb-4">Diese Lektion gibt es nicht.</p>
        <Button onClick={() => navigate('lernpfad')}>Zum Lernpfad</Button>
      </div>
    );
  }

  const step = lesson.steps[i];
  const checkIdx = lesson.steps.findIndex((s) => s.t === 'check');
  const graded = checkIdx >= 0 && i > checkIdx;
  const needsAction = !['info', 'check'].includes(step.t);
  const canGo = !needsAction || done;
  const s = profile.settings;

  const api: StepApi = {
    graded, done, coords: s.coords, dests: s.dests, hint,
    complete: (firstTry: boolean) => {
      if (done) return;
      results.current[i] = { graded, firstTry: firstTry && stepFirst.current && !hint };
      setDone(true);
    },
    setFeedback,
    mistake: () => { stepFirst.current = false; },
  };

  const go = (to: number) => {
    setI(to); setDone(false); setFeedback(null); setHint(false); stepFirst.current = true;
    try { window.scrollTo({ top: 0 }); } catch { /* egal */ }
  };

  const finish = () => {
    const res = Object.values(results.current);
    const g = res.filter((r) => r.graded);
    const first = g.filter((r) => r.firstTry).length;
    const ratio = g.length ? first / g.length : 1;
    const stars = ratio >= 0.999 ? 3 : ratio >= 0.6 ? 2 : 1;
    let xp = 0;
    let stageDone = false;
    updateProfile((p) => {
      const prev = p.lessons[lesson.id];
      xp = !prev?.done ? 20 + stars * 10 : 5 + Math.max(0, stars - (prev.stars || 0)) * 10;
      p.lessons[lesson.id] = {
        done: true, stars: Math.max(prev?.stars ?? 0, stars), runs: (prev?.runs ?? 0) + 1, lastAt: Date.now(),
        firstTry: first, graded: g.length,
      };
      for (const r of res) noteTopic(p, lesson.topic, r.firstTry);
      const mistakesHere = res.filter((r) => !r.firstTry).length;
      for (let k = 0; k < mistakesHere; k++) noteMistake(p, 'lektion:' + lesson.topic);
      const stageLessons = LESSONS.filter((l) => l.stage === lesson.stage);
      if (!prev?.done && stageLessons.every((l) => p.lessons[l.id]?.done)) { stageDone = true; xp += 50; }
      addXp(p, xp);
    });
    setSummary({ stars, xp, first, graded: g.length, stageDone });
    sound(stageDone || stars === 3 ? 'win' : 'good');
    if (stageDone || stars === 3) setConfetti((c) => c + 1);
  };

  const next = () => { if (i + 1 < lesson.steps.length) go(i + 1); else finish(); };

  if (summary) return <LessonSummary lessonId={lesson.id} summary={summary} confetti={confetti} onRepeat={() => { setSummary(null); results.current = {}; go(0); }} />;

  const hasBoard = (step.t === 'info' && infoBoard(step) && !!step.fen) || (step.t === 'quiz' && !!step.fen) ||
    ['explore', 'stars', 'capture', 'tap', 'find', 'select', 'move', 'place', 'line', 'play'].includes(step.t);
  const hintText = 'hint' in step ? step.hint : undefined;
  const pct = (i + (canGo ? 1 : 0)) / lesson.steps.length;

  const board = (() => {
    switch (step.t) {
      case 'info': return step.fen && infoBoard(step) ? <InfoBoard key={i} step={step} coords={s.coords} /> : null;
      case 'explore': return <ExploreStep key={i} step={step} api={api} />;
      case 'stars': return <CollectStep key={i} step={step} api={api} mode="stars" />;
      case 'capture': return <CollectStep key={i} step={step} api={api} mode="capture" />;
      case 'tap': return <TapStep key={i} step={step} api={api} />;
      case 'find': return <FindStep key={i} step={step} api={api} />;
      case 'select': return <SelectStep key={i} step={step} api={api} />;
      case 'quiz': return step.fen ? <QuizBoard key={i} step={step} coords={s.coords} /> : null;
      case 'move': return <MoveStep key={i} step={step} api={api} />;
      case 'place': return <PlaceStep key={i} step={step} api={api} />;
      case 'line': return <LineStep key={i} step={step} api={api} />;
      case 'play': return <PlayStep key={i} step={step} api={api} />;
      default: return null;
    }
  })();

  const gradedCount = checkIdx >= 0 ? lesson.steps.length - checkIdx - 1 : 0;

  return (
    <div className="min-h-full flex flex-col">
      <header className="sticky top-0 z-20 bg-bg/95 backdrop-blur border-b border-line">
        <div className="max-w-6xl mx-auto px-3 sm:px-5 h-14 flex items-center gap-3">
          <button className="size-10 -ml-1 grid place-items-center rounded-xl hover:bg-surface-2" aria-label="Lektion verlassen" onClick={() => setExit(true)}>
            <Icon name="x" />
          </button>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] text-muted leading-tight truncate">Lektion {lesson.stage}.{lesson.n} · {lesson.title}</div>
            <Progress value={pct} className="mt-1" label="Fortschritt in der Lektion" />
          </div>
          <span className="text-[13px] text-muted tnum shrink-0">{i + 1}/{lesson.steps.length}</span>
        </div>
      </header>

      <main className={cx('flex-1 w-full mx-auto px-3 sm:px-5 py-4 grid gap-4', hasBoard ? 'max-w-7xl lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:items-start' : 'max-w-6xl')}>
        {hasBoard && (
          <div className="bw bw-lesson bw-edge lesson-board">
            {board}
          </div>
        )}

        <div className={cx('w-full', !hasBoard && 'max-w-2xl mx-auto')}>
          {step.t === 'check' ? (
            <Card className="p-6 text-center fade-in">
              <div className="mx-auto size-14 rounded-2xl bg-accent-soft text-[#8a5a00] dark:text-accent grid place-items-center mb-3"><Icon name="flag" size={28} /></div>
              <h2 className="text-[24px] font-bold mb-2">Lernkontrolle</h2>
              <p className="text-muted">Jetzt zeigst du, was du gelernt hast: {gradedCount} {gradedCount === 1 ? 'Aufgabe' : 'Aufgaben'}. Du darfst jede so oft versuchen, wie du willst – für deine Sterne zählt der erste Versuch.</p>
            </Card>
          ) : (
            <div className="fade-in" key={i}>
              {graded && <Chip tone="accent" className="mb-2">Lernkontrolle</Chip>}
              <RichText text={step.text} className="text-[17px] leading-relaxed" />
              {step.t === 'info' && !infoBoard(step) && <div className="mt-4"><InfoStep step={step} /></div>}
              {step.t === 'quiz' && <QuizOptions key={i} step={step} api={api} />}
            </div>
          )}

          {feedback && (
            <div role="status" aria-live="polite" className={cx('mt-4 rounded-xl px-4 py-3 flex gap-3 items-start fade-in',
              feedback.tone === 'good' ? 'bg-good-soft' : feedback.tone === 'bad' ? 'bg-bad-soft' : 'bg-surface-2')}>
              <span className={cx('mt-0.5 shrink-0', feedback.tone === 'good' ? 'text-good' : feedback.tone === 'bad' ? 'text-bad' : 'text-muted')}>
                <Icon name={feedback.tone === 'good' ? 'check' : feedback.tone === 'bad' ? 'info' : 'info'} size={20} />
              </span>
              <RichText text={feedback.text} className="text-[16px]" />
            </div>
          )}

          {hint && hintText && (
            <div className="mt-3 rounded-xl px-4 py-3 bg-info-soft text-[16px] flex gap-3 fade-in">
              <span className="text-info mt-0.5"><Icon name="bulb" size={20} /></span>
              <RichText text={hintText} />
            </div>
          )}

          <div className="sticky bottom-0 lg:static mt-5 -mx-3 px-3 sm:mx-0 sm:px-0 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] bg-linear-to-t from-bg via-bg to-transparent lg:bg-none flex gap-2">
            {i > 0 && <Button kind="secondary" onClick={() => go(i - 1)} aria-label="Zurück" className="px-3"><Icon name="left" /></Button>}
            {hintText && !done && <Button kind="secondary" icon="bulb" onClick={() => { setHint(true); stepFirst.current = false; }} disabled={hint}>Tipp</Button>}
            <Button block onClick={next} disabled={!canGo} className="flex-1">
              {i + 1 >= lesson.steps.length ? 'Lektion abschließen' : step.t === 'check' ? 'Los geht’s' : 'Weiter'}
              <Icon name="right" size={20} />
            </Button>
          </div>
        </div>
      </main>

      <Modal open={exit} onClose={() => setExit(false)} title="Lektion verlassen?"
        actions={<>
          <Button kind="secondary" onClick={() => setExit(false)}>Weiterlernen</Button>
          <Button kind="danger" onClick={() => navigate('lernpfad')}>Verlassen</Button>
        </>}>
        Dein Fortschritt in dieser Lektion geht verloren. Abgeschlossene Lektionen bleiben natürlich gespeichert.
      </Modal>
    </div>
  );
}

function LessonSummary({ lessonId, summary, confetti, onRepeat }: { lessonId: string; summary: { stars: number; xp: number; first: number; graded: number; stageDone: boolean }; confetti: number; onRepeat: () => void }) {
  const profile = useProfile();
  const lesson = lessonById(lessonId)!;
  const nxt = nextLesson((id) => !!getProfile().lessons[id]?.done);
  const lvl = levelInfo(profile.xp);
  const stage = STAGES.find((s) => s.n === lesson.stage)!;
  const titles = ['Gut gemacht!', 'Stark!', 'Hervorragend!'];
  return (
    <div className="min-h-full grid place-items-center px-4 py-10">
      <Confetti run={confetti} />
      <Card className="w-full max-w-md p-6 sm:p-8 text-center pop">
        <div className="text-[14px] text-muted mb-1">Lektion {lesson.stage}.{lesson.n} · {lesson.title}</div>
        <h1 className="text-[32px] font-bold leading-tight mb-3">{summary.stageDone ? `Stufe ${lesson.stage} geschafft!` : titles[summary.stars - 1]}</h1>
        <Stars n={summary.stars} size={44} className="justify-center mb-3" />
        <p className="text-muted mb-5">
          {summary.graded > 0 && <>Lernkontrolle: <strong className="text-ink">{summary.first} von {summary.graded}</strong> beim ersten Versuch richtig.</>}
          {summary.stars < 3 && <><br />Wiederhole die Lektion später einmal – so festigt sich das Wissen.</>}
        </p>
        {summary.stageDone && (
          <div className="rounded-2xl bg-accent-soft p-4 mb-5 text-left">
            <div className="font-bold">„{stage.title}“ abgeschlossen</div>
            <div className="text-[15px] text-muted">{STAGE_DONE_TEXT[lesson.stage] ?? 'Super gemacht!'} +50 Bonus-XP.</div>
          </div>
        )}
        <div className="rounded-2xl bg-surface-2 p-4 mb-6 text-left">
          <div className="flex justify-between items-baseline mb-2">
            <span className="font-bold text-[18px] text-good">+{summary.xp} XP</span>
            <span className="text-[14px] text-muted">{lvl.name}</span>
          </div>
          <Progress value={lvl.pct} tone="accent" label="Fortschritt zum nächsten Level" />
          {lvl.next && <div className="text-[13px] text-muted mt-1.5">Noch {lvl.toNext} XP bis „{lvl.next}“</div>}
        </div>
        <div className="grid gap-2">
          {nxt ? (
            <Button onClick={() => navigate('lektion-' + nxt.id)}>Weiter: {nxt.title}<Icon name="right" size={20} /></Button>
          ) : (
            <Button onClick={() => navigate('spielen')} icon="play">Jetzt eine Partie spielen</Button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button kind="secondary" onClick={onRepeat} icon="refresh">Wiederholen</Button>
            <Button kind="secondary" onClick={() => navigate('lernpfad')} icon="map">Lernpfad</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
