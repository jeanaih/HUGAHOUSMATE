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
      <span
        className={`rounded-full bg-gradient-to-br from-[#FACC15] via-[#F59E0B] to-[#D97706] border-[1.5px] border-[#2B1B12] flex items-center justify-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.75)] shrink-0 ${
          compact ? 'w-4 h-4 text-[9px]' : 'w-5 h-5 text-[10px]'
        } font-display font-bold text-[#451A03] leading-none`}
        aria-hidden="true"
      >
        ¢
      </span>
      <span className="font-display font-bold leading-none text-[#2B1B12]">
        {coins.toLocaleString()}
      </span>
    </div>
  );
}
