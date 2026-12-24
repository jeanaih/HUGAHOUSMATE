import { CalendarCheck, Check, Clock, Coins, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  formatDailyQuestCountdown,
  getLocalDateKey,
  getMsUntilNextDailyQuestReset,
  type DailyQuestId,
  type DailyQuestsState,
} from '../game/dailyQuests';

interface DailyQuestsModalProps {
  open: boolean;
  state: DailyQuestsState;
  onClaimQuest: (questId: DailyQuestId) => void;
  onRefreshRollover?: () => void;
  onClose: () => void;
}

export function DailyQuestsModal({
  open,
  state,
  onClaimQuest,
  onRefreshRollover,
  onClose,
}: DailyQuestsModalProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!open) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [open]);

  const currentPhtKey = getLocalDateKey(nowMs);

  useEffect(() => {
    if (!open || !onRefreshRollover) return;
    if (state.dateKey !== currentPhtKey) {
      onRefreshRollover();
    }
  }, [open, state.dateKey, currentPhtKey, onRefreshRollover]);

  if (!open) return null;

  const completedCount = state.quests.filter((q) => q.progress >= q.target).length;
  const resetCountdown = formatDailyQuestCountdown(getMsUntilNextDailyQuestReset(nowMs));

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#221710]/70 backdrop-blur-[2px] animate-backdrop-in"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="daily-quests-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12] p-4 sm:p-5 text-[#2B1B12] animate-pop-in"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#FEF3C7] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#D97706] shrink-0">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="daily-quests-title"
                className="font-display text-xl sm:text-2xl font-bold leading-tight text-[#2B1B12]"
              >
                Kuya&apos;s Daily Quests
              </h2>
              <p className="text-[11px] font-bold text-[#6E513E]">
                {state.dateKey} · {completedCount}/{state.quests.length} complete
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Quests"
            className="w-9 h-9 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {state.quests.map((q) => {
            const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
            const canClaim = !q.claimed && q.progress >= q.target;

            return (
              <div
                key={q.id}
                className={`rounded-2xl border-2 p-3 transition-colors ${
                  canClaim
                    ? 'bg-[#ECFDF5] border-[#059669]'
                    : q.claimed
                      ? 'bg-[#F5EFE2] border-[#DEC498] opacity-85'
                      : 'bg-[#FFFDF8] border-[#DEC498]'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-sm sm:text-base font-bold text-[#2B1B12] truncate">
                        {q.title}
                      </span>
                      {canClaim && (
                        <Sparkles className="w-3.5 h-3.5 text-[#059669] shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-xs font-bold text-[#6E513E] mt-0.5 leading-snug">
                      {q.subtitle}
                    </p>
                  </div>

                  {q.claimed ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#D1FAE5] border border-[#10B981] text-[11px] font-extrabold text-[#065F46] shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                      Claimed
                    </span>
                  ) : canClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaimQuest(q.id)}
                      className="ui-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs font-bold cursor-pointer shrink-0 animate-pulse"
                    >
                      <Coins className="w-3.5 h-3.5 text-[#FDE68A]" />
                      <span>Claim +{q.rewardCoins}</span>
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#FEF3C7] border border-[#F59E0B] text-[11px] font-extrabold text-[#92400E] shrink-0 tabular-nums">
                      <Coins className="w-3 h-3 text-[#D97706]" />
                      <span>+{q.rewardCoins}</span>
                    </div>
                  )}
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <div className="flex-1 h-2.5 rounded-full bg-[#EFE4CE] border border-[#2B1B12]/30 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        q.claimed || canClaim ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-extrabold tabular-nums text-[#4A3222] shrink-0">
                    {q.progress}/{q.target}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#6E513E] tabular-nums">
          <Clock className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
          <span>Resets in {resetCountdown} (12:00 AM PHT)</span>
        </p>
      </div>
    </div>
  );
}
