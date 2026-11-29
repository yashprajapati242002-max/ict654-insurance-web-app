import React from 'react';

/** PolicyNest mark: a roof over a nest of policies, in the brand navy and sky blue. */
export function LogoMark({ size = 36, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="pn-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1a2d70" />
          <stop offset="1" stopColor="#3b9bd5" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill="url(#pn-grad)" />
      <path d="M10 23 L24 12 L38 23" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 29 Q24 38 34 29" fill="none" stroke="#9fd6f5" strokeWidth="3" strokeLinecap="round" />
      <path d="M17 26 Q24 32 31 26" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ size = 36, light = false, subtitle }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark size={size} />
      <div>
        <div className={`font-heading font-bold leading-tight text-lg ${light ? 'text-white' : 'text-[#1a2d70]'}`}>
          Policy<span className="text-[#3b9bd5]">Nest</span>
        </div>
        {subtitle && <div className={`text-xs ${light ? 'text-white/60' : 'text-gray-400'}`}>{subtitle}</div>}
      </div>
    </div>
  );
}
