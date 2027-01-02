import React from 'react';
import { Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildSocialConnectItems, type SocialChannelItem, type SocialPlatformKey } from '../shared/auraLogic';

export function SocialPlatformIcon({
  platform,
  className = 'w-4 h-4',
}: {
  platform: SocialPlatformKey;
  className?: string;
}) {
  switch (platform) {
    case 'email':
      return <Mail className={className} aria-hidden="true" />;

    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.77 14.12c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.93-4.36-.14-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.28 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.26.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.7-.17 1.38z" />
        </svg>
      );

    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M13.5 22v-8.8h2.95l.44-3.43H13.5V7.58c0-.99.28-1.67 1.7-1.67h1.81V2.84c-.31-.04-1.39-.14-2.65-.14-2.62 0-4.42 1.6-4.42 4.54v2.53H7v3.43h2.94V22h3.56z" />
        </svg>
      );

    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.21 13.02 9.94V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
        </svg>
      );

    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );

    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M23.02 6.82a2.99 2.99 0 0 0-2.1-2.12C19.06 4.2 12 4.2 12 4.2s-7.06 0-8.92.5A2.99 2.99 0 0 0 .98 6.82C.5 8.69.5 12.5.5 12.5s0 3.81.48 5.68a2.99 2.99 0 0 0 2.1 2.12c1.86.5 8.92.5 8.92.5s7.06 0 8.92-.5a2.99 2.99 0 0 0 2.1-2.12c.48-1.87.48-5.68.48-5.68s0-3.81-.48-5.68zM9.75 16.02V8.98L15.85 12.5l-6.1 3.52z" />
        </svg>
      );

    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" />
        </svg>
      );

    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
  }
}

export function SocialConnectBar({
  variant = 'standard',
  includeEmail = true,
  showLabel = false,
  overrideLegal,
  className = '',
}: {
  variant?: 'compact' | 'standard';
  includeEmail?: boolean;
  showLabel?: boolean;
  overrideLegal?: {
    verificationEmail?: string;
    socialLinks?: {
      facebook?: string;
      linkedin?: string;
      instagram?: string;
      youtube?: string;
      whatsapp?: string;
    };
  };
  className?: string;
}) {
  const { bootstrap, lang } = useApp();
  const legal = overrideLegal || bootstrap?.legal;
  const items: SocialChannelItem[] = buildSocialConnectItems(legal, { includeEmail });

  if (items.length === 0) return null;

  const isCompact = variant === 'compact';

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {showLabel && (
        <span className="text-xs font-semibold text-[#153B3A] mr-1">
          {lang === 'bn' ? 'যোগাযোগ ও সোশ্যাল:' : 'Connect:'}
        </span>
      )}
      <div className={`flex flex-wrap items-center ${isCompact ? 'gap-1.5' : 'gap-2'}`}>
        {items.map((item) => {
          const accessibleLabel = lang === 'bn' ? item.labelBn : item.label;
          return (
            <a
              key={item.key}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noopener noreferrer' : undefined}
              aria-label={accessibleLabel}
              title={accessibleLabel}
              className={
                isCompact
                  ? 'inline-flex items-center justify-center w-6 h-6 rounded border border-[#DCE8E2] bg-white text-[#153B3A] hover:text-[#007F78] hover:border-[#007F78] transition-colors'
                  : 'inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#DCE8E2] bg-white text-[#153B3A] hover:bg-[#007F78] hover:text-white hover:border-[#007F78] transition-colors'
              }
            >
              <SocialPlatformIcon
                platform={item.key}
                className={isCompact ? 'w-3.5 h-3.5' : 'w-4 h-4'}
              />
            </a>
          );
        })}
      </div>
    </div>
  );
}
