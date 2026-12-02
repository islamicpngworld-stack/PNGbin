import React, { useEffect, useRef } from 'react';
import { useCatalog } from '../contexts/CatalogContext.tsx';
import { AdPlacementKey } from '../types.ts';

interface AdSlotProps {
  placement: AdPlacementKey;
  className?: string;
}

export const AdSlot: React.FC<AdSlotProps> = ({ placement, className = '' }) => {
  const { siteConfig } = useCatalog();
  const containerRef = useRef<HTMLDivElement>(null);
  const config = siteConfig.adPlacements[placement];

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !config?.enabled || !config.code?.trim()) return;

    el.innerHTML = '';
    const range = document.createRange();
    const fragment = range.createContextualFragment(config.code);
    el.appendChild(fragment);

    return () => {
      if (el) el.innerHTML = '';
    };
  }, [config?.enabled, config?.code]);

  if (!config || !config.enabled || !config.code?.trim()) {
    return null;
  }

  return (
    <aside
      aria-label={`Advertisement - ${config.label}`}
      className={className}
    >
      <div className="border border-slate-200 bg-slate-50 rounded-xl p-3 text-center overflow-hidden">
        <span className="block text-[11px] text-slate-400 mb-1.5">Advertisement</span>
        <div ref={containerRef} className="min-h-[60px] flex items-center justify-center" />
      </div>
    </aside>
  );
};
