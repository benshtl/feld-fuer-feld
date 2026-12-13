import React, { useEffect, useState } from 'react';
import { Icon } from './icons';
import { pieceUri } from './pieces';
import type { Color, PieceType } from '../chess/core';

export function cx(...a: (string | false | null | undefined)[]) { return a.filter(Boolean).join(' '); }

type BtnKind = 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger';
export function Button({ kind = 'primary', className = '', icon, children, block, small, ...rest }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: BtnKind; icon?: string; block?: boolean; small?: boolean }) {
  const base = 'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[background,transform,box-shadow] active:scale-[.98] disabled:opacity-45 disabled:pointer-events-none select-none';
  const size = small ? 'min-h-9 px-3 text-[14px]' : 'min-h-12 px-5 text-[16px]';
  const kinds: Record<BtnKind, string> = {
    primary: 'bg-brand text-brand-ink hover:bg-brand-2 shadow-[0_6px_16px_-10px_rgba(10,40,30,.7)]',
    secondary: 'bg-surface text-ink border border-line hover:bg-surface-2',
    ghost: 'bg-transparent text-ink hover:bg-surface-2',
    accent: 'bg-accent text-[#2b1d00] hover:brightness-105 shadow-[0_6px_16px_-10px_rgba(120,80,0,.8)]',
    danger: 'bg-bad text-white hover:brightness-110',
  };
  return (
    <button className={cx(base, size, kinds[kind], block && 'w-full', className)} {...rest}>
      {icon && <Icon name={icon} size={small ? 18 : 20} />}
      {children}
    </button>
  );
}

export function IconButton({ icon, label, onClick, active, disabled, className = '' }:
  { icon: string; label: string; onClick?: () => void; active?: boolean; disabled?: boolean; className?: string }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className={cx('inline-grid place-items-center size-11 rounded-xl transition-colors disabled:opacity-40',
        active ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-ink hover:bg-line', className)}>
      <Icon name={icon} size={21} />
    </button>
  );
}

export function Card({ className = '', children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('rounded-2xl bg-surface border border-line', className)} {...rest}>{children}</div>;
}

export function Progress({ value, className = '', tone = 'brand', label }: { value: number; className?: string; tone?: 'brand' | 'accent' | 'good'; label?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  const color = tone === 'accent' ? 'bg-accent' : tone === 'good' ? 'bg-good' : 'bg-brand-2';
  return (
    <div className={cx('h-2.5 rounded-full bg-surface-2 overflow-hidden', className)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <div className={cx('h-full rounded-full transition-[width] duration-500', color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Ring({ value, size = 56, stroke = 6, children, tone = 'accent' }: { value: number; size?: number; stroke?: number; children?: React.ReactNode; tone?: 'accent' | 'brand' | 'good' }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  const col = tone === 'brand' ? 'var(--brand-2)' : tone === 'good' ? 'var(--good)' : 'var(--accent)';
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={col} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: 'stroke-dashoffset .6s ease' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Stars({ n, max = 3, size = 18, className = '' }: { n: number; max?: number; size?: number; className?: string }) {
  return (
    <span className={cx('inline-flex gap-0.5', className)} aria-label={`${n} von ${max} Sternen`}>
      {Array.from({ length: max }, (_, i) => (
        <Icon key={i} name="star" size={size} filled={i < n} className={i < n ? 'text-accent' : 'text-line'} />
      ))}
    </span>
  );
}

export function Chip({ children, tone = 'neutral', className = '' }: { children: React.ReactNode; tone?: 'neutral' | 'brand' | 'accent' | 'good' | 'bad' | 'info'; className?: string }) {
  const tones: Record<string, string> = {
    neutral: 'bg-surface-2 text-muted', brand: 'bg-brand-soft text-brand-2 dark:text-ink', accent: 'bg-accent-soft text-[#7a5200] dark:text-accent',
    good: 'bg-good-soft text-good', bad: 'bg-bad-soft text-bad', info: 'bg-info-soft text-info',
  };
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap', tones[tone], className)}>{children}</span>;
}

export function PieceIcon({ color, type, size = 28, className = '' }: { color: Color; type: PieceType; size?: number; className?: string }) {
  return <span className={cx('inline-block bg-contain bg-no-repeat bg-center shrink-0', className)} style={{ width: size, height: size, backgroundImage: `url("${pieceUri(color, type)}")` }} aria-hidden="true" />;
}

export function Modal({ open, onClose, title, children, actions }: { open: boolean; onClose?: () => void; title: string; children?: React.ReactNode; actions?: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] grid place-items-end sm:place-items-center bg-[rgba(8,16,13,.55)] p-0 sm:p-6 fade-in" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full sm:max-w-md bg-surface rounded-t-3xl sm:rounded-3xl p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-[21px] font-bold leading-tight mb-2 balance">{title}</h2>
        <div className="text-[16px] text-muted">{children}</div>
        {actions && <div className="mt-5 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">{actions}</div>}
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, desc, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; desc?: string; id: string }) {
  return (
    <label htmlFor={id} className="flex items-center justify-between gap-4 py-3 cursor-pointer">
      <span className="min-w-0">
        <span className="block font-semibold">{label}</span>
        {desc && <span className="block text-[14px] text-muted">{desc}</span>}
      </span>
      <span className="relative shrink-0">
        <input id={id} type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="block w-12 h-7 rounded-full bg-line peer-checked:bg-brand-2 transition-colors" />
        <span className="absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon?: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-1 p-1 rounded-xl bg-surface-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cx('min-h-10 rounded-lg px-2 text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors',
            value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}>
          {o.icon && <Icon name={o.icon} size={17} />}{o.label}
        </button>
      ))}
    </div>
  );
}

export function Confetti({ run }: { run: number }) {
  const [pieces, setPieces] = useState<{ l: number; d: number; c: string; s: number }[]>([]);
  useEffect(() => {
    if (!run) return;
    const cols = ['#f2b33d', '#23864f', '#2f6fbf', '#c9473d', '#7a9b82'];
    setPieces(Array.from({ length: 46 }, (_, i) => ({ l: Math.random() * 100, d: Math.random() * 0.5, c: cols[i % cols.length], s: 0.7 + Math.random() * 0.6 })));
    const t = setTimeout(() => setPieces([]), 2600);
    return () => clearTimeout(t);
  }, [run]);
  if (!pieces.length) return null;
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => <i key={i} style={{ left: `${p.l}%`, background: p.c, animationDelay: `${p.d}s`, transform: `scale(${p.s})` }} />)}
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-3 mt-8">
      <h2 className="text-[20px] font-bold leading-tight">{children}</h2>
      {aside}
    </div>
  );
}
