import { Check, ChevronLeft, Clock, Heart, LogIn, Moon, Sun, Trophy, X } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { sound } from '../game/sound';
import {
  castShipVote,
  createEmptyShipCounts,
  formatShipVoteCountdown,
  getMsUntilNextShipVoteReset,
  getShipVotePhtDateKey,
  SHIP_PAIRS,
  subscribeShipVotes,
  type ShipPairDef,
  type ShipVoteId,
  type ShipVotesSummary,
} from '../lib/firebase';
import { CastAvatar } from './CastAvatar';

interface ShipVotingModalProps {
  open: boolean;
  uid: string | null;
  equippedSkins?: Record<string, string>;
  onRequireSignIn: () => void;
  onVoteCast?: () => void;
  onClose: () => void;
}

type ShipTier = 'layag' | 'palubog' | 'lubog' | 'offshore';

interface RankedShip {
  pair: ShipPairDef;
  rank: number; // 1..N
  votes: number;
  isMyVote: boolean;
  tier: ShipTier;
}

function getTierForRank(rank: number): ShipTier {
  if (rank <= 3) return 'layag';
  if (rank <= 5) return 'palubog';
  if (rank <= 10) return 'lubog';
  return 'offshore';
}

function getTierLabel(tier: ShipTier): string {
  if (tier === 'layag') return 'Layag na Layag';
  if (tier === 'palubog') return 'Palubog';
  if (tier === 'lubog') return 'Lubog';
  return 'Offshore · Vote to Sail';
}

function getRankChipStyle(rank: number): string {
  if (rank === 1) return 'bg-[#FDE047] text-[#78350F] border-[#CA8A04]';
  if (rank === 2) return 'bg-[#E5E7EB] text-[#1F2937] border-[#9CA3AF]';
  if (rank === 3) return 'bg-[#FDBA74] text-[#7C2D12] border-[#C2410C]';
  if (rank <= 5) return 'bg-[#DC2626] text-white border-[#991B1B]';
  if (rank <= 10) return 'bg-[#0F172A]/90 text-[#E2E8F0] border-[#475569]';
  return 'bg-[#F1F5F9] text-[#475569] border-[#94A3B8]';
}

// 10 cleanly spaced animated ocean slots:
// #1–#3 Layag floating on surface waves
// #4–#5 Palubog tilting just beneath the waterline
// #6–#10 Lubog submarines cruising across the deep ocean
const OCEAN_SLOTS: Record<
  number,
  { leftPct: number; topPct: number; scale: number; bobClass: string }
> = {
  1: { leftPct: 50, topPct: 40, scale: 1.08, bobClass: 'ocean-ship-bob-a' },
  2: { leftPct: 18, topPct: 41.5, scale: 0.96, bobClass: 'ocean-ship-bob-b' },
  3: { leftPct: 82, topPct: 41.5, scale: 0.96, bobClass: 'ocean-ship-bob-c' },
  4: { leftPct: 33, topPct: 55.5, scale: 0.88, bobClass: 'ocean-ship-sink' },
  5: { leftPct: 68, topPct: 56.5, scale: 0.88, bobClass: 'ocean-ship-sink' },
  6: { leftPct: 14, topPct: 75, scale: 0.9, bobClass: 'ocean-sub-cruise-a' },
  7: { leftPct: 33, topPct: 82.5, scale: 0.88, bobClass: 'ocean-sub-cruise-b' },
  8: { leftPct: 52, topPct: 74, scale: 0.9, bobClass: 'ocean-sub-cruise-a' },
  9: { leftPct: 71, topPct: 82.5, scale: 0.88, bobClass: 'ocean-sub-cruise-b' },
  10: { leftPct: 88, topPct: 75, scale: 0.86, bobClass: 'ocean-sub-cruise-a' },
};

// Pre-baked ambient rising ocean bubbles (zero layout jitter)
const AMBIENT_BUBBLES = [
  { left: '5%', bottom: '8%', size: 11, duration: '6.2s', delay: '-1.1s' },
  { left: '12%', bottom: '22%', size: 7, duration: '5.1s', delay: '-3.4s' },
  { left: '21%', bottom: '12%', size: 9, duration: '7.0s', delay: '-0.5s' },
  { left: '29%', bottom: '26%', size: 6, duration: '5.8s', delay: '-4.2s' },
  { left: '38%', bottom: '10%', size: 12, duration: '6.6s', delay: '-2.1s' },
  { left: '46%', bottom: '20%', size: 8, duration: '5.4s', delay: '-4.8s' },
  { left: '54%', bottom: '7%', size: 10, duration: '7.4s', delay: '-1.6s' },
  { left: '63%', bottom: '24%', size: 7, duration: '6.0s', delay: '-3.0s' },
  { left: '72%', bottom: '14%', size: 11, duration: '6.8s', delay: '-0.8s' },
  { left: '81%', bottom: '19%', size: 8, duration: '5.5s', delay: '-2.7s' },
  { left: '89%', bottom: '11%', size: 10, duration: '7.2s', delay: '-4.0s' },
  { left: '95%', bottom: '23%', size: 7, duration: '5.9s', delay: '-1.9s' },
];

// Pre-baked twinkling night stars across the upper 40% sky (6PM–6AM Night Scene)
const NIGHT_STARS = [
  { left: '4%', top: '6%', size: 2.5, delay: '0s', dur: '2.6s' },
  { left: '10%', top: '14%', size: 2, delay: '-1.1s', dur: '3.2s' },
  { left: '15%', top: '5%', size: 3, delay: '-0.4s', dur: '2.2s' },
  { left: '21%', top: '21%', size: 2, delay: '-2.0s', dur: '2.9s' },
  { left: '26%', top: '9%', size: 2.5, delay: '-0.8s', dur: '3.5s' },
  { left: '31%', top: '17%', size: 1.8, delay: '-1.5s', dur: '2.4s' },
  { left: '36%', top: '7%', size: 3.2, delay: '-2.3s', dur: '2.8s' },
  { left: '42%', top: '24%', size: 2, delay: '-0.6s', dur: '3.1s' },
  { left: '47%', top: '12%', size: 2.4, delay: '-1.8s', dur: '2.5s' },
  { left: '53%', top: '6%', size: 2.8, delay: '-0.3s', dur: '3.3s' },
  { left: '58%', top: '19%', size: 2, delay: '-2.1s', dur: '2.7s' },
  { left: '63%', top: '9%', size: 3, delay: '-1.0s', dur: '2.3s' },
  { left: '69%', top: '23%', size: 2.2, delay: '-1.7s', dur: '3.4s' },
  { left: '74%', top: '11%', size: 2.5, delay: '-0.5s', dur: '2.6s' },
  { left: '79%', top: '28%', size: 2, delay: '-2.4s', dur: '3.0s' },
  { left: '84%', top: '18%', size: 2.4, delay: '-1.3s', dur: '2.5s' },
  { left: '91%', top: '24%', size: 2.8, delay: '-0.9s', dur: '2.9s' },
  { left: '95%', top: '12%', size: 2, delay: '-1.9s', dur: '3.2s' },
  { left: '8%', top: '29%', size: 2.2, delay: '-1.4s', dur: '2.8s' },
  { left: '19%', top: '33%', size: 1.8, delay: '-0.7s', dur: '3.1s' },
  { left: '34%', top: '31%', size: 2.4, delay: '-2.2s', dur: '2.6s' },
  { left: '51%', top: '29%', size: 2, delay: '-1.2s', dur: '3.4s' },
  { left: '66%', top: '33%', size: 2.2, delay: '-0.2s', dur: '2.7s' },
  { left: '87%', top: '32%', size: 2, delay: '-1.6s', dur: '2.9s' },
];

function isShipVotingNightNow(now = new Date()): boolean {
  const hour = now.getHours();
  // 6:00 PM (18:00) through 5:59 AM -> Night Scene; 6:00 AM through 5:59 PM -> Day Theme
  return hour >= 18 || hour < 6;
}

/**
 * Kawaii Flat-Vector Cruise Ship SVG (exact silhouette & animated steam + waving flag):
 * - Clean vertical antenna pole & rounded radar dome (no crossbar)
 * - Animated rising steam puffs from twin funnels
 * - Cute orange lifeboats, portholes, waving bow flag & expressive kawaii bow face
 * - Tilted worried look + soft underwater blur when Palubog (#4–#5)
 */
function CruiseShipSvg({
  hullColor,
  stripeColor,
  sinking = false,
  isNight = false,
  className = 'w-28 sm:w-36 h-auto',
}: {
  hullColor: string;
  stripeColor: string;
  sinking?: boolean;
  isNight?: boolean;
  className?: string;
}) {
  const hullFill = sinking ? '#64748B' : hullColor;
  const stripeFill = sinking ? '#94A3B8' : stripeColor;
  const topStripeFill = sinking ? '#CBD5E1' : '#FEF08A';
  const funnelFill = sinking ? '#94A3B8' : stripeColor;
  const funnelTop = sinking ? '#334155' : '#1E293B';
  const deckFill = sinking ? '#CBD5E1' : isNight ? '#E2E8F0' : '#FFFFFF';
  const bodyFill = sinking ? '#94A3B8' : isNight ? '#CBD5E1' : '#F8FAFC';
  const bridgeWindowFill = sinking ? '#64748b' : isNight ? '#FBBF24' : '#0284c7';
  const cabinWindowFill = sinking ? '#94a3b8' : isNight ? '#FEF08A' : '#38bdf8';
  const portholeFill = isNight && !sinking ? '#FDE047' : '#334155';

  return (
    <svg
      viewBox="0 0 240 145"
      className={`${className} overflow-visible drop-shadow-md`}
      fill="none"
      aria-hidden="true"
      style={
        sinking
          ? { transform: 'rotate(20deg)', filter: 'blur(0.65px) saturate(0.84)' }
          : undefined
      }
    >
      {/* Animated Steam Puffs from Twin Funnels */}
      {!sinking && (
        <>
          <circle className="ocean-steam-1" cx="76" cy="34" r="6.5" fill="#ffffff" opacity="0.9" />
          <circle className="ocean-steam-2" cx="99" cy="38" r="5.2" fill="#ffffff" opacity="0.82" />
        </>
      )}

      {/* Twin Funnels / Smokestacks */}
      <path d="M72,58 L76,40 L89,40 L93,58 Z" fill={funnelFill} stroke="#1e293b" strokeWidth="2" />
      <path d="M75,45 L76,40 L89,40 L90,45 Z" fill={funnelTop} />
      <path d="M96,60 L100,44 L112,44 L115,60 Z" fill={funnelFill} stroke="#1e293b" strokeWidth="2" />
      <path d="M99,49 L100,44 L112,44 L113,49 Z" fill={funnelTop} />

      {/* Clean Vertical Antenna Pole & Rounded Radar Dome (NO Crossbar) */}
      <line x1="138" y1="60" x2="138" y2="38" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="138" cy="35.5" r="2.6" fill="#38bdf8" stroke="#475569" strokeWidth="1.2" />
      <circle cx="118" cy="54" r="5" fill="#f8fafc" stroke="#475569" strokeWidth="1.6" />

      {/* Upper Decks (White Superstructure) */}
      <path
        d="M44,88 L54,60 L165,60 L185,84 L224,84 L212,102 L40,102 Z"
        fill={deckFill}
        stroke="#1e293b"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Bridge Windows */}
      <path d="M132,65 L168,65 L176,74 L132,74 Z" fill={bridgeWindowFill} />

      {/* Deck Cabin Windows */}
      <rect x="58" y="67" width="66" height="5" rx="2.5" fill={cabinWindowFill} />
      <rect x="52" y="77" width="82" height="5" rx="2.5" fill={cabinWindowFill} />
      <rect x="144" y="77" width="32" height="5" rx="2.5" fill={cabinWindowFill} />

      {/* Cute Orange Lifeboats */}
      <rect x="64" y="85" width="14" height="6" rx="3" fill="#fb923c" stroke="#1e293b" strokeWidth="1.2" />
      <rect x="83" y="85" width="14" height="6" rx="3" fill="#fb923c" stroke="#1e293b" strokeWidth="1.2" />
      <rect x="102" y="85" width="14" height="6" rx="3" fill="#fb923c" stroke="#1e293b" strokeWidth="1.2" />

      {/* Waving Bow Flag */}
      <line x1="215" y1="84" x2="215" y2="68" stroke="#1e293b" strokeWidth="2" />
      <polygon
        className="ocean-flag-wave"
        points="215,68 228,72.5 215,77"
        fill={sinking ? '#ef4444' : stripeFill}
      />

      {/* Main Hull Body */}
      <path
        d="M36,96 L224,84 C216,108 202,124 188,132 L46,132 C38,124 35,110 36,96 Z"
        fill={bodyFill}
        stroke="#1e293b"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Colored Lower Hull & Decorative Wave Stripes */}
      <path
        d="M39,122 C95,124 135,102 221,89 C214,110 201,124 188,132 L46,132 C42,128 40,125 39,122 Z"
        fill={hullFill}
      />
      <path
        d="M98,123 C135,116 168,97 222,87 L220,93 C168,103 138,122 104,126 Z"
        fill={stripeFill}
      />
      <path
        d="M115,118 C148,110 176,93 223,85 L222,88 C176,96 150,113 120,120 Z"
        fill={topStripeFill}
      />

      {/* Clean Portholes (warm lit golden glow at night!) */}
      {[56, 66, 76, 86, 96].map((cx) => (
        <circle key={cx} cx={cx} cy="110" r="2.4" fill={portholeFill} />
      ))}

      {/* Kawaii Face on the Bow */}
      {sinking ? (
        <g>
          <circle cx="162" cy="103" r="6" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          <circle cx="163.5" cy="103.5" r="2.6" fill="#1e293b" />
          <circle cx="186" cy="103" r="6" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          <circle cx="187.5" cy="103.5" r="2.6" fill="#1e293b" />
          <path d="M155,94 L165,97" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M193,94 L183,97" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M197,92 Q202,98 197,102 Q192,98 197,92 Z" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.2" />
          <path d="M167,115 Q174,109 181,115" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <ellipse cx="152" cy="112" rx="7" ry="4" fill="#fb7185" opacity="0.65" />
          <ellipse cx="196" cy="112" rx="7" ry="4" fill="#fb7185" opacity="0.65" />
          <circle cx="162" cy="103" r="6.5" fill="#1e293b" />
          <circle cx="160" cy="101" r="2.3" fill="#ffffff" />
          <circle cx="164" cy="105" r="1.1" fill="#ffffff" />
          <circle cx="186" cy="103" r="6.5" fill="#1e293b" />
          <circle cx="184" cy="101" r="2.3" fill="#ffffff" />
          <circle cx="188" cy="105" r="1.1" fill="#ffffff" />
          <path d="M169,109 Q174,118 179,109 Z" fill="#9f1239" />
          <path d="M171,113 Q174,116 177,113 Z" fill="#fb7185" />
        </g>
      )}
    </svg>
  );
}

/**
 * Kawaii Hydro-Capsule Submarine SVG (exact detailed silhouette & spinning propeller + spotlight beam + bubble trail):
 * - Smooth tapered hull with top gloss highlight, shaded belly, waterline stripe & lower keel
 * - Rounded conning tower with mini window & curved optical periscope
 * - Triple metallic-rimmed circular portholes with diagonal glass reflections
 * - Front spotlight dome + glowing beam cone & spinning brass propeller with trailing bubbles
 * - Underwater refraction blur when submerged in deep sea
 */
function SubmarineSvg({
  bodyColor,
  stripeColor,
  blurred = true,
  className = 'w-26 sm:w-32 h-auto',
}: {
  bodyColor: string;
  stripeColor: string;
  blurred?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const hullShade = '#0f172a';
  const hullHighlight = '#fef9c3';
  const finColor = stripeColor;
  const periscopeColor = '#38bdf8';
  const propellerColor = '#f59e0b';

  return (
    <svg
      viewBox="0 0 280 165"
      className={`${className} overflow-visible`}
      fill="none"
      aria-hidden="true"
      style={
        blurred
          ? { filter: 'blur(0.95px) saturate(0.95) drop-shadow(0 6px 10px rgba(4,47,78,0.48))' }
          : undefined
      }
    >
      <defs>
        <linearGradient id={`beam_${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.78" />
          <stop offset="65%" stopColor="#fef9c3" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`glass_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#7dd3fc" />
        </linearGradient>
        <clipPath id={`hullClip_${uid}`}>
          <path d="M52,96 C52,66 84,54 148,54 C208,54 242,72 242,96 C242,120 208,136 148,136 C84,136 52,126 52,96 Z" />
        </clipPath>
      </defs>

      {/* Ambient Trailing Bubble Trail behind Propeller */}
      <circle className="ocean-bubble-trail-1" cx="15" cy="89" r="4.8" fill="#e0f2fe" opacity="0.9" />
      <circle className="ocean-bubble-trail-2" cx="6" cy="99" r="3.4" fill="#bae6fd" opacity="0.8" />
      <circle className="ocean-bubble-trail-1" cx="21" cy="105" r="2.6" fill="#ffffff" opacity="0.75" />

      {/* Front Spotlight Light Cone */}
      <polygon className="ocean-headlight" points="239,94 302,66 302,122" fill={`url(#beam_${uid})`} />

      {/* Sleek Curved Optical Periscope */}
      <g>
        <path d="M138,44 L138,23 Q138,16 145,16 L156,16" fill="none" stroke="#1e293b" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M138,44 L138,23 Q138,16 145,16 L155,16" fill="none" stroke={periscopeColor} strokeWidth="3.2" strokeLinecap="round" />
        <rect x="153" y="10.5" width="11" height="11" rx="3.5" fill={finColor} stroke="#1e293b" strokeWidth="2" />
        <ellipse cx="164" cy="16" rx="2" ry="3.8" fill="#e0f2fe" stroke="#1e293b" strokeWidth="1" />
        <circle cx="157" cy="13.5" r="1.2" fill="#ffffff" />
      </g>

      {/* Seamless Rounded Conning Tower */}
      <g>
        <path
          d="M104,62 L112,38 C114,32 120,29 128,29 L152,29 C160,29 165,33 168,39 L176,62 Z"
          fill={bodyColor}
          stroke="#1e293b"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <path d="M118,34 L156,34" stroke={hullHighlight} strokeWidth="2.5" strokeLinecap="round" opacity="0.75" />
        <path d="M108,49 L172,49 L174,55 L106,55 Z" fill={stripeColor} />
        <rect x="148" y="38" width="12" height="6" rx="3" fill={`url(#glass_${uid})`} stroke="#1e293b" strokeWidth="1.4" />
      </g>

      {/* Top & Bottom Tail Stabilizer Fins */}
      <path d="M64,74 L42,50 C39,47 35,49 36,53 L46,84 Z" fill={finColor} stroke="#1e293b" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M64,118 L42,142 C39,145 35,143 36,139 L46,108 Z" fill={finColor} stroke="#1e293b" strokeWidth="2.2" strokeLinejoin="round" opacity="0.88" />

      {/* Tail Cone & Spinning Brass Propeller */}
      <g>
        <path d="M55,84 L32,89 L32,103 L55,108 Z" fill={bodyColor} stroke="#1e293b" strokeWidth="2.2" strokeLinejoin="round" />
        <rect x="24" y="90" width="9" height="12" rx="3.5" fill={propellerColor} stroke="#1e293b" strokeWidth="2" />
        <g className="ocean-sub-propeller">
          <ellipse cx="22" cy="80" rx="3.8" ry="11.5" fill={propellerColor} stroke="#1e293b" strokeWidth="1.8" />
          <ellipse cx="22" cy="112" rx="3.8" ry="11.5" fill={propellerColor} stroke="#1e293b" strokeWidth="1.8" />
        </g>
      </g>

      {/* Smooth Tapered Hydro-Capsule Hull */}
      <g>
        <path
          d="M52,96 C52,66 84,54 148,54 C208,54 242,72 242,96 C242,120 208,136 148,136 C84,136 52,126 52,96 Z"
          fill={bodyColor}
        />

        <g clipPath={`url(#hullClip_${uid})`}>
          <path d="M46,112 Q148,125 248,110 L248,144 L46,144 Z" fill={hullShade} opacity="0.22" />
          <rect x="46" y="97" width="202" height="7.5" fill={stripeColor} />
          <rect x="46" y="93.5" width="202" height="2" fill={hullHighlight} opacity="0.8" />
        </g>

        <path d="M84,64 C112,58 168,58 204,67" fill="none" stroke={hullHighlight} strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
        <path
          d="M52,96 C52,66 84,54 148,54 C208,54 242,72 242,96 C242,120 208,136 148,136 C84,136 52,126 52,96 Z"
          fill="none"
          stroke="#1e293b"
          strokeWidth="2.4"
        />
      </g>

      {/* Lower Keel */}
      <path d="M104,135 L186,135 C180,141 168,143 145,143 C122,143 110,141 104,135 Z" fill={stripeColor} stroke="#1e293b" strokeWidth="2" strokeLinejoin="round" />

      {/* Front Spotlight Dome */}
      <path d="M239,88 C245,88 247,91 247,95 C247,99 245,102 239,102 Z" fill="#fef08a" stroke="#1e293b" strokeWidth="2" />

      {/* Three Metallic-Rimmed Circular Portholes with Diagonal Glass Reflections */}
      {[84, 116, 148].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="83" r="12" fill="#1e293b" />
          <circle cx={cx} cy="83" r="9.5" fill="#cbd5e1" />
          <circle cx={cx} cy="83" r="7.2" fill={`url(#glass_${uid})`} stroke="#1e293b" strokeWidth="1.2" />
          <path d={`M${cx - 5},81 L${cx - 1},77 M${cx - 4},85 L${cx + 2},79`} stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
        </g>
      ))}

      {/* Side Hydro-Diving Fin */}
      <path
        d="M108,113 C118,109 136,109 144,114 C146,116 144,120 138,121 C124,122 110,119 106,116 C105,115 106,114 108,113 Z"
        fill={finColor}
        stroke="#1e293b"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Charming Kawaii Eyes, Blush & Smile on Rounded Bow */}
      <g>
        <ellipse cx="177" cy="100" rx="7" ry="4" fill="#fb7185" opacity="0.68" />
        <ellipse cx="222" cy="100" rx="7" ry="4" fill="#fb7185" opacity="0.68" />
        <circle cx="186" cy="89" r="7.2" fill="#1e293b" />
        <circle cx="183.5" cy="86.5" r="2.6" fill="#ffffff" />
        <circle cx="188.5" cy="91.5" r="1.2" fill="#ffffff" />
        <circle cx="213" cy="89" r="7.2" fill="#1e293b" />
        <circle cx="210.5" cy="86.5" r="2.6" fill="#ffffff" />
        <circle cx="215.5" cy="91.5" r="1.2" fill="#ffffff" />
        <path d="M194,96 Q199.5,105 205,96 Z" fill="#9f1239" />
        <path d="M196,100 Q199.5,103 203,100 Z" fill="#fb7185" />
      </g>
    </svg>
  );
}

/** Frameless Couple Heads ONLY (zero circle background, zero outline ring!) */
function CoupleHeadsFrameless({
  leftId,
  rightId,
  equippedSkins,
  size = 44,
}: {
  leftId: string;
  rightId: string;
  equippedSkins?: Record<string, string>;
  size?: number;
}) {
  return (
    <div
      className="relative inline-flex items-center justify-center select-none pointer-events-none"
      style={{ filter: 'drop-shadow(0 3px 4px rgba(15, 23, 42, 0.38))' }}
    >
      <div className="relative z-10 -mr-2.5 shrink-0" style={{ width: size, height: size }}>
        <CastAvatar
          characterId={leftId}
          equippedSkins={equippedSkins}
          className="w-full h-full"
          frameless
        />
      </div>
      <div className="relative z-20 -ml-1 shrink-0" style={{ width: size, height: size }}>
        <CastAvatar
          characterId={rightId}
          equippedSkins={equippedSkins}
          className="w-full h-full"
          frameless
        />
      </div>
    </div>
  );
}

export function ShipVotingModal({
  open,
  uid,
  equippedSkins,
  onRequireSignIn,
  onVoteCast,
  onClose,
}: ShipVotingModalProps) {
  const [summary, setSummary] = useState<ShipVotesSummary>(() => ({
    counts: createEmptyShipCounts(),
    myLastShipId: null,
    myLastVoteDate: null,
    myVote: null,
    totalVotes: 0,
  }));
  const [selectedShipId, setSelectedShipId] = useState<ShipVoteId | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [votingBusy, setVotingBusy] = useState(false);
  const [voteFeedback, setVoteFeedback] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [autoNight, setAutoNight] = useState<boolean>(() => isShipVotingNightNow());
  const [themeOverride, setThemeOverride] = useState<'auto' | 'day' | 'night'>('auto');

  const isNight = themeOverride === 'auto' ? autoNight : themeOverride === 'night';

  useEffect(() => {
    if (!open) return;
    setNowMs(Date.now());
    setVoteFeedback(null);
    setAutoNight(isShipVotingNightNow());
    setThemeOverride('auto');
    const secTimer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    const nightTimer = window.setInterval(() => {
      setAutoNight(isShipVotingNightNow());
    }, 30_000);
    return () => {
      window.clearInterval(secTimer);
      window.clearInterval(nightTimer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const unsub = subscribeShipVotes(uid, setSummary);
    return () => unsub();
  }, [open, uid]);

  // Live PHT date check — unlocks automatically at 12:00 AM PHT without page refresh!
  const todayPhtKey = getShipVotePhtDateKey(nowMs);
  const resetCountdown = formatShipVoteCountdown(getMsUntilNextShipVoteReset(nowMs));
  const votedToday = Boolean(uid && summary.myLastVoteDate === todayPhtKey);
  const myTodayShipId: ShipVoteId | null = votedToday ? summary.myLastShipId : null;

  const rankedShips = useMemo<RankedShip[]>(() => {
    const withCounts = SHIP_PAIRS.map((pair, idx) => ({
      pair,
      idx,
      votes: summary.counts[pair.id] ?? 0,
      isMyVote: myTodayShipId === pair.id,
    }));
    withCounts.sort((a, b) => {
      if (b.votes !== a.votes) return b.votes - a.votes;
      return a.idx - b.idx;
    });
    return withCounts.map((item, i) => {
      const rank = i + 1;
      return {
        pair: item.pair,
        rank,
        votes: item.votes,
        isMyVote: item.isMyVote,
        tier: getTierForRank(rank),
      };
    });
  }, [summary, myTodayShipId]);

  const topTenShips = useMemo(() => rankedShips.slice(0, 10), [rankedShips]);
  const offshoreShips = useMemo(() => rankedShips.slice(10), [rankedShips]);

  const selectedShip = useMemo(
    () => (selectedShipId ? rankedShips.find((s) => s.pair.id === selectedShipId) ?? null : null),
    [rankedShips, selectedShipId],
  );

  if (!open) return null;

  const handleCastSingleVote = async (shipId: ShipVoteId) => {
    if (!uid) {
      sound.playClick();
      onRequireSignIn();
      return;
    }
    if (votingBusy || votedToday) return;
    setVotingBusy(true);
    setVoteFeedback(null);
    sound.playHug(3, true);
    try {
      await castShipVote(uid, shipId);
      onVoteCast?.();
    } catch (err) {
      if (err instanceof Error && err.message === 'ALREADY_VOTED_TODAY') {
        setVoteFeedback(`You already used today's vote. Resets in ${resetCountdown}.`);
      } else {
        setVoteFeedback('Could not submit vote right now. Please try again.');
      }
    } finally {
      setVotingBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 w-screen h-dvh overflow-hidden select-none transition-[background] duration-700"
      style={{
        background: isNight
          ? 'linear-gradient(180deg, #020617 0%, #0f172a 22%, #1e1b4b 43%, #0c1932 44%, #071429 72%, #020617 100%)'
          : 'linear-gradient(180deg, #38bdf8 0%, #bae6fd 30%, #fef9c3 43%, #0284c7 44%, #0369a1 72%, #082f49 100%)',
      }}
    >
      {/* === ANIMATED FULL-SCREEN SKY & MULTI-LAYER OCEAN BACKDROP (6PM NIGHT ↔ 6AM DAY) === */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {isNight ? (
          <>
            {/* Twinkling Night Starfield */}
            {NIGHT_STARS.map((st, idx) => (
              <span
                key={idx}
                className="absolute rounded-full bg-[#FEF9C3] animate-pulse"
                style={{
                  left: st.left,
                  top: st.top,
                  width: `${st.size}px`,
                  height: `${st.size}px`,
                  animationDuration: st.dur,
                  animationDelay: st.delay,
                  boxShadow: '0 0 6px rgba(254, 249, 195, 0.85)',
                }}
              />
            ))}

            {/* Glowing Crescent Moon Orb */}
            <div
              className="ocean-sun-pulse absolute right-[8%] top-[5%] w-16 h-16 sm:w-24 sm:h-24 rounded-full flex items-center justify-center"
              style={{
                background:
                  'radial-gradient(circle, rgba(254,249,195,0.34) 0%, rgba(199,210,254,0.16) 55%, rgba(199,210,254,0) 100%)',
                boxShadow: '0 0 70px 18px rgba(224, 231, 255, 0.25)',
              }}
            >
              <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-16 sm:h-16 drop-shadow-[0_0_14px_rgba(254,240,138,0.85)]">
                <path
                  d="M48 12 A28 28 0 1 0 68 54 A22 22 0 1 1 48 12 Z"
                  fill="#FEF9C3"
                  stroke="#FDE68A"
                  strokeWidth="1.5"
                />
              </svg>
            </div>

            {/* Shimmering Moonlight Reflection Column on Night Ocean */}
            <div
              className="absolute right-[7.5%] top-[44%] w-20 sm:w-28 h-[46%] opacity-55"
              style={{
                background:
                  'repeating-linear-gradient(180deg, rgba(254,249,195,0.45) 0px, rgba(254,249,195,0.45) 4px, transparent 4px, transparent 13px)',
                maskImage: 'radial-gradient(ellipse at top center, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 76%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse at top center, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 76%)',
              }}
            />

            {/* Soft Midnight Indigo Drifting Clouds */}
            <svg
              className="ocean-cloud-drift absolute top-[9%] left-0 w-32 sm:w-40 h-16 sm:h-20 opacity-40"
              style={{ animationDuration: '58s', animationDelay: '-12s' }}
              viewBox="0 0 200 100"
              fill="#334155"
            >
              <path d="M45,80 Q20,80 20,60 Q20,42 38,40 Q45,18 72,18 Q98,18 106,38 Q125,35 135,50 Q155,50 155,68 Q155,80 135,80 Z" />
            </svg>
            <svg
              className="ocean-cloud-drift absolute top-[20%] left-0 w-36 sm:w-48 h-18 sm:h-24 opacity-35"
              style={{ animationDuration: '74s', animationDelay: '-36s' }}
              viewBox="0 0 200 100"
              fill="#1E293B"
            >
              <path d="M45,80 Q20,80 20,60 Q20,42 38,40 Q45,18 72,18 Q98,18 106,38 Q125,35 135,50 Q155,50 155,68 Q155,80 135,80 Z" />
            </svg>
          </>
        ) : (
          <>
            {/* Pulsing Glowing Sun Orb (Day Theme: 6AM–6PM) */}
            <div
              className="ocean-sun-pulse absolute right-[8%] top-[5%] w-16 h-16 sm:w-24 sm:h-24 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, #fef08a 25%, #fde047 68%, rgba(253, 224, 71, 0) 100%)',
                boxShadow: '0 0 65px 22px rgba(254, 240, 138, 0.62)',
              }}
            />

            {/* Drifting Fluffy Day Clouds */}
            <svg
              className="ocean-cloud-drift absolute top-[7%] left-0 w-28 sm:w-36 h-16 sm:h-20 opacity-90"
              style={{ animationDuration: '52s', animationDelay: '-8s' }}
              viewBox="0 0 200 100"
              fill="white"
            >
              <path d="M45,80 Q20,80 20,60 Q20,42 38,40 Q45,18 72,18 Q98,18 106,38 Q125,35 135,50 Q155,50 155,68 Q155,80 135,80 Z" />
            </svg>
            <svg
              className="ocean-cloud-drift absolute top-[17%] left-0 w-32 sm:w-44 h-18 sm:h-24 opacity-85"
              style={{ animationDuration: '68s', animationDelay: '-32s' }}
              viewBox="0 0 200 100"
              fill="white"
            >
              <path d="M45,80 Q20,80 20,60 Q20,42 38,40 Q45,18 72,18 Q98,18 106,38 Q125,35 135,50 Q155,50 155,68 Q155,80 135,80 Z" />
            </svg>
            <svg
              className="ocean-cloud-drift absolute top-[5%] left-0 w-24 sm:w-28 h-14 sm:h-16 opacity-80"
              style={{ animationDuration: '42s', animationDelay: '-20s' }}
              viewBox="0 0 200 100"
              fill="white"
            >
              <path d="M45,80 Q20,80 20,60 Q20,42 38,40 Q45,18 72,18 Q98,18 106,38 Q125,35 135,50 Q155,50 155,68 Q155,80 135,80 Z" />
            </svg>

            {/* Gliding Seagulls */}
            <svg
              className="ocean-seagull-glide absolute top-[18%] left-[18%] w-10 sm:w-12 h-6 sm:h-7"
              viewBox="0 0 60 30"
              fill="none"
            >
              <path d="M5,20 Q18,6 30,18 Q42,6 55,20" stroke="#334155" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
            <svg
              className="ocean-seagull-glide absolute top-[12%] left-[68%] w-8 sm:w-10 h-5 sm:h-6"
              style={{ animationDelay: '-5s' }}
              viewBox="0 0 60 30"
              fill="none"
            >
              <path d="M5,20 Q18,6 30,18 Q42,6 55,20" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </>
        )}

        {/* Seamless 200% Dual-Cycle Back Wave Layer */}
        <svg
          className="ocean-wave-back absolute left-0 top-[calc(44%-24px)] w-[200%] h-11 sm:h-12"
          viewBox="0 0 2880 60"
          preserveAspectRatio="none"
        >
          <path
            fill={isNight ? '#1e3a8a' : '#38bdf8'}
            fillOpacity={isNight ? '0.68' : '0.65'}
            d="M0,25 C180,55 360,0 540,25 C720,50 900,5 1080,25 C1260,45 1350,15 1440,25 C1620,55 1800,0 1980,25 C2160,50 2340,5 2520,25 C2700,45 2790,15 2880,25 L2880,60 L0,60 Z"
          />
        </svg>

        {/* Seamless 200% Dual-Cycle Mid Wave Layer (Reverse) */}
        <svg
          className="ocean-wave-mid absolute left-0 top-[calc(44%-12px)] w-[200%] h-12 sm:h-14"
          viewBox="0 0 2880 60"
          preserveAspectRatio="none"
        >
          <path
            fill={isNight ? '#172554' : '#0284c7'}
            fillOpacity={isNight ? '0.82' : '0.72'}
            d="M0,30 C240,5 480,55 720,30 C960,5 1200,55 1440,30 C1680,5 1920,55 2160,30 C2400,5 2640,55 2880,30 L2880,60 L0,60 Z"
          />
        </svg>

        {/* Seamless 200% Dual-Cycle Front Wave Layer with Foam / Moonlight Crest */}
        <svg
          className="ocean-wave-front absolute left-0 top-[calc(44%-2px)] w-[200%] h-13 sm:h-15"
          viewBox="0 0 2880 60"
          preserveAspectRatio="none"
        >
          <path
            fill={isNight ? '#0f172a' : '#0369a1'}
            fillOpacity={isNight ? '0.78' : '0.62'}
            d="M0,22 C180,48 360,8 540,28 C720,48 900,8 1080,28 C1260,48 1350,18 1440,22 C1620,48 1800,8 1980,28 C2160,48 2340,8 2520,28 C2700,48 2790,18 2880,22 L2880,60 L0,60 Z"
          />
          <path
            fill="none"
            stroke={isNight ? '#7dd3fc' : '#e0f2fe'}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeOpacity={isNight ? '0.58' : '0.85'}
            d="M0,22 C180,48 360,8 540,28 C720,48 900,8 1080,28 C1260,48 1350,18 1440,22 C1620,48 1800,8 1980,28 C2160,48 2340,8 2520,28 C2700,48 2790,18 2880,22"
          />
        </svg>

        {/* Underwater Diagonal Sunbeams / Moonbeams */}
        <div
          className="absolute inset-x-0 top-[44%] bottom-0"
          style={{
            background: isNight
              ? 'repeating-linear-gradient(105deg, rgba(165,243,252,0.06) 0px, rgba(165,243,252,0.06) 28px, transparent 28px, transparent 98px)'
              : 'repeating-linear-gradient(105deg, rgba(255,255,255,0.09) 0px, rgba(255,255,255,0.09) 34px, transparent 34px, transparent 92px)',
            maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 92%)',
            WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 92%)',
          }}
        />

        {/* Underwater Depth Tint */}
        <div
          className="absolute inset-x-0 top-[44%] bottom-0"
          style={{
            background: isNight
              ? 'linear-gradient(180deg, rgba(15,23,42,0.22) 0%, rgba(7,20,41,0.58) 55%, rgba(2,6,23,0.85) 100%)'
              : 'linear-gradient(180deg, rgba(14,165,233,0.12) 0%, rgba(3,105,161,0.34) 55%, rgba(8,47,73,0.65) 100%)',
          }}
        />

        {/* Tiny Decorative Swimming Fish */}
        <svg
          className="ocean-fish-swim absolute top-[58%] left-0 w-9 h-5 opacity-80"
          style={{ animationDuration: '24s', animationDelay: '-5s' }}
          viewBox="0 0 40 20"
        >
          <path d="M8,10 Q18,2 30,10 Q18,18 8,10 Z" fill={isNight ? '#38bdf8' : '#fde047'} />
          <polygon points="8,10 1,4 1,16" fill={isNight ? '#0ea5e9' : '#facc15'} />
          <circle cx="24" cy="9" r="1.5" fill="#0f172a" />
        </svg>
        <svg
          className="ocean-fish-swim absolute top-[79%] left-0 w-7 h-4 opacity-70"
          style={{ animationDuration: '31s', animationDelay: '-15s' }}
          viewBox="0 0 40 20"
        >
          <path d="M8,10 Q18,2 30,10 Q18,18 8,10 Z" fill={isNight ? '#a78bfa' : '#fb7185'} />
          <polygon points="8,10 1,4 1,16" fill={isNight ? '#8b5cf6' : '#f43f5e'} />
          <circle cx="24" cy="9" r="1.5" fill="#0f172a" />
        </svg>
        <svg
          className="ocean-fish-swim absolute top-[66%] left-0 w-8 h-4 opacity-65"
          style={{ animationDuration: '28s', animationDelay: '-21s' }}
          viewBox="0 0 40 20"
        >
          <path d="M8,10 Q18,2 30,10 Q18,18 8,10 Z" fill="#34d399" />
          <polygon points="8,10 1,4 1,16" fill="#10b981" />
          <circle cx="24" cy="9" r="1.5" fill="#0f172a" />
        </svg>

        {/* Rising Ambient Underwater Bubbles (Bioluminescent glow at Night!) */}
        {AMBIENT_BUBBLES.map((b, i) => (
          <div
            key={i}
            className="ocean-bubble-rise absolute rounded-full"
            style={{
              left: b.left,
              bottom: b.bottom,
              width: b.size,
              height: b.size,
              animationDuration: b.duration,
              animationDelay: b.delay,
              background: isNight
                ? 'radial-gradient(circle at 30% 30%, rgba(165,243,252,0.92), rgba(56,189,248,0.22))'
                : 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.9), rgba(186,230,253,0.3))',
              border: isNight
                ? '1px solid rgba(125,211,252,0.68)'
                : '1px solid rgba(255,255,255,0.6)',
              boxShadow: isNight ? '0 0 8px rgba(56,189,248,0.45)' : undefined,
            }}
          />
        ))}

        {/* Seabed Floor, Swaying Seaweed, Pink Coral & Starfish */}
        <svg
          className="absolute bottom-0 inset-x-0 w-full h-20 sm:h-28"
          viewBox="0 0 1440 130"
          preserveAspectRatio="none"
        >
          <path fill={isNight ? '#061529' : '#0f3d5e'} d="M0,45 Q360,15 720,45 T1440,35 L1440,130 L0,130 Z" />
          <path fill={isNight ? '#0a223d' : '#164e63'} d="M0,65 Q300,90 680,60 T1440,70 L1440,130 L0,130 Z" />
          <g className="ocean-seaweed-sway">
            <path d="M130,98 Q115,65 135,45 Q150,25 130,10" stroke={isNight ? '#059669' : '#10b981'} strokeWidth="8" strokeLinecap="round" fill="none" />
            <path d="M150,98 Q165,70 145,50 Q130,35 152,20" stroke={isNight ? '#2dd4bf' : '#34d399'} strokeWidth="6" strokeLinecap="round" fill="none" />
          </g>
          <g className="ocean-seaweed-sway" style={{ animationDelay: '-1.8s' }}>
            <path d="M1260,98 Q1245,65 1265,45 Q1280,25 1260,10" stroke={isNight ? '#059669' : '#10b981'} strokeWidth="8" strokeLinecap="round" fill="none" />
            <path d="M1282,98 Q1295,70 1278,52 Q1265,35 1285,22" stroke={isNight ? '#2dd4bf' : '#34d399'} strokeWidth="6" strokeLinecap="round" fill="none" />
          </g>
          <path d="M740,86 L740,56 M740,72 L727,60 M740,66 L753,54" stroke={isNight ? '#f472b6' : '#fb7185'} strokeWidth="6" strokeLinecap="round" fill="none" />
          <ellipse cx="430" cy="96" rx="48" ry="18" fill={isNight ? '#071a30' : '#0e3a53'} />
          <ellipse cx="980" cy="94" rx="56" ry="20" fill={isNight ? '#071a30' : '#0e3a53'} />
          <polygon
            points="430,76 434,84 443,85 436,91 438,99 430,95 422,99 424,91 417,85 426,84"
            fill={isNight ? '#f472b6' : '#fb7185'}
          />
        </svg>
      </div>

      {/* === MINIMAL TOP BAR (Back Button + Clean Title + Day/Night Indicator + Standings Trophy) === */}
      <div className="relative z-30 flex items-center justify-between px-3 sm:px-6 pt-2.5 sm:pt-4 pointer-events-none">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          aria-label="Back to menu"
          className="pointer-events-auto w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-[#FFF8EE]/90 hover:bg-white border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] transition-transform active:translate-y-0.5 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <div className="pointer-events-none flex flex-col items-center">
          <div
            className={`font-display text-sm sm:text-base font-black ${
              isNight
                ? 'text-[#F8FAFC] drop-shadow-[0_2px_6px_rgba(2,6,23,0.95)]'
                : 'text-[#0F172A] drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]'
            }`}
          >
            PBB Collab 3.0 Top 10 Ships
          </div>
          <div className="flex items-center justify-center flex-wrap gap-1.5 mt-0.5">
            <span
              className={`text-[10px] sm:text-[11px] font-extrabold tabular-nums ${
                isNight ? 'text-[#CBD5E1]' : 'text-[#1E293B]/80'
              }`}
            >
              {summary.totalVotes.toLocaleString()} votes ·{' '}
              {!uid
                ? '1 vote/day'
                : votedToday
                  ? `Reset in ${resetCountdown}`
                  : '1/1 vote ready today'}
            </span>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setThemeOverride((prev) =>
                  prev === 'auto'
                    ? autoNight
                      ? 'day'
                      : 'night'
                    : prev === 'night'
                      ? 'day'
                      : 'night',
                );
              }}
              title="Auto-switches at 6:00 PM (Night) and 6:00 AM (Day) · Tap to preview"
              className={`pointer-events-auto inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider cursor-pointer transition-colors ${
                isNight
                  ? 'bg-[#1E293B]/85 border-[#6366F1]/70 text-[#FEF08A] hover:bg-[#312E81]/90'
                  : 'bg-[#FFFBEB]/85 border-[#F59E0B]/70 text-[#92400E] hover:bg-white'
              }`}
            >
              {isNight ? (
                <>
                  <Moon className="w-2.5 h-2.5 fill-current" />
                  <span>Night</span>
                </>
              ) : (
                <>
                  <Sun className="w-2.5 h-2.5" />
                  <span>Day</span>
                </>
              )}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setShowLeaderboard((v) => !v);
          }}
          aria-label="Live Ship Rankings (All 18 Ships)"
          className="pointer-events-auto relative h-9 sm:h-11 px-2.5 sm:px-3.5 rounded-2xl bg-[#5C3A21] hover:bg-[#4A2E1A] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center gap-1.5 text-[#FDE68A] transition-transform active:translate-y-0.5 cursor-pointer"
        >
          <Trophy className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
          <span className="font-display text-[11px] sm:text-xs font-bold leading-none">
            All {SHIP_PAIRS.length}
          </span>
        </button>
      </div>

      {/* === TOP 10 LIVE RANK-POSITIONED ANIMATED SHIPS & SUBMARINES === */}
      <div className="absolute inset-0 z-20">
        {topTenShips.map((item) => {
          const slot = OCEAN_SLOTS[item.rank] ?? OCEAN_SLOTS[10];
          const isSub = item.tier === 'lubog';
          const isSinking = item.tier === 'palubog';

          return (
            <button
              key={item.pair.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setSelectedShipId(item.pair.id);
              }}
              style={{
                left: `${slot.leftPct}%`,
                top: `${slot.topPct}%`,
                transform: `translate(-50%, -50%) scale(${slot.scale})`,
              }}
              className={`group absolute flex flex-col items-center cursor-pointer focus:outline-none transition-all duration-700 ease-out hover:z-30 ${
                isSub ? 'opacity-92 hover:opacity-100' : ''
              }`}
              aria-label={`${item.pair.shipName}, Rank #${item.rank}, ${item.votes} votes`}
            >
              <div
                className={`flex flex-col items-center transition-transform duration-200 group-hover:scale-110 ${slot.bobClass}`}
              >
                {/* Frameless Couple Heads ONLY + Rank Chip */}
                <div className="relative flex flex-col items-center">
                  <div className="relative">
                    <CoupleHeadsFrameless
                      leftId={item.pair.leftId}
                      rightId={item.pair.rightId}
                      equippedSkins={equippedSkins}
                      size={item.rank === 1 ? 40 : isSub ? 30 : 34}
                    />
                    <span
                      className={`absolute -top-1.5 -left-2 z-30 px-1.5 py-0.5 rounded-md border text-[9px] sm:text-[10px] font-black leading-none shadow-sm ${getRankChipStyle(
                        item.rank,
                      )}`}
                    >
                      #{item.rank}
                    </span>
                    {item.isMyVote && (
                      <span
                        title="Your vote"
                        className="absolute -top-1.5 -right-2 z-30 w-5 h-5 rounded-full bg-[#EC4899] border border-white flex items-center justify-center text-white shadow-sm"
                      >
                        <Heart className="w-2.5 h-2.5 fill-current" />
                      </span>
                    )}
                  </div>

                  {/* Clean Ship Name */}
                  <span
                    className={`font-display text-[10px] sm:text-xs font-black tracking-wide leading-tight mt-0.5 ${
                      isSub
                        ? 'text-[#E0F2FE] drop-shadow-[0_1.5px_3px_rgba(2,20,38,0.95)]'
                        : 'text-white drop-shadow-[0_1.5px_2px_rgba(15,23,42,0.95)]'
                    }`}
                  >
                    {item.pair.shipName}
                  </span>
                </div>

                {/* Detailed Animated Vessel SVG */}
                <div className="relative -mt-1">
                  {isSub ? (
                    <SubmarineSvg
                      bodyColor={item.pair.subColor}
                      stripeColor={item.pair.stripeColor}
                      blurred
                      className="w-24 sm:w-32 [@media(max-height:460px)]:w-20 h-auto transition-[filter] duration-200 group-hover:![filter:none]"
                    />
                  ) : (
                    <CruiseShipSvg
                      hullColor={item.pair.hullColor}
                      stripeColor={item.pair.stripeColor}
                      sinking={isSinking}
                      isNight={isNight}
                      className={
                        item.rank === 1
                          ? 'w-28 sm:w-38 [@media(max-height:460px)]:w-24 h-auto'
                          : isSinking
                            ? 'w-22 sm:w-28 [@media(max-height:460px)]:w-19 h-auto transition-[filter] duration-200 group-hover:![filter:none]'
                            : 'w-24 sm:w-32 [@media(max-height:460px)]:w-20 h-auto'
                      }
                    />
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* === LIVE STANDINGS DRAWER (Trophy Button) === */}
      {showLeaderboard && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-end bg-black/45 backdrop-blur-[2px] p-3 sm:p-5"
          onClick={() => setShowLeaderboard(false)}
        >
          <div
            className="w-full max-w-sm max-h-[88dvh] flex flex-col rounded-[26px] bg-[#FFF8EE] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12] overflow-hidden animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-[#FFE8CC] border-b-2 border-[#2B1B12]">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#B45309]" />
                <span className="font-display text-base font-bold text-[#2B1B12]">
                  Live Ship Standings
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowLeaderboard(false)}
                className="w-8 h-8 rounded-xl bg-white border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 overflow-y-auto space-y-2">
              <div className="px-1 text-[10px] font-black uppercase tracking-wider text-[#0369A1]">
                Top 10 Sailing on Ocean
              </div>
              {topTenShips.map((s) => (
                <button
                  key={s.pair.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setShowLeaderboard(false);
                    setSelectedShipId(s.pair.id);
                  }}
                  className={`w-full flex items-center gap-2.5 p-2 rounded-2xl border-2 transition-colors text-left cursor-pointer ${
                    s.isMyVote
                      ? 'bg-[#FDF2F8] border-[#EC4899]'
                      : 'bg-white hover:bg-[#FEF3C7]/60 border-[#E7D8C3]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center font-display text-xs font-black shrink-0 ${getRankChipStyle(
                      s.rank,
                    )}`}
                  >
                    #{s.rank}
                  </span>
                  <CoupleHeadsFrameless
                    leftId={s.pair.leftId}
                    rightId={s.pair.rightId}
                    equippedSkins={equippedSkins}
                    size={28}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-display text-sm font-bold text-[#2B1B12] truncate flex items-center gap-1.5">
                      <span>{s.pair.shipName}</span>
                      {s.isMyVote && (
                        <span className="text-[9px] font-black text-[#DB2777]">· VOTED</span>
                      )}
                    </div>
                    <div
                      className={`text-[10px] font-extrabold ${
                        s.tier === 'layag'
                          ? 'text-[#059669]'
                          : s.tier === 'palubog'
                            ? 'text-[#D97706]'
                            : 'text-[#0284C7]'
                      }`}
                    >
                      {getTierLabel(s.tier)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-display text-sm font-black text-[#2B1B12] tabular-nums">
                      {s.votes.toLocaleString()}
                    </div>
                    <div className="text-[9px] font-bold text-[#8A6D57]">votes</div>
                  </div>
                </button>
              ))}

              {offshoreShips.length > 0 && (
                <>
                  <div className="pt-2 px-1 border-t border-[#E5D2B5] text-[10px] font-black uppercase tracking-wider text-[#64748B]">
                    Offshore (#11–#{rankedShips.length}) · Vote to Enter Top 10
                  </div>
                  {offshoreShips.map((s) => (
                    <button
                      key={s.pair.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setShowLeaderboard(false);
                        setSelectedShipId(s.pair.id);
                      }}
                      className={`w-full flex items-center gap-2.5 p-2 rounded-2xl border-2 transition-colors text-left cursor-pointer ${
                        s.isMyVote
                          ? 'bg-[#FDF2F8] border-[#EC4899]'
                          : 'bg-[#FAF5EB] hover:bg-[#FEF3C7]/60 border-[#E7D8C3]'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center font-display text-xs font-black shrink-0 ${getRankChipStyle(
                          s.rank,
                        )}`}
                      >
                        #{s.rank}
                      </span>
                      <CoupleHeadsFrameless
                        leftId={s.pair.leftId}
                        rightId={s.pair.rightId}
                        equippedSkins={equippedSkins}
                        size={28}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-display text-sm font-bold text-[#2B1B12] truncate flex items-center gap-1.5">
                          <span>{s.pair.shipName}</span>
                          {s.isMyVote && (
                            <span className="text-[9px] font-black text-[#DB2777]">· VOTED</span>
                          )}
                        </div>
                        <div className="text-[10px] font-extrabold text-[#64748B]">
                          {getTierLabel(s.tier)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-display text-sm font-black text-[#2B1B12] tabular-nums">
                          {s.votes.toLocaleString()}
                        </div>
                        <div className="text-[9px] font-bold text-[#8A6D57]">votes</div>
                      </div>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* === MINIMAL RESPONSIVE VOTE MODAL (Portrait + Landscape | No Subtext, No My-Vote Counter!) === */}
      {selectedShip && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-3 sm:p-4"
          onClick={() => setSelectedShipId(null)}
        >
          <div
            className="relative w-full max-w-[360px] [@media(max-height:520px)]:max-w-[490px] max-h-[90dvh] overflow-y-auto rounded-[28px] bg-[#FAF4EC] border-[3px] border-[#2B1B12] shadow-[0_12px_0_#2B1B12] p-5 [@media(max-height:520px)]:p-4 animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setSelectedShipId(null);
              }}
              aria-label="Close"
              className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-[#FFFDF9] hover:bg-white border border-[#DCCBB8] flex items-center justify-center text-[#5C3A21] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col [@media(max-height:520px)]:flex-row [@media(max-height:520px)]:items-center gap-4">
              {/* Visual Preview Column */}
              <div className="flex flex-col items-center justify-center [@media(max-height:520px)]:w-[46%] shrink-0">
                <div className="text-[11px] font-extrabold tracking-wide uppercase text-[#6E513E]">
                  #{selectedShip.rank} · {getTierLabel(selectedShip.tier)}
                </div>

                <div className="mt-3 flex items-center justify-center gap-3">
                  <CoupleHeadsFrameless
                    leftId={selectedShip.pair.leftId}
                    rightId={selectedShip.pair.rightId}
                    equippedSkins={equippedSkins}
                    size={58}
                  />
                  {selectedShip.tier === 'lubog' || selectedShip.tier === 'offshore' ? (
                    <SubmarineSvg
                      bodyColor={selectedShip.pair.subColor}
                      stripeColor={selectedShip.pair.stripeColor}
                      blurred={false}
                      className="w-28 [@media(max-height:520px)]:w-24 h-auto"
                    />
                  ) : (
                    <CruiseShipSvg
                      hullColor={selectedShip.pair.hullColor}
                      stripeColor={selectedShip.pair.stripeColor}
                      sinking={selectedShip.tier === 'palubog'}
                      isNight={isNight}
                      className="w-28 [@media(max-height:520px)]:w-24 h-auto"
                    />
                  )}
                </div>
              </div>

              {/* Minimal Ship Name + Total Votes + Single Action Column */}
              <div className="flex-1 flex flex-col items-center text-center">
                <h3 className="font-display text-3xl font-black text-[#2B1B12] tracking-tight leading-none">
                  {selectedShip.pair.shipName}
                </h3>

                <div className="mt-3 flex items-baseline justify-center gap-1.5">
                  <span className="font-display text-2xl font-black text-[#2B1B12] tabular-nums">
                    {selectedShip.votes.toLocaleString()}
                  </span>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#8C6D55]">
                    {selectedShip.votes === 1 ? 'Vote' : 'Votes'}
                  </span>
                </div>

                <div className="mt-4 w-full space-y-2">
                  {!uid ? (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onRequireSignIn();
                      }}
                      className="w-full py-3 rounded-2xl bg-[#2B1B12] hover:bg-[#1E120C] text-[#FDE68A] border-2 border-[#2B1B12] shadow-[0_4px_0_#111] font-display text-sm font-bold flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5"
                    >
                      <LogIn className="w-4 h-4" />
                      Sign in with Google
                    </button>
                  ) : selectedShip.isMyVote ? (
                    <div className="w-full py-2.5 px-3 rounded-2xl bg-[#ECFDF5] border-2 border-[#059669] text-[#065F46] flex flex-col items-center justify-center gap-0.5">
                      <div className="font-display text-sm font-black flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4 stroke-[3]" />
                        <span>Voted Today!</span>
                      </div>
                      <div className="text-[10.5px] font-extrabold text-[#047857] inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" />
                        <span>Next vote in {resetCountdown} (12AM PHT)</span>
                      </div>
                    </div>
                  ) : votedToday ? (
                    <div className="w-full py-2.5 px-3 rounded-2xl bg-[#F3E5CA] border-2 border-[#C7B089] text-[#5A3F2D] flex flex-col items-center justify-center gap-0.5">
                      <div className="font-display text-xs sm:text-sm font-black">
                        1 Vote / Day Used
                      </div>
                      <div className="text-[10.5px] font-extrabold text-[#7C5A43] inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" />
                        <span>Resets in {resetCountdown} (12AM PHT)</span>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={votingBusy}
                      onClick={() => void handleCastSingleVote(selectedShip.pair.id)}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#F97316] hover:brightness-105 text-white border-2 border-[#2B1B12] shadow-[0_4px_0_#2B1B12] font-display text-sm font-black flex items-center justify-center gap-2 cursor-pointer transition-transform active:translate-y-0.5 disabled:opacity-60"
                    >
                      <Heart className="w-4 h-4 fill-current" />
                      <span>{votingBusy ? 'Voting...' : 'Vote Today (1/1)'}</span>
                    </button>
                  )}

                  {voteFeedback && (
                    <p className="text-[11px] font-extrabold text-[#B91C1C] leading-snug">
                      {voteFeedback}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
