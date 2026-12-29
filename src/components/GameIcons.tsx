import React from 'react';
import { UpgradeId } from '../types/game';

interface IconProps {
  className?: string;
}

/**
 * Custom geometric Greek-solar icon set crafted specifically for Asas de Sol.
 * Matches the faceted golden-ivory aesthetic of Icarus without generic wireframe clipart.
 */

export const WingCrestIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 4.2L9.4 10.6L2.2 6.8L5.4 12.6L3.6 15.2L8.8 14.8L7.4 18.4L12 16.2L16.6 18.4L15.2 14.8L20.4 15.2L18.6 12.6L21.8 6.8L14.6 10.6L12 4.2Z"
      fill="currentColor"
    />
    <path d="M12 7.8L13.6 12.2L12 14.4L10.4 12.2L12 7.8Z" fill="#0D111A" fillOpacity="0.45" />
  </svg>
);

export const SolarDiscIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 1.5L13.7 6.2L18.4 4.1L16.7 8.8L22.2 10.3L17.4 12.8L20.2 17.5L15.2 16.5L14.1 21.8L12 17.6L9.9 21.8L8.8 16.5L3.8 17.5L6.6 12.8L1.8 10.3L7.3 8.8L5.6 4.1L10.3 6.2L12 1.5Z"
      fill="currentColor"
      fillOpacity="0.28"
    />
    <polygon
      points="12,3.4 14.2,8.4 19.4,7.4 16.1,11.8 19.4,16.2 14.2,15.2 12,20.2 9.8,15.2 4.6,16.2 7.9,11.8 4.6,7.4 9.8,8.4"
      fill="currentColor"
    />
    <circle cx="12" cy="11.8" r="3.1" fill="#0D111A" fillOpacity="0.32" />
  </svg>
);

export const PlayChevronIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <polygon points="6.5,3.8 20.2,12 6.5,20.2 8.8,12" fill="currentColor" />
  </svg>
);

export const PauseBarsIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M5.5 4.5H10V19.5H5.5V4.5Z" fill="currentColor" />
    <path d="M14 4.5H18.5V19.5H14V4.5Z" fill="currentColor" />
  </svg>
);

export const RestartOrbitIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5.2 10.5A7 7 0 1 1 6.7 16.5"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="square"
    />
    <polygon points="2.8,7.2 8.8,7.8 5.2,12.8" fill="currentColor" />
  </svg>
);

export const TempleHomeIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <polygon points="12,3 21.5,8.5 2.5,8.5" fill="currentColor" />
    <rect x="4.5" y="10" width="2.6" height="8" fill="currentColor" />
    <rect x="10.7" y="10" width="2.6" height="8" fill="currentColor" />
    <rect x="16.9" y="10" width="2.6" height="8" fill="currentColor" />
    <rect x="3" y="19.2" width="18" height="2.2" fill="currentColor" />
  </svg>
);

export const TreasuryIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <polygon points="12,2.5 21,7.5 3,7.5" fill="currentColor" fillOpacity="0.9" />
    <path
      d="M4.5 9H19.5V18.5C19.5 19.6 18.6 20.5 17.5 20.5H6.5C5.4 20.5 4.5 19.6 4.5 18.5V9Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <polygon points="12,11.2 14.8,14.8 12,18.4 9.2,14.8" fill="currentColor" />
  </svg>
);

export const ForgeEmblemIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <polygon points="12,2.2 15.5,7.2 12,12.2 8.5,7.2" fill="currentColor" />
    <path d="M4 13.5H20L17.6 18.2H6.4L4 13.5Z" fill="currentColor" />
    <rect x="7.5" y="19.4" width="9" height="2" fill="currentColor" fillOpacity="0.7" />
  </svg>
);

export const DashBoltIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <polygon points="13.8,2 4.8,13.4 11.2,13.4 9.8,22 19.2,10.2 12.6,10.2" fill="currentColor" />
  </svg>
);

export const ShieldBadgeIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <polygon
      points="12,2.4 20,6.2 18.8,14.6 12,21.4 5.2,14.6 4,6.2"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    <polygon points="12,6.5 15.6,11.2 12,16.6 8.4,11.2" fill="currentColor" />
  </svg>
);

export const MagnetBadgeIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M6.5 4.5V12.5C6.5 15.5 9 18 12 18C15 18 17.5 15.5 17.5 12.5V4.5"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="square"
    />
    <rect x="4.6" y="3.5" width="3.8" height="3.2" fill="#FEF08A" />
    <rect x="15.6" y="3.5" width="3.8" height="3.2" fill="#FEF08A" />
  </svg>
);

export const WindGustIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M3 8.5H15.5L18.5 6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
    <path d="M3 12.5H20.5L18 14.8" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
    <path d="M6 16.5H14.5" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
  </svg>
);

export const FuryFlameIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <polygon
      points="12,2 17.2,9.2 15.6,12.2 18.4,14.8 12,21.8 5.6,14.8 8.4,12.2 6.8,9.2"
      fill="currentColor"
    />
    <polygon points="12,9.2 14.5,14.2 12,18.2 9.5,14.2" fill="#0D111A" fillOpacity="0.45" />
  </svg>
);

export const SoundWaveIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <polygon points="3.5,9 8.2,9 13.5,4.6 13.5,19.4 8.2,15 3.5,15" fill="currentColor" />
    <path d="M16.5 8.5L18.6 12L16.5 15.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="square" />
    <path d="M19.4 6L22 12L19.4 18" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.7" strokeLinecap="square" />
  </svg>
);

export const SoundMuteIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <polygon points="3.5,9 8.2,9 13.5,4.6 13.5,19.4 8.2,15 3.5,15" fill="currentColor" fillOpacity="0.65" />
    <path d="M16.5 9L21.5 15M21.5 9L16.5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
  </svg>
);

export const TuningDialIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M4 6.5H20M4 12H20M4 17.5H20" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.55" />
    <polygon points="9,4 11.6,6.5 9,9 6.4,6.5" fill="currentColor" />
    <polygon points="15.5,9.5 18.1,12 15.5,14.5 12.9,12" fill="currentColor" />
    <polygon points="10.5,15 13.1,17.5 10.5,20 7.9,17.5" fill="currentColor" />
  </svg>
);

export const CodeBracketIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M8.5 6.5L3 12L8.5 17.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="square" />
    <path d="M15.5 6.5L21 12L15.5 17.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="square" />
    <path d="M13.6 5.2L10.4 18.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="square" />
  </svg>
);

export const ExportArrowIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M12 3.5V14.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />
    <polygon points="7.2,11.6 16.8,11.6 12,16.8" fill="currentColor" />
    <path d="M4.5 16.5V20H19.5V16.5" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
  </svg>
);

export const CopySheetsIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="8.5" y="8.5" width="11" height="11" stroke="currentColor" strokeWidth="1.9" />
    <path d="M15.5 8.5V4.5H4.5V15.5H8.5" stroke="currentColor" strokeWidth="1.9" />
  </svg>
);

export const SealCheckIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M4.5 12.4L9.6 17.5L19.8 6.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
  </svg>
);

export const PadlockIcon: React.FC<IconProps> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M7.5 10.5V7.5C7.5 5 9.5 3.2 12 3.2C14.5 3.2 16.5 5 16.5 7.5V10.5"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="square"
    />
    <rect x="5" y="10.5" width="14" height="10.2" fill="currentColor" />
    <polygon points="12,13.6 13.6,15.6 12,17.6 10.4,15.6" fill="#0D111A" />
  </svg>
);

export const CloseCrossIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="square" />
  </svg>
);

export const ArrowNextIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M4.5 12H17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />
    <polygon points="14,6.8 20.5,12 14,17.2 15.8,12" fill="currentColor" />
  </svg>
);

export const VerifiedShieldIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <polygon
      points="12,2.2 20,5.8 18.8,14.8 12,21.6 5.2,14.8 4,5.8"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    <path d="M8.5 12.2L11 14.8L16 9.4" stroke="currentColor" strokeWidth="2.1" strokeLinecap="square" />
  </svg>
);

/**
 * Rich, sculpted multi-tone ability medallions for the Oficina de Poderes
 * and the in-game Mini Loja.
 */
export const AbilityMedallion: React.FC<{ id: UpgradeId; size?: 'sm' | 'md' }> = ({
  id,
  size = 'md',
}) => {
  const dims = size === 'sm' ? 'h-10 w-10' : 'h-12 w-12';

  if (id === 'magnet') {
    return (
      <svg viewBox="0 0 44 44" fill="none" className={`${dims} shrink-0`} aria-hidden="true">
        <defs>
          <linearGradient id="med-mag-bg" x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B122C" />
            <stop offset="100%" stopColor="#120E1D" />
          </linearGradient>
          <linearGradient id="med-mag-metal" x1="12" y1="10" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F9A8D4" />
            <stop offset="55%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#9D174D" />
          </linearGradient>
        </defs>
        <polygon
          points="22,2 40,12 40,32 22,42 4,32 4,12"
          fill="url(#med-mag-bg)"
          stroke="#F472B6"
          strokeOpacity="0.45"
          strokeWidth="1.4"
        />
        <polygon
          points="22,5.5 36.8,13.8 36.8,30.2 22,38.5 7.2,30.2 7.2,13.8"
          stroke="#F9A8D4"
          strokeOpacity="0.16"
          strokeWidth="1"
        />
        {/* Magnetic field arc */}
        <path
          d="M15 11.5C17 9.2 27 9.2 29 11.5"
          stroke="#FDE047"
          strokeWidth="1.4"
          strokeDasharray="2.5 2.5"
        />
        {/* Faceted horseshoe lodestone */}
        <path
          d="M14 14V23.5C14 27.9 17.6 31.5 22 31.5C26.4 31.5 30 27.9 30 23.5V14"
          stroke="url(#med-mag-metal)"
          strokeWidth="4.6"
          strokeLinecap="butt"
        />
        <rect x="11.7" y="12.5" width="4.6" height="4.2" fill="#FEF08A" />
        <rect x="27.7" y="12.5" width="4.6" height="4.2" fill="#FEF08A" />
        {/* Drawn crystal shard */}
        <polygon points="22,12.8 24.4,16.8 22,20.8 19.6,16.8" fill="#FEF08A" />
      </svg>
    );
  }

  if (id === 'dash') {
    return (
      <svg viewBox="0 0 44 44" fill="none" className={`${dims} shrink-0`} aria-hidden="true">
        <defs>
          <linearGradient id="med-dash-bg" x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#33200B" />
            <stop offset="100%" stopColor="#121420" />
          </linearGradient>
          <linearGradient id="med-dash-gold" x1="10" y1="8" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        <polygon
          points="22,2 40,12 40,32 22,42 4,32 4,12"
          fill="url(#med-dash-bg)"
          stroke="#F59E0B"
          strokeOpacity="0.5"
          strokeWidth="1.4"
        />
        {/* Upward wingtip chevrons */}
        <polygon points="22,9 33,21 28.2,21 22,14.4 15.8,21 11,21" fill="url(#med-dash-gold)" />
        <polygon points="22,17.2 31.5,27.5 27.2,27.5 22,21.8 16.8,27.5 12.5,27.5" fill="#FDE047" fillOpacity="0.88" />
        <polygon points="22,25.5 27,32 22,35.2 17,32" fill="#FEF08A" />
      </svg>
    );
  }

  if (id === 'fever') {
    return (
      <svg viewBox="0 0 44 44" fill="none" className={`${dims} shrink-0`} aria-hidden="true">
        <defs>
          <linearGradient id="med-fev-bg" x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B150E" />
            <stop offset="100%" stopColor="#14111C" />
          </linearGradient>
          <linearGradient id="med-fev-fire" x1="22" y1="7" x2="22" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#DC2626" />
          </linearGradient>
        </defs>
        <polygon
          points="22,2 40,12 40,32 22,42 4,32 4,12"
          fill="url(#med-fev-bg)"
          stroke="#FB923C"
          strokeOpacity="0.5"
          strokeWidth="1.4"
        />
        {/* Sculpted faceted solar flame */}
        <polygon
          points="22,7.5 29.8,17.5 27.6,21.4 31.4,24.8 22,35.6 12.6,24.8 16.4,21.4 14.2,17.5"
          fill="url(#med-fev-fire)"
        />
        <polygon points="22,15.5 26.2,23.2 22,30.2 17.8,23.2" fill="#FFFBEB" />
      </svg>
    );
  }

  // startShield — Bênção de Atena (Escudo Égide)
  return (
    <svg viewBox="0 0 44 44" fill="none" className={`${dims} shrink-0`} aria-hidden="true">
      <defs>
        <linearGradient id="med-shd-bg" x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0E2842" />
          <stop offset="100%" stopColor="#0D1422" />
        </linearGradient>
        <linearGradient id="med-shd-face" x1="12" y1="9" x2="32" y2="35" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="45%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
      </defs>
      <polygon
        points="22,2 40,12 40,32 22,42 4,32 4,12"
        fill="url(#med-shd-bg)"
        stroke="#38BDF8"
        strokeOpacity="0.5"
        strokeWidth="1.4"
      />
      {/* Sculpted Aegis crest */}
      <polygon
        points="22,8.2 33,13 31.2,25.5 22,35.2 12.8,25.5 11,13"
        fill="url(#med-shd-face)"
      />
      <polygon points="22,8.2 33,13 31.2,25.5 22,35.2" fill="#0C4A6E" fillOpacity="0.28" />
      <polygon points="22,13.5 26.5,20.5 22,28.5 17.5,20.5" fill="#FEF08A" />
    </svg>
  );
};

/**
 * Sculpted Golden Solar Victory Medallion for the Victory overlay.
 */
export const SolarVictoryMedallion: React.FC<IconProps> = ({ className = 'h-16 w-16' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="vic-sun-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.45" />
        <stop offset="70%" stopColor="#F59E0B" stopOpacity="0.12" />
        <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="vic-gold" x1="14" y1="10" x2="50" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFBEB" />
        <stop offset="48%" stopColor="#FDE047" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="30" fill="url(#vic-sun-glow)" />
    <circle cx="32" cy="32" r="22" stroke="#F59E0B" strokeOpacity="0.45" strokeWidth="1.2" />
    <polygon
      points="32,5 36.5,17.2 48.8,11.8 43.4,24 56,28.5 44.2,34.5 50.8,45.8 38.2,43.2 35,56 32,45.2 29,56 25.8,43.2 13.2,45.8 19.8,34.5 8,28.5 20.6,24 15.2,11.8 27.5,17.2"
      fill="url(#vic-gold)"
    />
    <circle cx="32" cy="31.5" r="9.5" fill="#181B2C" stroke="#FEF08A" strokeWidth="1.6" />
    <polygon points="32,24.8 36.2,31.5 32,38.2 27.8,31.5" fill="#FEF08A" />
  </svg>
);

/**
 * Clean fallback crest (replaces legacy origami jet image) if Icarus sprite is still loading.
 */
export const SolarWingCrest: React.FC<IconProps> = ({ className = 'h-16 w-16' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="crest-wing" x1="8" y1="12" x2="56" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFBEB" />
        <stop offset="50%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="24" r="10" fill="#FDE047" fillOpacity="0.22" />
    <path
      d="M32 10L25.5 27.5L6 16.5L14.5 33L9.5 40.5L23.5 39L19.5 49L32 43L44.5 49L40.5 39L54.5 40.5L49.5 33L58 16.5L38.5 27.5L32 10Z"
      fill="url(#crest-wing)"
    />
    <polygon points="32,19 36.5,31.5 32,39 27.5,31.5" fill="#FFFBEB" />
  </svg>
);
