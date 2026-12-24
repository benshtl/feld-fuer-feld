import React, { useState } from 'react';
import { Button, Card, Modal, Segmented, Toggle, PieceIcon, cx } from '../ui/kit';
import type { Color, PieceType } from '../chess/core';
import { Icon } from '../ui/icons';
import { useProfile, updateProfile, useCloudState, exportProfile, importProfile, resetProfile, applyThemeChoice, type BoardTheme, type ThemePref } from '../app/store';
import { PageHeader } from './shared';

const BOARDS: { id: BoardTheme; name: string; light: string; dark: string }[] = [
  { id: 'turnier', name: 'Turnier', light: '#ece5d1', dark: '#7a9b82' },
  { id: 'holz', name: 'Holz', light: '#eed8b3', dark: '#b4855f' },
  { id: 'schiefer', name: 'Schiefer', light: '#dde4ea', dark: '#7f9aab' },
  { id: 'neon', name: 'Neon', light: '#2b2a47', dark: '#1c1b31' },
];
const PREVIEW: [Color, PieceType][] = [['w', 'k'], ['b', 'q'], ['w', 'n'], ['b', 'b'], ['w', 'r'], ['b', 'p']];

export function SettingsScreen() {
  const p = useProfile();
  const cloud = useCloudState();
  const s = p.settings;
  const set = (patch: Partial<typeof s>) => updateProfile((pp) => { pp.settings = { ...pp.settings, ...patch }; });
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [restore, setRestore] = useState('');
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const copy = async () => {
    const c = exportProfile();
    setCode(c);
    try { await navigator.clipboard.writeText(c); setCopied(true); } catch { setCopied(false); }
  };

  const cloudText: Record<string, { t: string; d: string; icon: string }> = {
    aktiv: { t: 'In deinem Claude-Konto gespeichert', d: 'Privat – nur du siehst ihn. Er ist auf allen Geräten verfügbar, auf denen du diese App in Claude öffnest.', icon: 'cloud' },
    verbinde: { t: 'Verbinde mit deinem Konto …', d: 'Bis dahin wird auf diesem Gerät gespeichert.', icon: 'cloud' },
    aus: { t: 'Nur auf diesem Gerät gespeichert', d: 'In dieser Ansicht ist kein Kontospeicher verfügbar. Sichere deinen Fortschritt bei Bedarf mit dem Code unten.', icon: 'device' },
    fehler: { t: 'Kontospeicher gerade nicht erreichbar', d: 'Dein Fortschritt bleibt auf diesem Gerät gespeichert und wird später erneut abgeglichen.', icon: 'device' },
  };
  const ct = cloudText[cloud];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-12">
      <PageHeader title="Einstellungen" />
      <div className="grid gap-4">
        <Card className="p-5 sm:p-6 neon-3d-card">
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-[19px] font-bold">3D-Testversion</h2>
            <span className="text-[12px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-accent-soft text-accent">Test</span>
          </div>
          <p className="text-[14px] text-muted mb-2">Diese Version ist getrennt von deiner normalen App. Fortschritt und Einstellungen hier wirken sich dort nicht aus.</p>
          <div className="divide-y divide-line">
            <Toggle id="s-3d" checked={s.view3d} onChange={(v) => set({ view3d: v })} label="3D-Ansicht" desc="Geneigtes Brett mit stehenden Hologramm-Figuren." />
            <Toggle id="s-fx" checked={s.fx} onChange={(v) => set({ fx: v })} label="Epische Effekte" desc="Partikel, Schockwellen, Blitze und Kamerawackeln." />
          </div>
          {s.view3d && (
            <label className="block pt-3">
              <span className="flex justify-between font-semibold"><span>Kamerawinkel</span><span className="tnum text-muted">{s.tilt}°</span></span>
              <input type="range" min={20} max={55} step={1} value={s.tilt} onChange={(e) => set({ tilt: +e.target.value })} className="w-full mt-2 accent-[var(--accent)]" aria-label="Kamerawinkel in Grad" />
              <span className="flex justify-between text-[13px] text-muted"><span>flach</span><span>steil</span></span>
            </label>
          )}
        </Card>

        <Card className="p-4 sm:p-5">
          <h2 className="text-[19px] font-bold mb-3">Darstellung</h2>
          <div className="font-semibold mb-2 text-[15px]">Farbschema</div>
          <Segmented<ThemePref> label="Farbschema" value={s.theme} onChange={(v) => updateProfile((pp) => applyThemeChoice(pp.settings, v))}
            options={[{ value: 'system', label: 'Auto', icon: 'monitor' }, { value: 'hell', label: 'Hell', icon: 'sun' }, { value: 'dunkel', label: 'Dunkel', icon: 'moon' }, { value: 'neon', label: 'Neon', icon: 'spark' }]} />
          {s.theme === 'neon' && <p className="text-[14px] text-muted mt-2">Dunkles Design mit dezenten Neonfarben. Brett und Figuren leuchten passend dazu.</p>}
          <div className="font-semibold mt-5 mb-2 text-[15px]">Brettfarben</div>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Brettfarben">
            {BOARDS.map((b) => (
              <button key={b.id} role="radio" aria-checked={s.board === b.id} onClick={() => set({ board: b.id })}
                className={cx('rounded-xl border-2 p-2 grid gap-1.5 justify-items-center', s.board === b.id ? 'border-brand-2 bg-brand-soft' : 'border-line')}>
                <span className="grid grid-cols-4 w-full max-w-[96px] aspect-square rounded-lg overflow-hidden">
                  {Array.from({ length: 16 }, (_, i) => <span key={i} style={{ background: (Math.floor(i / 4) + i) % 2 ? b.dark : b.light }} />)}
                </span>
                <span className="text-[14px] font-semibold">{b.name}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex rounded-xl overflow-hidden board-preview" aria-label="Vorschau der Figuren" role="img">
            {PREVIEW.map(([c, t], i) => (
              <span key={i} className={cx('flex-1 aspect-square grid place-items-center', i % 2 ? 'sq dark' : 'sq light')}>
                <PieceIcon color={c} type={t} size={40} />
              </span>
            ))}
          </div>
          <div className="mt-3 divide-y divide-line">
            <Toggle id="s-coords" checked={s.coords} onChange={(v) => set({ coords: v })} label="Koordinaten am Brett" desc="Buchstaben und Zahlen am Rand." />
            <Toggle id="s-dests" checked={s.dests} onChange={(v) => set({ dests: v })} label="Mögliche Züge anzeigen" desc="Punkte zeigen, wohin eine Figur ziehen darf." />
            <Toggle id="s-threats" checked={s.threats} onChange={(v) => set({ threats: v })} label="Warnung bei bedrohten Figuren" desc="Standard für neue Partien." />
            <Toggle id="s-anim" checked={s.anim} onChange={(v) => set({ anim: v })} label="Animationen" desc="Figuren gleiten sanft über das Brett." />
            <Toggle id="s-sound" checked={s.sound} onChange={(v) => set({ sound: v })} label="Töne" desc="Dezente Klänge bei Zügen und Antworten." />
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <h2 className="text-[19px] font-bold mb-3">Dein Fortschritt</h2>
          <div className="flex gap-3 items-start rounded-xl bg-surface-2 p-3 mb-4">
            <Icon name={ct.icon} className="text-brand-2 dark:text-accent shrink-0 mt-0.5" />
            <div><div className="font-semibold">{ct.t}</div><div className="text-[14px] text-muted">{ct.d}</div></div>
          </div>
          <div className="font-semibold mb-1 text-[15px]">Sicherungscode</div>
          <p className="text-[14px] text-muted mb-2">Kopiere deinen Fortschritt als Code und füge ihn auf einem anderen Gerät wieder ein.</p>
          <Button kind="secondary" small icon="copy" onClick={copy}>{copied ? 'Kopiert!' : 'Code kopieren'}</Button>
          {code && !copied && (
            <textarea readOnly value={code} onFocus={(e) => e.currentTarget.select()} aria-label="Sicherungscode"
              className="mt-2 w-full h-24 rounded-xl border border-line bg-surface p-3 text-[12px] font-mono break-all" />
          )}
          <form className="mt-4 grid gap-2" onSubmit={(e) => { e.preventDefault(); const ok = importProfile(restore); setRestoreMsg(ok ? 'Fortschritt übernommen und mit dem vorhandenen zusammengeführt.' : 'Der Code ist ungültig.'); if (ok) setRestore(''); }}>
            <label htmlFor="restore" className="font-semibold text-[15px]">Code einfügen</label>
            <textarea id="restore" value={restore} onChange={(e) => setRestore(e.target.value)} placeholder="Sicherungscode hier einfügen"
              className="w-full h-20 rounded-xl border border-line bg-surface p-3 text-[14px] outline-none focus:border-brand-2" />
            <div><Button small type="submit" disabled={!restore.trim()}>Wiederherstellen</Button></div>
            {restoreMsg && <p className="text-[14px]">{restoreMsg}</p>}
          </form>
          <div className="mt-5 pt-4 border-t border-line">
            <Button kind="ghost" small className="text-bad" icon="refresh" onClick={() => setConfirmReset(true)}>Fortschritt zurücksetzen</Button>
          </div>
        </Card>

        <Card className="p-4 sm:p-5 text-[14px] text-muted grid gap-2">
          <h2 className="text-[19px] font-bold text-ink">Über diese App</h2>
          <p><strong className="text-ink">Feld für Feld</strong> – Version 1.0. Alle Schachregeln (inklusive Rochade, en passant, Umwandlung, Patt und Remisregeln) prüft eine eigene Regel-Engine, die mit den Standard-Prüfstellungen der Schachprogrammierung („Perft“) getestet ist. Der Computergegner ist eine eigene Schach-Engine.</p>
          <p>Der Schachlehrer nutzt Claude. Deine Fragen werden dafür an Claude gesendet; die App selbst lädt keine Inhalte von fremden Servern. Schrift: DM Sans (SIL Open Font License).</p>
        </Card>
      </div>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Fortschritt wirklich zurücksetzen?"
        actions={<><Button kind="secondary" onClick={() => setConfirmReset(false)}>Abbrechen</Button><Button kind="danger" onClick={() => { resetProfile(); setConfirmReset(false); }}>Zurücksetzen</Button></>}>
        Alle Lektionen, Sterne, Erfahrungspunkte und Statistiken werden gelöscht. Deine Einstellungen bleiben erhalten.
      </Modal>
    </div>
  );
}
