import React, { useState } from 'react';
import { Card, Chip, Progress, Stars, cx } from '../ui/kit';
import { Icon } from '../ui/icons';
import { navigate } from '../app/router';
import { useProfile } from '../app/store';
import { LESSONS, STAGES, isUnlocked, nextLesson } from '../content/stages';
import { PageHeader } from './shared';

export function PathScreen() {
  const p = useProfile();
  const done = (id: string) => !!p.lessons[id]?.done;
  const [openStage, setOpenStage] = useState<number | null>(null);
  const totalDone = LESSONS.filter((l) => done(l.id)).length;
  const starsTotal = LESSONS.reduce((s, l) => s + (p.lessons[l.id]?.stars || 0), 0);
  const curStage = nextLesson(done)?.stage ?? STAGES[STAGES.length - 1].n;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-12">
      <PageHeader title="Mein Lernpfad" sub={`${totalDone} von ${LESSONS.length} Lektionen erledigt · ${starsTotal} Sterne`} />

      <div className="grid gap-4">
        {STAGES.map((s) => {
          const lessons = LESSONS.filter((l) => l.stage === s.n);
          const count = lessons.filter((l) => done(l.id)).length;
          const open = s.ready && (openStage === null ? s.n === curStage : openStage === s.n);
          return (
            <Card key={s.n} className={cx('overflow-hidden', !s.ready && 'opacity-95')}>
              <button className="w-full text-left p-4 sm:p-5 flex gap-4 items-center" onClick={() => setOpenStage(open ? -1 : s.n)} aria-expanded={open}>
                <span className={cx('size-12 rounded-2xl grid place-items-center text-[20px] font-bold shrink-0',
                  s.ready ? (count === lessons.length && lessons.length ? 'bg-good text-white' : 'bg-brand text-brand-ink') : 'bg-surface-2 text-muted')}>
                  {count === lessons.length && lessons.length ? <Icon name="check" /> : s.n}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[18px] leading-tight">Stufe {s.n}: {s.title}</span>
                    {!s.ready && <Chip>In Arbeit</Chip>}
                  </span>
                  <span className="block text-[14px] text-muted">{s.goal}</span>
                  {s.ready && <Progress value={lessons.length ? count / lessons.length : 0} className="mt-2 max-w-sm" label={`Fortschritt Stufe ${s.n}`} />}
                </span>
                <Icon name={open ? 'left' : 'right'} className={cx('text-muted shrink-0 transition-transform', open && '-rotate-90')} />
              </button>

              {open && s.ready && (
                <ol className="border-t border-line">
                  {lessons.map((l) => {
                    const lp = p.lessons[l.id];
                    const unlocked = isUnlocked(l.id, done);
                    return (
                      <li key={l.id} className="border-b border-line last:border-0">
                        <button disabled={!unlocked} onClick={() => navigate('lektion-' + l.id)}
                          className="w-full text-left px-4 sm:px-5 py-3.5 flex items-center gap-3 hover:bg-surface-2 disabled:hover:bg-transparent disabled:cursor-not-allowed">
                          <span className={cx('size-9 rounded-full grid place-items-center text-[14px] font-bold shrink-0',
                            lp?.done ? 'bg-good-soft text-good' : unlocked ? 'bg-accent text-[#2b1d00]' : 'bg-surface-2 text-muted')}>
                            {lp?.done ? <Icon name="check" size={18} /> : unlocked ? l.n : <Icon name="lock" size={16} />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={cx('block font-semibold leading-tight', !unlocked && 'text-muted')}>{l.n}. {l.title}</span>
                            <span className="block text-[13px] text-muted leading-snug">{l.goal}</span>
                          </span>
                          <span className="shrink-0 flex flex-col items-end gap-0.5">
                            {lp?.done ? <Stars n={lp.stars} size={15} /> : <span className="text-[13px] text-muted whitespace-nowrap">{l.minutes} Min.</span>}
                            {lp?.done && lp.stars < 3 && <span className="text-[12px] text-muted">Wiederholen lohnt sich</span>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}

              {!s.ready && openStage === s.n && (
                <div className="border-t border-line px-4 sm:px-5 py-4">
                  <p className="text-[15px] text-muted mb-3">Diese Stufe ist noch nicht gebaut. Geplante Lektionen:</p>
                  <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-[15px]">
                    {s.lessons.map((l, i) => <li key={i} className="flex gap-2"><span className="text-muted tnum w-5 shrink-0">{i + 1}.</span><span>{l.title}</span></li>)}
                  </ol>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
