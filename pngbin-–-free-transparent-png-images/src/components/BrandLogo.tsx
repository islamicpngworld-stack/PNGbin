import React from 'react';

export const BrandLogo: React.FC<{ light?: boolean; size?: 'sm' | 'md' }> = ({
  light = false,
  size = 'md',
}) => {
  const iconDim = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textClass = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        className={iconDim}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <rect
          width="64"
          height="64"
          rx="14"
          fill={light ? '#1E293B' : '#0F172A'}
        />
        <path d="M16 18H36V38H16V18Z" fill="#2563EB" />
        <path d="M26 26H46V46H26V26Z" fill="#FFFFFF" fillOpacity="0.94" />
        <rect x="26" y="26" width="10" height="10" fill="#CBD5E1" fillOpacity="0.55" />
        <rect x="36" y="36" width="10" height="10" fill="#CBD5E1" fillOpacity="0.55" />
        <circle cx="48" cy="16" r="5" fill="#F59E0B" />
      </svg>
      <span
        className={`font-display font-bold tracking-tight ${textClass} ${
          light ? 'text-white' : 'text-slate-900'
        }`}
      >
        PNG<span className="text-blue-600">bin</span>
      </span>
    </span>
  );
};
