import React from 'react';

interface AuraLogoProps {
  variant?: 'horizontal' | 'compact';
  className?: string;
}

/**
 * Renders the official uploaded AURA Foundation Horizontal Logo
 * (/assets/aura-logo.png) with clean framing that crops out
 * the sheet caption ("Horizontal Logo (Website / Banner)") and side guide lines.
 */
export function AuraLogo({ variant = 'horizontal', className = '' }: AuraLogoProps) {
  if (variant === 'compact') {
    return (
      <span
        className={`relative inline-block overflow-hidden bg-white select-none ${className}`}
        style={{ width: '44px', height: '42px' }}
        aria-label="AURA Foundation emblem"
      >
        <img
          src="/assets/aura-logo.png"
          alt="AURA Foundation official geometric emblem"
          referrerPolicy="no-referrer"
          className="absolute max-w-none pointer-events-none"
          style={{
            width: '142px',
            height: 'auto',
            top: '-4px',
            left: '-8px',
          }}
        />
      </span>
    );
  }

  return (
    <span
      className={`relative inline-block overflow-hidden bg-white select-none shrink-0 ${className}`}
      style={{ width: '176px', height: '56px' }}
    >
      <img
        src="/assets/aura-logo.png"
        alt="AURA Foundation — Action for Unity, Rights and Advancement Foundation"
        referrerPolicy="no-referrer"
        className="w-full h-auto block pointer-events-none"
        style={{
          transform: 'scale(1.08) translateY(-6%)',
          transformOrigin: 'center top',
        }}
      />
    </span>
  );
}
