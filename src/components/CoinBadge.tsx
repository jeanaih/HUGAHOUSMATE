interface GameCoinIconProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

const COIN_SIZE_CLS: Record<NonNullable<GameCoinIconProps['size']>, string> = {
  xs: 'w-3.5 h-3.5 text-[8px] border-[1.5px]',
  sm: 'w-4 h-4 text-[9px] border-[1.5px]',
  md: 'w-5 h-5 text-[10px] border-[1.5px]',
  lg: 'w-7 h-7 text-[13px] border-2',
  xl: 'w-14 h-14 text-[26px] border-[3px]',
};

/** Single unified gold medallion coin icon used across Shop, Roleta, Modals & Badges. */
export function GameCoinIcon({ className = '', size = 'sm' }: GameCoinIconProps) {
  return (
    <span
      className={`inline-flex rounded-full bg-gradient-to-br from-[#FACC15] via-[#F59E0B] to-[#D97706] border-[#2B1B12] items-center justify-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.78)] shrink-0 font-display font-black text-[#451A03] leading-none select-none ${COIN_SIZE_CLS[size]} ${className}`}
      aria-hidden="true"
    >
      ¢
    </span>
  );
}

interface CoinBadgeProps {
  coins: number;
  compact?: boolean;
  className?: string;
}

/** Upgraded comic-book gold medallion coin badge matching the Rank & Menu UI. */
export function CoinBadge({ coins, compact = false, className = '' }: CoinBadgeProps) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#FFF3C4] to-[#FDE68A] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-extrabold text-[#78350F] tabular-nums select-none ${
        compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1 text-xs sm:text-sm'
      } ${className}`}
      title={`${coins.toLocaleString()} House Coins`}
    >
      <GameCoinIcon size={compact ? 'sm' : 'md'} />
      <span className="font-display font-bold leading-none text-[#2B1B12]">
        {coins.toLocaleString()}
      </span>
    </div>
  );
}
