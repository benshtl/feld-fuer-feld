import React from 'react';

export function PageHeader({ title, sub, aside }: { title: string; sub?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="pt-6 pb-5 lg:pt-10 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[32px] sm:text-[40px] font-bold leading-[1.05] tracking-[-0.02em] balance">{title}</h1>
        {sub && <p className="text-[16px] text-muted mt-1.5">{sub}</p>}
      </div>
      {aside}
    </div>
  );
}
