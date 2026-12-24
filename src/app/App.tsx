import React, { useEffect, useState } from 'react';
import { useRoute, navigate } from './router';
import { useProfile, onXp, applyThemeChoice } from './store';
import { setPieceSet } from '../ui/pieces';
import { setFx3d } from '../ui/fx3d';
import { FX3D } from '../variant';
import { Icon } from '../ui/icons';
import { cx } from '../ui/kit';
import { Home } from '../screens/Home';
import { PathScreen } from '../screens/Path';
import { LessonScreen } from '../screens/Lesson';
import { PlayScreen } from '../screens/Play';
import { TacticsScreen } from '../screens/Tactics';
import { UnderstandScreen } from '../screens/Understand';
import { TeacherScreen } from '../screens/Teacher';
import { StatsScreen } from '../screens/Stats';
import { SettingsScreen } from '../screens/Settings';

const NAV = [
  { route: 'start', label: 'Start', icon: 'home' },
  { route: 'lernpfad', label: 'Mein Lernpfad', short: 'Lernen', icon: 'map' },
  { route: 'verstehen', label: 'Schach verstehen', icon: 'book', desktopOnly: true },
  { route: 'taktik', label: 'Taktiktraining', icon: 'target', desktopOnly: true },
  { route: 'spielen', label: 'Spielen', icon: 'cpu' },
  { route: 'lehrer', label: 'Mein Schachlehrer', short: 'Lehrer', icon: 'chat' },
  { route: 'statistik', label: 'Meine Statistiken', short: 'Statistik', icon: 'chart' },
];

function useTheme() {
  const p = useProfile();
  const { theme, board, anim } = p.settings;
  // Figurensatz und 3D-Modus vor dem Zeichnen der Bildschirme festlegen
  const view3d = FX3D && p.settings.view3d;
  setPieceSet(view3d ? 'holo' : board === 'neon' ? 'neon' : 'klassisch');
  setFx3d({ view3d, fx: view3d && p.settings.fx });
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('fx3d', view3d);
    root.style.setProperty('--tilt', `${p.settings.tilt ?? 38}deg`);
  }, [view3d, p.settings.tilt]);
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply = () => {
      let dark: boolean;
      const neon = theme === 'neon';
      root.classList.toggle('neon', neon);
      if (theme === 'dunkel' || neon) dark = true;
      else if (theme === 'hell') dark = false;
      else {
        const dt = root.getAttribute('data-theme');
        dark = dt === 'dark' ? true : dt === 'light' ? false : !!mq?.matches;
      }
      root.classList.toggle('dark', dark);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', neon ? '#0b0b12' : dark ? '#0e1412' : '#17463a');
    };
    apply();
    root.setAttribute('data-board', board);
    root.classList.toggle('no-motion', !anim);
    mq?.addEventListener?.('change', apply);
    const obs = new MutationObserver(apply);
    obs.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { mq?.removeEventListener?.('change', apply); obs.disconnect(); };
  }, [theme, board, anim]);
}

function XpToast() {
  const [toasts, setToasts] = useState<{ id: number; amount: number }[]>([]);
  useEffect(() => onXp((e) => {
    const id = e.at + Math.random();
    setToasts((t) => [...t, { id, amount: e.amount }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 1800);
  }), []);
  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[70] grid gap-2 pointer-events-none" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="pop rounded-full bg-accent text-[#2b1d00] font-bold px-4 py-1.5 shadow-lg inline-flex items-center gap-1.5"><Icon name="spark" size={18} />+{t.amount} XP</div>
      ))}
    </div>
  );
}

function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 font-bold text-[18px] tracking-[-0.01em]">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="7" fill={light ? '#f2b33d' : 'var(--brand)'} />
        <rect x="5" y="5" width="9" height="9" rx="1.5" fill={light ? '#17463a' : '#ece5d1'} />
        <rect x="14" y="14" width="9" height="9" rx="1.5" fill={light ? '#17463a' : '#ece5d1'} />
        <rect x="14" y="5" width="9" height="9" rx="1.5" fill={light ? '#17463a' : '#7a9b82'} opacity={light ? 0.35 : 1} />
        <rect x="5" y="14" width="9" height="9" rx="1.5" fill={light ? '#17463a' : '#7a9b82'} opacity={light ? 0.35 : 1} />
      </svg>
      Feld für Feld{FX3D && <span className="ml-1.5 text-[12px] font-extrabold px-1.5 py-0.5 rounded-md bg-accent text-[#05222a] align-middle">3D</span>}
    </span>
  );
}

export function App() {
  useTheme();
  const route = useRoute();
  const p = useProfile();
  const base = route.split('-')[0];
  const isLesson = route.startsWith('lektion-');

  let screen: React.ReactNode;
  if (isLesson) screen = <LessonScreen key={route} id={route.slice(8)} />;
  else if (route === 'lernpfad') screen = <PathScreen />;
  else if (route === 'spielen') screen = <PlayScreen />;
  else if (route === 'taktik') screen = <TacticsScreen />;
  else if (base === 'verstehen') screen = <UnderstandScreen key={route} sub={route.slice(10)} />;
  else if (route === 'lehrer') screen = <TeacherScreen />;
  else if (route === 'statistik') screen = <StatsScreen />;
  else if (route === 'optionen') screen = <SettingsScreen />;
  else screen = <Home />;

  const active = (r: string) => (r === 'start' ? route === 'start' || !NAV.some((n) => n.route !== 'start' && base === n.route) && !['optionen'].includes(route) && !isLesson : base === r);
  const cycleTheme = () => {
    const root = document.documentElement;
    const now = root.classList.contains('neon') ? 'neon' : root.classList.contains('dark') ? 'dunkel' : 'hell';
    const nextTheme = now === 'hell' ? 'dunkel' : now === 'dunkel' ? 'neon' : 'hell';
    import('./store').then(({ updateProfile }) => updateProfile((pp) => applyThemeChoice(pp.settings, nextTheme)));
  };

  if (isLesson) return <div className="min-h-full bg-bg"><XpToast />{screen}</div>;

  return (
    <div className="min-h-full lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <XpToast />
      {/* Seitenleiste ab Tablet quer */}
      <aside className="hidden lg:flex flex-col sticky top-0 h-svh bg-brand text-brand-ink px-4 py-6">
        <button onClick={() => navigate('start')} className="px-2 mb-8 text-left"><Logo light /></button>
        <nav className="grid gap-1" aria-label="Hauptnavigation">
          {NAV.map((n) => (
            <button key={n.route} onClick={() => navigate(n.route)} aria-current={active(n.route) ? 'page' : undefined}
              className={cx('flex items-center gap-3 rounded-xl px-3 min-h-11 text-[15px] font-semibold transition-colors text-left',
                active(n.route) ? 'bg-white/14 text-white' : 'text-white/75 hover:bg-white/8 hover:text-white')}>
              <Icon name={n.icon} size={20} />{n.label}
            </button>
          ))}
        </nav>
        <div className="mt-auto grid gap-1">
          <button onClick={cycleTheme} className="flex items-center gap-3 rounded-xl px-3 min-h-11 text-[15px] font-semibold text-white/75 hover:bg-white/8 hover:text-white">
            <Icon name="half" size={20} />Hell / Dunkel / Neon
          </button>
          <button onClick={() => navigate('optionen')} aria-current={route === 'optionen' ? 'page' : undefined}
            className={cx('flex items-center gap-3 rounded-xl px-3 min-h-11 text-[15px] font-semibold', route === 'optionen' ? 'bg-white/14 text-white' : 'text-white/75 hover:bg-white/8 hover:text-white')}>
            <Icon name="sliders" size={20} />Einstellungen
          </button>
          <div className="px-3 pt-3 text-[13px] text-white/60 tnum">{p.xp} XP</div>
        </div>
      </aside>

      <div className="min-w-0 flex flex-col min-h-svh">
        {/* Kopfzeile auf dem Handy */}
        <header className={cx('lg:hidden sticky top-0 z-30 flex items-center justify-between gap-2 px-3 h-14 pt-[env(safe-area-inset-top)] box-content',
          route === 'start' ? 'bg-brand text-brand-ink' : 'bg-bg/95 backdrop-blur border-b border-line')}>
          <button onClick={() => navigate('start')} className="px-1"><Logo light={route === 'start'} /></button>
          <div className="flex items-center gap-1">
            <button onClick={cycleTheme} aria-label="Farbschema wechseln: hell, dunkel oder Neon" className="size-11 grid place-items-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10"><Icon name="half" /></button>
            <button onClick={() => navigate('optionen')} aria-label="Einstellungen" className="size-11 grid place-items-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10"><Icon name="sliders" /></button>
          </div>
        </header>

        <main className="flex-1 pb-24 lg:pb-0">{screen}</main>

        {/* Tab-Leiste auf dem Handy */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur border-t border-line safe-bottom" aria-label="Hauptnavigation">
          <div className="grid grid-cols-5 max-w-xl mx-auto">
            {NAV.filter((n) => !n.desktopOnly).map((n) => (
              <button key={n.route} onClick={() => navigate(n.route)} aria-current={active(n.route) ? 'page' : undefined}
                className={cx('flex flex-col items-center justify-center gap-0.5 min-h-16 text-[12px] font-semibold transition-colors',
                  active(n.route) ? 'text-brand-2 dark:text-accent' : 'text-muted')}>
                <span className={cx('grid place-items-center w-12 h-7 rounded-full transition-colors', active(n.route) && 'bg-brand-soft')}><Icon name={n.icon} size={21} /></span>
                {n.short ?? n.label}
              </button>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
