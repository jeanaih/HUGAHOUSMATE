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

      {/* Tag / Habulan tracks: Flame / Snowflake / Shield */}
      {(trackId === 'habulan-champion' || trackId === 'tag-taya-master' || trackId === 'tag-nosave-champ') && (
        <path
          d="M24 12.8C24 12.8 29.2 16.6 29.2 21.1C29.2 24.2 26.9 26.5 24 26.5C21.1 26.5 18.8 24.2 18.8 21.1C18.8 18.8 20.1 17 21.2 15.9C21.2 17.5 22.1 18.2 22.8 18.2C22.2 16.4 23.1 14.2 24 12.8Z"
          fill={emblem}
        />
      )}

      {trackId === 'tag-rescuer' && (
        <path
          d="M24 13.5V26.5M17.5 20H30.5M19.5 15.5L28.5 24.5M28.5 15.5L19.5 24.5"
          stroke={emblem}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}

      {/* Pizza tracks: Pizza slice */}
      {(trackId === 'pasa-picha-pro' || trackId === 'pizza-courier' || trackId === 'line-guardian') && (
        <path
          d="M17.5 16.5C20.5 14.2 27.5 14.2 30.5 16.5L24 27.2L17.5 16.5Z"
          fill={emblem}
        />
      )}

      {/* Donut tracks: Ring donut */}
      {(trackId === 'donut-dama-champ' || trackId === 'donut-gobbler') && (
        <>
          <circle cx="24" cy="20" r="6.4" fill={emblem} />
          <circle cx="24" cy="20" r="2.5" fill={inner} />
        </>
      )}

      {/* Arm Wrestling tracks: Flexed Bicep Arm */}
      {(trackId === 'arm-wrestling-champ' || trackId === 'arm-boss-slayer' || trackId === 'arm-combo-king') && (
        <path
          d="M19.8 14.3C20.8 13.7 22.1 14.3 22.2 15.5C22.3 16.4 21.5 17.1 20.6 17.2L19.6 20.5C19.3 21.6 20.1 22.8 21.4 22.8H26.4C28.3 22.8 29.7 21.4 29.7 19.6C29.7 17.9 28.4 16.6 26.8 16.6C25.7 16.6 24.8 17.1 24.2 17.8C23.7 17.1 22.7 16.8 21.8 17.2L21.3 18.8H19.4L20.3 16C19.3 15.9 18.9 14.8 19.8 14.3Z"
          fill={emblem}
        />
      )}

      {/* Housemate Saga tracks: Gem / 4-point Sparkle */}
      {(trackId === 'saga-stage-master' || trackId === 'saga-high-scorer' || trackId === 'saga-star-collector') && (
        <path
          d="M24 13L26.2 17.8L31 20L26.2 22.2L24 27L21.8 22.2L17 20L21.8 17.8L24 13Z"
          fill={emblem}
        />
      )}

      {/* Roleta tracks: Wheel */}
      {(trackId === 'roleta-roller' || trackId === 'roleta-jackpot') && (
        <>
          <circle cx="24" cy="20" r="6.2" stroke={emblem} strokeWidth="2.2" />
          <path d="M24 14V26M18 20H30" stroke={emblem} strokeWidth="1.8" />
          <circle cx="24" cy="20" r="2" fill={emblem} />
        </>
      )}

      {/* Ship Captain track: Anchor / Ship */}
      {trackId === 'ship-captain' && (
        <path
          d="M17 21.5L19 25.5H29L31 21.5H17ZM20 20.5V16.5H28V20.5H20Z"
          fill={emblem}
        />
      )}

      {/* Rank & MP tracks: Trophy / Star */}
      {(trackId === 'star-climber' || trackId === 'multiplayer-hero') && (
        <path
          d="M24 13.4L26 17.6L30.6 18.2L27.2 21.4L28.1 26L24 23.8L19.9 26L20.8 21.4L17.4 18.2L22 17.6L24 13.4Z"
          fill={emblem}
        />
      )}

      {/* Daily Hero: Calendar Check emblem */}
      {trackId === 'daily-hero' && (
        <>
          <rect
            x="17.5"
            y="14.5"
            width="13"
            height="11.5"
            rx="2.2"
            fill={emblem}
          />
          <path
            d="M20.2 20.6L22.6 23L27.6 17.8"
            stroke={inner}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {/* Ako Ang Bagyo (Summon Shea 100x): Storm Cloud + Lightning */}
      {trackId === 'summon-shea-bagyo' && (
        <>
          <path
            d="M18.2 20.8C16.8 20.8 15.8 19.7 15.8 18.4C15.8 17.2 16.7 16.2 17.9 16C18.5 14.3 20.1 13.2 21.9 13.2C23.4 13.2 24.8 14 25.5 15.2C25.8 15.1 26.2 15 26.6 15C28.4 15 29.9 16.4 30 18.1C31 18.4 31.7 19.2 31.7 20.2C31.7 21.4 30.7 22.3 29.5 22.3H18.2Z"
            fill={emblem}
          />
          <path
            d="M24.8 18.8L20.6 24.1H23.7L22.6 28.4L27.4 22.7H24.3L24.8 18.8Z"
            fill={unlocked ? '#38BDF8' : '#78716C'}
            stroke={unlocked ? '#0C4A6E' : '#57534E'}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}
