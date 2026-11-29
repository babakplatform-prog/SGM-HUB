import React from 'react';
import {KWARA_STATE_LOGO_URL} from '../data/kwaraConfig';
import type {SupportGroup} from '../types';

export const ApcLogoMark: React.FC<{className?: string}> = ({className = 'w-9 h-9'}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Crisp outer border matching the official APC square badge */}
    <rect x="2" y="2" width="60" height="60" rx="4" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
    <clipPath id="apc-badge-clip">
      <rect x="4" y="4" width="56" height="56" rx="2.5" />
    </clipPath>
    <g clipPath="url(#apc-badge-clip)">
      {/* Top 3 vertical stripes: Green | White | Sky Blue */}
      <rect x="4" y="4" width="18.7" height="39" fill="#009A44" />
      <rect x="22.7" y="4" width="18.6" height="39" fill="#FFFFFF" />
      <rect x="41.3" y="4" width="18.7" height="39" fill="#29ABE2" />

      {/* Traditional broom held upright in center white stripe */}
      <path
        d="M27.2 8.5L29.6 27.5H34.4L36.8 8.5L34.7 9.6L33.5 8L32 9.5L30.5 8L29.3 9.6L27.2 8.5Z"
        fill="#D4A359"
        stroke="#8C5E22"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path d="M29.4 10.5L30.6 27" stroke="#8C5E22" strokeWidth="0.8" strokeLinecap="round" />
      <path d="M32 9.5V27" stroke="#8C5E22" strokeWidth="0.85" strokeLinecap="round" />
      <path d="M34.6 10.5L33.4 27" stroke="#8C5E22" strokeWidth="0.8" strokeLinecap="round" />

      {/* Broom binding cord */}
      <rect x="29.3" y="25.8" width="5.4" height="2.4" rx="0.8" fill="#7C2D12" />

      {/* Hand gripping the broom base */}
      <path
        d="M28.4 28.4C28.4 27.4 29.2 26.8 30.2 26.8H33.8C34.8 26.8 35.6 27.5 35.6 28.5V34.6C35.6 35.8 34.8 36.8 33.7 37.2V43H30.3V37.2C29.2 36.8 28.4 35.8 28.4 34.6V28.4Z"
        fill="#8D5524"
        stroke="#5C3412"
        strokeWidth="0.9"
      />
      <path d="M28.7 29.8H35.3" stroke="#5C3412" strokeWidth="0.75" />
      <path d="M28.7 32.1H35.3" stroke="#5C3412" strokeWidth="0.75" />
      <path d="M28.7 34.4H35.3" stroke="#5C3412" strokeWidth="0.75" />

      {/* Bottom solid Red APC band */}
      <rect x="4" y="43" width="56" height="17" fill="#DC1E25" />
      <text
        x="32"
        y="55.6"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="12.5"
        fontWeight="900"
        fontFamily="Arial, Helvetica, sans-serif"
        letterSpacing="1.2"
      >
        APC
      </text>
    </g>
  </svg>
);

export const KwaraStateLogoMark: React.FC<{className?: string}> = ({className = 'w-9 h-9'}) => {
  const [imgError, setImgError] = React.useState(false);

  if (!imgError) {
    return (
      <img
        src={KWARA_STATE_LOGO_URL}
        alt="Kwara State Government Official Logo"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${className} rounded-full object-cover bg-white border border-[#E2E8F0] dark:border-slate-700`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="30" fill="#FFFFFF" stroke="#006837" strokeWidth="2.2" />
      <path
        d="M17 17H47V32C47 41.5 39.8 48.2 32 51C24.2 48.2 17 41.5 17 32V17Z"
        fill="#006837"
      />
      <text
        x="32"
        y="52.6"
        textAnchor="middle"
        fill="#0F172A"
        fontSize="7.4"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, Arial, sans-serif"
      >
        KWARA
      </text>
    </svg>
  );
};

export const AppLogoMark: React.FC<{className?: string}> = ({className = 'w-9 h-9'}) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="48" height="48" rx="12" fill="#F97316" />
    <path
      d="M24 7L38 12.5V23C38 31.8 32 39 24 41.5C16 39 10 31.8 10 23V12.5L24 7Z"
      fill="#FFFFFF"
      fillOpacity="0.16"
      stroke="#FFFFFF"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M24 13L21.5 22H26.5L24 13Z" fill="#FFFFFF" />
    <rect x="22.5" y="22" width="3" height="3.2" rx="1" fill="#FFFFFF" />
    <path
      d="M19.5 26.2H28.5L31.2 34C29.1 35.2 26.6 36 24 36C21.4 36 18.9 35.2 16.8 34L19.5 26.2Z"
      fill="#FFFFFF"
    />
    <path d="M22 26.2L20.5 34.4" stroke="#F97316" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M24 26.2V35.5" stroke="#F97316" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M26 26.2L27.5 34.4" stroke="#F97316" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

const GROUP_COLOR_PALETTE = [
  '#F97316',
  '#009A44',
  '#0284C7',
  '#15803D',
  '#B45309',
  '#0F766E',
  '#7C2D12',
  '#1D4ED8',
  '#DC2626',
  '#0369A1',
];

export function resolveGroupColor(group?: Partial<SupportGroup> | null): string {
  if (group?.brandColor) return group.brandColor;
  const seed = (group?.acronym || group?.name || 'SGM')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return GROUP_COLOR_PALETTE[seed % GROUP_COLOR_PALETTE.length];
}

export const GroupAssociationLogo: React.FC<{
  group?: Partial<SupportGroup> | null;
  fallbackName?: string;
  className?: string;
}> = ({group, fallbackName, className = 'w-12 h-12'}) => {
  if (group?.logoUrl) {
    return (
      <img
        src={group.logoUrl}
        alt={group.name || fallbackName || 'Support Group Logo'}
        referrerPolicy="no-referrer"
        className={`${className} rounded-xl object-cover border border-[#FED7AA] bg-white`}
      />
    );
  }

  const label = (
    group?.acronym ||
    (fallbackName || group?.name || 'SGM')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 4)
      .map((w) => w[0]?.toUpperCase())
      .join('')
  ).slice(0, 5);

  const color = resolveGroupColor(group);

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#FFFFFF" stroke={color} strokeWidth="2.5" />
      <path
        d="M32 9L52 16.5V31C52 42.5 43.2 51.4 32 55C20.8 51.4 12 42.5 12 31V16.5L32 9Z"
        fill={color}
      />
      <path
        d="M32 13L48 19.2V31C48 40.3 40.8 47.6 32 50.8C23.2 47.6 16 40.3 16 31V19.2L32 13Z"
        stroke="#FFFFFF"
        strokeOpacity="0.4"
        strokeWidth="1.2"
      />
      <circle cx="32" cy="23.5" r="3" fill="#FFFFFF" fillOpacity="0.9" />
      <text
        x="32"
        y="38.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize={label.length >= 5 ? '10.5' : '12'}
        fontWeight="900"
        fontFamily="Plus Jakarta Sans, Arial, sans-serif"
        letterSpacing="0.4"
      >
        {label}
      </text>
    </svg>
  );
};

export const ApcSpinningLoader: React.FC<{
  label?: string;
  sizeClass?: string;
}> = ({label = 'Loading...', sizeClass = 'w-8 h-8'}) => (
  <div className="flex flex-col items-center justify-center gap-2 text-center">
    <div className="relative flex items-center justify-center">
      {/* Subtle, light spinning G-shaped arc */}
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${sizeClass} animate-spin`}
        aria-hidden="true"
      >
        <circle
          cx="18"
          cy="18"
          r="14"
          stroke="#F97316"
          strokeOpacity="0.18"
          strokeWidth="2"
        />
        <path
          d="M27.9 10.5A14 14 0 1 0 32 18H21.5"
          stroke="#F97316"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
    {label && (
      <span className="text-[11px] font-medium text-[#475569] dark:text-slate-400">
        {label}
      </span>
    )}
  </div>
);

export const ApcHamburgerIcon: React.FC<{className?: string}> = ({className = 'w-6 h-6'}) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path d="M7.5 4.5L6.5 11.5H9.5L8.5 4.5H7.5Z" fill="#F97316" />
    <rect x="6" y="11.5" width="4" height="2" rx="0.8" fill="currentColor" />
    <path
      d="M5.2 14.2H10.8L12.5 22.8C10.9 23.6 9.5 24 8 24C6.5 24 5.1 23.6 3.5 22.8L5.2 14.2Z"
      fill="#F97316"
    />
    <path d="M7 14.4L6.2 23" stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" />
    <path d="M8 14.4V23.4" stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" />
    <path d="M9 14.4L9.8 23" stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" />

    <path d="M14.5 8H24.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M14.5 14H24.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M14.5 20H21.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const LeadershipCrestSvg: React.FC<{
  initials: string;
  variant: 'patron' | 'adviser';
}> = ({initials, variant}) => (
  <svg viewBox="0 0 80 80" fill="none" className="w-16 h-16 shrink-0" aria-hidden="true">
    <circle
      cx="40"
      cy="40"
      r="38"
      fill={variant === 'patron' ? '#FFF7ED' : '#F97316'}
      stroke={variant === 'patron' ? '#FED7AA' : '#EA580C'}
      strokeWidth="2"
    />
    <circle
      cx="40"
      cy="40"
      r="31"
      stroke={variant === 'patron' ? '#F97316' : '#FFFFFF'}
      strokeOpacity={variant === 'patron' ? '0.35' : '0.4'}
      strokeWidth="1.25"
      strokeDasharray="3 3"
    />
    <text
      x="40"
      y="46"
      textAnchor="middle"
      fill={variant === 'patron' ? '#EA580C' : '#FFFFFF'}
      fontSize="20"
      fontWeight="700"
      fontFamily="Plus Jakarta Sans, sans-serif"
      letterSpacing="0.04em"
    >
      {initials}
    </text>
  </svg>
);
