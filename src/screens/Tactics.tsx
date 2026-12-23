import React, { useMemo, useState } from 'react';
import { Chess, type PieceType } from '../chess/core';
import { Board } from '../ui/Board';
import { Button, Card, Chip, Stars, cx } from '../ui/kit';
import { Icon } from '../ui/icons';
import { RichText } from '../ui/RichText';
import { PUZZLES, type Puzzle } from '../content/puzzles';
import { useProfile, updateProfile, addXp, noteMistake } from '../app/store';
import { sound } from '../app/sound';
import { sanDe } from '../chess/german';
import { PageHeader } from './shared';
import { setTeacherContext } from '../app/teacherContext';

export function TacticsScreen() {
  const p = useProfile();
  const [current, setCurrent] = useState<Puzzle | null>(null);
  const solved = (id: string) => (p.puzzles.seen[id] || 0) > 0;
  // Nächste Aufgabe: zuerst ungelöste, leichteste zuerst
  const ordered = useMemo(() => [...PUZZLES].sort((a, b) => (solved(a.id) ? 1 : 0) - (solved(b.id) ? 1 : 0) || a.level - b.level), [p.puzzles.seen]); // eslint-disable-line
  if (current) return <PuzzleView key={current.id} puzzle={current} onNext={() => {
    const next = ordered.find((x) => x.id !== current.id && !solved(x.id)) ?? ordered.find((x) => x.id !== current.id) ?? null;
    setCurrent(next);
  }} onBack={() => setCurrent(null)} />;

  const done = PUZZLES.filter((x) => solved(x.id)).length;
  const groups: { key: Puzzle['theme']; title: string; desc: string }[] = [
    { key: 'matt1', title: 'Matt in einem Zug', desc: 'Finde den Zug, der sofort mattsetzt.' },
    { key: 'gewinn', title: 'Figuren gewinnen', desc: 'Freie Figuren, Gabel, Spieß und Fesselung.' },
  ];
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-12">
      <PageHeader title="Taktiktraining" sub={`${done} von ${PUZZLES.length} Aufgaben gelöst`} aside={<Button onClick={() => setCurrent(ordered[0])} icon="play">{done ? 'Weiter trainieren' : 'Erste Aufgabe'}</Button>} />
      <div className="rounded-2xl bg-info-soft px-4 py-3 mb-5 flex gap-3 text-[15px]">
        <span className="text-info mt-0.5"><Icon name="info" size={20} /></span>
        <span>Hier findest du die ersten {PUZZLES.length} Aufgaben, sortiert von leicht nach schwer – ungelöste kommen zuerst. Der große Taktikbereich mit Gabeln, Fesselungen, Spießen und Kombinationen (je mindestens fünf Aufgaben) entsteht mit Stufe 5.</span>
      </div>
      <div className="grid gap-5">
        {groups.map((g) => (
          <section key={g.key}>
            <h2 className="text-[20px] font-bold leading-tight">{g.title}</h2>
            <p className="text-muted text-[15px] mb-3">{g.desc}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {PUZZLES.filter((x) => x.theme === g.key).map((x) => (
                <button key={x.id} onClick={() => setCurrent(x)} className="text-left rounded-2xl border border-line bg-surface p-3 flex items-center gap-3 hover:border-brand-2">
                  <span className={cx('size-10 rounded-xl grid place-items-center shrink-0', solved(x.id) ? 'bg-good-soft text-good' : 'bg-surface-2 text-muted')}>
                    {solved(x.id) ? <Icon name="check" size={20} /> : <Icon name="target" size={20} />}
                  </span>
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{x.title}</span><span className="block text-[13px] text-muted">{x.task.split('.')[0]}</span></span>
                  <Stars n={x.level} size={14} />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function PuzzleView({ puzzle, onNext, onBack }: { puzzle: Puzzle; onNext: () => void; onBack: () => void }) {
  const p = useProfile();
  const start = puzzle.fen;
  const turn = new Chess(start).turnColor();
  const [fen, setFen] = useState(start);
  const [last, setLast] = useState<[string, string] | null>(null);
  const [state, setState] = useState<'play' | 'right' | 'wrong' | 'shown'>('play');
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState(false);
  const [msg, setMsg] = useState('');
  const [rk, setRk] = useState(0);
  const chess = useMemo(() => new Chess(fen), [fen]);
  const dests = useMemo(() => (state === 'play' ? chess.legalTargets() : new Map<string, string[]>()), [chess, state]);

  React.useEffect(() => { setTeacherContext({ kind: 'lektion', title: `Taktikaufgabe: ${puzzle.title}`, fen: start, task: puzzle.task }); }, [puzzle]); // eslint-disable-line

  const finish = (ok: boolean) => {
    updateProfile((pp) => {
      const first = !pp.puzzles.seen[puzzle.id];
      if (ok) {
        pp.puzzles.solved++;
        pp.puzzles.seen[puzzle.id] = (pp.puzzles.seen[puzzle.id] || 0) + 1;
        if (first) addXp(pp, tries === 0 && !hint ? 12 : 8);
      } else {
        pp.puzzles.failed++;
        noteMistake(pp, 'taktik:' + puzzle.theme);
      }
    });
  };

  const onMove = (from: string, to: string, promotion?: PieceType) => {
    const c = new Chess(fen);
    const mv = c.move({ from, to, promotion });
    if (!mv) return;
    sound(c.inCheck() ? 'check' : mv.captured ? 'capture' : 'move');
    setFen(c.fen()); setLast([from, to]);
    const ok = puzzle.theme === 'matt1' ? c.isCheckmate() : (puzzle.solutions ?? []).includes(mv.uci);
    if (ok) {
      setState('right');
      setMsg(puzzle.explain);
      sound('good');
      finish(true);
    } else {
      setTries((t) => t + 1);
      let why = 'Das ist leider nicht die Lösung.';
      if (puzzle.theme === 'matt1') {
        if (c.inCheck()) {
          const esc = c.moves()[0];
          why = `Das ist Schach – aber kein Matt. Der Gegner kann sich retten, zum Beispiel mit ${esc ? sanDe(esc.san) : 'einem Ausweichzug'}.`;
        } else why = 'Dieser Zug gibt kein Schach. Ein Matt beginnt immer mit einem Angriff auf den König.';
      }
      setMsg(why);
      setState('wrong');
      sound('bad');
      setTimeout(() => { setFen(start); setLast(null); setRk((k) => k + 1); setState('play'); }, 1500);
    }
  };

  const show = () => {
    let uci = puzzle.solutions?.[0];
    if (!uci) {
      const c = new Chess(start);
      const m = c.moves().find((x) => { const d = c.clone(); d.move(x.uci); return d.isCheckmate(); });
      uci = m?.uci;
    }
    if (!uci) return;
    const c = new Chess(start); const mv = c.move(uci);
    setFen(c.fen()); setLast(mv ? [mv.from, mv.to] : null);
    setState('shown');
    setMsg(puzzle.explain);
    if (tries === 0) finish(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-10 pt-3 lg:pt-8">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] lg:items-start">
        <div className="bw bw-tactics bw-edge">
          <Board fen={fen} orientation={turn} interactive={state === 'play'} movable={turn} dests={dests} onMove={onMove}
            lastMove={last} check={chess.checkSquare()} mated={chess.status().reason === 'matt' ? chess.checkSquare() : null} coords={p.settings.coords} showDests={p.settings.dests} resetKey={rk}
            isPromotion={(f, t) => chess.isPromotion(f, t)} />
        </div>
        <Card className="p-5">
          <button onClick={onBack} className="text-[14px] text-muted hover:text-ink inline-flex items-center gap-1 mb-3"><Icon name="left" size={16} />Alle Aufgaben</button>
          <div className="flex items-center gap-2 mb-1"><Chip tone="accent">{puzzle.theme === 'matt1' ? 'Matt in 1' : 'Material gewinnen'}</Chip><Stars n={puzzle.level} size={15} /></div>
          <h1 className="text-[26px] font-bold leading-tight mb-2">{puzzle.title}</h1>
          <p className="text-[17px] mb-4">{puzzle.task}</p>
          {msg && (
            <div className={cx('rounded-xl px-4 py-3 mb-3 text-[16px]', state === 'right' ? 'bg-good-soft' : state === 'wrong' ? 'bg-bad-soft' : 'bg-surface-2')}>
              {state === 'right' && <div className="font-bold text-good mb-1">Richtig!</div>}
              <RichText text={msg} />
            </div>
          )}
          {hint && state !== 'right' && <div className="rounded-xl px-4 py-3 mb-3 bg-info-soft text-[16px] flex gap-2"><Icon name="bulb" size={20} className="text-info shrink-0 mt-0.5" />{puzzle.hint}</div>}
          <div className="flex flex-wrap gap-2">
            {state === 'right' || state === 'shown' ? (
              <Button onClick={onNext}>Nächste Aufgabe<Icon name="right" size={20} /></Button>
            ) : (
              <>
                <Button kind="secondary" icon="bulb" onClick={() => setHint(true)} disabled={hint}>Tipp</Button>
                {(tries >= 2 || hint) && <Button kind="secondary" icon="eye" onClick={show}>Lösung zeigen</Button>}
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
