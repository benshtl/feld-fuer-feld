import React from 'react';
import { Button, Card, Chip, Progress, Ring, Stars, cx } from '../ui/kit';
import { Icon } from '../ui/icons';
import { useProfile, levelInfo, streak, dayKey, updateProfile, LEVELS } from '../app/store';
import { LESSONS, STAGES } from '../content/stages';
import { PUZZLES } from '../content/puzzles';
import { navigate } from '../app/router';
import { PageHeader } from './shared';
import { LEVEL_INFO } from './Play';
import { REASON_TEXT } from '../chess/german';

export const TOPIC_LABEL: Record<string, { label: string; lesson?: string }> = {
  grundlagen: { label: 'Grundidee des Spiels', lesson: 's1-01' },
  brett: { label: 'Das Schachbrett', lesson: 's1-02' },
  koordinaten: { label: 'Felder benennen', lesson: 's1-03' },
  figuren: { label: 'Figuren erkennen', lesson: 's1-04' },
  bauer: { label: 'Bauernzüge', lesson: 's1-05' },
  turm: { label: 'Turmzüge', lesson: 's1-06' },
  laeufer: { label: 'Läuferzüge', lesson: 's1-07' },
  dame: { label: 'Damenzüge', lesson: 's1-08' },
  springer: { label: 'Springerzüge', lesson: 's1-09' },
  koenig: { label: 'Königszüge', lesson: 's1-10' },
  schlagen: { label: 'Schlagen und Figurenwerte', lesson: 's1-11' },
  aufstellung: { label: 'Grundaufstellung', lesson: 's1-12' },
  schach: { label: 'Schach erkennen und abwehren', lesson: 's2-01' },
  matt: { label: 'Schachmatt', lesson: 's2-02' },
  patt: { label: 'Patt', lesson: 's2-03' },
  rochade: { label: 'Rochade', lesson: 's2-04' },
  enpassant: { label: 'En passant', lesson: 's2-05' },
  umwandlung: { label: 'Bauernumwandlung', lesson: 's2-06' },
  remis: { label: 'Remis', lesson: 's2-07' },
  partieende: { label: 'Partieende und Ergebnis', lesson: 's2-08' },
  regeln: { label: 'Alle Regeln (Prüfung)', lesson: 's2-09' },
};
for (const l of LESSONS) if (!TOPIC_LABEL[l.topic]) TOPIC_LABEL[l.topic] = { label: l.title, lesson: l.id };
const MISTAKE_LABEL: Record<string, string> = {
  'partie:figur-eingestellt': 'Figuren ungeschützt stehen gelassen',
  'partie:matt-zugelassen': 'Matt zugelassen',
  'partie:matt-uebersehen': 'Eigenes Matt übersehen',
  'partie:chance-verpasst': 'Materialgewinn verpasst',
  'taktik:matt1': 'Mattaufgaben',
  'taktik:gewinn': 'Figurengewinn-Aufgaben',
};
function mistakeLabel(k: string) {
  if (MISTAKE_LABEL[k]) return MISTAKE_LABEL[k];
  if (k.startsWith('lektion:')) return 'Lektion: ' + (TOPIC_LABEL[k.slice(8)]?.label ?? k.slice(8));
  return k;
}

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export function StatsScreen() {
  const p = useProfile();
  const lvl = levelInfo(p.xp);
  const st = streak(p);
  const today = p.activity[dayKey()] || 0;
  const lessonsDone = LESSONS.filter((l) => p.lessons[l.id]?.done).length;
  const stars = LESSONS.reduce((s, l) => s + (p.lessons[l.id]?.stars || 0), 0);
  const answered = p.answers.r + p.answers.w;
  const rate = answered ? Math.round((p.answers.r / answered) * 100) : 0;

  // Kalender: letzte 5 Wochen, Montag zuerst
  const days: { key: string; xp: number; future: boolean; label: string }[] = [];
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7) - 28);
  for (let i = 0; i < 35; i++) {
    const d = new Date(monday); d.setDate(monday.getDate() + i);
    const k = dayKey(d);
    days.push({ key: k, xp: p.activity[k] || 0, future: d > now, label: d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }) });
  }
  const maxXp = Math.max(30, ...days.map((d) => d.xp));

  const topics = Object.entries(p.topics)
    .map(([k, v]) => ({ k, ...v, n: v.r + v.w, pct: v.r + v.w ? v.r / (v.r + v.w) : 0 }))
    .filter((t) => t.n >= 2)
    .sort((a, b) => b.pct - a.pct);
  const strong = topics.filter((t) => t.pct >= 0.8).slice(0, 3);
  const weak = [...topics].reverse().filter((t) => t.pct < 0.8).slice(0, 3);
  const mistakes = Object.entries(p.mistakes).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const puzzlesSolved = PUZZLES.filter((x) => p.puzzles.seen[x.id]).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
      <PageHeader title="Meine Statistiken" sub={`Dabei seit ${new Date(p.createdAt).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}`} />

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card className="p-4 col-span-2 lg:col-span-1">
          <div className="text-[14px] text-muted">Level</div>
          <div className="text-[22px] font-bold leading-tight">{lvl.name}</div>
          <Progress value={lvl.pct} tone="accent" className="mt-2" label="Level-Fortschritt" />
          <div className="text-[13px] text-muted mt-1.5 tnum">{p.xp} XP{lvl.next ? ` · noch ${lvl.toNext} bis „${lvl.next}“` : ''}</div>
        </Card>
        <Card className="p-4">
          <div className="text-[14px] text-muted">Serie</div>
          <div className="text-[30px] font-bold leading-tight tnum flex items-center gap-1.5">{st}<Icon name="flame" size={22} className="text-accent" /></div>
          <div className="text-[13px] text-muted">{st === 1 ? 'Tag' : 'Tage'} in Folge</div>
        </Card>
        <Card className="p-4">
          <div className="text-[14px] text-muted">Lektionen</div>
          <div className="text-[30px] font-bold leading-tight tnum">{lessonsDone}<span className="text-[18px] text-muted">/{LESSONS.length}</span></div>
          <div className="text-[13px] text-muted tnum">{stars} von {LESSONS.length * 3} Sternen</div>
        </Card>
        <Card className="p-4 col-span-2 lg:col-span-1">
          <div className="text-[14px] text-muted">Erfolgsquote</div>
          <div className="text-[30px] font-bold leading-tight tnum">{answered ? `${rate} %` : '–'}</div>
          <div className="text-[13px] text-muted tnum">{answered ? `${p.answers.r} von ${answered} Aufgaben beim ersten Versuch` : 'Noch keine Aufgaben gelöst'}</div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 mt-4">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-[19px] font-bold">Aktivität</h2>
            <div className="flex items-center gap-2"><Ring value={today / p.goalXp} size={40} stroke={5} /><span className="text-[14px] text-muted tnum">{today}/{p.goalXp} XP heute</span></div>
          </div>
          <div className="grid grid-cols-7 gap-1.5 mb-1.5 text-[12px] text-muted text-center">{WEEKDAYS.map((d) => <span key={d}>{d}</span>)}</div>
          <div className="grid grid-cols-7 gap-1.5">
            {days.map((d) => (
              <div key={d.key} title={`${d.label}: ${d.xp} XP`} aria-label={`${d.label}: ${d.xp} XP`}
                className={cx('aspect-square rounded-md', d.future ? 'bg-transparent border border-dashed border-line' : d.xp ? '' : 'bg-surface-2', d.key === dayKey() && 'ring-2 ring-brand-2')}
                style={d.xp && !d.future ? { background: `color-mix(in oklab, var(--accent) ${Math.round(30 + 70 * Math.min(1, d.xp / maxXp))}%, var(--surface-2))` } : undefined} />
            ))}
          </div>
          <div className="mt-4">
            <div className="text-[14px] font-semibold mb-2">Persönliches Lernziel pro Tag</div>
            <div className="flex gap-2">
              {[30, 50, 100].map((v) => (
                <button key={v} onClick={() => updateProfile((pp) => { pp.goalXp = v; })}
                  className={cx('flex-1 min-h-11 rounded-xl border-2 text-[14px] font-semibold', p.goalXp === v ? 'border-brand-2 bg-brand-soft' : 'border-line')}>
                  {v === 30 ? 'Locker' : v === 50 ? 'Normal' : 'Ehrgeizig'}<span className="block text-[12px] text-muted font-normal">{v} XP</span>
                </button>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <h2 className="text-[19px] font-bold mb-3">Lernfortschritt</h2>
          <div className="grid gap-3">
            {STAGES.map((s) => {
              const ls = LESSONS.filter((l) => l.stage === s.n);
              const d = ls.filter((l) => p.lessons[l.id]?.done).length;
              return (
                <div key={s.n}>
                  <div className="flex justify-between text-[14px] mb-1 gap-2"><span className={cx('font-semibold truncate', !s.ready && 'text-muted')}>Stufe {s.n}: {s.title}</span>
                    <span className="text-muted tnum whitespace-nowrap">{s.ready ? `${d}/${ls.length}` : 'in Arbeit'}</span></div>
                  <Progress value={s.ready && ls.length ? d / ls.length : 0} label={`Stufe ${s.n}`} />
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 mt-4">
        <Card className="p-4 sm:p-5">
          <h2 className="text-[19px] font-bold mb-1">Stärken und Schwächen</h2>
          <p className="text-[14px] text-muted mb-3">Anteil der Aufgaben, die du beim ersten Versuch gelöst hast – je Thema.</p>
          {topics.length === 0 ? <p className="text-[15px] text-muted">Sobald du ein paar Lektionen gemacht hast, siehst du hier, was dir schon leichtfällt.</p> : (
            <>
              <div className="grid gap-2 mb-4">
                {topics.map((t) => (
                  <div key={t.k} className="grid grid-cols-[minmax(0,10em)_1fr_auto] items-center gap-3 text-[14px]">
                    <span className="truncate">{TOPIC_LABEL[t.k]?.label ?? t.k}</span>
                    <div className="h-2.5 rounded-full bg-surface-2 overflow-hidden"><div className={cx('h-full rounded-full', t.pct >= 0.8 ? 'bg-good' : t.pct >= 0.6 ? 'bg-accent' : 'bg-bad')} style={{ width: `${Math.round(t.pct * 100)}%` }} /></div>
                    <span className="tnum text-muted w-10 text-right">{Math.round(t.pct * 100)} %</span>
                  </div>
                ))}
              </div>
              {strong.length > 0 && <p className="text-[15px] mb-2"><strong>Stark:</strong> {strong.map((t) => TOPIC_LABEL[t.k]?.label ?? t.k).join(', ')}.</p>}
              {weak.length > 0 && (
                <div className="flex flex-wrap gap-2 items-center"><strong className="text-[15px]">Üben lohnt sich:</strong>
                  {weak.map((t) => TOPIC_LABEL[t.k]?.lesson ? <Button key={t.k} small kind="secondary" icon="refresh" onClick={() => navigate('lektion-' + TOPIC_LABEL[t.k].lesson)}>{TOPIC_LABEL[t.k].label}</Button> : null)}
                </div>
              )}
            </>
          )}
        </Card>

        <Card className="p-4 sm:p-5">
          <h2 className="text-[19px] font-bold mb-1">Häufige Fehler</h2>
          <p className="text-[14px] text-muted mb-3">Aus Lektionen, Aufgaben und ausgewerteten Partien.</p>
          {mistakes.length === 0 ? <p className="text-[15px] text-muted">Noch keine Fehler gesammelt. Fehler sind übrigens gut – an ihnen lernt man am meisten.</p> : (
            <ul className="grid gap-2">
              {mistakes.map(([k, v]) => (
                <li key={k} className="flex items-center justify-between gap-3 text-[15px]"><span>{mistakeLabel(k)}</span><Chip tone={v >= 5 ? 'bad' : 'neutral'}>{v}×</Chip></li>
              ))}
            </ul>
          )}
          <div className="mt-4 pt-4 border-t border-line grid grid-cols-2 gap-3 text-[15px]">
            <div><div className="text-muted text-[13px]">Taktikaufgaben gelöst</div><div className="font-bold text-[20px] tnum">{puzzlesSolved}/{PUZZLES.length}</div></div>
            <div><div className="text-muted text-[13px]">Koordinaten-Rekord</div><div className="font-bold text-[20px] tnum">{p.coordBest || '–'}</div></div>
          </div>
        </Card>
      </div>

      <Card className="p-4 sm:p-5 mt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h2 className="text-[19px] font-bold">Partien gegen den Computer</h2>
          <span className="text-[15px] text-muted tnum">{p.games.played} gespielt · {p.games.won} gewonnen · {p.games.drawn} remis · {p.games.lost} verloren</span>
        </div>
        <div className="grid grid-cols-5 gap-2 mb-4">
          {LEVEL_INFO.map((l) => {
            const r = p.byLevel[String(l.n)] || { w: 0, l: 0, d: 0 };
            const n = r.w + r.l + r.d;
            return (
              <div key={l.n} className="rounded-xl bg-surface-2 p-2.5 text-center">
                <div className="text-[12px] text-muted truncate">{l.name}</div>
                <div className="font-bold tnum">{n ? `${r.w}–${r.d}–${r.l}` : '–'}</div>
              </div>
            );
          })}
        </div>
        {p.gameLog.length === 0 ? <p className="text-[15px] text-muted">Noch keine Partie gespielt. <button className="underline font-semibold" onClick={() => navigate('spielen')}>Jetzt spielen</button></p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead><tr className="text-left text-muted"><th className="py-1.5 pr-3 font-semibold">Datum</th><th className="py-1.5 pr-3 font-semibold">Gegner</th><th className="py-1.5 pr-3 font-semibold">Ergebnis</th><th className="py-1.5 pr-3 font-semibold text-right">Züge</th><th className="py-1.5 font-semibold text-right">Genauigkeit</th></tr></thead>
              <tbody>
                {p.gameLog.slice(0, 10).map((g) => (
                  <tr key={g.id} className="border-t border-line">
                    <td className="py-2 pr-3 whitespace-nowrap tnum">{new Date(g.at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}</td>
                    <td className="py-2 pr-3">{g.mode === 'computer' ? LEVEL_INFO[(g.level || 1) - 1].name : 'Zu zweit'}</td>
                    <td className="py-2 pr-3"><Chip tone={g.result === 'win' ? 'good' : g.result === 'loss' ? 'bad' : 'neutral'}>{g.mode === 'zwei' ? (g.result === 'win' ? 'Weiß' : g.result === 'loss' ? 'Schwarz' : 'Remis') : g.result === 'win' ? 'Sieg' : g.result === 'loss' ? 'Niederlage' : 'Remis'}</Chip>
                      <span className="text-muted text-[12px] ml-1.5 hidden sm:inline">{REASON_TEXT[g.reason as keyof typeof REASON_TEXT]?.split(' – ')[0] ?? (g.reason === 'einigung' ? 'Einigung' : '')}</span></td>
                    <td className="py-2 pr-3 text-right tnum">{Math.ceil(g.plies / 2)}</td>
                    <td className="py-2 text-right tnum">{g.accuracy !== undefined ? `${g.accuracy} %` : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-4 sm:p-5 mt-4">
        <h2 className="text-[19px] font-bold mb-3">Levelsystem</h2>
        <ol className="grid gap-2 sm:grid-cols-5">
          {LEVELS.map((L, i) => (
            <li key={L.name} className={cx('rounded-xl p-3 border', i === lvl.index ? 'border-accent bg-accent-soft' : i < lvl.index ? 'border-line bg-surface-2' : 'border-line')}>
              <div className="text-[12px] text-muted tnum">ab {L.xp} XP</div>
              <div className="font-semibold leading-tight">{L.name}</div>
              {i < lvl.index && <Icon name="check" size={16} className="text-good mt-1" />}
            </li>
          ))}
        </ol>
        <p className="text-[14px] text-muted mt-3">XP gibt es für abgeschlossene Lektionen (bis zu 50 je Lektion, Sterne zählen), gelöste Aufgaben, das Koordinaten-Training und Partien gegen den Computer.</p>
      </Card>
    </div>
  );
}
