import React from 'react';

interface NakshiKanthaDividerProps {
  label?: string;
  className?: string;
}

/**
 * Subtle Bangladeshi Nakshi Kantha running-stitch border motif
 * rendered with crisp SVG dashes in AURA teal (#007F78) and green (#42B86B).
 */
export function NakshiKanthaDivider({ label, className = '' }: NakshiKanthaDividerProps) {
  return (
    <div
      className={`my-6 flex items-center gap-3 select-none ${className}`}
      role="separator"
      aria-label={label || 'Section divider'}
    >
      <div className="flex-1 overflow-hidden" aria-hidden="true">
        <svg className="w-full h-3" preserveAspectRatio="none" viewBox="0 0 600 12" fill="none">
          <line
            x1="0"
            y1="4"
            x2="600"
            y2="4"
            stroke="#007F78"
            strokeWidth="1.5"
            strokeDasharray="10 6"
            strokeOpacity="0.55"
          />
          <line
            x1="4"
            y1="9"
            x2="600"
            y2="9"
            stroke="#42B86B"
            strokeWidth="1.25"
            strokeDasharray="6 10"
            strokeOpacity="0.55"
          />
        </svg>
      </div>
      {label ? (
        <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#007F78] px-2 min-w-0 text-center sm:shrink-0">
          ◆ {label} ◆
        </span>
      ) : (
        <svg width="20" height="12" viewBox="0 0 20 12" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M10 1L16 6L10 11L4 6L10 1Z" stroke="#007F78" strokeWidth="1.25" />
          <circle cx="10" cy="6" r="1.5" fill="#42B86B" />
        </svg>
      )}
      <div className="flex-1 overflow-hidden" aria-hidden="true">
        <svg className="w-full h-3" preserveAspectRatio="none" viewBox="0 0 600 12" fill="none">
          <line
            x1="0"
            y1="4"
            x2="600"
            y2="4"
            stroke="#007F78"
            strokeWidth="1.5"
            strokeDasharray="10 6"
            strokeOpacity="0.55"
          />
          <line
            x1="4"
            y1="9"
            x2="600"
            y2="9"
            stroke="#42B86B"
            strokeWidth="1.25"
            strokeDasharray="6 10"
            strokeOpacity="0.55"
          />
        </svg>
      </div>
    </div>
  );
}
