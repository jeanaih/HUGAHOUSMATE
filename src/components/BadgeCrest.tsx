interface BadgeCrestProps {
  trackId: string;
  level?: number;
  unlocked: boolean;
  accent: string;
  className?: string;
}

export function BadgeCrest({
  trackId,
  level = 1,
  unlocked,
  accent,
  className = 'w-11 h-11',
}: BadgeCrestProps) {
  const fill = unlocked ? accent : '#D6C6B0';
  const stroke = unlocked ? '#2B1B12' : '#9B856E';
  const inner = unlocked ? '#FFF9EE' : '#EFE5D6';
  const emblem = unlocked ? accent : '#9B856E';

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${unlocked ? '' : 'opacity-75'} ${className}`}
    >
      {/* Ribbon tails */}
      <path
        d="M15 29L12 43L20 39L24 44L28 39L36 43L33 29"
        fill={unlocked ? accent : '#C8B8A2'}
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Top level crown pip on high-level unlocked tiers */}
      {unlocked && level >= 4 && (
        <path
          d="M18.5 7L20.5 3L24 5.5L27.5 3L29.5 7"
          fill="#FBBF24"
          stroke="#2B1B12"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}

      {/* Medal outer + inner rim */}
      <circle cx="24" cy="20" r="15" fill={fill} stroke={stroke} strokeWidth="2.6" />
      <circle cx="24" cy="20" r="10.5" fill={inner} stroke={stroke} strokeWidth="1.8" />

      {/* Hug Mastery: Heart emblem */}
      {trackId === 'hug-mastery' && (
        <path
          d="M24 25.5C24 25.5 18 21.6 18 17.8C18 15.9 19.5 14.5 21.3 14.5C22.4 14.5 23.4 15.1 24 16C24.6 15.1 25.6 14.5 26.7 14.5C28.5 14.5 30 15.9 30 17.8C30 21.6 24 25.5 24 25.5Z"
          fill={emblem}
        />
      )}

      {/* Ship Hunter & Gehlee: Twin Spark / Gold Crowned Heart */}
      {trackId === 'ship-gehlee' && (
        <>
          <path
            d="M22.2 25C22.2 25 17 21.5 17 18.2C17 16.6 18.3 15.4 19.8 15.4C20.8 15.4 21.6 15.9 22.2 16.7C22.8 15.9 23.6 15.4 24.6 15.4C26.1 15.4 27.4 16.6 27.4 18.2C27.4 21.5 22.2 25 22.2 25Z"
            fill={emblem}
          />
          <path
            d="M28.5 13L29.5 15.5L32 16.5L29.5 17.5L28.5 20L27.5 17.5L25 16.5L27.5 15.5L28.5 13Z"
            fill={unlocked ? '#F59E0B' : '#9B856E'}
          />
        </>
      )}

      {/* Dodger King: Dodge Shield + Crown */}
      {trackId === 'dodger-king' && (
        <path
          d="M24 13L30.2 15.5V20.4C30.2 23.8 27.6 26.2 24 27.4C20.4 26.2 17.8 23.8 17.8 20.4V15.5L24 13Z"
          fill={emblem}
        />
      )}

      {/* Touchy Streak: Lightning Bolt */}
      {trackId === 'touchy-streak' && (
        <path
          d="M25.4 13L18.8 21H23.6L22.5 27L29.4 19H24.6L25.4 13Z"
          fill={emblem}
        />
      )}

      {/* House Sweeper: Crown */}
      {trackId === 'house-sweeper' && (
        <path
          d="M16.8 24.5L17.9 16.4L21.5 19.6L24 14.5L26.5 19.6L30.1 16.4L31.2 24.5H16.8Z"
          fill={emblem}
        />
      )}

      {/* 3-Star Rush: Star */}
      {trackId === 'speed-hugger' && (
        <path
          d="M24 13.4L26 17.6L30.6 18.2L27.2 21.4L28.1 26L24 23.8L19.9 26L20.8 21.4L17.4 18.2L22 17.6L24 13.4Z"
          fill={emblem}
        />
      )}

      {/* Pantry Raider: Coffee Cup */}
      {trackId === 'pantry-raider' && (
        <>
          <rect x="18.5" y="17.5" width="9" height="8" rx="2" fill={emblem} />
          <path
            d="M27.5 19H29.4C30.3 19 31 19.7 31 20.6C31 21.5 30.3 22.2 29.4 22.2H27.5"
            stroke={emblem}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M21.2 15.2C21.2 14.2 22 13.8 22 13M24.8 15.2C24.8 14.2 25.6 13.8 25.6 13"
            stroke={emblem}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
