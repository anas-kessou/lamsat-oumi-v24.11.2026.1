import { useId } from 'react';

type ZelligeVariant = 'ivory' | 'subtle' | 'dark' | 'hero';
type ZelligeCornerPos = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
type ZelligeSize = 'sm' | 'md' | 'lg';

interface ZelligePatternBgProps {
  variant?: ZelligeVariant;
  className?: string;
}

const PATTERN_OPACITY: Record<ZelligeVariant, string> = {
  ivory: 'opacity-[0.085]',
  subtle: 'opacity-[0.06]',
  dark: 'opacity-[0.16]',
  hero: 'opacity-[0.18]',
};

export function ZelligePatternBg({
  variant = 'ivory',
  className = '',
}: ZelligePatternBgProps) {
  const rawId = useId().replace(/:/g, '');
  const gradId = `zg-grad-${rawId}`;
  const patId = `zg-pat-${rawId}`;
  const isLightOnDark = variant === 'dark' || variant === 'hero';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${PATTERN_OPACITY[variant]} ${className}`}
    >
      <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isLightOnDark ? '#E8C885' : '#B88A3D'} />
            <stop offset="50%" stopColor={isLightOnDark ? '#F5DEAE' : '#D5A95A'} />
            <stop offset="100%" stopColor={isLightOnDark ? '#C99B49' : '#9B712D'} />
          </linearGradient>

          <pattern id={patId} width="120" height="120" patternUnits="userSpaceOnUse">
            {/* Inner Moroccan 8-pointed Star (Khatam) */}
            <polygon
              points="60,40 64.2,49.8 74.1,45.9 70.2,55.8 80,60 70.2,64.2 74.1,74.1 64.2,70.2 60,80 55.8,70.2 45.9,74.1 49.8,64.2 40,60 49.8,55.8 45.9,45.9 55.8,49.8"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="1.05"
              strokeLinejoin="round"
            />

            {/* Interlocking Outer 8-Fold Chevron Petals */}
            <polygon
              points="60,22 67,35 81,28 77,43 92,43 85,53 98,60 85,67 92,77 77,77 81,92 67,85 60,98 53,85 39,92 43,77 28,77 35,67 22,60 35,53 28,43 43,43 39,28 53,35"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="0.95"
              strokeLinejoin="round"
            />

            {/* Diagonal Geometric Ribs Connecting Adjacent Stars */}
            <path
              d="M39,28 L28,17 L17,28 L28,39 M81,28 L92,17 L103,28 L92,39 M81,92 L92,103 L103,92 L92,81 M39,92 L28,103 L17,92 L28,81"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="0.85"
              strokeLinejoin="round"
            />

            {/* Edge Bridging Diamonds (Top / Bottom / Left / Right) */}
            <path
              d="M60,0 L68,11 L60,22 L52,11 Z M60,98 L68,109 L60,120 L52,109 Z M0,60 L11,52 L22,60 L11,68 Z M98,60 L109,52 L120,60 L109,68 Z"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />

            {/* Corner 4-Pointed Compass Cross-Star Quarters (Form Complete Cross-Star on Tile) */}
            <path
              d="M0,18 L6,6 L18,0 M102,0 L114,6 L120,18 M120,102 L114,114 L102,120 M18,120 L6,114 L0,102"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="0.95"
              strokeLinejoin="round"
            />

            {/* Inner Fine Octagon Ring Accent */}
            <polygon
              points="60,48 68.5,51.5 72,60 68.5,68.5 60,72 51.5,68.5 48,60 51.5,51.5"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="0.65"
              strokeLinejoin="round"
            />
          </pattern>
        </defs>

        <rect width="100%" height="100%" fill={`url(#${patId})`} />
      </svg>
    </div>
  );
}

interface ZelligeCornerProps {
  position: ZelligeCornerPos;
  variant?: ZelligeVariant;
  size?: ZelligeSize;
  className?: string;
}

const CORNER_POSITION_CLASSES: Record<ZelligeCornerPos, string> = {
  'top-left': 'top-0 left-0',
  'top-right': 'top-0 right-0 scale-x-[-1]',
  'bottom-left': 'bottom-0 left-0 scale-y-[-1]',
  'bottom-right': 'bottom-0 right-0 scale-[-1]',
};

const CORNER_SIZE_CLASSES: Record<ZelligeSize, string> = {
  sm: 'w-20 h-20 sm:w-24 sm:h-24',
  md: 'w-28 h-28 sm:w-36 sm:h-36',
  lg: 'w-36 h-36 sm:w-48 sm:h-48',
};

const CORNER_OPACITY: Record<ZelligeVariant, string> = {
  ivory: 'opacity-[0.28]',
  subtle: 'opacity-[0.20]',
  dark: 'opacity-[0.36]',
  hero: 'opacity-[0.42]',
};

export function ZelligeCorner({
  position,
  variant = 'ivory',
  size = 'md',
  className = '',
}: ZelligeCornerProps) {
  const rawId = useId().replace(/:/g, '');
  const gradId = `zc-grad-${rawId}`;
  const isLightOnDark = variant === 'dark' || variant === 'hero';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute ${CORNER_POSITION_CLASSES[position]} ${CORNER_SIZE_CLASSES[size]} ${CORNER_OPACITY[variant]} ${className}`}
    >
      <svg viewBox="0 0 180 180" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isLightOnDark ? '#F3D89B' : '#B88A3D'} />
            <stop offset="55%" stopColor={isLightOnDark ? '#E8C885' : '#D4A857'} />
            <stop offset="100%" stopColor={isLightOnDark ? '#B88A3D' : '#8F6827'} />
          </linearGradient>
        </defs>

        {/* Primary Corner Moroccan 8-Pointed Star Cluster (Inspired by Reference Zellige Geometry) */}
        <g
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="1.25"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {/* Corner Filigree Frame */}
          <path d="M4,158 L4,4 L158,4" strokeWidth="1" opacity="0.7" />

          {/* Main 8-Pointed Star Rosette at (62, 62) */}
          <polygon points="62,40 66.8,51 78,46 73,57.2 84,62 73,66.8 78,78 66.8,73 62,84 57.2,73 46,78 51,66.8 40,62 51,57.2 46,46 57.2,51" />

          {/* Surrounding Interlocking 8-Fold Zellige Petals */}
          <polygon points="62,22 70,35 85,27 81,43 97,43 89,54 102,62 89,70 97,81 81,81 85,97 70,89 62,102 54,89 39,97 43,81 27,81 35,70 22,62 35,54 27,43 43,43 39,27 54,35" />

          {/* Top-Left Diagonal Quarter Star Anchor */}
          <polygon points="10,10 18,4 28,14 14,28 4,18" />
          <path d="M28,14 L39,27 M14,28 L27,43" />

          {/* 4-Pointed Compass Cross-Star Top Pocket (108, 28) */}
          <polygon points="108,14 112.5,23.5 122,28 112.5,32.5 108,42 103.5,32.5 94,28 103.5,23.5" />

          {/* 4-Pointed Compass Cross-Star Left Pocket (28, 108) */}
          <polygon points="28,94 32.5,103.5 42,108 32.5,112.5 28,122 23.5,112.5 14,108 23.5,103.5" />

          {/* Secondary Edge Half-Rosettes Along Top & Left */}
          <path d="M122,28 L138,16 L146,28 L162,16 L154,36 L138,34 Z" />
          <path d="M28,122 L16,138 L28,146 L16,162 L36,154 L34,138 Z" />

          {/* Bridging Diamonds */}
          <polygon points="62,8 70,15 62,22 54,15" />
          <polygon points="8,62 15,54 22,62 15,70" />
          <polygon points="102,62 111,54 120,62 111,70" />
          <polygon points="62,102 70,111 62,120 54,111" />
        </g>
      </svg>
    </div>
  );
}

interface ZelligeCornersProps {
  variant?: ZelligeVariant;
  size?: ZelligeSize;
  allCorners?: boolean;
}

export function ZelligeCorners({
  variant = 'ivory',
  size = 'md',
  allCorners = false,
}: ZelligeCornersProps) {
  return (
    <>
      <ZelligeCorner position="top-left" variant={variant} size={size} />
      <ZelligeCorner position="bottom-right" variant={variant} size={size} />
      {allCorners && (
        <>
          <ZelligeCorner position="top-right" variant={variant} size={size} />
          <ZelligeCorner position="bottom-left" variant={variant} size={size} />
        </>
      )}
    </>
  );
}

interface ZelligeDividerProps {
  variant?: 'ivory' | 'dark';
  className?: string;
}

export function ZelligeDivider({ variant = 'ivory', className = '' }: ZelligeDividerProps) {
  const rawId = useId().replace(/:/g, '');
  const gradId = `zd-grad-${rawId}`;
  const isDark = variant === 'dark';

  return (
    <div
      aria-hidden="true"
      className={`max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-3 sm:gap-4 ${className}`}
    >
      <div
        className={`flex-1 h-px bg-gradient-to-r from-transparent ${
          isDark ? 'via-[#E8C885]/55 to-[#E8C885]/65' : 'via-[#B88A3D]/35 to-[#B88A3D]/55'
        }`}
      />
      <svg
        viewBox="0 0 120 28"
        className="w-24 sm:w-28 h-6 shrink-0"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isDark ? '#D5A95A' : '#B88A3D'} />
            <stop offset="50%" stopColor={isDark ? '#F3D89B' : '#DFB96E'} />
            <stop offset="100%" stopColor={isDark ? '#D5A95A' : '#B88A3D'} />
          </linearGradient>
        </defs>
        <g
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="1.1"
          strokeLinejoin="round"
        >
          {/* Left Diamond */}
          <polygon points="22,14 31,9 40,14 31,19" />
          {/* Center Moroccan 8-Pointed Star */}
          <polygon points="60,3 63,10 70,7 67,14 70,21 63,18 60,25 57,18 50,21 53,14 50,7 57,10" />
          <polygon points="60,8 62.5,11.5 66,14 62.5,16.5 60,20 57.5,16.5 54,14 57.5,11.5" strokeWidth="0.8" />
          {/* Right Diamond */}
          <polygon points="80,14 89,9 98,14 89,19" />
          {/* Connecting Hairlines */}
          <path d="M4,14 L22,14 M40,14 L50,14 M70,14 L80,14 M98,14 L116,14" strokeWidth="0.9" opacity="0.7" />
        </g>
      </svg>
      <div
        className={`flex-1 h-px bg-gradient-to-l from-transparent ${
          isDark ? 'via-[#E8C885]/55 to-[#E8C885]/65' : 'via-[#B88A3D]/35 to-[#B88A3D]/55'
        }`}
      />
    </div>
  );
}
