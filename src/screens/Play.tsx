import { KEY_SUFFIX } from '../variant';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, START_FEN, type Color, type PieceType, type Move } from '../chess/core';
import { Board, type Arrow, type MarkKind } from '../ui/Board';
import { Button, Card, Chip, IconButton, Modal, PieceIcon, Progress, Segmented, Toggle, Confetti, cx } from '../ui/kit';
import { Icon } from '../ui/icons';
import { engine } from '../chess/engineClient';
import { MATE } from '../chess/engine';
import { capturedPieces, material, threatsAgainst } from '../chess/facts';
import { sanDe, REASON_TEXT, colorWord, akkIndef, NAME, colorName } from '../chess/german';
import { useGame, setGame, patchGame, getGame, type GameState } from '../app/gameStore';
import { useProfile, updateProfile, addXp, noteMistake } from '../app/store';
import { sound } from '../app/sound';
import { navigate } from '../app/router';
import { setTeacherContext, askTeacher } from '../app/teacherContext';
import { PageHeader } from './shared';

export const LEVEL_INFO = [
  { n: 1, name: 'Anfänger', desc: 'Macht gelegentlich einfache Fehler. Ideal für die ersten Partien.' },
  { n: 2, name: 'Leicht', desc: 'Spielt einfache, nachvollziehbare Züge.' },
  { n: 3, name: 'Mittel', desc: 'Erkennt einfache taktische Möglichkeiten.' },
  { n: 4, name: 'Fortgeschritten', desc: 'Spielt strategischer und taktisch sicherer.' },
  { n: 5, name: 'Experte', desc: 'Rechnet tief voraus – eine echte Herausforderung.' },
];

function buildChess(g: GameState): Chess {
  const c = new Chess(g.startFen);
  for (const m of g.moves) if (!c.move(m)) break;
  return c;
}

/* ---------- Auswertung ---------- */
interface Moment { ply: number; san: string; kind: 'grob' | 'fehler' | 'ungenau' | 'stark' | 'gut'; text: string; best?: string; bestUci?: string; played: string; fenBefore: string; loss: number }
interface Analysis { moments: Moment[]; accuracy: number; counts: Record<string, number>; tip: string; cats: Record<string, number> }

const cap = (s: number) => (s > MATE - 1000 ? 1500 : s < -MATE + 1000 ? -1500 : Math.max(-1500, Math.min(1500, s)));

function buildAnalysis(g: GameState, evals: { score: number; best: string; bestSan: string }[]): Analysis {
  const c = new Chess(g.startFen);
  const moments: Moment[] = [];
  const counts: Record<string, number> = { grob: 0, fehler: 0, ungenau: 0, gut: 0, stark: 0 };
  let accSum = 0, accN = 0;
  const cats: Record<string, number> = {};
  g.moves.forEach((uci, i) => {
    const mover = c.turnColor();
    const fenBefore = c.fen();
    const legal = c.moves();
    const mv = legal.find((m) => m.uci === uci) as Move | undefined;
    if (!mv) return;
    const best = evals[i], after = evals[i + 1];
    const isUser = g.mode === 'zwei' || mover === g.userColor;
    if (isUser && best && after) {
      const before = cap(best.score), aft = -cap(after.score);
      const loss = Math.max(0, before - aft);
      accSum += Math.max(0, 100 - loss / 4); accN++;
      const san = sanDe(mv.san);
      const bestSan = best.bestSan ? sanDe(best.bestSan) : '';
      const isBest = best.best === uci;
      let kind: Moment['kind'] | null = null;
      let text = '';
      if (loss >= 300) kind = 'grob'; else if (loss >= 120) kind = 'fehler'; else if (loss >= 50) kind = 'ungenau';
      if (kind) {
        // Erklärung finden
        const afterPos = c.clone(); afterPos.move(uci);
        const reply = after.best ? afterPos.moves().find((m) => m.uci === after.best) : undefined;
        if (best.score > MATE - 100) { text = `Hier gab es ein Matt: ${bestSan}!`; cats['matt-uebersehen'] = (cats['matt-uebersehen'] || 0) + 1; }
        else if (after.score > MATE - 100 && reply) { text = `Nach diesem Zug kann dein Gegner mattsetzen – mit ${sanDe(reply.san)}. Prüfe vor jedem Zug, ob dein König sicher ist.`; cats['matt-zugelassen'] = (cats['matt-zugelassen'] || 0) + 1; }
        else if (reply?.captured) { text = `Danach kann dein Gegner mit ${sanDe(reply.san)} ${akkIndef(reply.captured)} schlagen. Besser war ${bestSan}.`; cats['figur-eingestellt'] = (cats['figur-eingestellt'] || 0) + 1; }
        else {
          const bestMv = legal.find((m) => m.uci === best.best);
          if (bestMv?.captured && !mv.captured) { text = `Du hättest mit ${bestSan} ${akkIndef(bestMv.captured)} gewinnen können.`; cats['chance-verpasst'] = (cats['chance-verpasst'] || 0) + 1; }
          else { text = `Besser war ${bestSan}. Dein Zug gibt dem Gegner bessere Möglichkeiten.`; cats['stellung'] = (cats['stellung'] || 0) + 1; }
        }
        counts[kind]++;
        moments.push({ ply: i, san, kind, text, best: bestSan, bestUci: best.best, played: uci, fenBefore, loss });
      } else if (isBest || loss <= 15) {
        const prevLoss = i > 0 && evals[i - 1] ? Math.max(0, cap(evals[i - 1].score) - -cap(evals[i].score)) : 0;
        if ((mv.captured || mv.san.includes('+') || mv.san.includes('#')) && (prevLoss >= 120 || mv.san.includes('#'))) {
          counts.stark++;
          moments.push({ ply: i, san, kind: 'stark', text: mv.san.includes('#') ? 'Schachmatt – perfekt gespielt!' : 'Stark! Du hast den Fehler deines Gegners sofort bestraft.', played: uci, fenBefore, loss });
        } else counts.gut++;
      }
    }
    c.move(uci);
  });
  const topCat = Object.entries(cats).sort((a, b) => b[1] - a[1])[0]?.[0];
  const tips: Record<string, string> = {
    'figur-eingestellt': 'Frag dich vor jedem Zug: „Kann mein Gegner danach etwas schlagen?“ Schau dir dafür jede seiner Figuren kurz an.',
    'matt-zugelassen': 'Achte auf deinen König: Welche gegnerischen Figuren könnten ihm nach deinem Zug gefährlich werden?',
    'matt-uebersehen': 'Suche in jedem Zug zuerst nach Schachgeboten – manchmal ist sofort ein Matt möglich.',
    'chance-verpasst': 'Prüfe jeden Zug: „Kann ich etwas Ungedecktes schlagen?“',
    'stellung': 'Entwickle deine Figuren und bringe deinen König früh in Sicherheit.',
  };
  return {
    cats,
    moments,
    accuracy: accN ? Math.round(accSum / accN) : 100,
    counts,
    tip: topCat ? tips[topCat] : 'Sehr sauber gespielt! Probier als Nächstes eine höhere Spielstärke.',
  };
}

/* ---------- Teilkomponenten ---------- */
function CapturedRow({ pieces, color, adv }: { pieces: PieceType[]; color: Color; adv: number }) {
  return (
    <div className="flex items-center h-5 -space-x-1.5">
      {pieces.map((t, i) => <PieceIcon key={i} color={color} type={t} size={18} />)}
      {adv > 0 && <span className="ml-2.5 text-[13px] text-muted font-semibold tnum">+{adv}</span>}
    </div>
  );
}

/* ---------- Einrichtung ---------- */
function Setup({ onStart, onShowLast, last }: { onStart: (g: GameState) => void; onShowLast?: () => void; last?: GameState | null }) {
  const p = useProfile();
  const [mode, setMode] = useState<'computer' | 'zwei'>('computer');
  const [level, setLevel] = useState(() => { try { return +(localStorage.getItem('feldfuerfeld-stufe' + KEY_SUFFIX) || 1) || 1; } catch { return 1; } });
  const [color, setColor] = useState<'w' | 'b' | 'z'>('w');
  const [dests, setDests] = useState(p.settings.dests);
  const [threats, setThreats] = useState(p.settings.threats);
  const rulesDone = !!p.lessons['s2-09']?.done;
  const start = () => {
    try { localStorage.setItem('feldfuerfeld-stufe' + KEY_SUFFIX, String(level)); } catch { /* egal */ }
    const uc: Color = color === 'z' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
    onStart({
      id: 'p' + Date.now().toString(36), mode, level, userColor: mode === 'zwei' ? 'w' : uc, startFen: START_FEN, moves: [],
      orientation: mode === 'zwei' ? 'w' : uc, dests, threats, hints: 0, undos: 0, startedAt: Date.now(),
    });
  };
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-12">
      <PageHeader title="Spielen" sub="Wende das Gelernte in einer echten Partie an." />
      {last && onShowLast && (
        <button onClick={onShowLast} className="w-full text-left rounded-2xl border border-line bg-surface px-4 py-3 mb-4 flex items-center gap-3 hover:border-brand-2">
          <span className="size-10 rounded-xl bg-surface-2 grid place-items-center shrink-0"><Icon name={last.result ? 'list' : 'play'} size={20} /></span>
          <span className="flex-1 min-w-0"><span className="block font-semibold">{last.result ? 'Letzte Partie ansehen' : 'Partie fortsetzen'}</span>
            <span className="block text-[14px] text-muted">{last.mode === 'computer' ? `Gegen den Computer (${LEVEL_INFO[last.level - 1].name})` : 'Zu zweit'} · {last.moves.length} Halbzüge</span></span>
          <Icon name="right" className="text-muted" />
        </button>
      )}
      {!rulesDone && (
        <div className="rounded-2xl bg-info-soft px-4 py-3 mb-4 flex gap-3 text-[15px]">
          <span className="text-info mt-0.5"><Icon name="info" size={20} /></span>
          <span>Tipp: Schach, Matt, Patt, Rochade und die anderen Sonderregeln lernst du in <button className="underline font-semibold" onClick={() => navigate('lernpfad')}>Stufe 2 des Lernpfads</button>. Du kannst trotzdem schon spielen – das Brett lässt nur erlaubte Züge zu.</span>
        </div>
      )}
      <Card className="p-4 sm:p-6 grid gap-6">
        <div>
          <div className="font-bold mb-2">Gegner</div>
          <Segmented label="Gegner" value={mode} onChange={setMode} options={[{ value: 'computer', label: 'Computer', icon: 'cpu' }, { value: 'zwei', label: 'Zu zweit', icon: 'users' }]} />
        </div>
        {mode === 'computer' && (
          <div>
            <div className="font-bold mb-2">Spielstärke</div>
            <div className="grid gap-2" role="radiogroup" aria-label="Spielstärke">
              {LEVEL_INFO.map((l) => {
                const rec = p.byLevel[String(l.n)];
                return (
                  <button key={l.n} role="radio" aria-checked={level === l.n} onClick={() => setLevel(l.n)}
                    className={cx('text-left rounded-xl border-2 px-4 py-3 flex items-center gap-3 transition-colors', level === l.n ? 'border-brand-2 bg-brand-soft' : 'border-line hover:border-brand-2/50')}>
                    <span className="flex gap-0.5 shrink-0" aria-hidden="true">{[1, 2, 3, 4, 5].map((k) => <span key={k} className={cx('w-1.5 h-5 rounded-full', k <= l.n ? 'bg-brand-2 dark:bg-accent' : 'bg-line')} />)}</span>
                    <span className="min-w-0 flex-1"><span className="block font-semibold">{l.name}</span><span className="block text-[14px] text-muted leading-snug">{l.desc}</span></span>
                    {rec && <span className="text-[13px] text-muted tnum shrink-0 whitespace-nowrap">{rec.w}–{rec.d}–{rec.l}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {mode === 'computer' && (
          <div>
            <div className="font-bold mb-2">Deine Farbe</div>
            <Segmented label="Deine Farbe" value={color} onChange={setColor} options={[{ value: 'w', label: 'Weiß' }, { value: 'b', label: 'Schwarz' }, { value: 'z', label: 'Zufall' }]} />
          </div>
        )}
        <div className="divide-y divide-line">
          <Toggle id="opt-dests" checked={dests} onChange={setDests} label="Mögliche Züge anzeigen" desc="Punkte zeigen, wohin eine Figur ziehen darf." />
          <Toggle id="opt-threats" checked={threats} onChange={setThreats} label="Warnung bei bedrohten Figuren" desc="Markiert eigene Figuren, die ungeschützt angegriffen werden." />
        </div>
        <Button onClick={start} icon="play" className="min-h-13 text-[17px]">Partie starten</Button>
      </Card>
    </div>
  );
}

/* ---------- Partie ---------- */
export function PlayScreen() {
  const game = useGame();
  const [setup, setSetup] = useState(() => !!(game?.result && game.recorded));
  if (!game || setup) return <Setup onStart={(g) => { setGame(g); setSetup(false); }} onShowLast={game ? () => setSetup(false) : undefined} last={game} />;
  return <GameView key={game.id} onNew={() => setSetup(true)} />;
}

function GameView({ onNew }: { onNew: () => void }) {
  const g = useGame()!;
  const p = useProfile();
  const chess = useMemo(() => buildChess(g), [g.startFen, g.moves]); // eslint-disable-line
  const hist = chess.history();
  const last = hist[hist.length - 1];
  const turn = chess.turnColor();
  const userTurn = g.mode === 'zwei' || turn === g.userColor;
  const [thinking, setThinking] = useState(false);
  const [hintArrow, setHintArrow] = useState<Arrow | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [anaProgress, setAnaProgress] = useState<number | null>(null);
  const [review, setReview] = useState<Moment | null>(null);
  const [confetti, setConfetti] = useState(0);
  const version = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);

  const status = chess.status();
  const over = !!g.result || status.over;

  // Ergebnis festhalten
  useEffect(() => {
    if (g.result || !status.over) return;
    patchGame({ result: { winner: status.winner, reason: status.reason! } });
  }, [status.over]); // eslint-disable-line

  useEffect(() => {
    if (!g.result || g.recorded) return;
    const r = g.result;
    const res: 'win' | 'loss' | 'draw' = !r.winner ? 'draw' : g.mode === 'zwei' ? 'draw' : r.winner === g.userColor ? 'win' : 'loss';
    let xp = 0;
    updateProfile((pp) => {
      if (g.mode === 'computer') {
        pp.games.played++;
        if (res === 'win') pp.games.won++; else if (res === 'loss') pp.games.lost++; else pp.games.drawn++;
        const k = String(g.level);
        const bl = pp.byLevel[k] || (pp.byLevel[k] = { w: 0, l: 0, d: 0 });
        if (res === 'win') bl.w++; else if (res === 'loss') bl.l++; else bl.d++;
        xp = g.moves.length >= 6 ? 10 + (res === 'win' ? 15 + g.level * 3 : res === 'draw' ? 5 : 0) : 0;
      } else xp = g.moves.length >= 10 ? 5 : 0;
      pp.gameLog.unshift({
        id: g.id, at: Date.now(), mode: g.mode, level: g.mode === 'computer' ? g.level : undefined, color: g.userColor,
        result: g.mode === 'zwei' ? (r.winner ? (r.winner === 'w' ? 'win' : 'loss') : 'draw') : res, reason: r.reason,
        moves: g.moves.join(' '), plies: g.moves.length,
      });
      pp.gameLog = pp.gameLog.slice(0, 30);
      addXp(pp, xp);
    });
    patchGame({ recorded: true });
    // Bei Matt erst den umkippenden König zeigen, dann das Ergebnis
    const reveal = () => { setShowResult(true); if (res === 'win') { sound('win'); setConfetti((c) => c + 1); } };
    const motion = p.settings.anim && !document.documentElement.classList.contains('no-motion')
      && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (r.reason === 'matt' && motion) {
      const t = setTimeout(reveal, 1400);
      return () => clearTimeout(t);
    }
    reveal();
  }, [g.result]); // eslint-disable-line

  // Computer zieht
  useEffect(() => {
    if (g.mode !== 'computer' || over || turn === g.userColor) return;
    const v = ++version.current;
    setThinking(true);
    const t0 = Date.now();
    engine.bestMove(g.startFen, g.moves, g.level).then((r) => {
      const wait = Math.max(0, 450 - (Date.now() - t0));
      setTimeout(() => {
        if (v !== version.current) return;
        const cur = getGame();
        if (!cur || cur.id !== g.id || cur.moves.length !== g.moves.length) return;
        const c = buildChess(cur);
        const mv = c.move(r.uci);
        setThinking(false);
        if (!mv) return;
        sound(c.inCheck() ? 'check' : mv.captured ? 'capture' : 'move');
        patchGame({ moves: [...cur.moves, mv.uci] });
      }, wait);
    }).catch(() => { if (v === version.current) setThinking(false); });
  }, [g.moves.length, g.mode, over]); // eslint-disable-line

  // Lehrer-Kontext
  useEffect(() => {
    setTeacherContext({ kind: 'partie', title: g.mode === 'computer' ? `Partie gegen den Computer (${LEVEL_INFO[g.level - 1].name})` : 'Partie zu zweit', fen: chess.fen(), startFen: g.startFen, moves: g.moves, userColor: g.userColor, level: g.level });
  }, [g.moves.length]); // eslint-disable-line

  useEffect(() => { listRef.current?.scrollTo({ left: 99999, top: 99999 }); }, [g.moves.length]);
  useEffect(() => { setHintArrow(null); }, [g.moves.length]);

  const dests = useMemo(() => (userTurn && !over && !thinking ? chess.legalTargets() : new Map<string, string[]>()), [chess, userTurn, over, thinking]);

  const onMove = (from: string, to: string, promotion?: PieceType) => {
    const c = buildChess(g);
    const mv = c.move({ from, to, promotion });
    if (!mv) return;
    sound(c.inCheck() ? 'check' : mv.captured ? 'capture' : 'move');
    patchGame({ moves: [...g.moves, mv.uci] });
  };

  const undo = () => {
    if (!g.moves.length) return;
    version.current++;
    setThinking(false);
    let n = 1;
    if (g.mode === 'computer') {
      // eigenen letzten Zug (und die Antwort des Computers) zurücknehmen
      const c = buildChess(g);
      n = c.turnColor() === g.userColor ? 2 : 1;
    }
    const moves = g.moves.slice(0, Math.max(0, g.moves.length - n));
    if (g.mode === 'computer' && moves.length === 0 && g.userColor === 'b') {
      // als Schwarz: Computerzug zu Beginn bleibt
      patchGame({ moves: g.moves.slice(0, 1), undos: g.undos + 1, result: undefined, recorded: undefined });
      return;
    }
    patchGame({ moves, undos: g.undos + 1, result: undefined, recorded: undefined });
  };

  const hint = async () => {
    if (!userTurn || over) return;
    patchGame({ hints: g.hints + 1 });
    const r = await engine.analyse(g.startFen, g.moves, 700);
    if (!r.best) return;
    setHintArrow({ from: r.best.slice(0, 2), to: r.best.slice(2, 4), color: 'blue' });
  };

  const resign = () => {
    setConfirmResign(false);
    version.current++;
    setThinking(false);
    const loser = g.mode === 'zwei' ? turn : g.userColor;
    patchGame({ result: { winner: loser === 'w' ? 'b' : 'w', reason: 'aufgabe' } });
  };
  const agreeDraw = () => patchGame({ result: { reason: 'einigung' } });

  const analyse = async () => {
    setShowResult(false);
    setAnaProgress(0);
    try {
      const evals = await engine.analyseGame(g.startFen, g.moves, g.moves.length > 80 ? 110 : 170, (x) => setAnaProgress(x));
      const a = buildAnalysis(g, evals as { score: number; best: string; bestSan: string }[]);
      setAnalysis(a);
      updateProfile((pp) => {
        const rec = pp.gameLog.find((x) => x.id === g.id);
        if (rec && rec.accuracy === undefined) {
          for (const [k, v] of Object.entries(a.cats)) if (k !== 'stellung') for (let i = 0; i < v; i++) noteMistake(pp, 'partie:' + k);
        }
        if (rec) { rec.accuracy = a.accuracy; rec.errors = a.counts.grob + a.counts.fehler; }
      });
    } finally { setAnaProgress(null); }
  };

  // Warnungen: eigene bedrohte Figuren
  const marks: Record<string, MarkKind> = {};
  const warnColor: Color = g.mode === 'zwei' ? turn : g.userColor;
  const hanging = g.threats && !over && userTurn ? threatsAgainst(chess, warnColor).filter((t) => t.hanging) : [];
  for (const t of hanging) marks[t.square] = 'bad';

  const caps = capturedPieces(chess);
  const mat = material(chess);
  const orient = g.orientation;
  const topColor: Color = orient === 'w' ? 'b' : 'w';
  const userName = g.mode === 'zwei' ? colorWord(orient) : 'Du';
  const oppName = g.mode === 'zwei' ? colorWord(topColor) : `Computer · ${LEVEL_INFO[g.level - 1].name}`;
  const advTop = Math.max(0, (topColor === 'w' ? mat.w - mat.b : mat.b - mat.w));
  const advBottom = Math.max(0, (orient === 'w' ? mat.w - mat.b : mat.b - mat.w));

  const reviewArrows: Arrow[] = review ? [
    { from: review.played.slice(0, 2), to: review.played.slice(2, 4), color: review.kind === 'stark' ? 'green' : 'red' },
    ...(review.bestUci && review.bestUci !== review.played ? [{ from: review.bestUci.slice(0, 2), to: review.bestUci.slice(2, 4), color: 'green' as const }] : []),
  ] : [];

  const statusText = over
    ? (!g.result?.winner && !status.winner ? 'Remis'
      : g.mode === 'computer' ? ((g.result?.winner ?? status.winner) === g.userColor ? 'Du hast gewonnen!' : 'Der Computer hat gewonnen')
      : `${colorWord((g.result?.winner ?? status.winner)!)} gewinnt`)
    : thinking ? 'Der Computer denkt nach …'
    : chess.inCheck() ? (g.mode === 'zwei' ? `${colorWord(turn)} steht im Schach!` : 'Schach! Rette deinen König.')
    : g.mode === 'zwei' ? `${colorWord(turn)} ist am Zug` : 'Du bist am Zug';

  const rows: { no: number; w?: string; b?: string }[] = [];
  hist.forEach((m, i) => {
    const no = Math.floor(i / 2) + 1;
    if (m.color === 'w') rows.push({ no, w: sanDe(m.san) });
    else { if (!rows.length || rows[rows.length - 1].b) rows.push({ no }); rows[rows.length - 1].b = sanDe(m.san); }
  });

  const result = g.result;
  const resWord = !result ? '' : !result.winner ? 'Remis' : g.mode === 'zwei' ? `${colorWord(result.winner)} gewinnt` : result.winner === g.userColor ? 'Gewonnen!' : 'Verloren';
  const reasonText = result ? (result.reason === 'einigung' ? 'Remis durch Einigung' : result.reason === 'aufgabe' ? (g.mode === 'computer' ? 'Du hast aufgegeben' : `${colorWord(result.winner === 'w' ? 'b' : 'w')} hat aufgegeben`) : REASON_TEXT[result.reason as keyof typeof REASON_TEXT] ?? '') : '';

  const boardEl = (
    <Board fen={review ? review.fenBefore : chess.fen()} orientation={orient} interactive={!review && userTurn && !over && !thinking}
      movable={g.mode === 'zwei' ? turn : g.userColor} dests={dests} onMove={onMove}
      isPromotion={(f, t) => chess.isPromotion(f, t)} lastMove={review ? null : last ? [last.from, last.to] : null}
      check={review ? null : chess.checkSquare()} mated={!review && status.reason === 'matt' ? chess.checkSquare() : null} marks={review ? undefined : marks} arrows={review ? reviewArrows : hintArrow ? [hintArrow] : undefined}
      coords={p.settings.coords} showDests={g.dests} resetKey={review ? 'r' + review.ply : 'live'} />
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-10 lg:pb-4 pt-1 lg:pt-6">
      <Confetti run={confetti} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)] lg:items-start">
        <div className="bw bw-play bw-edge">
          <div className="flex items-center gap-3 px-3 sm:px-1 py-1.5 min-h-12">
            <span className={cx('size-9 rounded-xl grid place-items-center shrink-0', !over && turn === topColor ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-muted')}><Icon name={g.mode === 'computer' ? 'cpu' : 'users'} size={19} /></span>
            <div className="min-w-0 flex-1">
              <div className="font-semibold leading-tight truncate flex items-center gap-2">{oppName}
                {thinking && <span className="text-muted text-[13px] font-normal">denkt nach<span className="thinking-dot">.</span><span className="thinking-dot">.</span><span className="thinking-dot">.</span></span>}
              </div>
              <CapturedRow pieces={caps[orient]} color={orient} adv={advTop} />
            </div>
          </div>
          {boardEl}
          <div className="flex items-center gap-3 px-3 sm:px-1 py-1.5 min-h-12">
            <span className={cx('size-9 rounded-xl grid place-items-center shrink-0', !over && turn === orient ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-muted')}><Icon name="users" size={19} /></span>
            <div className="min-w-0 flex-1">
              <div className="font-semibold leading-tight truncate">{userName}</div>
              <CapturedRow pieces={caps[topColor]} color={topColor} adv={advBottom} />
            </div>
          </div>
        </div>

        <div className="grid gap-3">
          <Card className="p-4">
            <div className={cx('font-bold text-[17px] mb-1', chess.inCheck() && !over && 'text-bad')} role="status" aria-live="polite">{review ? `Rückblick: Zug ${Math.floor(review.ply / 2) + 1}` : statusText}</div>
            {review ? (
              <div className="text-[15px]">
                <p className="mb-3"><strong>{review.san}</strong> – {review.text}</p>
                <div className="flex gap-2 flex-wrap">
                  <Button small kind="secondary" icon="chat" onClick={() => { setTeacherContext({ kind: 'partie', title: 'Rückblick auf meine Partie', fen: review.fenBefore, userColor: g.userColor, level: g.level }); askTeacher(`Ich habe hier ${review.san} gespielt. Warum war das ${review.kind === 'stark' ? 'gut' : 'nicht gut'}?`); navigate('lehrer'); }}>Lehrer fragen</Button>
                  <Button small kind="ghost" icon="x" onClick={() => setReview(null)}>Zurück zur Partie</Button>
                </div>
              </div>
            ) : hanging.length > 0 ? (
              <div className="text-[15px] text-bad flex gap-2"><Icon name="info" size={18} className="mt-0.5 shrink-0" />
                <span>Achtung: {hanging.map((t) => `${colorName(t.color, t.type)} auf ${t.square}`).join(', ')} {hanging.length === 1 ? 'ist' : 'sind'} in Gefahr.</span></div>
            ) : hintArrow ? (
              <div className="text-[15px] text-info">Der blaue Pfeil zeigt einen guten Zug. Überleg kurz, warum er gut sein könnte.</div>
            ) : (
              <div className="text-[15px] text-muted">{over ? reasonText : g.mode === 'computer' ? `Du spielst ${g.userColor === 'w' ? 'Weiß' : 'Schwarz'}.` : 'Gebt das Gerät nach jedem Zug weiter.'}</div>
            )}
          </Card>

          <div className="grid grid-cols-5 gap-2">
            <IconButton icon="undo" label="Zug zurücknehmen" onClick={undo} disabled={!g.moves.length || !!review || over} />
            <IconButton icon="bulb" label="Tipp: guten Zug zeigen" onClick={hint} disabled={!userTurn || over || thinking || !!review} />
            <IconButton icon="flip" label="Brett drehen" onClick={() => patchGame({ orientation: orient === 'w' ? 'b' : 'w' })} />
            <IconButton icon="chat" label="Lehrer fragen" onClick={() => navigate('lehrer')} />
            {over ? <IconButton icon="plus" label="Neue Partie" onClick={onNew} /> : <IconButton icon="flag" label="Aufgeben" onClick={() => setConfirmResign(true)} />}
          </div>

          {over && !analysis && anaProgress === null && (
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={analyse} icon="chart">Auswerten</Button>
              <Button kind="secondary" onClick={onNew} icon="plus">Neue Partie</Button>
            </div>
          )}
          {anaProgress !== null && (
            <Card className="p-4">
              <div className="font-semibold mb-2">Partie wird ausgewertet …</div>
              <Progress value={anaProgress} label="Auswertung" />
            </Card>
          )}
          {analysis && <AnalysisCard a={analysis} onPick={setReview} active={review} />}

          <Card className="p-3">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="font-semibold text-[15px]">Züge</span>
              {g.mode === 'zwei' && !over && <Button small kind="ghost" onClick={agreeDraw}>Remis vereinbaren</Button>}
            </div>
            <div ref={listRef} className="max-h-40 lg:max-h-72 overflow-auto no-scrollbar">
              {rows.length === 0 ? <div className="text-[14px] text-muted px-1 pb-1">Noch keine Züge.</div> : (
                <ol className="grid grid-cols-[auto_1fr_1fr] gap-x-3 gap-y-0.5 text-[15px] tnum px-1">
                  {rows.map((r) => (
                    <React.Fragment key={r.no}>
                      <li className="text-muted list-none">{r.no}.</li>
                      <span className="font-semibold">{r.w ?? '…'}</span>
                      <span className="font-semibold">{r.b ?? ''}</span>
                    </React.Fragment>
                  ))}
                </ol>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Modal open={confirmResign} onClose={() => setConfirmResign(false)} title="Partie aufgeben?"
        actions={<><Button kind="secondary" onClick={() => setConfirmResign(false)}>Weiterspielen</Button><Button kind="danger" onClick={resign}>Aufgeben</Button></>}>
        {g.mode === 'computer' ? 'Die Partie zählt dann als verloren. Du kannst sie danach auswerten lassen.' : `${colorWord(turn)} gibt auf.`}
      </Modal>

      <Modal open={showResult} onClose={() => setShowResult(false)} title={resWord}
        actions={<><Button kind="secondary" onClick={() => setShowResult(false)}>Brett ansehen</Button><Button onClick={analyse} icon="chart">Partie auswerten</Button></>}>
        <p className="mb-2">{reasonText}.</p>
        <p>{g.mode === 'computer' ? (resWord === 'Gewonnen!' ? 'Glückwunsch! Lass dir zeigen, was besonders gut war.' : 'Kein Problem – aus jeder Partie lernt man. Die Auswertung zeigt dir die wichtigsten Momente.') : 'Die Auswertung zeigt die wichtigsten Momente beider Seiten.'}</p>
      </Modal>
    </div>
  );
}

function AnalysisCard({ a, onPick, active }: { a: Analysis; onPick: (m: Moment | null) => void; active: Moment | null }) {
  const label: Record<Moment['kind'], { t: string; tone: 'bad' | 'accent' | 'good' | 'info' | 'neutral' }> = {
    grob: { t: 'Grober Fehler', tone: 'bad' }, fehler: { t: 'Fehler', tone: 'bad' }, ungenau: { t: 'Ungenau', tone: 'accent' },
    stark: { t: 'Stark', tone: 'good' }, gut: { t: 'Gut', tone: 'good' },
  };
  const important = [...a.moments].sort((x, y) => (y.kind === 'stark' ? -1 : y.loss) - (x.kind === 'stark' ? -1 : x.loss)).slice(0, 6).sort((x, y) => x.ply - y.ply);
  return (
    <Card className="p-4">
      <div className="flex items-baseline justify-between mb-1">
        <span className="font-bold text-[17px]">Auswertung</span>
        <span className="text-[14px] text-muted">Genauigkeit ca. <strong className="text-ink tnum">{a.accuracy} %</strong></span>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-3">
        <Chip tone="good">{a.counts.gut + a.counts.stark} gute Züge</Chip>
        {a.counts.ungenau > 0 && <Chip tone="accent">{a.counts.ungenau} ungenau</Chip>}
        {a.counts.fehler + a.counts.grob > 0 && <Chip tone="bad">{a.counts.fehler + a.counts.grob} Fehler</Chip>}
      </div>
      <p className="text-[15px] mb-3"><strong>Tipp:</strong> {a.tip}</p>
      {important.length > 0 && (
        <ul className="grid gap-1.5">
          {important.map((m) => (
            <li key={m.ply}>
              <button onClick={() => onPick(active?.ply === m.ply ? null : m)} className={cx('w-full text-left rounded-xl px-3 py-2 border transition-colors', active?.ply === m.ply ? 'border-brand-2 bg-brand-soft' : 'border-line hover:bg-surface-2')}>
                <span className="flex items-center gap-2 mb-0.5">
                  <span className="text-muted tnum text-[14px]">{Math.floor(m.ply / 2) + 1}{m.ply % 2 ? '…' : '.'}</span>
                  <span className="font-bold">{m.san}</span>
                  <Chip tone={label[m.kind].tone}>{label[m.kind].t}</Chip>
                </span>
                <span className="block text-[14px] text-muted leading-snug">{m.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
