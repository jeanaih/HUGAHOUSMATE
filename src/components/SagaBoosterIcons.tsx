import type { SagaBoosterId } from '../game/sagaBoosters';
import { CastAvatar } from './CastAvatar';

export function PizzaBombSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 15C16 7 32 7 40 15L24 43L8 15Z"
        fill="#FBBF24"
        stroke="#2B1B12"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M7 15C15.5 6.2 32.5 6.2 41 15L38 19.5C31 12.6 17 12.6 10 19.5L7 15Z"
        fill="#D97706"
        stroke="#2B1B12"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M13.5 19.5L24 37.5L34.5 19.5" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
      <circle cx="20" cy="21" r="3.4" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.8" />
      <circle cx="28.5" cy="22.5" r="3.2" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.8" />
      <circle cx="23.5" cy="30.5" r="3" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.8" />
      <path d="M38 6L40 10L44 11L40 12.5L39 16L37.5 12.5L34 11L37.5 10L38 6Z" fill="#FEF08A" stroke="#EA580C" strokeWidth="1.2" />
    </svg>
  );
}

export function FudgeeBarrSvg({
  orientation = 'h',
  className = 'w-7 h-7',
}: {
  orientation?: 'h' | 'v';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      style={orientation === 'v' ? { transform: 'rotate(90deg)' } : undefined}
      aria-hidden="true"
    >
      <rect
        x="5"
        y="12"
        width="38"
        height="24"
        rx="6"
        fill="#4A2511"
        stroke="#2B1B12"
        strokeWidth="3.2"
      />
      <rect
        x="8"
        y="15"
        width="32"
        height="11"
        rx="4"
        fill="#7C3F1D"
      />
      <path
        d="M11 20C14 16.5 17 23.5 20 20C23 16.5 26 23.5 29 20C32 16.5 35 23.5 37 20"
        stroke="#F59E0B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M9 28.5H39" stroke="#FDE68A" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
      <path d="M2 24L7 20V28L2 24Z" fill="#38BDF8" stroke="#2B1B12" strokeWidth="1.5" />
      <path d="M46 24L41 20V28L46 24Z" fill="#38BDF8" stroke="#2B1B12" strokeWidth="1.5" />
    </svg>
  );
}

export function DoweeDonutSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="18" fill="#E6A15C" stroke="#2B1B12" strokeWidth="3.2" />
      <path
        d="M9.5 21C10.5 12 16.8 7 24 7C31.5 7 37.8 12.2 38.6 20.5C37 23.5 34.5 22 33 24.5C31.5 27 28.5 25 27 28C25.5 31 21 30.5 19.5 28C18 25.5 14 27 12.5 24.5C11.2 22.5 9.8 23.2 9.5 21Z"
        fill="#EC4899"
        stroke="#2B1B12"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="24" r="6" fill="#FFF8EB" stroke="#2B1B12" strokeWidth="2.8" />
      <line x1="16" y1="14" x2="19" y2="12.5" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="28" y1="12" x2="31" y2="14" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="33" y1="18.5" x2="35.5" y2="17" stroke="#A7F3D0" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="13" y1="19" x2="15.5" y2="20.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M24 1V5M24 43V47M1 24H5M43 24H47" stroke="#FACC15" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function DominoZapSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <g transform="rotate(-12 24 24)">
        <rect
          x="12"
          y="4"
          width="24"
          height="40"
          rx="5.5"
          fill="#FFFDF8"
          stroke="#2B1B12"
          strokeWidth="3.2"
        />
        <line x1="14.5" y1="24" x2="33.5" y2="24" stroke="#2B1B12" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="19" cy="11" r="2.5" fill="#2563EB" />
        <circle cx="29" cy="11" r="2.5" fill="#EC4899" />
        <circle cx="24" cy="17.5" r="2.5" fill="#7C3AED" />
        <circle cx="19" cy="30.5" r="2.5" fill="#D92654" />
        <circle cx="29" cy="30.5" r="2.5" fill="#F59E0B" />
        <circle cx="19" cy="37.5" r="2.5" fill="#10B981" />
        <circle cx="29" cy="37.5" r="2.5" fill="#2563EB" />
      </g>
      <path
        d="M39 6L35 14H40L36 22L44 12.5H39.5L43 6H39Z"
        fill="#FACC15"
        stroke="#2B1B12"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MopItemSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* Wooden handle angled diagonally */}
      <path
        d="M37 7L19.5 24.5"
        stroke="#2B1B12"
        strokeWidth="7.4"
        strokeLinecap="round"
      />
      <path
        d="M37 7L19.5 24.5"
        stroke="#C88D55"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      {/* Darker wood middle grip band (matches Jeo's in-game mop) */}
      <path
        d="M29.8 14.2L25.4 18.6"
        stroke="#9A6333"
        strokeWidth="3.6"
        strokeLinecap="butt"
      />
      {/* Blue rectangular mop clamp + scalloped light-blue cotton head */}
      <g transform="translate(20.5 23.5) rotate(45)">
        <rect
          x="-10"
          y="-2"
          width="20"
          height="6"
          rx="3"
          fill="#3B82F6"
          stroke="#2B1B12"
          strokeWidth="2.2"
        />
        <path
          d="M-12 3L12 3L15 13Q8 16 4 12Q0 17 -4 12Q-9 16 -15 13Z"
          fill="#E0F2FE"
          stroke="#2B1B12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M-7 5.5L-9 11.5M0 5.5L0 12.2M7 5.5L9 11.5"
          stroke="#93C5FD"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function SpeedSodaSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* Fizzy energy bubbles */}
      <circle cx="11" cy="11" r="2.2" fill="#6EE7B7" stroke="#2B1B12" strokeWidth="1.4" />
      <circle cx="38" cy="13" r="1.9" fill="#FDE047" stroke="#2B1B12" strokeWidth="1.3" />
      {/* Soda can body */}
      <rect
        x="14"
        y="9"
        width="20"
        height="32"
        rx="5"
        fill="#10B981"
        stroke="#2B1B12"
        strokeWidth="3"
      />
      {/* Metallic top rim + pull tab */}
      <path
        d="M15.5 11.5C15.5 9.6 18 8.5 24 8.5C30 8.5 32.5 9.6 32.5 11.5C32.5 13 30 14 24 14C18 14 15.5 13 15.5 11.5Z"
        fill="#E5E7EB"
        stroke="#2B1B12"
        strokeWidth="2.4"
      />
      <ellipse cx="25.5" cy="11.2" rx="3" ry="1.2" fill="#9CA3AF" stroke="#2B1B12" strokeWidth="1.4" />
      {/* Diagonal racing stripe */}
      <path d="M15.5 28L32.5 19.5V26.5L15.5 35V28Z" fill="#047857" opacity="0.6" />
      {/* Lightning bolt emblem */}
      <path
        d="M26 16.5L19.5 26H24.2L22 35L29 24.5H24.4L26 16.5Z"
        fill="#FACC15"
        stroke="#2B1B12"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Specular highlight */}
      <path d="M18 16.5V35.5" stroke="#A7F3D0" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function ShieldCharmSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* Golden radiant glow */}
      <path
        d="M24 5L39 11.2V23.8C39 33.4 32.4 40.2 24 43.5C15.6 40.2 9 33.4 9 23.8V11.2L24 5Z"
        fill="#F59E0B"
        stroke="#2B1B12"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Inner cream-gold crest */}
      <path
        d="M24 9.2L34.8 13.8V23.4C34.8 30.8 29.8 36.1 24 38.8C18.2 36.1 13.2 30.8 13.2 23.4V13.8L24 9.2Z"
        fill="#FEF3C7"
        stroke="#B45309"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Center heart-star emblem */}
      <path
        d="M24 15.5L26.5 20.6L32 21.4L28 25.3L29 30.8L24 28.2L19 30.8L20 25.3L16 21.4L21.5 20.6L24 15.5Z"
        fill="#FBBF24"
        stroke="#2B1B12"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Top sparkle */}
      <path
        d="M39.5 4.5L40.8 7.5L43.8 8.5L40.8 9.6L39.5 12.6L38.3 9.6L35.3 8.5L38.3 7.5L39.5 4.5Z"
        fill="#FEF08A"
        stroke="#D97706"
        strokeWidth="1.1"
      />
    </svg>
  );
}

export function SummonSheaSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return <CastAvatar characterId="shea" frameless className={className} />;
}

export function BagItemIcon({
  id,
  className = 'w-7 h-7',
}: {
  id: 'mop' | 'speed_soda' | 'shield_charm' | 'summon_shea';
  className?: string;
}) {
  if (id === 'speed_soda') return <SpeedSodaSvg className={className} />;
  if (id === 'shield_charm') return <ShieldCharmSvg className={className} />;
  if (id === 'summon_shea') return <SummonSheaSvg className={className} />;
  return <MopItemSvg className={className} />;
}

export function SagaBoosterIcon({
  id,
  className = 'w-7 h-7',
}: {
  id: SagaBoosterId;
  className?: string;
}) {
  if (id === 'fudgee') return <FudgeeBarrSvg className={className} />;
  if (id === 'pizza') return <PizzaBombSvg className={className} />;
  if (id === 'donut') return <DoweeDonutSvg className={className} />;
  return <DominoZapSvg className={className} />;
}

