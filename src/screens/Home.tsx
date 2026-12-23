import React, { useMemo } from 'react';
import { Chess, withTurn } from '../chess/core';
import { Board } from '../ui/Board';
import { Button, Card, Chip, Progress, Ring, cx } from '../ui/kit';
import { Icon } from '../ui/icons';
import { navigate } from '../app/router';
import { useProfile, levelInfo, streak, dayKey } from '../app/store';
import { LESSONS, STAGES, nextLesson } from '../content/stages';
import { START_FEN } from '../chess/core';

export const AREAS = [
  { route: 'lernpfad', title: 'Mein Lernpfad', icon: 'map', desc: 'Schritt für Schritt vom ersten Zug an' },
  { route: 'verstehen', title: 'Schach verstehen', icon: 'book', desc: 'Regeln, Figuren, Notation nachschlagen' },
  { route: 'taktik', title: 'Taktiktraining', icon: 'target', desc: 'Rätsel und Mattaufgaben' },
  { route: 'spielen', title: 'Spielen', icon: 'cpu', desc: 'Gegen den Computer oder zu zweit' },
  { route: 'statistik', title: 'Meine Statistiken', icon: 'chart', desc: 'Fortschritt, Stärken und Schwächen' },
  { route: 'lehrer', title: 'Mein Schachlehrer', icon: 'chat', desc: 'Frag alles – mit Blick aufs Brett' },
];

export function Home() {
  const p = useProfile();
  const lvl = levelInfo(p.xp);
  const doneIds = (id: string) => !!p.lessons[id]?.done;
  const nxt = nextLesson(doneIds);
  const doneCount = LESSONS.filter((l) => doneIds(l.id)).length;
  const st = streak(p);
  const today = p.activity[dayKey()] || 0;
  const fresh = doneCount === 0;
  const curStage = STAGES.find((st) => st.n === (nxt ?? LESSONS[LESSONS.length - 1]).stage) ?? STAGES[0];
  const stageLessons = LESSONS.filter((l) => l.stage === curStage.n);
  const stageDone = stageLessons.filter((l) => doneIds(l.id)).length;

  // Vorschau: erste Brettstellung der nächsten Lektion
  const preview = useMemo(() => {
    const l = nxt ?? LESSONS[LESSONS.length - 1];
    const step = l.steps.find((s) => 'fen' in s && s.fen) as { fen?: string; preview?: string } | undefined;
    const fen = step?.fen ?? START_FEN;
    const prev = step?.preview;
    const dests = prev ? new Chess(withTurn(fen, new Chess(fen).get(prev)?.color ?? 'w')).legalTargets() : undefined;
    return { fen, prev, dests };
  }, [nxt]);

  const cta = (
    <div className="flex flex-wrap gap-2.5 items-center">
      {nxt ? (
        <Button kind="accent" onClick={() => navigate('lektion-' + nxt.id)} className="min-h-13 text-[17px]">
          {fresh ? 'Erste Lektion starten' : 'Weiterlernen'} <Icon name="right" size={20} />
        </Button>
      ) : (
        <Button kind="accent" onClick={() => navigate('spielen')} icon="play">Partie spielen</Button>
      )}
      <Button kind="ghost" className="text-brand-ink hover:bg-white/10" onClick={() => navigate('lernpfad')}>Lernpfad ansehen</Button>
    </div>
  );

  return (
    <div>
      {/* Kopfbereich: Vereinsgrün, das nächste Ziel und das Brett als Bild */}
      <section className="bg-brand text-brand-ink">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-6 lg:pt-10 lg:pb-12 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:items-center">
          <div className="order-1">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[14px] font-semibold"><Icon name="spark" size={16} />{lvl.name}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[14px] font-semibold"><Icon name="flame" size={16} />{st} {st === 1 ? 'Tag' : 'Tage'} in Folge</span>
            </div>
            <h1 className="text-[34px] sm:text-[44px] font-bold leading-[1.05] tracking-[-0.02em] balance mb-3">
              {fresh ? 'Schach lernen – vom ersten Zug an.' : nxt ? `Weiter mit „${nxt.title}“` : 'Alle Lektionen geschafft. Zeit für eine Partie!'}
            </h1>
            <p className="text-[17px] text-white/80 max-w-xl lg:mb-5">
              {fresh ? 'Du brauchst keine Vorkenntnisse. Jede Lektion dauert nur wenige Minuten, und du probierst alles direkt auf dem Brett aus.'
                : nxt ? `Lektion ${nxt.stage}.${nxt.n} · ${nxt.goal}` : 'Du kennst alle Regeln. Wende sie gegen den Computer an – Stufe 3 mit den ersten eigenen Partien ist in Arbeit.'}
            </p>
            <div className="hidden lg:flex">{cta}</div>
          </div>
          <div className="order-2 mx-auto w-full max-w-[min(100%,380px)] sm:max-w-[min(100%,440px)] lg:max-w-[min(100%,520px,calc(100svh_-_260px))] min-w-[220px]">
            <Board fen={preview.fen} coords={false} preview={preview.prev} dests={preview.dests} ariaLabel="Vorschau der nächsten Lektion" />
          </div>
          <div className="order-3 lg:hidden">{cta}</div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
        {/* Tagesziel und Level */}
        <div className="grid gap-3 sm:grid-cols-3 -mt-0 pt-5">
          <Card className="p-4 flex items-center gap-4">
            <Ring value={today / p.goalXp} size={58}><span className="text-[13px] font-bold tnum">{Math.min(100, Math.round((today / p.goalXp) * 100))}%</span></Ring>
            <div className="min-w-0">
              <div className="font-bold">Tagesziel</div>
              <div className="text-[14px] text-muted tnum">{today} von {p.goalXp} XP heute</div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex justify-between items-baseline mb-2 gap-2">
              <span className="font-bold truncate">{lvl.name}</span>
              <span className="text-[14px] text-muted tnum whitespace-nowrap">{p.xp} XP</span>
            </div>
            <Progress value={lvl.pct} tone="accent" label="Level-Fortschritt" />
            <div className="text-[13px] text-muted mt-1.5">{lvl.next ? `Noch ${lvl.toNext} XP bis „${lvl.next}“` : 'Höchstes Level erreicht'}</div>
          </Card>
          <Card className="p-4">
            <div className="flex justify-between items-baseline mb-2">
              <span className="font-bold">Stufe {curStage.n}</span>
              <span className="text-[14px] text-muted tnum">{stageDone}/{stageLessons.length} Lektionen</span>
            </div>
            <Progress value={stageLessons.length ? stageDone / stageLessons.length : 0} label={`Fortschritt Stufe ${curStage.n}`} />
            <div className="text-[13px] text-muted mt-1.5">{curStage.title}</div>
          </Card>
        </div>

        {/* Hauptmenü */}
        <h2 className="text-[20px] font-bold mt-8 mb-3">Hauptmenü</h2>
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {AREAS.map((a) => {
            const status =
              a.route === 'lernpfad' ? `${doneCount} von ${LESSONS.length} Lektionen` :
              a.route === 'spielen' ? (p.games.played ? `${p.games.played} ${p.games.played === 1 ? 'Partie' : 'Partien'} gespielt` : '5 Spielstärken') :
              a.route === 'statistik' ? `${p.xp} XP gesammelt` :
              a.route === 'taktik' ? 'Erste Aufgaben – mehr folgt' :
              a.route === 'lehrer' ? 'KI-Lehrer' : 'Nachschlagen & üben';
            return (
              <button key={a.route} onClick={() => navigate(a.route)}
                className="group text-left rounded-2xl bg-surface border border-line p-4 flex gap-4 items-center hover:border-brand-2 transition-colors">
                <span className="size-12 rounded-xl bg-brand-soft text-brand-2 dark:text-accent grid place-items-center shrink-0"><Icon name={a.icon} size={24} /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2"><span className="font-bold text-[17px]">{a.title}</span>
                    {a.route === 'taktik' && <Chip tone="accent">Neu</Chip>}</span>
                  <span className="block text-[14px] text-muted leading-snug">{a.desc}</span>
                  <span className="block text-[13px] text-muted/80 mt-1 font-semibold">{status}</span>
                </span>
                <Icon name="right" className="text-muted group-hover:text-ink shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
