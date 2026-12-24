import {
  Anchor,
  ArrowLeft,
  Backpack,
  CalendarCheck,
  ChevronRight,
  Flag,
  Flame,
  Gamepad2,
  Heart,
  HeartHandshake,
  HelpCircle,
  ImagePlus,
  Infinity as InfinityIcon,
  Mail,
  Megaphone,
  Palette,
  Pizza,
  Play,
  Puzzle,
  Ship,
  ShoppingBag,
  Sparkles,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { type ChangeEvent, type ComponentType, useEffect, useRef, useState } from 'react';
import previewDonut from '../assets/images/preview_dowee_donut_1797657211934.jpg';
import previewHug from '../assets/images/preview_hug_game_1797657211517.jpg';
import previewPizza from '../assets/images/preview_pasa_picha_1797657212342.jpg';
import previewTag from '../assets/images/preview_tag_habulan_1797657211530.jpg';
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  formatClearTime,
  formatDuration,
  getClaimableTiers,
  getDifficultyDurationSec,
  getDifficultyLabel,
} from '../game/config';
import type { BangkaSubMode } from '../game/bangkaCourse';
import type { CustomCharacterConfig } from '../game/customCharacter';
import type { LocalMiniGameConfig } from '../game/localMiniGameRunner';
import type { LocalTagStartOptions } from '../game/localTagRunner';
import type { HousemateRosterState } from '../game/newHousemates';
import type { RankState } from '../game/rank';
import type { BestRecordsMap, CareerStats, DifficultyId, HugPlayerRole } from '../game/types';
import { ARM_ROSTER, getArmOpponentLadder } from './ArmWrestlingGame';
import { FlexedArmIcon } from './ArmWrestleIcon';
import { buildPlayableCastList, CastAvatar } from './CastAvatar';
import { CoinBadge } from './CoinBadge';
import { GroupPhotoCanvas } from './GroupPhotoCanvas';
import { SAGA_STAGES, type SagaStageId } from './HousemateSagaGame';
import type { InfoModalSection } from './IntroScreens';
import {
  compressUploadedFileToDataUrl,
  type CustomJigsawUpload,
  JIGSAW_PRESETS,
  loadSavedJigsaw,
} from './JigsawPuzzleGame';
import { PWAInstallButton } from './PWAInstallButton';
import { BagItemIcon, MopItemSvg, ShieldCharmSvg, SpeedSodaSvg } from './SagaBoosterIcons';
import { UpdateNoticeModal } from './UpdateNoticeModal';

const UPDATE_NOTICE_SEEN_KEY = 'hh_seen_update_notice_dec2026';

const TIKTOK_URL = 'https://www.tiktok.com/@jeanaih';
const X_URL = 'https://x.com/Jeanaih1';

function TikTokIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

function XSocialIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const TITLE_SNOW_PARTICLES = [
  { left: '4%', top: '8%', size: 5, delay: '0s', duration: '4.4s', alt: false, flake: false },
  { left: '12%', top: '-4%', size: 11, delay: '-1.8s', duration: '5.6s', alt: true, flake: true },
  { left: '21%', top: '2%', size: 4, delay: '-0.9s', duration: '4.1s', alt: false, flake: false },
  { left: '31%', top: '-6%', size: 5, delay: '-2.7s', duration: '4.9s', alt: true, flake: false },
  { left: '42%', top: '0%', size: 4, delay: '-1.3s', duration: '4.3s', alt: false, flake: false },
  { left: '53%', top: '-8%', size: 10, delay: '-3.4s', duration: '5.8s', alt: true, flake: true },
  { left: '63%', top: '4%', size: 4.5, delay: '-0.5s', duration: '4.5s', alt: false, flake: false },
  { left: '74%', top: '-5%', size: 5, delay: '-2.1s', duration: '4.7s', alt: true, flake: false },
  { left: '84%', top: '-2%', size: 11, delay: '-3.9s', duration: '5.5s', alt: false, flake: true },
  { left: '93%', top: '6%', size: 4.5, delay: '-1.4s', duration: '4.2s', alt: true, flake: false },
  { left: '16%', top: '26%', size: 4, delay: '-3.1s', duration: '5.0s', alt: false, flake: false },
  { left: '89%', top: '24%', size: 4, delay: '-2.4s', duration: '4.8s', alt: true, flake: false },
];

function ChristmasMenuTitle() {
  return (
    <h1
      aria-label="THE HOUSEMATES"
      className="relative inline-flex items-center justify-center select-none px-3 sm:px-5 pt-1"
    >
      {/* Subtle animated snow particles drifting around the title */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-4 -inset-y-2 overflow-visible z-20"
      >
        {TITLE_SNOW_PARTICLES.map((p, idx) =>
          p.flake ? (
            <svg
              key={idx}
              viewBox="0 0 16 16"
              className={`absolute ${p.alt ? 'xmas-snow-dot-alt' : 'xmas-snow-dot'} drop-shadow-[0_1px_2px_rgba(66,39,25,0.22)]`}
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
              fill="none"
            >
              <g stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round">
                <line x1="8" y1="1.5" x2="8" y2="14.5" />
                <line x1="2.4" y1="4.75" x2="13.6" y2="11.25" />
                <line x1="13.6" y1="4.75" x2="2.4" y2="11.25" />
              </g>
            </svg>
          ) : (
            <span
              key={idx}
              className={`absolute rounded-full bg-white shadow-[0_0_5px_rgba(255,255,255,0.95)] ${
                p.alt ? 'xmas-snow-dot-alt' : 'xmas-snow-dot'
              }`}
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ),
        )}
      </div>

      {/* Main Christmas Title Wordmark with Santa Hat, Snow Caps & Holly Sprig */}
      <svg
        viewBox="0 0 760 124"
        className="relative z-10 w-[min(92vw,340px)] sm:w-[min(86vw,540px)] lg:w-[640px] h-auto overflow-visible"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="xmasRedGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E63935" />
            <stop offset="55%" stopColor="#D62828" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>
          <linearGradient id="xmasGreenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1E7B42" />
            <stop offset="58%" stopColor="#166534" />
            <stop offset="100%" stopColor="#114C28" />
          </linearGradient>
          <linearGradient id="xmasHatGrad" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="65%" stopColor="#D62828" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <filter id="xmasDropShadow" x="-8%" y="-10%" width="116%" height="135%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#422719" floodOpacity="0.22" />
          </filter>
          {/* Exact text silhouette clipPath so snow caps hug every letter cleanly */}
          <clipPath id="xmasLettersClip">
            <text
              x="380"
              y="97"
              textAnchor="middle"
              fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
              fontWeight="700"
              fontSize="68"
              letterSpacing="1.2"
            >
              THE HOUSEMATES
            </text>
          </clipPath>
        </defs>

        {/* Gold 4-point sparkles & delicate snowflakes flanking the wordmark */}
        <g className="xmas-sparkle" style={{ transformOrigin: '132px 26px' }}>
          <path
            d="M132 14 L134.5 23.5 L144 26 L134.5 28.5 L132 38 L129.5 28.5 L120 26 L129.5 23.5 Z"
            fill="#F3C14B"
          />
        </g>
        <g className="xmas-sparkle" style={{ transformOrigin: '146px 40px', animationDelay: '-1.2s' }}>
          <path
            d="M146 34 L147.3 38.7 L152 40 L147.3 41.3 L146 46 L144.7 41.3 L140 40 L144.7 38.7 Z"
            fill="#F5CE67"
          />
        </g>
        <g className="xmas-sparkle" style={{ transformOrigin: '718px 90px', animationDelay: '-0.7s' }}>
          <path
            d="M718 82 L719.8 88.2 L726 90 L719.8 91.8 L718 98 L716.2 91.8 L710 90 L716.2 88.2 Z"
            fill="#F3C14B"
          />
        </g>
        {/* Crisp decorative snowflakes */}
        <g stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.92">
          <g transform="translate(58, 92)">
            <line x1="0" y1="-9" x2="0" y2="9" />
            <line x1="-7.8" y1="-4.5" x2="7.8" y2="4.5" />
            <line x1="7.8" y1="-4.5" x2="-7.8" y2="4.5" />
            <circle cx="0" cy="0" r="1.5" fill="#FFFFFF" stroke="none" />
          </g>
          <g transform="translate(652, 26) scale(0.85)">
            <line x1="0" y1="-9" x2="0" y2="9" />
            <line x1="-7.8" y1="-4.5" x2="7.8" y2="4.5" />
            <line x1="7.8" y1="-4.5" x2="-7.8" y2="4.5" />
          </g>
        </g>

        {/* Wordmark layers: Brown 3D base -> White sticker outline -> Red & Green fill -> Snow caps */}
        <g filter="url(#xmasDropShadow)">
          {/* Warm brown 3D drop-shadow base */}
          <text
            x="380"
            y="102"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
            fontWeight="700"
            fontSize="68"
            letterSpacing="1.2"
            fill="#422719"
            stroke="#422719"
            strokeWidth="12"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            THE HOUSEMATES
          </text>

          {/* Crisp white sticker outline */}
          <text
            x="380"
            y="97"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
            fontWeight="700"
            fontSize="68"
            letterSpacing="1.2"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="11.5"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            THE HOUSEMATES
          </text>

          {/* Festive Red "THE" + Forest Green "HOUSEMATES" */}
          <text
            x="380"
            y="97"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
            fontWeight="700"
            fontSize="68"
            letterSpacing="1.2"
          >
            <tspan fill="url(#xmasRedGrad)">THE</tspan>
            <tspan fill="url(#xmasGreenGrad)"> HOUSEMATES</tspan>
          </text>

          {/* Scalloped Snow Frosting Caps clipped cleanly to top of every letter */}
          <g clipPath="url(#xmasLettersClip)">
            {/* Soft ice-blue snow shadow rim */}
            <path
              d="M40 34 L720 34 L720 58 Q696 63 676 55 Q654 64 632 56 Q608 63 586 55 Q560 64 536 55 Q510 63 486 56 Q460 64 434 55 Q410 63 386 56 Q362 64 336 55 Q310 63 286 56 Q260 64 236 55 Q212 62 188 55 Q162 63 136 55 Q110 63 86 56 Q62 62 40 55 Z"
              fill="#CFE8FA"
            />
            {/* Bright crisp white snow cap frosting */}
            <path
              d="M40 32 L720 32 L720 55 Q696 60 676 52 Q654 61 632 53 Q608 60 586 52 Q560 61 536 52 Q510 60 486 53 Q460 61 434 52 Q410 60 386 53 Q362 61 336 52 Q310 60 286 53 Q260 61 236 52 Q212 59 188 52 Q162 60 136 52 Q110 60 86 53 Q62 59 40 52 Z"
              fill="#FFFFFF"
            />
          </g>
        </g>

        {/* Cute Santa Hat perched on the top-left of "T" */}
        <g transform="translate(46, 8) rotate(-14 48 34)">
          {/* Hat main red felt body */}
          <path
            d="M15 44 C12 20, 32 4, 52 5 C65 6, 75 18, 78 36 C56 32, 34 35, 15 44 Z"
            fill="url(#xmasHatGrad)"
            stroke="#422719"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Subtle fabric fold shadow */}
          <path
            d="M23 36 C27 22, 40 15, 53 16"
            fill="none"
            stroke="#991B1B"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.45"
          />
          {/* Soft red highlight */}
          <path
            d="M36 12 C44 10, 53 11, 60 16"
            fill="none"
            stroke="#FCA5A5"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.6"
          />
          {/* Fluffy white fur brim */}
          <path
            d="M19 42 C18 35, 27 32, 34 34 C40 30, 52 30, 58 34 C66 31, 78 34, 80 41 C82 47, 73 51, 65 48 C58 52, 46 52, 39 48 C30 51, 20 48, 19 42 Z"
            fill="#FFFFFF"
            stroke="#422719"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Ice-blue bottom shading on fur brim */}
          <path
            d="M25 45 C36 47, 56 47, 73 44"
            fill="none"
            stroke="#DCEEFB"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Fluffy white pom-pom hanging on the left */}
          <circle
            cx="12"
            cy="46"
            r="9.5"
            fill="#FFFFFF"
            stroke="#422719"
            strokeWidth="2.6"
          />
          <path
            d="M7 49 C10 52, 15 52, 18 49"
            fill="none"
            stroke="#DCEEFB"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>

        {/* Holly Leaves & Crimson Berries perched on top-right of final "S" */}
        <g transform="translate(668, 16)">
          {/* Left holly leaf */}
          <path
            d="M18 22 C8 18, 2 10, 4 2 C11 5, 17 4, 21 9 C22 14, 21 18, 18 22 Z"
            fill="#15803D"
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M17 20 L8 7" stroke="#4ADE80" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
          {/* Right upper holly leaf */}
          <path
            d="M22 22 C24 12, 31 5, 40 4 C38 11, 41 16, 35 21 C30 23, 25 23, 22 22 Z"
            fill="#166534"
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M23 20 L35 9" stroke="#4ADE80" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
          {/* Lower right holly leaf */}
          <path
            d="M24 26 C32 23, 40 24, 46 31 C39 33, 36 38, 29 36 C25 34, 23 30, 24 26 Z"
            fill="#15803D"
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M26 28 L40 31" stroke="#4ADE80" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
          {/* Trio of glossy red holly berries */}
          <circle cx="17" cy="24" r="5" fill="#DC2626" stroke="#2B1B12" strokeWidth="2" />
          <circle cx="25" cy="24" r="5" fill="#EF4444" stroke="#2B1B12" strokeWidth="2" />
          <circle cx="21" cy="30" r="5" fill="#B91C1C" stroke="#2B1B12" strokeWidth="2" />
          {/* Berry specular glints */}
          <circle cx="15.6" cy="22.4" r="1.3" fill="#FFFFFF" />
          <circle cx="23.6" cy="22.4" r="1.3" fill="#FFFFFF" />
          <circle cx="19.6" cy="28.4" r="1.3" fill="#FFFFFF" />
        </g>
      </svg>
    </h1>
  );
}

/** Generate a smooth scalloped medallion SVG path (for the 2027 New Year seal) */
function buildScallopedSealPath(cx: number, cy: number, innerR: number, outerR: number, lobes: number): string {
  const pts: string[] = [];
  for (let i = 0; i < lobes; i++) {
    const a0 = (i / lobes) * Math.PI * 2;
    const aMid = ((i + 0.5) / lobes) * Math.PI * 2;
    const a1 = ((i + 1) / lobes) * Math.PI * 2;
    const x0 = cx + Math.cos(a0) * innerR;
    const y0 = cy + Math.sin(a0) * innerR;
    const xCtrl = cx + Math.cos(aMid) * outerR;
    const yCtrl = cy + Math.sin(aMid) * outerR;
    const x1 = cx + Math.cos(a1) * innerR;
    const y1 = cy + Math.sin(a1) * innerR;
    if (i === 0) pts.push(`M${x0.toFixed(2)} ${y0.toFixed(2)}`);
    pts.push(`Q${xCtrl.toFixed(2)} ${yCtrl.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`);
  }
  pts.push('Z');
  return pts.join(' ');
}

const NY_SEAL_PATH = buildScallopedSealPath(0, 0, 31.5, 39, 16);

const NY_BOKEH_DOTS = [
  { left: '4%', top: '34%', size: 5.5, delay: '0s', duration: '4.1s', gold: false },
  { left: '19%', top: '8%', size: 4.5, delay: '-1.3s', duration: '3.9s', gold: true },
  { left: '34%', top: '14%', size: 4, delay: '-2.2s', duration: '4.4s', gold: false },
  { left: '53%', top: '6%', size: 5, delay: '-0.8s', duration: '4.0s', gold: true },
  { left: '68%', top: '18%', size: 5.5, delay: '-2.9s', duration: '4.5s', gold: false },
  { left: '84%', top: '4%', size: 4.5, delay: '-1.7s', duration: '3.8s', gold: true },
  { left: '95%', top: '38%', size: 5, delay: '-3.1s', duration: '4.2s', gold: false },
];

/**
 * Checks whether the New Year animated title should be shown:
 * - Active starting December 31 at 12:00 PM (Philippine Standard Time, UTC+8) through January 31.
 * - Otherwise keeps ChristmasMenuTitle active.
 * - Supports optional ?title=newyear or ?title=christmas URL preview param for testing.
 */
function getSeasonalTitleInfo(nowMs: number): { mode: 'christmas' | 'newyear'; year: number } {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('title')?.toLowerCase();
    if (param === 'newyear') return { mode: 'newyear', year: 2027 };
    if (param === 'christmas') return { mode: 'christmas', year: 2026 };
  }
  // Shift to Philippine Standard Time (UTC+8)
  const ph = new Date(nowMs + 8 * 60 * 60 * 1000);
  const year = ph.getUTCFullYear();
  const month = ph.getUTCMonth(); // 0 = Jan, 11 = Dec
  const day = ph.getUTCDate();
  const hour = ph.getUTCHours();

  if (month === 11 && day === 31 && hour >= 12) {
    return { mode: 'newyear', year: year + 1 };
  }
  if (month === 0) {
    return { mode: 'newyear', year };
  }
  return { mode: 'christmas', year };
}

function NewYearMenuTitle({ year = 2027 }: { year?: number }) {
  const mainBurstRays: Array<{ deg: number; len: number; color: string; curve: number }> = [
    { deg: -90, len: 30, color: '#E14942', curve: 4 },
    { deg: -62, len: 25, color: '#F2B732', curve: 3 },
    { deg: -36, len: 28, color: '#2A65B3', curve: 4 },
    { deg: -10, len: 26, color: '#E14942', curve: 3 },
    { deg: 18, len: 24, color: '#F2B732', curve: -3 },
    { deg: 46, len: 22, color: '#2A65B3', curve: -4 },
    { deg: 78, len: 20, color: '#E14942', curve: -3 },
    { deg: 120, len: 21, color: '#F2B732', curve: -3 },
    { deg: 156, len: 23, color: '#2A65B3', curve: 3 },
    { deg: -162, len: 25, color: '#F2B732', curve: 4 },
    { deg: -128, len: 27, color: '#2A65B3', curve: 4 },
  ];

  const miniBurstRays: Array<{ deg: number; len: number; color: string }> = [
    { deg: -90, len: 14, color: '#E14942' },
    { deg: -45, len: 13, color: '#F2B732' },
    { deg: 0, len: 14, color: '#2A65B3' },
    { deg: 45, len: 12, color: '#E14942' },
    { deg: 90, len: 13, color: '#F2B732' },
    { deg: 135, len: 12, color: '#2A65B3' },
    { deg: 180, len: 13, color: '#E14942' },
    { deg: -135, len: 13, color: '#F2B732' },
  ];

  return (
    <h1
      aria-label={`THE HOUSEMATES ${year}`}
      className="relative inline-flex items-center justify-center select-none px-3 sm:px-5 pt-1"
    >
      {/* Floating golden & pearl celebration bokeh particles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-5 -inset-y-3 overflow-visible z-20"
      >
        {NY_BOKEH_DOTS.map((d, idx) => (
          <span
            key={idx}
            className="ny-bokeh-float absolute rounded-full"
            style={{
              left: d.left,
              top: d.top,
              width: `${d.size}px`,
              height: `${d.size}px`,
              backgroundColor: d.gold ? '#F6D365' : '#FFFFFF',
              boxShadow: d.gold
                ? '0 0 7px rgba(246,211,101,0.95)'
                : '0 0 6px rgba(255,255,255,0.95)',
              animationDelay: d.delay,
              animationDuration: d.duration,
            }}
          />
        ))}
      </div>

      {/* Main New Year 2027 Wordmark with Scalloped 2027 Seal & Sticker Fireworks */}
      <svg
        viewBox="0 0 780 132"
        className="relative z-10 w-[min(94vw,350px)] sm:w-[min(88vw,555px)] lg:w-[660px] h-auto overflow-visible"
        role="img"
        aria-hidden="true"
      >
        <defs>
          {/* Metallic Liquid Gold Gradient for "THE" and "2027" */}
          <linearGradient id="nyGoldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF0A8" />
            <stop offset="32%" stopColor="#F5CA4E" />
            <stop offset="68%" stopColor="#DA9A24" />
            <stop offset="100%" stopColor="#BA7714" />
          </linearGradient>
          <linearGradient id="nySealGoldRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FCE786" />
            <stop offset="50%" stopColor="#EBB434" />
            <stop offset="100%" stopColor="#C88718" />
          </linearGradient>
          {/* Glossy Midnight Royal Navy Gradient for "HOUSEMATES" */}
          <linearGradient id="nyNavyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#26599E" />
            <stop offset="45%" stopColor="#173A72" />
            <stop offset="100%" stopColor="#0E254D" />
          </linearGradient>
          <linearGradient id="nyNavyGloss" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="nyGoldSweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#FFFBEB" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <filter id="nyDropShadow" x="-8%" y="-10%" width="116%" height="135%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#422719" floodOpacity="0.22" />
          </filter>
          {/* Clip paths matching exact letter silhouettes for glossy sheen & gold shimmer */}
          <clipPath id="nyAllLettersClip">
            <text
              x="390"
              y="102"
              textAnchor="middle"
              fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
              fontWeight="700"
              fontSize="68"
              letterSpacing="1.2"
            >
              THE HOUSEMATES
            </text>
          </clipPath>
        </defs>

        {/* Ambient pastel-festive background mini fireworks */}
        <g opacity="0.72">
          {/* Top-left-center firework above THE / HO */}
          <g transform="translate(210, 20)">
            <g className="ny-ambient-burst" style={{ animationDelay: '-0.4s' }}>
              {miniBurstRays.map((r, i) => {
                const rad = (r.deg * Math.PI) / 180;
                const x1 = Math.cos(rad) * 5;
                const y1 = Math.sin(rad) * 5;
                const x2 = Math.cos(rad) * (r.len + 7);
                const y2 = Math.sin(rad) * (r.len + 7);
                return (
                  <g key={i}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={r.color}
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                    <circle
                      cx={Math.cos(rad) * (r.len + 10.5)}
                      cy={Math.sin(rad) * (r.len + 10.5)}
                      r="1.4"
                      fill={r.color}
                    />
                  </g>
                );
              })}
            </g>
          </g>

          {/* Upper-right ambient mini firework */}
          <g transform="translate(612, 18)">
            <g className="ny-ambient-burst" style={{ animationDelay: '-2.0s' }}>
              {miniBurstRays.map((r, i) => {
                const rad = (r.deg * Math.PI) / 180;
                return (
                  <line
                    key={i}
                    x1={Math.cos(rad) * 3.5}
                    y1={Math.sin(rad) * 3.5}
                    x2={Math.cos(rad) * r.len}
                    y2={Math.sin(rad) * r.len}
                    stroke={r.color}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          </g>

          {/* Lower-left ambient mini firework */}
          <g transform="translate(30, 102)">
            <g className="ny-ambient-burst" style={{ animationDelay: '-1.3s' }}>
              {miniBurstRays.map((r, i) => {
                const rad = (r.deg * Math.PI) / 180;
                return (
                  <line
                    key={i}
                    x1={Math.cos(rad) * 3}
                    y1={Math.sin(rad) * 3}
                    x2={Math.cos(rad) * (r.len - 2)}
                    y2={Math.sin(rad) * (r.len - 2)}
                    stroke={r.color}
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          </g>
        </g>

        {/* Gold 4-point twinkling star sparkles flanking the wordmark */}
        <g className="xmas-sparkle" style={{ transformOrigin: '146px 46px' }}>
          <path
            d="M146 34 L148.6 43.4 L158 46 L148.6 48.6 L146 58 L143.4 48.6 L134 46 L143.4 43.4 Z"
            fill="#F3C14B"
          />
        </g>
        <g className="xmas-sparkle" style={{ transformOrigin: '86px 104px', animationDelay: '-1.1s' }}>
          <path
            d="M86 95 L88.2 101.8 L95 104 L88.2 106.2 L86 113 L83.8 106.2 L77 104 L83.8 101.8 Z"
            fill="#F5CE67"
          />
        </g>
        <g className="xmas-sparkle" style={{ transformOrigin: '430px 18px', animationDelay: '-0.6s' }}>
          <path
            d="M430 10 L432 16 L438 18 L432 20 L430 26 L428 20 L422 18 L428 16 Z"
            fill="#F3C14B"
          />
        </g>

        {/* STICKER-OUTLINED MULTI-COLOR FIREWORKS CLUSTER behind/beside final "S" */}
        <g transform="translate(706, 56)" filter="url(#nyDropShadow)">
          {/* Soft white sticker halo silhouette behind the 3 bursts */}
          <g fill="#FFFFFF" stroke="#FFFFFF" strokeLinejoin="round">
            <circle cx="0" cy="-2" r="33" />
            <circle cx="-36" cy="2" r="19" />
            <circle cx="16" cy="34" r="16" />
          </g>

          {/* Main big celebratory burst (animated bloom) */}
          <g className="ny-firework-pop" style={{ transformOrigin: '0px -2px' }}>
            {mainBurstRays.map((r, i) => {
              const rad = (r.deg * Math.PI) / 180;
              const startX = Math.cos(rad) * 4;
              const startY = -2 + Math.sin(rad) * 4;
              const endX = Math.cos(rad) * r.len;
              const endY = -2 + Math.sin(rad) * r.len;
              const midX = (startX + endX) * 0.5 - Math.sin(rad) * r.curve;
              const midY = (startY + endY) * 0.5 + Math.cos(rad) * r.curve;
              const dotX = Math.cos(rad) * (r.len + 4.5);
              const dotY = -2 + Math.sin(rad) * (r.len + 4.5);
              return (
                <g key={i}>
                  <path
                    d={`M${startX.toFixed(1)} ${startY.toFixed(1)} Q${midX.toFixed(1)} ${midY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`}
                    fill="none"
                    stroke={r.color}
                    strokeWidth="3.1"
                    strokeLinecap="round"
                  />
                  <circle cx={dotX} cy={dotY} r="2.1" fill={r.color} />
                </g>
              );
            })}
            <circle cx="0" cy="-2" r="3.4" fill="#F2B732" />
          </g>

          {/* Left secondary burst */}
          <g transform="translate(-36, 2)">
            <g className="ny-firework-pop" style={{ animationDelay: '-1.1s' }}>
              {miniBurstRays.map((r, i) => {
                const rad = (r.deg * Math.PI) / 180;
                return (
                  <g key={i}>
                    <line
                      x1={Math.cos(rad) * 3}
                      y1={Math.sin(rad) * 3}
                      x2={Math.cos(rad) * r.len}
                      y2={Math.sin(rad) * r.len}
                      stroke={r.color}
                      strokeWidth="2.3"
                      strokeLinecap="round"
                    />
                    <circle
                      cx={Math.cos(rad) * (r.len + 3.2)}
                      cy={Math.sin(rad) * (r.len + 3.2)}
                      r="1.4"
                      fill={r.color}
                    />
                  </g>
                );
              })}
            </g>
          </g>

          {/* Lower-right secondary burst */}
          <g transform="translate(16, 34)">
            <g className="ny-firework-pop" style={{ animationDelay: '-2.1s' }}>
              {miniBurstRays.map((r, i) => {
                const rad = (r.deg * Math.PI) / 180;
                return (
                  <line
                    key={i}
                    x1={Math.cos(rad) * 2.5}
                    y1={Math.sin(rad) * 2.5}
                    x2={Math.cos(rad) * (r.len - 2)}
                    y2={Math.sin(rad) * (r.len - 2)}
                    stroke={r.color}
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          </g>

          {/* Golden accent sparkle inside cluster */}
          <path
            d="M-24 -26 L-22 -20 L-16 -18 L-22 -16 L-24 -10 L-26 -16 L-32 -18 L-26 -20 Z"
            fill="#F3C14B"
          />
        </g>

        {/* SCALLOPED GOLD & MIDNIGHT-NAVY "2027" MEDALLION SEAL perched top-left of "T" */}
        <g transform="translate(86, 48)" filter="url(#nyDropShadow)">
          <g className="ny-seal-float">
            {/* Crisp thick white sticker outer contour */}
            <path
              d={NY_SEAL_PATH}
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="12"
              strokeLinejoin="round"
            />
            {/* Scalloped golden medallion body */}
            <path
              d={NY_SEAL_PATH}
              fill="url(#nySealGoldRim)"
              stroke="#142C57"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Deep midnight-navy seal center */}
            <circle cx="0" cy="0" r="28" fill="#153263" stroke="#0F244A" strokeWidth="2" />
            {/* Thin inner concentric gold ring */}
            <circle cx="0" cy="0" r="24" fill="none" stroke="#F0C24B" strokeWidth="1.5" opacity="0.9" />
            {/* Metallic gold "2027" numerals */}
            <text
              x="0"
              y="10"
              textAnchor="middle"
              fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
              fontWeight="700"
              fontSize="26"
              letterSpacing="0.5"
              fill="#0E2245"
              stroke="#0E2245"
              strokeWidth="5.5"
              strokeLinejoin="round"
              paintOrder="stroke fill"
            >
              {year}
            </text>
            <text
              x="0"
              y="9"
              textAnchor="middle"
              fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
              fontWeight="700"
              fontSize="26"
              letterSpacing="0.5"
              fill="url(#nyGoldGrad)"
            >
              {year}
            </text>
            {/* Tiny star sparkle on seal corner */}
            <path
              d="M28 -30 L30 -24 L36 -22 L30 -20 L28 -14 L26 -20 L20 -22 L26 -24 Z"
              fill="#F6CF5B"
            />
            <path
              d="M-30 22 L-28.5 26.5 L-24 28 L-28.5 29.5 L-30 34 L-31.5 29.5 L-36 28 L-31.5 26.5 Z"
              fill="#F6CF5B"
            />
          </g>
        </g>

        {/* WORDMARK LAYERS: Brown 3D base -> White sticker outline -> Gold "THE" & Navy "HOUSEMATES" -> Gloss & Shimmer */}
        <g filter="url(#nyDropShadow)">
          {/* Warm espresso-brown 3D drop-shadow base */}
          <text
            x="390"
            y="107"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
            fontWeight="700"
            fontSize="68"
            letterSpacing="1.2"
            fill="#422719"
            stroke="#422719"
            strokeWidth="12.5"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            THE HOUSEMATES
          </text>

          {/* Crisp white sticker outline */}
          <text
            x="390"
            y="102"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
            fontWeight="700"
            fontSize="68"
            letterSpacing="1.2"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            THE HOUSEMATES
          </text>

          {/* Metallic Gold "THE" + Glossy Midnight Navy "HOUSEMATES" */}
          <text
            x="390"
            y="102"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
            fontWeight="700"
            fontSize="68"
            letterSpacing="1.2"
          >
            <tspan fill="url(#nyGoldGrad)" stroke="#A8680F" strokeWidth="1.4" paintOrder="stroke fill">
              THE
            </tspan>
            <tspan fill="url(#nyNavyGrad)"> HOUSEMATES</tspan>
          </text>

          {/* Subtle glossy upper-edge specular sheen + animated gold shimmer clipped inside the letters */}
          <g clipPath="url(#nyAllLettersClip)">
            <rect x="60" y="42" width="660" height="22" fill="url(#nyNavyGloss)" opacity="0.6" />
            <rect
              className="ny-gold-sweep"
              x="90"
              y="36"
              width="76"
              height="80"
              fill="url(#nyGoldSweepGrad)"
            />
          </g>
        </g>
      </svg>
    </h1>
  );
}

/** Automatically displays Christmas title now, then switches to New Year 2027 on Dec 31 at 12:00 PM (PHT) */
function SeasonalMenuTitle() {
  const [titleInfo, setTitleInfo] = useState(() => getSeasonalTitleInfo(Date.now()));

  useEffect(() => {
    const sync = () => {
      const next = getSeasonalTitleInfo(Date.now());
      setTitleInfo((prev) =>
        prev.mode === next.mode && prev.year === next.year ? prev : next,
      );
    };
    const timer = window.setInterval(sync, 30000);
    return () => window.clearInterval(timer);
  }, []);

  if (titleInfo.mode === 'newyear') {
    return <NewYearMenuTitle year={titleInfo.year} />;
  }
  return <ChristmasMenuTitle />;
}

export type MenuView = 'menu' | 'singleplayer';
type SingleModeId =
  | 'hug'
  | 'tag'
  | 'pasa_picha'
  | 'dowee_donut'
  | 'arm_wrestling'
  | 'housemate_saga'
  | 'jigsaw_puzzle'
  | 'bangka_race';

interface MenuOverlayProps {
  menuView: MenuView;
  playerName: string;
  difficulty: DifficultyId;
  bestRecords: BestRecordsMap;
  careerStats: CareerStats;
  rankState: RankState;
  rankWins?: number;
  coins?: number;
  dailyQuestClaimableCount?: number;
  equippedSkins?: Record<string, string>;
  customCharacters?: CustomCharacterConfig[];
  housemateRoster?: HousemateRosterState;
  hugAvatarId?: string;
  hugRole?: HugPlayerRole;
  mopCount?: number;
  equipMopForHug?: boolean;
  onToggleEquipMop?: () => void;
  shieldCount?: number;
  equipShieldForHug?: boolean;
  onToggleEquipShield?: () => void;
  summonSheaCount?: number;
  equipSummonSheaForHug?: boolean;
  onToggleEquipSummonShea?: () => void;
  speedSodaCount?: number;
  equipSpeedSodaForTag?: boolean;
  onToggleEquipSpeedSoda?: () => void;
  bagItemCount?: number;
  unreadMailCount?: number;
  showNewbieInfoTip?: boolean;
  onDismissNewbieTip?: () => void;
  onSetMenuView: (view: MenuView) => void;
  onSelectDifficulty: (id: DifficultyId) => void;
  onSelectHugAvatar?: (id: string) => void;
  onSelectHugRole?: (role: HugPlayerRole) => void;
  onStart: () => void;
  onStartSoloTag: (opts: Omit<LocalTagStartOptions, 'displayName' | 'equippedSkins'>) => void;
  onStartMiniGame: (
    opts: Omit<LocalMiniGameConfig, 'displayName' | 'equippedSkins'>,
  ) => void;
  onStartArmWrestling?: (playerId: string, opponentId: string) => void;
  onStartHousemateSaga?: (stageId: SagaStageId) => void;
  onStartJigsawPuzzle?: (opts?: {
    forceNewRandom?: boolean;
    customPhoto?: CustomJigsawUpload;
  }) => void;
  onStartBangkaRace?: (subMode: BangkaSubMode, partnerId: string) => void;
  onOpenProfile: () => void;
  onOpenInfo: (section?: InfoModalSection, castId?: string) => void;
  onOpenShop: () => void;
  onOpenBag?: () => void;
  onOpenShipVoting?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenCustomize?: () => void;
  onOpenMail?: () => void;
  onOpenDailyQuests?: () => void;
  onClickMultiplayer: () => void;
}

export function MenuOverlay({
  menuView,
  playerName,
  difficulty,
  bestRecords,
  careerStats,
  coins = 0,
  dailyQuestClaimableCount = 0,
  equippedSkins,
  customCharacters = [],
  housemateRoster,
  hugAvatarId = 'ronnie',
  hugRole = 'ronnie',
  mopCount = 0,
  equipMopForHug = false,
  onToggleEquipMop,
  shieldCount = 0,
  equipShieldForHug = false,
  onToggleEquipShield,
  summonSheaCount = 0,
  equipSummonSheaForHug = false,
  onToggleEquipSummonShea,
  speedSodaCount = 0,
  equipSpeedSodaForTag = false,
  onToggleEquipSpeedSoda,
  bagItemCount = 0,
  unreadMailCount = 0,
  showNewbieInfoTip = false,
  onDismissNewbieTip,
  onSetMenuView,
  onSelectDifficulty,
  onSelectHugAvatar,
  onSelectHugRole,
  onStart,
  onStartSoloTag,
  onStartMiniGame,
  onStartArmWrestling,
  onStartHousemateSaga,
  onStartJigsawPuzzle,
  onStartBangkaRace,
  onOpenProfile,
  onOpenInfo,
  onOpenShop,
  onOpenBag,
  onOpenShipVoting,
  onOpenLeaderboard,
  onOpenCustomize,
  onOpenMail,
  onOpenDailyQuests,
  onClickMultiplayer,
}: MenuOverlayProps) {
  const [selectedMode, setSelectedMode] = useState<SingleModeId>('hug');
  const [bangkaSubMode, setBangkaSubMode] = useState<BangkaSubMode>('race');
  const [bangkaPartnerId, setBangkaPartnerId] = useState<string>('gehlee');
  const [showDonationModal, setShowDonationModal] = useState<boolean>(false);
  const [uploadingJigsaw, setUploadingJigsaw] = useState<boolean>(false);
  const jigsawUploadInputRef = useRef<HTMLInputElement | null>(null);

  const handleChooseCustomJigsawFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingJigsaw(true);
    try {
      const dataUrl = await compressUploadedFileToDataUrl(file);
      const label = file.name.replace(/\.[^.]+$/, '').slice(0, 22) || 'My Photo';
      onStartJigsawPuzzle?.({ customPhoto: { dataUrl, label } });
    } finally {
      setUploadingJigsaw(false);
    }
  };

  // Solo Tag / Habulan setup state
  const [tagTotal, setTagTotal] = useState<number>(18);
  const [tagChasers, setTagChasers] = useState<number>(2);
  const [tagRole, setTagRole] = useState<'tag_runner' | 'tag_chaser'>('tag_runner');
  const [tagMode, setTagMode] = useState<'rescue' | 'no_save'>('rescue');
  const [tagDuration, setTagDuration] = useState<number>(120);
  const [tagChar, setTagChar] = useState<string>('ronnie');

  // Individual Domino's Pasa-Picha setup state
  const [ppSide, setPpSide] = useState<'a' | 'b'>('b'); // a = Defenders, b = Runners
  const [ppRunnerSize, setPpRunnerSize] = useState<2 | 3>(3);
  const [ppChar, setPpChar] = useState<string>('gehlee');

  // Individual Dowee Donut Dama setup state
  const [donutSide, setDonutSide] = useState<'a' | 'b'>('a'); // a = Choco, b = Strawberry
  const [donutChar, setDonutChar] = useState<string>('mikee');

  // Arm Wrestling player & dynamic rival setup state
  const [armPlayerId, setArmPlayerId] = useState<string>('jeo');
  const armLadder = getArmOpponentLadder(armPlayerId);
  const [armOppId, setArmOppId] = useState<string>(() => getArmOpponentLadder('jeo')[0].id);
  const activeArmOpp = armLadder.find((o) => o.id === armOppId) ?? armLadder[0];
  const activeArmPlayer = ARM_ROSTER.find((p) => p.id === armPlayerId) ?? ARM_ROSTER[0];

  // Housemate Saga stage setup state
  const [sagaStage, setSagaStage] = useState<SagaStageId>('moves');

  const [showUpdateNotice, setShowUpdateNotice] = useState<boolean>(false);
  const [hasSeenUpdateNotice, setHasSeenUpdateNotice] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(UPDATE_NOTICE_SEEN_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleOpenUpdateNotice = () => {
    setShowUpdateNotice(true);
    if (!hasSeenUpdateNotice) {
      setHasSeenUpdateNotice(true);
      try {
        window.localStorage.setItem(UPDATE_NOTICE_SEEN_KEY, '1');
      } catch {
        // Ignore storage errors in restricted contexts
      }
    }
  };

  const playableCast = buildPlayableCastList(customCharacters, housemateRoster);
  const claimableCount = getClaimableTiers(careerStats).length;
  const safeAreaStyle =
    'pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.6rem,env(safe-area-inset-bottom))]';

  // ---------------------------------------------------------------------------
  // VIEW 1: MAIN MENU (Coins HUD top-left, always-visible utility icons + Profile top-right)
  // ---------------------------------------------------------------------------
  if (menuView === 'menu') {
    return (
      <div
        className={`fixed inset-0 z-30 flex flex-col justify-between bg-gradient-to-b from-[#FDF5E3]/92 via-[#F8EBD0]/90 to-[#ECD6AC]/92 backdrop-blur-[4px] overflow-y-auto overscroll-contain ${safeAreaStyle}`}
      >
        {/* Top Bar Spacer so title stays vertically balanced */}
        <div className="h-10 shrink-0" aria-hidden="true" />

        {/* Top-Left Coins HUD + Unread Patch Notes Trigger */}
        <div className="fixed top-[max(0.45rem,env(safe-area-inset-top))] left-[max(0.45rem,env(safe-area-inset-left))] z-40 flex items-center gap-1.5 max-w-[calc(100vw-11.5rem)]">
          <button
            type="button"
            onClick={onOpenShop}
            title="Open Shop"
            aria-label={`Coins: ${coins.toLocaleString()} — Open Shop`}
            className="ui-btn bg-transparent border-0 p-0 cursor-pointer shrink-0"
          >
            <CoinBadge coins={coins} compact />
          </button>

          {!hasSeenUpdateNotice && (
            <button
              type="button"
              onClick={handleOpenUpdateNotice}
              aria-label="Read all recent game updates"
              title="Patch Notes · Read All"
              className="relative ui-btn h-9 px-2 sm:px-2.5 rounded-xl bg-[#FFF9EE] hover:bg-[#FEF3C7] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Megaphone className="w-4 h-4 text-[#D62828] shrink-0" />
              <span className="hidden md:inline font-display text-xs font-bold text-[#D62828] whitespace-nowrap">
                Patch Notes
              </span>
              <span className="absolute -top-1.5 -right-1.5 px-1 h-[15px] rounded-full bg-[#D62828] text-white border-[1.5px] border-[#2B1B12] text-[8px] font-extrabold flex items-center justify-center leading-none">
                NEW
              </span>
            </button>
          )}
        </div>

        {/* Top-Right Flush Utility Bar: Daily Quests · Leaderboard · Mail · Profile (Always Visible) */}
        <header className="fixed top-[max(0.45rem,env(safe-area-inset-top))] right-[max(0.4rem,env(safe-area-inset-right))] z-40 flex items-center justify-end gap-1.5">
          {onOpenDailyQuests && (
            <button
              type="button"
              onClick={onOpenDailyQuests}
              title="Daily Quests"
              aria-label="Open Daily Quests"
              className="relative ui-icon-btn w-9 h-9 shrink-0 rounded-xl bg-[#FFF9EE] hover:bg-[#ECFDF5] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#059669] cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              {dailyQuestClaimableCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#059669] text-white border-[1.5px] border-[#2B1B12] text-[9px] font-extrabold flex items-center justify-center tabular-nums animate-pulse">
                  {dailyQuestClaimableCount}
                </span>
              )}
            </button>
          )}

          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              title="Global Leaderboard"
              aria-label="Open Leaderboard"
              className="relative ui-icon-btn w-9 h-9 shrink-0 rounded-xl bg-[#FFF9EE] hover:bg-[#FEF3C7] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#D97706] cursor-pointer"
            >
              <Trophy className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            </button>
          )}

          {onOpenMail && (
            <button
              type="button"
              onClick={onOpenMail}
              title="House Mail"
              aria-label="Open Mail"
              className="relative ui-icon-btn w-9 h-9 shrink-0 rounded-xl bg-[#FFF9EE] hover:bg-[#FFE4E6] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#D92654] cursor-pointer"
            >
              <Mail className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              {unreadMailCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#D92654] text-white border-[1.5px] border-[#2B1B12] text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadMailCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenProfile}
            title="Profile, Rank & Badges"
            aria-label="Open Profile, Rank and Badges"
            className="relative ui-icon-btn w-9 h-9 shrink-0 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
          >
            <User className="w-[18px] h-[18px] stroke-[2.5]" />
            {claimableCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#059669] text-white border-[1.5px] border-[#2B1B12] text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                {claimableCount}
              </span>
            )}
          </button>
        </header>

        {/* Center: Title + Hi, Name + Full-Body 18-Cast Group Photo */}
        <section className="w-full max-w-5xl mx-auto flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-1 sm:gap-2 py-1">
          <div className="shrink-0">
            <SeasonalMenuTitle />
            <p className="mt-0.5 sm:mt-1 font-display text-sm sm:text-lg font-bold text-[#5A3F2D]">
              Hi, <span className="text-[#2B1B12]">{playerName}</span>!
            </p>
          </div>

          {/* Full-Body 18-Cast Group Photo (No circles, no names, Jeo beside Gehlee, Primo beside Victoria) */}
          <div className="w-full max-w-[820px] flex items-center justify-center min-h-0 shrink">
            <GroupPhotoCanvas
              equippedSkins={equippedSkins}
              housemateRoster={housemateRoster}
              onSelectHousemate={(id) => onOpenInfo('cast', id)}
              className="max-h-[34dvh] sm:max-h-[38dvh] lg:max-h-[42dvh] w-auto max-w-full object-contain"
            />
          </div>

          {/* Primary CTAs + Secondary Row */}
          <div className="w-full max-w-md flex flex-col items-center gap-2 shrink-0">
            <div className="w-full grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onSetMenuView('singleplayer')}
                className="ui-btn h-11 sm:h-12 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-white" />
                <span>Single Player</span>
              </button>

              <button
                type="button"
                onClick={onClickMultiplayer}
                className="relative ui-btn h-11 sm:h-12 rounded-2xl bg-[#244EC2] hover:bg-[#1D40A6] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>Multiplayer</span>
              </button>
            </div>

            {/* Bottom Utility Row: Shop · Bag · Customize · Ship Vote · Install */}
            <div className="relative flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onOpenShop}
                className="ui-btn inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#D97706]" />
                <span>Shop</span>
              </button>

              {onOpenBag && (
                <button
                  type="button"
                  onClick={onOpenBag}
                  className="relative ui-btn inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#FFF9EE] hover:bg-[#E0F2FE] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer"
                >
                  <Backpack className="w-4 h-4 text-[#0284C7]" />
                  <span>Bag</span>
                  {bagItemCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0284C7] text-white border-2 border-[#2B1B12] text-[9.5px] font-extrabold flex items-center justify-center tabular-nums">
                      {bagItemCount > 99 ? '99+' : bagItemCount}
                    </span>
                  )}
                </button>
              )}

              {onOpenCustomize && (
                <button
                  type="button"
                  onClick={onOpenCustomize}
                  className="relative ui-btn inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer"
                >
                  <Palette className="w-4 h-4 text-[#7C3AED]" />
                  <span>Customize</span>
                  {customCharacters.length > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#7C3AED] text-white border-2 border-[#2B1B12] text-[9.5px] font-extrabold flex items-center justify-center tabular-nums">
                      {customCharacters.length}
                    </span>
                  )}
                </button>
              )}

              {onOpenShipVoting && (
                <button
                  type="button"
                  onClick={onOpenShipVoting}
                  className="ui-btn inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#FFF9EE] hover:bg-[#E0F2FE] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer"
                >
                  <Ship className="w-4 h-4 text-[#0284C7]" />
                  <span>Ship Vote</span>
                </button>
              )}

              <PWAInstallButton />
            </div>
          </div>
        </section>

        <footer className="h-1 shrink-0" />

        {/* Bottom-right floating icons: Integrated Support/Socials + Info (no bg) */}
        <div className="absolute bottom-[max(0.5rem,env(safe-area-inset-bottom))] right-[max(0.5rem,env(safe-area-inset-right))] z-30 flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setShowDonationModal(true)}
            aria-label="Support & Socials"
            title="Support & Socials"
            className="ui-btn w-9 h-9 flex items-center justify-center cursor-pointer bg-transparent border-none p-0 text-[#E83663] drop-shadow-[0_1px_2px_rgba(255,255,255,0.92)]"
          >
            <HeartHandshake className="w-7 h-7" />
          </button>
          <button
            type="button"
            onClick={() => {
              onDismissNewbieTip?.();
              onOpenInfo('hug');
            }}
            aria-label="Info"
            title="Info"
            className="ui-btn w-9 h-9 flex items-center justify-center cursor-pointer bg-transparent border-none p-0 text-[#244EC2] drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
          >
            <HelpCircle className={`w-7 h-7 ${showNewbieInfoTip ? 'animate-pulse' : ''}`} />
          </button>
        </div>

        {/* Integrated Support & Socials Modal */}
        {showDonationModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#18110C]/70 backdrop-blur-[3px] p-4 animate-backdrop-in"
            onClick={() => setShowDonationModal(false)}
          >
            <div
              className="relative w-full max-w-xs sm:max-w-sm rounded-3xl bg-[#FFF9EE] border-[3.5px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.45)] p-4 sm:p-5 text-center animate-pop-in max-h-[90dvh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowDonationModal(false)}
                aria-label="Close Support Modal"
                className="absolute top-3 right-3 w-8 h-8 rounded-xl bg-[#F3E5CA] hover:bg-[#EAD4AE] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
              >
                <X className="w-4 h-4 stroke-[2.8]" />
              </button>

              <div className="mx-auto w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#E83663] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center text-white">
                <HeartHandshake className="w-5 h-5" />
              </div>

              <h3 className="mt-2.5 font-display text-xl font-black text-[#2B1B12]">
                Support &amp; Socials
              </h3>

              {/* Merry Christmas · Secret Santa GCash QR Card */}
              <div className="mt-3 rounded-2xl bg-[#F6E8CC] border-2 border-[#DEC498] p-3 flex flex-col items-center">
                <div className="font-display text-sm sm:text-base font-black text-[#D92654] leading-tight">
                  Merry Christmas
                </div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#2B1B12] mt-0.5">
                  Secret Santa · GCash
                </div>
                <div className="mt-2.5 p-2 rounded-2xl bg-white border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12]">
                  <img
                    src="/assets/aistudio/image_a22217ac.png"
                    alt="GCash Secret Santa QR Code"
                    className="w-40 h-40 sm:w-44 sm:h-44 object-contain rounded-lg"
                    draggable={false}
                  />
                </div>
                <img
                  src="/assets/aistudio/Gemini_Generated_Image_177ecb806b1c870b_22fab84b.png"
                  alt="CappyDev Studio"
                  className="mt-2 h-9 w-auto object-contain"
                  draggable={false}
                />
              </div>

              {/* Icon-only TikTok & X Buttons */}
              <div className="mt-3.5 flex items-center justify-center gap-3">
                <a
                  href={TIKTOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  title="TikTok"
                  className="ui-btn w-11 h-11 rounded-xl bg-[#2B1B12] hover:bg-[#3F291C] text-[#FFF9EE] border-2 border-[#2B1B12] shadow-[0_3px_0_#00000044] inline-flex items-center justify-center"
                >
                  <TikTokIcon className="w-5 h-5" />
                </a>
                <a
                  href={X_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                  title="X"
                  className="ui-btn w-11 h-11 rounded-xl bg-[#18181B] hover:bg-[#27272A] text-white border-2 border-[#2B1B12] shadow-[0_3px_0_#00000044] inline-flex items-center justify-center"
                >
                  <XSocialIcon className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Major Update Summary Modal */}
        {showUpdateNotice && (
          <UpdateNoticeModal onClose={() => setShowUpdateNotice(false)} />
        )}

        {/* New Player Welcome / How-to-Play Modal */}
        {showNewbieInfoTip && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#18110C]/70 backdrop-blur-[3px] p-4 animate-backdrop-in">
            <div className="w-full max-w-md rounded-3xl bg-[#FFF9EE] border-[3.5px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.5)] p-5 sm:p-6 text-center animate-pop-in">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-[#244EC2] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center text-white">
                <Sparkles className="w-7 h-7" />
              </div>
              <h2 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-[#2B1B12] leading-tight">
                New here? Welcome to <span className="text-[#D92654]">THE HOUSEMATES!</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm font-bold text-[#5A3F2D] leading-relaxed">
                Quick gameplay guide para makuha mo agad ang flow ng laro:
              </p>
              <ul className="mt-3 space-y-1.5 text-left">
                <li className="flex items-start gap-2 text-xs sm:text-sm font-bold text-[#2B1B12]">
                  <span className="mt-0.5 w-5 h-5 rounded-md bg-[#D92654] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 border border-[#2B1B12]">1</span>
                  <span>Move around the house at your own pace — hug as many housemates as you can!</span>
                </li>
                <li className="flex items-start gap-2 text-xs sm:text-sm font-bold text-[#2B1B12]">
                  <span className="mt-0.5 w-5 h-5 rounded-md bg-[#2563EB] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 border border-[#2B1B12]">2</span>
                  <span>Watch out for <span className="text-[#D97706]">Jeo</span> — he'll bonk you if he catches you!</span>
                </li>
                <li className="flex items-start gap-2 text-xs sm:text-sm font-bold text-[#2B1B12]">
                  <span className="mt-0.5 w-5 h-5 rounded-md bg-[#059669] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 border border-[#2B1B12]">3</span>
                  <span>Grab power-ups like Turbo, Freeze, and Ghost to get an edge!</span>
                </li>
                <li className="flex items-start gap-2 text-xs sm:text-sm font-bold text-[#2B1B12]">
                  <span className="mt-0.5 w-5 h-5 rounded-md bg-[#7C3AED] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 border border-[#2B1B12]">4</span>
                  <span>Earn coins, unlock skins, and climb the ranks!</span>
                </li>
              </ul>
              <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDismissNewbieTip?.();
                    onOpenInfo('hug');
                  }}
                  className="ui-btn w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#244EC2] hover:bg-[#1D40A6] text-white font-display text-sm font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Full How to Play</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDismissNewbieTip?.()}
                  className="ui-btn w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#FFFDF8] hover:bg-[#F3E5CA] text-[#2B1B12] font-display text-sm font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] cursor-pointer"
                >
                  <span>Got it!</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // VIEW 2: SINGLE PLAYER — COLUMN CHOOSE GAME MODE + INDIVIDUAL PREVIEWS & SETUPS
  // ---------------------------------------------------------------------------
  const savedJigsawAny = loadSavedJigsaw();
  const modeCards: Array<{
    id: SingleModeId;
    title: string;
    tag: string;
    accent: string;
    icon: ComponentType<{ className?: string }>;
  }> = [
      {
        id: 'hug',
        title: 'Hug a Housemate',
        tag: hugRole === 'jeo' ? 'Jeo Guards Gehlee' : 'Ronnie vs Housemates',
        accent: '#D92654',
        icon: Heart,
      },
      {
        id: 'tag',
        title: 'Tag / Habulan',
        tag: 'All 18 Cast · AI Bots',
        accent: '#2563EB',
        icon: Flame,
      },
      {
        id: 'pasa_picha',
        title: 'Housemates Pasa-Picha',
        tag: '2×3 Pizza Patintero',
        accent: '#EA580C',
        icon: Pizza,
      },
      {
        id: 'dowee_donut',
        title: 'Housemates Donut Dama',
        tag: '8×8 Choco Dama',
        accent: '#DB2777',
        icon: Gamepad2,
      },
      {
        id: 'arm_wrestling',
        title: 'Arm Wrestling',
        tag: 'Choose Hero · Boss Ladder',
        accent: '#B45309',
        icon: FlexedArmIcon,
      },
      {
        id: 'housemate_saga',
        title: 'Housemate Saga',
        tag: 'Match-3 · Rare Boosters',
        accent: '#7C3AED',
        icon: Sparkles,
      },
      {
        id: 'jigsaw_puzzle',
        title: 'Jigsaw Puzzle',
        tag: '21 Photos · Auto-Save',
        accent: '#0D9488',
        icon: Puzzle,
      },
      {
        id: 'bangka_race',
        title: 'Trip to Palawan',
        tag: 'Palawan Boat · Jeo + Partner',
        accent: '#D92654',
        icon: Anchor,
      },
    ];

  const savedJigsaw = selectedMode === 'jigsaw_puzzle' ? savedJigsawAny : null;

  const modePreviewSrc: Partial<Record<SingleModeId, string>> = {
    hug: previewHug,
    tag: previewTag,
    pasa_picha: previewPizza,
    dowee_donut: previewDonut,
    jigsaw_puzzle: savedJigsaw?.photoSrc ?? JIGSAW_PRESETS[3].src,
  };

  return (
    <div
      className={`fixed inset-0 z-30 flex flex-col bg-gradient-to-b from-[#FDF5E3]/95 via-[#F8EBD0]/94 to-[#ECD6AC]/94 backdrop-blur-[4px] overflow-hidden ${safeAreaStyle}`}
    >
      {/* Top Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-2 pb-2 border-b border-[#D7BD8E] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onSetMenuView('menu')}
            className="ui-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#9A4B16] truncate">
            Single Player · Choose Game Mode
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              onOpenInfo(
                selectedMode === 'pasa_picha'
                  ? 'pizza'
                  : selectedMode === 'dowee_donut'
                    ? 'donut'
                    : selectedMode === 'arm_wrestling'
                      ? 'arm_wrestling'
                      : selectedMode === 'housemate_saga'
                        ? 'housemate_saga'
                        : selectedMode === 'jigsaw_puzzle'
                          ? 'jigsaw_puzzle'
                          : selectedMode === 'bangka_race'
                            ? 'hug'
                            : selectedMode,
              )
            }
            aria-label="Mode info"
            className="w-8 h-8 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] flex items-center justify-center text-[#244EC2] cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Responsive Split: Horizontal Mode Tabs on narrow screens, Independent Dual-Scroll Columns on sm+ */}
      <div className="w-full max-w-5xl mx-auto flex-1 min-h-0 pt-2.5 pb-2 flex flex-col sm:grid sm:grid-cols-[225px_1fr] sm:grid-rows-[minmax(0,1fr)] gap-2.5 sm:gap-4 overflow-hidden">
        {/* Left Column (or Top Scrollable Strip on Mobile Portrait): Choose Game Mode */}
        <div className="relative shrink-0 sm:h-full sm:min-h-0 flex flex-col">
          <div className="flex sm:hidden items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#8C6A4A] px-0.5 mb-1">
            <span>8 Modes Available</span>
            <span className="inline-flex items-center gap-0.5 text-[#D92654]">
              <span>Swipe for more</span>
              <ChevronRight className="w-3 h-3" />
            </span>
          </div>
          <nav
            className="flex flex-row sm:flex-col gap-1.5 sm:gap-2 overflow-x-auto sm:overflow-x-hidden sm:overflow-y-auto overscroll-contain sm:h-full sm:min-h-0 pb-1 sm:pb-3 pr-5 sm:pr-1"
            aria-label="Single player game modes"
          >
            {modeCards.map(({ id, title, tag, accent, icon: Icon }) => {
              const active = selectedMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedMode(id)}
                  className={`shrink-0 sm:w-full rounded-2xl border-2 px-2.5 py-2 sm:py-2.5 text-left flex items-center gap-2 transition-all cursor-pointer ${active
                    ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_3px_0_#D92654]'
                    : 'bg-[#FFF9EE] hover:bg-[#F3E5CA] text-[#2B1B12] border-[#C9AF82]'
                    }`}
                >
                  <span
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl border-2 border-[#2B1B12] flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: accent }}
                  >
                    <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-xs sm:text-sm font-bold leading-tight whitespace-nowrap sm:truncate">
                      {title}
                    </div>
                    <div
                      className={`text-[9.5px] font-bold truncate hidden sm:block ${active ? 'text-[#E7D5BA]' : 'text-[#6E513E]'
                        }`}
                    >
                      {tag}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
          <div
            aria-hidden="true"
            className="sm:hidden pointer-events-none absolute right-0 top-5 bottom-1 w-7 bg-gradient-to-l from-[#F7E9CE] to-transparent"
          />
        </div>

        {/* Right Column: Selected Mode Preview Image + Direct Individual Setup (Always Scrollable) */}
        <div className="flex-1 min-h-0 sm:h-full overflow-y-auto overscroll-contain px-0.5 pb-4 flex flex-col gap-3">
          {/* Preview Banner Image / Custom Illustrated Arcade Hero */}
          <div className="relative w-full h-24 sm:h-32 lg:h-36 rounded-2xl overflow-hidden border-2 border-[#2B1B12] shrink-0 bg-[#2B1B12]">
            {modePreviewSrc[selectedMode] ? (
              <img
                src={modePreviewSrc[selectedMode]}
                alt={modeCards.find((m) => m.id === selectedMode)?.title ?? 'Mode preview'}
                className="w-full h-full object-cover"
                draggable={false}
              />
            ) : selectedMode === 'arm_wrestling' ? (
              <div className="w-full h-full bg-gradient-to-r from-[#1E3A8A] via-[#7C4720] to-[#991B1B] flex items-center justify-center gap-5 sm:gap-8 px-4">
                <CastAvatar
                  characterId={armPlayerId}
                  equippedSkins={equippedSkins}
                  className="w-14 h-14 sm:w-18 sm:h-18 drop-shadow-[0_4px_0_#2B1B12]"
                />
                <span className="font-display text-2xl sm:text-4xl font-bold text-[#FEF08A] title-stroke">VS</span>
                <CastAvatar
                  characterId={activeArmOpp.id}
                  equippedSkins={equippedSkins}
                  className="w-14 h-14 sm:w-18 sm:h-18 drop-shadow-[0_4px_0_#2B1B12]"
                />
              </div>
            ) : selectedMode === 'bangka_race' ? (
              <div className="w-full h-full bg-gradient-to-r from-[#075985] via-[#0284C7] to-[#0D9488] flex items-center justify-center gap-4 sm:gap-7 px-4">
                <div className="flex flex-col items-center">
                  <CastAvatar
                    characterId={bangkaPartnerId}
                    equippedSkins={equippedSkins}
                    customCharacters={customCharacters}
                    className="w-13 h-13 sm:w-16 sm:h-16 drop-shadow-[0_4px_0_#2B1B12]"
                  />
                </div>
                <div className="flex flex-col items-center">
                  <span className="px-2.5 py-0.5 rounded-xl bg-[#2B1B12] text-[#FDE047] font-display text-xs sm:text-sm font-bold border-2 border-[#FFF9EE]/70 whitespace-nowrap">
                    TRIP TO PALAWAN
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  <CastAvatar
                    characterId="jeo"
                    equippedSkins={equippedSkins}
                    className="w-13 h-13 sm:w-16 sm:h-16 drop-shadow-[0_4px_0_#2B1B12]"
                  />
                </div>
              </div>
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-[#DB2777] via-[#7C3AED] to-[#2563EB] flex items-center justify-center gap-1.5 sm:gap-2.5 px-3">
                {(['gehlee', 'jeo', 'nathan', 'ronnie', 'victoria', 'primo', 'mikee'] as const).map((id) => (
                  <CastAvatar
                    key={id}
                    characterId={id}
                    equippedSkins={equippedSkins}
                    frameless
                    className="w-10 h-10 sm:w-14 sm:h-14 drop-shadow-[0_4px_2px_rgba(43,27,18,0.45)]"
                  />
                ))}
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#221710]/75 via-transparent to-transparent" />
            <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between gap-2">
              <h2 className="font-display text-lg sm:text-2xl font-bold text-white drop-shadow-[0_2px_0_#2B1B12] leading-none">
                {modeCards.find((m) => m.id === selectedMode)?.title}
              </h2>
              <span className="px-2 py-0.5 rounded-lg bg-[#FFF9EE]/95 border border-[#2B1B12] text-[10px] font-extrabold text-[#2B1B12] shrink-0">
                {modeCards.find((m) => m.id === selectedMode)?.tag}
              </span>
            </div>
          </div>

          {/* MODE 1: HUG A HOUSEMATE — Minimal compact cards (Name, Time, Record ONLY) */}
          {selectedMode === 'hug' && (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTY_ORDER.map((id) => {
                  const active = difficulty === id;
                  const rec = bestRecords[id];
                  const modeLabel = getDifficultyLabel(id, hugRole);
                  const modeDuration = getDifficultyDurationSec(id, hugRole);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectDifficulty(id)}
                      className={`rounded-2xl border-2 px-2.5 py-2.5 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${active
                        ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_3px_0_#D92654]'
                        : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] text-[#2B1B12] border-[#DEC498]'
                        }`}
                    >
                      <span className="font-display text-sm sm:text-base font-bold leading-none">
                        {modeLabel}
                      </span>
                      <span
                        className={`text-xs font-extrabold tabular-nums ${active ? 'text-[#FDE68A]' : 'text-[#9A4B16]'
                          }`}
                      >
                        {formatDuration(modeDuration)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-extrabold tabular-nums ${
                          hugRole === 'jeo'
                            ? active
                              ? 'text-[#FDE68A]'
                              : 'text-[#B91C1C]'
                            : rec.bestElapsedSec !== null
                              ? active
                                ? 'text-[#6EE7B7]'
                                : 'text-[#059669]'
                              : active
                                ? 'text-[#D6C3A5]'
                                : 'text-[#7A5B44]'
                          }`}
                      >
                        {hugRole === 'jeo' ? (
                          <span>Protect Gehlee</span>
                        ) : rec.bestElapsedSec !== null ? (
                          <>
                            <Trophy className="w-3 h-3 shrink-0" />
                            <span>{formatClearTime(rec.bestElapsedSec)}</span>
                          </>
                        ) : (
                          <span>No record</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              {onSelectHugRole && (
                <div>
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1 px-0.5">
                    <span className="uppercase tracking-wider">Play As</span>
                    <span className={hugRole === 'jeo' ? 'text-[#244EC2]' : 'text-[#D92654]'}>
                      {hugRole === 'jeo' ? 'Jeo · Defender (Mop)' : 'Ronnie · Hugger'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectHugRole('ronnie')}
                      className={`rounded-2xl border-2 px-2.5 py-2 flex items-center gap-2 transition-all cursor-pointer ${hugRole === 'ronnie'
                        ? 'bg-[#D92654] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                        : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] text-[#2B1B12] border-[#DEC498]'
                        }`}
                    >
                      <CastAvatar
                        characterId="ronnie"
                        equippedSkins={equippedSkins}
                        customCharacters={customCharacters}
                        className="w-8 h-8 shrink-0"
                      />
                      <div className="min-w-0 text-left">
                        <div className="font-display text-sm font-bold leading-tight truncate">Ronnie</div>
                        <div className={`text-[10px] font-bold leading-tight ${hugRole === 'ronnie' ? 'text-white/90' : 'text-[#7A5B44]'}`}>
                          Hug all 10
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectHugRole('jeo')}
                      className={`rounded-2xl border-2 px-2.5 py-2 flex items-center gap-2 transition-all cursor-pointer ${hugRole === 'jeo'
                        ? 'bg-[#244EC2] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                        : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] text-[#2B1B12] border-[#DEC498]'
                        }`}
                    >
                      <CastAvatar
                        characterId="jeo"
                        equippedSkins={equippedSkins}
                        customCharacters={customCharacters}
                        className="w-8 h-8 shrink-0"
                      />
                      <div className="min-w-0 text-left">
                        <div className="font-display text-sm font-bold leading-tight truncate">Jeo</div>
                        <div className={`text-[10px] font-bold leading-tight ${hugRole === 'jeo' ? 'text-white/90' : 'text-[#7A5B44]'}`}>
                          Guard Gehlee!
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {hugRole === 'ronnie' && customCharacters.length > 0 && onSelectHugAvatar && (
                <div className="pt-0.5">
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                    <span className="uppercase tracking-wider">Hugger Character</span>
                    <span className="text-[#D92654]">
                      {hugAvatarId === 'ronnie'
                        ? 'Ronnie'
                        : customCharacters.find((c) => c.id === hugAvatarId)?.name ?? 'Ronnie'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 py-0.5">
                    {[{ id: 'ronnie', name: 'Ronnie', customConfig: undefined }, ...customCharacters.map((c) => ({ id: c.id, name: c.name, customConfig: c }))].map((opt) => {
                      const active = hugAvatarId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSelectHugAvatar(opt.id)}
                          title={opt.name}
                          className={`w-10 h-10 sm:w-11 sm:h-11 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform cursor-pointer bg-transparent p-0 focus:outline-none ${active
                            ? 'scale-110 ring-[3px] ring-[#D92654] ring-offset-2 ring-offset-[#F8EBD0]'
                            : 'hover:scale-105 opacity-90 hover:opacity-100'
                            }`}
                        >
                          <CastAvatar
                            characterId={opt.id}
                            equippedSkins={equippedSkins}
                            customAvatar={opt.customConfig}
                            customCharacters={customCharacters}
                            className="w-full h-full"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {hugRole === 'ronnie' && (mopCount > 0 || shieldCount > 0 || summonSheaCount > 0) && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between px-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                    <span>House Item Loadout</span>
                    <span className="text-[#0284C7]">1 item max per game</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {mopCount > 0 && onToggleEquipMop && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={equipMopForHug}
                      onClick={onToggleEquipMop}
                      className={`w-full rounded-2xl border-2 px-3 py-2 flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        equipMopForHug
                          ? 'bg-[#E0F2FE] border-[#0284C7] shadow-[0_2px_0_#0284C7]'
                          : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] border-[#DEC498]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <MopItemSvg className="w-7 h-7 shrink-0" />
                        <div className="text-left min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-xs sm:text-sm font-bold text-[#2B1B12] leading-tight truncate">
                              Use House Mop
                            </span>
                            <span className="px-1.5 py-0.5 rounded-full bg-[#0284C7] text-white text-[9.5px] font-extrabold tabular-nums leading-none">
                              ×{mopCount}
                            </span>
                          </div>
                          <p className="text-[10px] font-bold text-[#5A3F2D] leading-tight truncate">
                            Bonk &amp; stun Jeo (1 use)
                          </p>
                        </div>
                      </div>
                      <div
                        className={`w-9 h-5.5 rounded-full border-2 border-[#2B1B12] p-0.5 flex items-center transition-colors shrink-0 ${
                          equipMopForHug ? 'bg-[#0284C7] justify-end' : 'bg-[#E6D6B7] justify-start'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-white border border-[#2B1B12] shadow-sm" />
                      </div>
                    </button>
                  )}

                  {shieldCount > 0 && onToggleEquipShield && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={equipShieldForHug}
                      onClick={onToggleEquipShield}
                      className={`w-full rounded-2xl border-2 px-3 py-2 flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        equipShieldForHug
                          ? 'bg-[#FEF3C7] border-[#D97706] shadow-[0_2px_0_#D97706]'
                          : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] border-[#DEC498]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ShieldCharmSvg className="w-7 h-7 shrink-0" />
                        <div className="text-left min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-xs sm:text-sm font-bold text-[#2B1B12] leading-tight truncate">
                              Shield Charm
                            </span>
                            <span className="px-1.5 py-0.5 rounded-full bg-[#D97706] text-white text-[9.5px] font-extrabold tabular-nums leading-none">
                              ×{shieldCount}
                            </span>
                          </div>
                          <p className="text-[10px] font-bold text-[#5A3F2D] leading-tight truncate">
                            Blocks 2 Jeo hits (1 use)
                          </p>
                        </div>
                      </div>
                      <div
                        className={`w-9 h-5.5 rounded-full border-2 border-[#2B1B12] p-0.5 flex items-center transition-colors shrink-0 ${
                          equipShieldForHug ? 'bg-[#D97706] justify-end' : 'bg-[#E6D6B7] justify-start'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-white border border-[#2B1B12] shadow-sm" />
                      </div>
                    </button>
                  )}

                  {summonSheaCount > 0 && onToggleEquipSummonShea && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={equipSummonSheaForHug}
                      onClick={onToggleEquipSummonShea}
                      className={`w-full rounded-2xl border-2 px-3 py-2 flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        equipSummonSheaForHug
                          ? 'bg-[#FCE7F3] border-[#EC4899] shadow-[0_2px_0_#EC4899]'
                          : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] border-[#DEC498]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <BagItemIcon id="summon_shea" className="w-7 h-7 shrink-0" />
                        <div className="text-left min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-xs sm:text-sm font-bold text-[#2B1B12] leading-tight truncate">
                              Summon Shea
                            </span>
                            <span className="px-1.5 py-0.5 rounded-full bg-[#EC4899] text-white text-[9.5px] font-extrabold tabular-nums leading-none">
                              ×{summonSheaCount}
                            </span>
                          </div>
                          <p className="text-[10px] font-bold text-[#5A3F2D] leading-tight truncate">
                            30s Jeo distract ([1 / E] or tap)
                          </p>
                        </div>
                      </div>
                      <div
                        className={`w-9 h-5.5 rounded-full border-2 border-[#2B1B12] p-0.5 flex items-center transition-colors shrink-0 ${
                          equipSummonSheaForHug ? 'bg-[#EC4899] justify-end' : 'bg-[#E6D6B7] justify-start'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-white border border-[#2B1B12] shadow-sm" />
                      </div>
                    </button>
                  )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onStart}
                className={`ui-btn w-full h-11 sm:h-12 rounded-2xl text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer ${
                  hugRole === 'jeo'
                    ? 'bg-[#244EC2] hover:bg-[#1E40AF]'
                    : 'bg-[#D92654] hover:bg-[#C41E49]'
                }`}
              >
                <Play className="w-5 h-5 fill-white" />
                <span>{hugRole === 'jeo' ? 'Play as Jeo (Defender)' : 'Play Hug a Housemate'}</span>
              </button>
            </div>
          )}

          {/* MODE 2: SOLO TAG / HABULAN */}
          {selectedMode === 'tag' && (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#F6E8CC] border border-[#DEC498] p-2">
                  <div className="flex justify-between text-[11px] font-extrabold text-[#2B1B12]">
                    <span>Total Cast (AI Fill)</span>
                    <span className="text-[#2563EB]">{tagTotal}</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={18}
                    value={tagTotal}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setTagTotal(next);
                      if (tagChasers >= next) setTagChasers(Math.max(1, next - 1));
                    }}
                    className="w-full accent-[#2563EB] mt-1"
                  />
                </div>

                <div className="rounded-xl bg-[#F6E8CC] border border-[#DEC498] p-2">
                  <div className="flex justify-between text-[11px] font-extrabold text-[#2B1B12]">
                    <span>Taya Chasers</span>
                    <span className="text-[#DC2626]">{tagChasers}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={Math.min(4, Math.max(1, tagTotal - 1))}
                    value={tagChasers}
                    onChange={(e) => setTagChasers(Number(e.target.value))}
                    className="w-full accent-[#DC2626] mt-1"
                  />
                </div>
              </div>

              {/* Mode Toggle: Rescue (3 Heroes, 3-Click Crack) vs No-Save */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTagMode('rescue')}
                  className={`py-2 px-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${tagMode === 'rescue'
                    ? 'bg-[#059669] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  <div className="text-xs font-extrabold leading-tight">Rescue Mode</div>
                  <div className={`text-[9.5px] font-bold leading-tight mt-0.5 ${tagMode === 'rescue' ? 'text-white/90' : 'text-[#6E513E]'}`}>
                    All Housemates Hero · 3 Clicks Crack
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setTagMode('no_save')}
                  className={`py-2 px-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${tagMode === 'no_save'
                    ? 'bg-[#7C3AED] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  <div className="text-xs font-extrabold leading-tight">No-Save Mode</div>
                  <div className={`text-[9.5px] font-bold leading-tight mt-0.5 ${tagMode === 'no_save' ? 'text-white/90' : 'text-[#6E513E]'}`}>
                    Walang Save · Freeze Out!
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTagRole('tag_runner')}
                    className={`flex-1 py-1.5 px-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${tagRole === 'tag_runner' ? 'bg-[#059669] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]' : 'bg-[#FFFDF8] border-[#DEC498]'
                      }`}
                  >
                    {tagMode === 'rescue' ? 'Hero' : 'Survivor'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTagRole('tag_chaser')}
                    className={`flex-1 py-1.5 px-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${tagRole === 'tag_chaser' ? 'bg-[#DC2626] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]' : 'bg-[#FFFDF8] border-[#DEC498]'
                      }`}
                  >
                    Taya
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {[60, 120, 180].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setTagDuration(sec)}
                      className={`flex-1 py-1.5 rounded-xl border-2 text-[11px] font-extrabold cursor-pointer ${tagDuration === sec ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]' : 'bg-[#FFFDF8] border-[#DEC498]'
                        }`}
                    >
                      {sec / 60}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-0.5">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                  <span className="uppercase tracking-wider">Pick Housemate</span>
                  <span className="text-[#2563EB]">
                    {playableCast.find((c) => c.id === tagChar)?.name ?? tagChar}
                  </span>
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-9 gap-2 sm:gap-2.5 place-items-center">
                  {playableCast.map((c) => {
                    const selected = tagChar === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setTagChar(c.id)}
                        title={c.name}
                        className={`w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform cursor-pointer bg-transparent p-0 focus:outline-none ${selected
                          ? 'scale-110 ring-[3px] ring-[#2563EB] ring-offset-2 ring-offset-[#F8EBD0] drop-shadow-[0_3px_6px_rgba(37,99,235,0.4)]'
                          : 'hover:scale-105 opacity-90 hover:opacity-100'
                          }`}
                      >
                        <CastAvatar
                          characterId={c.id}
                          equippedSkins={equippedSkins}
                          customAvatar={c.customConfig}
                          customCharacters={customCharacters}
                          className="w-full h-full"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {speedSodaCount > 0 && onToggleEquipSpeedSoda && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={equipSpeedSodaForTag}
                  onClick={onToggleEquipSpeedSoda}
                  className={`w-full rounded-2xl border-2 px-3 py-2 flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                    equipSpeedSodaForTag
                      ? 'bg-[#D1FAE5] border-[#059669] shadow-[0_2px_0_#059669]'
                      : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] border-[#DEC498]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <SpeedSodaSvg className="w-7 h-7 shrink-0" />
                    <div className="text-left min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-xs sm:text-sm font-bold text-[#2B1B12] leading-tight truncate">
                          Use Speed Soda
                        </span>
                        <span className="px-1.5 py-0.5 rounded-full bg-[#059669] text-white text-[9.5px] font-extrabold tabular-nums leading-none">
                          ×{speedSodaCount}
                        </span>
                      </div>
                          <p className="text-[10px] font-bold text-[#5A3F2D] leading-tight truncate">
                            Tap Soda button or [2] for 12s Turbo (consumes 1)
                          </p>
                    </div>
                  </div>
                  <div
                    className={`w-10 h-6 rounded-full border-2 border-[#2B1B12] p-0.5 flex items-center transition-colors shrink-0 ${
                      equipSpeedSodaForTag ? 'bg-[#059669] justify-end' : 'bg-[#E6D6B7] justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white border border-[#2B1B12] shadow-sm" />
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  onStartSoloTag({
                    characterId: tagChar,
                    totalPlayers: tagTotal,
                    chaserCount: tagChasers,
                    playerRole: tagRole,
                    tagMode,
                    durationSec: tagDuration,
                  })
                }
                className="mt-0.5 ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>{tagMode === 'no_save' ? 'Play No-Save Habulan' : 'Play Habulan'}</span>
              </button>
            </div>
          )}

          {/* MODE 3: DOMINO'S PASA-PICHA (Direct individual setup!) */}
          {selectedMode === 'pasa_picha' && (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPpSide('b')}
                  className={`py-2 px-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold cursor-pointer ${ppSide === 'b'
                    ? 'bg-[#2563EB] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  Runners (Deliver Pizza)
                </button>
                <button
                  type="button"
                  onClick={() => setPpSide('a')}
                  className={`py-2 px-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold cursor-pointer ${ppSide === 'a'
                    ? 'bg-[#DC2626] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  Defenders (L1 / CTR / L2)
                </button>
              </div>

              {ppSide === 'b' && (
                <div className="rounded-xl bg-[#F6E8CC] border border-[#DEC498] p-2">
                  <div className="flex items-center justify-between text-[10.5px] font-extrabold text-[#5A3F2D] mb-1">
                    <span>Runner Team Size (Min. 2 w/ AI Ally)</span>
                    <span className="text-[#EA580C]">Charge Dash</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([2, 3] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setPpRunnerSize(sz)}
                        className={`py-1.5 rounded-lg border-2 text-[11px] font-extrabold cursor-pointer ${ppRunnerSize === sz
                          ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                          : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                          }`}
                      >
                        {sz === 2 ? 'Duo (You + 1 AI)' : 'Trio (You + 2 AI)'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-0.5">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                  <span className="uppercase tracking-wider">Pick Housemate</span>
                  <span className="text-[#EA580C]">
                    {playableCast.find((c) => c.id === ppChar)?.name ?? ppChar}
                  </span>
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-9 gap-2 sm:gap-2.5 place-items-center">
                  {playableCast.map((c) => {
                    const selected = ppChar === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setPpChar(c.id)}
                        title={c.name}
                        className={`w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform cursor-pointer bg-transparent p-0 focus:outline-none ${selected
                          ? 'scale-110 ring-[3px] ring-[#EA580C] ring-offset-2 ring-offset-[#F8EBD0] drop-shadow-[0_3px_6px_rgba(234,88,12,0.4)]'
                          : 'hover:scale-105 opacity-90 hover:opacity-100'
                          }`}
                      >
                        <CastAvatar
                          characterId={c.id}
                          equippedSkins={equippedSkins}
                          customAvatar={c.customConfig}
                          customCharacters={customCharacters}
                          className="w-full h-full"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onStartMiniGame({
                    mode: 'pasa_picha',
                    side: ppSide,
                    characterId: ppChar,
                    runnerTeamSize: ppRunnerSize,
                  })
                }
                className="mt-0.5 ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>Play Pasa-Picha vs AI</span>
              </button>
            </div>
          )}

          {/* MODE 4: DOWEE DONUT DAMA (Direct individual setup!) */}
          {selectedMode === 'dowee_donut' && (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDonutSide('a')}
                  className={`py-2.5 px-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold cursor-pointer ${donutSide === 'a'
                    ? 'bg-[#6B3A1E] text-[#FDE68A] border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  Choco Donuts
                </button>
                <button
                  type="button"
                  onClick={() => setDonutSide('b')}
                  className={`py-2.5 px-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold cursor-pointer ${donutSide === 'b'
                    ? 'bg-[#DB2777] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  Strawberry Donuts
                </button>
              </div>

              <div className="pt-0.5">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                  <span className="uppercase tracking-wider">Pick Housemate</span>
                  <span className="text-[#DB2777]">
                    {playableCast.find((c) => c.id === donutChar)?.name ?? donutChar}
                  </span>
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-9 gap-2 sm:gap-2.5 place-items-center">
                  {playableCast.map((c) => {
                    const selected = donutChar === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setDonutChar(c.id)}
                        title={c.name}
                        className={`w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform cursor-pointer bg-transparent p-0 focus:outline-none ${selected
                          ? 'scale-110 ring-[3px] ring-[#DB2777] ring-offset-2 ring-offset-[#F8EBD0] drop-shadow-[0_3px_6px_rgba(219,39,119,0.4)]'
                          : 'hover:scale-105 opacity-90 hover:opacity-100'
                          }`}
                      >
                        <CastAvatar
                          characterId={c.id}
                          equippedSkins={equippedSkins}
                          customAvatar={c.customConfig}
                          customCharacters={customCharacters}
                          className="w-full h-full"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onStartMiniGame({
                    mode: 'dowee_donut',
                    side: donutSide,
                    characterId: donutChar,
                  })
                }
                className="mt-0.5 ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#DB2777] hover:bg-[#BE185D] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>Play Donut Dama vs AI</span>
              </button>
            </div>
          )}

          {/* MODE 5: ARM WRESTLING (Circular Profiles Only — Choose Your Player + Choose Opponent w/ Dynamic Final Boss!) */}
          {selectedMode === 'arm_wrestling' && (
            <div className="flex flex-col gap-3">
              {/* Choose Your Player — Circular Avatars Only (Zero Boxy Backgrounds) */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                  <span className="uppercase tracking-wider">Choose Your Player</span>
                  <span className="text-[#2563EB]">
                    {activeArmPlayer.name} {armPlayerId === 'jeo' ? '· Boss: Anthony' : '· Boss: Jeo'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 py-0.5">
                  {ARM_ROSTER.map((hero) => {
                    const selected = hero.id === armPlayerId;
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => {
                          setArmPlayerId(hero.id);
                          const nextLadder = getArmOpponentLadder(hero.id);
                          if (!nextLadder.some((o) => o.id === armOppId)) {
                            setArmOppId(nextLadder[0].id);
                          }
                        }}
                        title={hero.name}
                        className="flex flex-col items-center gap-1 bg-transparent border-0 p-0 cursor-pointer group focus:outline-none"
                      >
                        <div
                          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-transform ${
                            selected
                              ? 'scale-110 ring-[3px] ring-[#2563EB] ring-offset-2 ring-offset-[#F8EBD0] drop-shadow-[0_3px_6px_rgba(37,99,235,0.45)]'
                              : 'opacity-85 group-hover:opacity-100 group-hover:scale-105'
                          }`}
                        >
                          <CastAvatar
                            characterId={hero.id}
                            equippedSkins={equippedSkins}
                            className="w-full h-full"
                          />
                        </div>
                        <span
                          className={`text-[10px] font-extrabold leading-none ${
                            selected ? 'text-[#2563EB]' : 'text-[#5A3F2D]'
                          }`}
                        >
                          {hero.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Choose Opponent Ladder — Circular Avatars Only (Dynamic Final Boss Crown) */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                  <span className="uppercase tracking-wider">Choose Opponent</span>
                  <span className="text-[#B45309]">
                    {activeArmOpp.isFinalBoss ? '👑 FINAL BOSS · ' : ''}
                    {activeArmOpp.name} · +{activeArmOpp.coinReward}c
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 py-0.5">
                  {armLadder.map((opp) => {
                    const selected = opp.id === activeArmOpp.id;
                    return (
                      <button
                        key={opp.id}
                        type="button"
                        onClick={() => setArmOppId(opp.id)}
                        title={`${opp.name} (${opp.difficultyLabel})`}
                        className="relative flex flex-col items-center gap-1 bg-transparent border-0 p-0 cursor-pointer group focus:outline-none"
                      >
                        <div
                          className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-transform ${
                            selected
                              ? 'scale-110 ring-[3px] ring-[#D97706] ring-offset-2 ring-offset-[#F8EBD0] drop-shadow-[0_3px_6px_rgba(217,119,6,0.45)]'
                              : 'opacity-85 group-hover:opacity-100 group-hover:scale-105'
                          }`}
                        >
                          <CastAvatar
                            characterId={opp.id}
                            equippedSkins={equippedSkins}
                            className="w-full h-full"
                          />
                          {opp.isFinalBoss && (
                            <span className="absolute -top-1.5 -right-1 text-[11px] leading-none drop-shadow">
                              👑
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-extrabold leading-none ${
                            selected ? 'text-[#B45309]' : 'text-[#5A3F2D]'
                          }`}
                        >
                          {opp.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartArmWrestling?.(armPlayerId, activeArmOpp.id)}
                className="ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#B45309] hover:bg-[#92400E] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <FlexedArmIcon className="w-5 h-5" />
                <span>
                  {activeArmPlayer.name} vs {activeArmOpp.name}
                  {activeArmOpp.isFinalBoss ? ' (BOSS)' : ''}
                </span>
              </button>
            </div>
          )}

          {/* MODE 6: HOUSEMATE SAGA MATCH-3 (2 Distinct Modes: Moves Only vs Timed + Moves) */}
          {selectedMode === 'housemate_saga' && (() => {
            const movesLv = Math.max(1, careerStats.sagaMovesLevel ?? 1);
            const timedLv = Math.max(1, careerStats.sagaTimedLevel ?? 1);
            const activeLv = sagaStage === 'timed' ? timedLv : movesLv;
            return (
              <div className="flex flex-col gap-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  {SAGA_STAGES.map((st) => {
                    const active = sagaStage === st.id;
                    const savedLv = st.id === 'timed' ? timedLv : movesLv;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setSagaStage(st.id)}
                        className={`rounded-2xl border-2 px-3 py-3 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                          active
                            ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_3px_0_#7C3AED]'
                            : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] text-[#2B1B12] border-[#DEC498]'
                        }`}
                      >
                        <span className="font-display text-sm sm:text-base font-bold leading-tight">
                          {st.label}
                        </span>
                        <span
                          className={`text-[11px] font-extrabold leading-tight ${
                            active ? 'text-[#FDE68A]' : st.hasTimer ? 'text-[#D92654]' : 'text-[#7C3AED]'
                          }`}
                        >
                          {st.hasTimer ? 'Timer + Moves' : 'Moves Only · No Timer'}
                        </span>
                        <span
                          className={`text-[10.5px] font-extrabold tabular-nums ${
                            active ? 'text-[#6EE7B7]' : 'text-[#059669]'
                          }`}
                        >
                          Saved: LV.{savedLv} · +{st.baseCoinReward}c+
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => onStartHousemateSaga?.(sagaStage)}
                  className="ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  <Sparkles className="w-5 h-5" />
                  <span>
                    {activeLv > 1
                      ? `Continue Housemate Saga · LV.${activeLv}`
                      : 'Play Housemate Saga · LV.1'}
                  </span>
                </button>
              </div>
            );
          })()}

          {/* MODE 7: JIGSAW PUZZLE (Random Full-Size Photo · Custom Upload · Auto-Save) */}
          {selectedMode === 'jigsaw_puzzle' && (
            <div className="flex flex-col gap-2.5">
              <input
                ref={jigsawUploadInputRef}
                type="file"
                accept="image/*"
                onChange={handleChooseCustomJigsawFile}
                className="hidden"
              />
              <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-3 text-center space-y-1">
                <p className="font-display text-sm sm:text-base font-bold text-[#2B1B12]">
                  {savedJigsaw
                    ? `Unfinished Puzzle Saved (${savedJigsaw.placedIds.length}/${savedJigsaw.cols * savedJigsaw.rows})`
                    : 'Random Full-Size Jigsaw'}
                </p>
                <p className="text-[11px] font-bold text-[#6E513E]">
                  True interlocking piece shapes · auto piece count by image size · play random or upload your own
                </p>
              </div>

              {savedJigsaw ? (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onStartJigsawPuzzle?.({ forceNewRandom: false })}
                    className="ui-btn h-11 sm:h-12 rounded-2xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-display text-xs sm:text-sm font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Puzzle className="w-4 h-4 shrink-0" />
                    <span>Continue</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartJigsawPuzzle?.({ forceNewRandom: true })}
                    className="ui-btn h-11 sm:h-12 rounded-2xl bg-[#FDE68A] hover:bg-[#FCD34D] text-[#2B1B12] font-display text-xs sm:text-sm font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>New Random</span>
                  </button>
                  <button
                    type="button"
                    disabled={uploadingJigsaw}
                    onClick={() => jigsawUploadInputRef.current?.click()}
                    className="ui-btn h-11 sm:h-12 rounded-2xl bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#9A3412] font-display text-xs sm:text-sm font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    <ImagePlus className="w-4 h-4 shrink-0" />
                    <span>{uploadingJigsaw ? '...' : 'Custom'}</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onStartJigsawPuzzle?.({ forceNewRandom: false })}
                    className="ui-btn h-11 sm:h-12 rounded-2xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-display text-sm sm:text-base font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Puzzle className="w-4 h-4 shrink-0" />
                    <span>Random Puzzle</span>
                  </button>
                  <button
                    type="button"
                    disabled={uploadingJigsaw}
                    onClick={() => jigsawUploadInputRef.current?.click()}
                    className="ui-btn h-11 sm:h-12 rounded-2xl bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#9A3412] font-display text-sm sm:text-base font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <ImagePlus className="w-4 h-4 shrink-0" />
                    <span>{uploadingJigsaw ? 'Loading...' : 'Custom Upload'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* MODE 8: BANGKA SEA RACE (Palawan 2.5D · Jeo Main Right Seat + Choose Partner Left Seat) */}
          {selectedMode === 'bangka_race' &&
            (() => {
              const partnerOptions = playableCast.filter((c) => c.id !== 'jeo');
              const activePartner =
                partnerOptions.find((c) => c.id === bangkaPartnerId) ??
                partnerOptions[0] ?? { id: 'gehlee', name: 'Gehlee', tag: 'Gold' };

              return (
                <div className="flex flex-col gap-2.5">
                  {/* Course Mode Selector: Finish Line vs Infinite Sea */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBangkaSubMode('race')}
                      className={`p-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${bangkaSubMode === 'race'
                        ? 'bg-[#D92654] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                        : 'bg-[#FFFDF8] hover:bg-[#F7E8CC] text-[#2B1B12] border-[#DEC498]'
                        }`}
                    >
                      <div className="flex items-center gap-1.5 font-display text-sm font-bold">
                        <Flag className="w-4 h-4 shrink-0" />
                        <span>Finish Line Race</span>
                      </div>
                      <p
                        className={`text-[10.5px] font-bold mt-0.5 leading-snug ${bangkaSubMode === 'race' ? 'text-[#FFE4EC]' : 'text-[#6E513E]'
                          }`}
                      >
                        Weave 1,040m Palawan karsts &amp; beat your best time!
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBangkaSubMode('infinite')}
                      className={`p-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${bangkaSubMode === 'infinite'
                        ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_3px_0_#D92654]'
                        : 'bg-[#FFFDF8] hover:bg-[#F7E8CC] text-[#2B1B12] border-[#DEC498]'
                        }`}
                    >
                      <div className="flex items-center gap-1.5 font-display text-sm font-bold">
                        <InfinityIcon className="w-4 h-4 shrink-0" />
                        <span>Infinite Sea</span>
                      </div>
                      <p
                        className={`text-[10.5px] font-bold mt-0.5 leading-snug ${bangkaSubMode === 'infinite' ? 'text-[#FDE68A]' : 'text-[#6E513E]'
                          }`}
                      >
                        Endless escalating sea! Reach 1,000m+ with 3 Lives.
                      </p>
                    </button>
                  </div>

                  {/* Boat Seat Crew Summary: Partner (Left) + Jeo (Right Main) */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#C9AF82] p-2.5 flex items-center gap-2.5">
                      <CastAvatar
                        characterId={activePartner.id}
                        equippedSkins={equippedSkins}
                        customAvatar={activePartner.customConfig}
                        customCharacters={customCharacters}
                        className="w-11 h-11 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#9A4B16]">
                          Left Seat · Partner
                        </div>
                        <div className="font-display text-sm font-bold text-[#2B1B12] truncate">
                          {activePartner.name}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#D92654] p-2.5 flex items-center gap-2.5">
                      <CastAvatar
                        characterId="jeo"
                        equippedSkins={equippedSkins}
                        className="w-11 h-11 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#D92654]">
                          Right Seat · Main
                        </div>
                        <div className="font-display text-sm font-bold text-[#2B1B12] truncate">
                          Jeo
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Choose Partner Housemate Grid (Excludes Jeo) */}
                  <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-2.5">
                    <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-2 px-0.5">
                      <span className="uppercase tracking-wider">Choose Jeo&apos;s Boat Partner</span>
                      <span className="text-[#D92654]">{activePartner.name}</span>
                    </div>
                    <div className="grid grid-cols-6 sm:grid-cols-9 gap-2 place-items-center py-0.5">
                      {partnerOptions.map((c) => {
                        const selected = activePartner.id === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setBangkaPartnerId(c.id)}
                            title={c.name}
                            className={`w-10 h-10 sm:w-11 sm:h-11 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform cursor-pointer bg-transparent p-0 focus:outline-none ${selected
                              ? 'scale-110 ring-[3px] ring-[#D92654] ring-offset-2 ring-offset-[#FFFDF8]'
                              : 'hover:scale-105 opacity-90 hover:opacity-100'
                              }`}
                          >
                            <CastAvatar
                              characterId={c.id}
                              equippedSkins={equippedSkins}
                              customAvatar={c.customConfig}
                              customCharacters={customCharacters}
                              className="w-full h-full"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartBangkaRace?.(bangkaSubMode, activePartner.id)}
                    className="ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#D92654] hover:bg-[#BE123C] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-white" />
                    <span>
                      Play Now! ({bangkaSubMode === 'race' ? 'Finish Line' : 'Infinite Sea'})
                    </span>
                  </button>
                </div>
              );
            })()}
        </div>
      </div>
    </div>
  );
}
