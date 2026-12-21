import { useId } from 'react';

interface NeetOsLogoProps {
  accent: string;
  secondary?: string;
  size?: number;
  className?: string;
}

/**
 * Synapse brand emblem:
 * Soft obsidian rounded-squircle housing a bold dual-tone medical/neural ECG pulse
 * that ascends into a luminous focus node. Dynamically shifts with the active theme.
 */
export function NeetOsLogo({
  accent,
  secondary = '#A78BFA',
  size = 32,
  className = '',
}: NeetOsLogoProps) {
  const uid = useId().replace(/:/g, '');
  const strokeGrad = `synapse-stroke-${uid}`;
  const bgGlow = `synapse-glow-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={strokeGrad} x1="6" y1="30" x2="34" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={secondary} />
          <stop offset="55%" stopColor={accent} />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
        <radialGradient id={bgGlow} cx="72%" cy="24%" r="72%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
          <stop offset="100%" stopColor="#0C0E18" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Rounded Squircle Housing */}
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="11"
        fill="#0D101B"
        stroke={`url(#${strokeGrad})`}
        strokeOpacity="0.5"
        strokeWidth="1.4"
      />
      <rect x="2.7" y="2.7" width="34.6" height="34.6" rx="10.3" fill={`url(#${bgGlow})`} />

      {/* Subtle horizon grid echo */}
      <path d="M8 22H32" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="1" strokeDasharray="2 2.5" />

      {/* Bold Ascending Synapse ECG Pulse Wave */}
      <path
        d="M7.5 22.5H13L16.5 14L20.5 28L25.5 12L28.5 19.5H32.5"
        stroke={`url(#${strokeGrad})`}
        strokeWidth="2.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Luminous Apex Peak Node */}
      <circle cx="25.5" cy="12" r="2.7" fill={accent} />
      <circle cx="25.5" cy="12" r="1.2" fill="#FFFFFF" />
    </svg>
  );
}
