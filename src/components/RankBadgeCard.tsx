import { Star } from 'lucide-react';
import { computeRankProgress, type RankTierId } from '../game/rank';

interface RankTierIconProps {
  tierId: RankTierId;
  className?: string;
}

/** Custom emblem badge SVG for each Rank tier (Bronze -> Grandmaster). */
export function RankTierIcon({ tierId, className = 'w-10 h-10' }: RankTierIconProps) {
  switch (tierId) {
    case 'bronze':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 5 54 14v18c0 14-10 23-22 27C20 55 10 46 10 32V14L32 5Z"
            fill="#B45309"
            stroke="#2B1B12"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M32 12 47 18.5V31c0 10-7 16.5-15 20-8-3.5-15-10-15-20V18.5L32 12Z"
            fill="#D97706"
          />
          <path d="M32 12v39c-8-3.5-15-10-15-20V18.5L32 12Z" fill="#F59E0B" opacity="0.55" />
          <polygon
            points="32,20 35.4,27 43,28 37.5,33.4 38.8,41 32,37.3 25.2,41 26.5,33.4 21,28 28.6,27"
            fill="#FEF3C7"
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'silver':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 4 55 14v18c0 14-10 24-23 28C19 56 9 46 9 32V14L32 4Z"
            fill="#64748B"
            stroke="#2B1B12"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M32 11 48 18.5V31c0 10.5-7 17.5-16 21-9-3.5-16-10.5-16-21V18.5L32 11Z"
            fill="#94A3B8"
          />
          <path d="M32 11v41c-9-3.5-16-10.5-16-21V18.5L32 11Z" fill="#E2E8F0" opacity="0.7" />
          <path
            d="M21 31l11-8 11 8v6l-11-8-11 8v-6Zm0 9l11-8 11 8v5l-11-8-11 8v-5Z"
            fill="#FFFFFF"
            stroke="#2B1B12"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'gold':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M5 22l11 4-3 10L4 31l1-9Zm54 0-11 4 3 10 9-5-1-9Z"
            fill="#FACC15"
            stroke="#2B1B12"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M32 5 52 14v17c0 13-9 22-20 27C21 53 12 44 12 31V14L32 5Z"
            fill="#D97706"
            stroke="#2B1B12"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M32 12 46 18.5V31c0 9.5-6 16-14 20-8-4-14-10.5-14-20V18.5L32 12Z"
            fill="#FACC15"
          />
          <path d="M32 12v39c-8-4-14-10.5-14-20V18.5L32 12Z" fill="#FEF08A" opacity="0.7" />
          <polygon
            points="32,19 36,27.5 45,28.8 38.5,35 40,44 32,39.7 24,44 25.5,35 19,28.8 28,27.5"
            fill="#FFFFFF"
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'platinum':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="32,4 56,22 48,54 32,60 16,54 8,22"
            fill="#0891B2"
            stroke="#2B1B12"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <polygon points="32,11 49,24 43,49 32,54 21,49 15,24" fill="#22D3EE" />
          <polygon points="32,11 15,24 21,49 32,54" fill="#A5F3FC" opacity="0.6" />
          <polygon
            points="32,18 44,31 32,46 20,31"
            fill="#ECFEFF"
            stroke="#2B1B12"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <polygon points="32,18 32,46 20,31" fill="#67E8F9" />
          <circle cx="32" cy="31" r="4" fill="#FFFFFF" />
        </svg>
      );

    case 'diamond':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M16 14 23 6l9 7 9-7 7 8"
            fill="#C4B5FD"
            stroke="#2B1B12"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <polygon
            points="14,18 50,18 58,31 32,59 6,31"
            fill="#6D28D9"
            stroke="#2B1B12"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <polygon points="18,22 46,22 52,31 32,52 12,31" fill="#8B5CF6" />
          <polygon points="18,22 32,22 32,52 12,31" fill="#DDD6FE" opacity="0.7" />
          <polygon points="24,22 40,22 42,31 32,52 22,31" fill="#F5F3FF" opacity="0.55" />
          <line x1="12" y1="31" x2="52" y2="31" stroke="#2B1B12" strokeWidth="2" />
          <circle cx="32" cy="31" r="5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2" />
        </svg>
      );

    case 'grandmaster':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M8 40C4 28 10 18 17 12l5 10L32 4l10 18 5-10c7 6 13 16 9 28l-6 14-18 6-18-6-6-14Z"
            fill="#DC2626"
            stroke="#2B1B12"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M15 41 19 23l13 9 13-9 4 18-17 12-17-12Z"
            fill="#FACC15"
            stroke="#2B1B12"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M18 39 22 28l10 7 10-7 4 11-14 9-14-9Z" fill="#FEF08A" />
          <circle cx="32" cy="21" r="4.5" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2" />
          <circle cx="23" cy="35" r="2.8" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.5" />
          <circle cx="41" cy="35" r="2.8" fill="#DC2626" stroke="#2B1B12" strokeWidth="1.5" />
          <circle cx="32" cy="38" r="3.4" fill="#38BDF8" stroke="#2B1B12" strokeWidth="1.5" />
        </svg>
      );
  }
}

interface RankBadgeCardProps {
  title?: string;
  stars: number;
  compact?: boolean;
  className?: string;
}

export function RankBadgeCard({
  title = 'House Rank',
  stars,
  compact = false,
  className = '',
}: RankBadgeCardProps) {
  const rank = computeRankProgress(stars);

  if (compact) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-xl border-2 font-extrabold text-[11px] tabular-nums shadow-[0_2px_0_rgba(43,27,18,0.22)] ${className}`}
        style={{
          backgroundColor: rank.tier.bg,
          borderColor: rank.tier.border,
          color: rank.tier.text,
        }}
        title={`${title}: ${rank.label} (${rank.totalStars} total stars)`}
      >
        <RankTierIcon tierId={rank.tier.id} className="w-5 h-5 shrink-0" />
        <span className="whitespace-nowrap">{rank.shortLabel}</span>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border-2 p-2.5 sm:p-3 flex items-center gap-3 shadow-[0_3px_0_rgba(43,27,18,0.16)] ${className}`}
      style={{
        backgroundColor: rank.tier.bg,
        borderColor: rank.tier.border,
      }}
    >
      <div className="shrink-0 drop-shadow-[0_2px_0_rgba(43,27,18,0.2)]">
        <RankTierIcon tierId={rank.tier.id} className="w-12 h-12 sm:w-14 sm:h-14" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1">
          <span
            className="text-[10px] font-extrabold uppercase tracking-wider truncate"
            style={{ color: rank.tier.text }}
          >
            {title}
          </span>
          <span
            className="text-[10px] font-extrabold tabular-nums whitespace-nowrap"
            style={{ color: rank.tier.text }}
          >
            {rank.isGrandmaster
              ? `${rank.totalStars} total ★`
              : `${rank.starsInLevel}/${rank.starsRequired} ★`}
          </span>
        </div>

        <div
          className="font-display text-base sm:text-xl font-bold leading-tight truncate"
          style={{ color: rank.tier.text }}
        >
          {rank.label}
        </div>

        {rank.isGrandmaster ? (
          <div className="mt-1.5 h-2 w-full rounded-full bg-black/15 overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: '100%', backgroundColor: rank.tier.accent }}
            />
          </div>
        ) : (
          <div className="mt-1 flex items-center gap-1">
            {Array.from({ length: rank.starsRequired }).map((_, idx) => (
              <Star
                key={idx}
                className={`w-4 h-4 ${
                  idx < rank.starsInLevel ? 'fill-current' : 'opacity-25'
                }`}
                style={{ color: rank.tier.accent }}
              />
            ))}
            <span className="ml-auto text-[10px] font-bold opacity-80 hidden sm:inline" style={{ color: rank.tier.text }}>
              Next: {rank.nextLabel}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
