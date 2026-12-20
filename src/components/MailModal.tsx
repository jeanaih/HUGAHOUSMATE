import { Bell, CheckCircle2, Gift, Mail, Megaphone, X } from 'lucide-react';

export interface HouseMailItem {
  id: string;
  tag: string;
  title: string;
  dateLabel: string;
  body: string;
  rewardHint?: string;
  rewardCoins?: number;
  rewardSkinId?: string;
  rewardSkinName?: string;
}

export const HOUSE_ANNOUNCEMENT_MAILS: HouseMailItem[] = [
  {
    id: 'multiplayer-server-unstable-notice',
    tag: 'Heads-up',
    title: 'Multiplayer Update',
    dateLabel: 'Kuya Notice',
    body: 'Hey guys! Our online multiplayer is acting up a bit right now, so you might want to play single-player for now while we fix it. Thanks for bearing with us—more updates soon!',
    rewardHint: '5,000 Coins for returning players',
    rewardCoins: 5000,
  },
  {
    id: 'kuya-welcome-update',
    tag: 'Update',
    title: 'Welcome to THE HOUSEMATES!',
    dateLabel: 'Season Update',
    body: 'I-explore ang Hug a Housemate, Habulan (Tag), Domino’s Pasa-Picha, at Dowee Donut Dama kasama ang lahat ng 18 Housemates sa Solo o Multiplayer mode.',
  },
];

interface MailModalProps {
  open: boolean;
  readIds: string[];
  claimedRewardIds?: string[];
  items?: HouseMailItem[];
  onMarkAllRead: () => void;
  onMarkRead: (id: string) => void;
  onClaimItem?: (item: HouseMailItem) => void;
  onClose: () => void;
}

export function MailModal({
  open,
  readIds,
  claimedRewardIds = [],
  items = HOUSE_ANNOUNCEMENT_MAILS,
  onMarkAllRead,
  onMarkRead,
  onClaimItem,
  onClose,
}: MailModalProps) {
  if (!open) return null;

  const unreadCount = items.filter((m) => !readIds.includes(m.id)).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mail-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18110C]/65 backdrop-blur-[3px] p-3 sm:p-5 animate-backdrop-in"
    >
      <div className="w-full max-w-xl max-h-[90dvh] rounded-3xl bg-[#FFF9EE] border-[3.5px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#F5E6CA] border-b-[2.5px] border-[#2B1B12] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#D92654] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-white shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="mail-modal-title"
                className="font-display text-lg sm:text-xl font-bold text-[#2B1B12] leading-tight truncate"
              >
                House Mail & Announcements
              </h2>
              <p className="text-[11px] font-bold text-[#6E513E]">
                {unreadCount > 0
                  ? `${unreadCount} unread Kuya notice${unreadCount > 1 ? 's' : ''}`
                  : 'All caught up with Kuya notices'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="px-2.5 py-1.5 rounded-xl bg-[#FFFDF8] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] text-[11px] font-extrabold text-[#2B1B12] cursor-pointer"
              >
                Mark Read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Mail"
              className="w-9 h-9 rounded-full bg-[#FFFDF8] hover:bg-[#FEE2E2] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3">
          {/* Mail Cards */}
          <div className="space-y-2.5">
            {items.map((item) => {
              const isRead = readIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onMarkRead(item.id)}
                  className={`w-full text-left rounded-2xl border-[2.5px] p-3.5 transition-all cursor-pointer ${isRead
                    ? 'bg-[#FFFDF8] border-[#DEC498] opacity-90'
                    : 'bg-[#FFFBF0] border-[#2B1B12] shadow-[0_4px_0_rgba(43,27,18,0.14)]'
                    }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-extrabold uppercase tracking-wider ${item.rewardHint
                          ? 'bg-[#FFE4EC] border-[#E83663] text-[#9F1239]'
                          : 'bg-[#DBEAFE] border-[#244EC2] text-[#1E3A8A]'
                          }`}
                      >
                        <Megaphone className="w-3 h-3" />
                        <span>{item.tag}</span>
                      </span>
                      <span className="text-[10.5px] font-bold text-[#8C7056]">
                        {item.dateLabel}
                      </span>
                    </div>

                    {isRead ? (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#059669]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Read</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D92654] text-white text-[10px] font-extrabold">
                        <Bell className="w-3 h-3" />
                        <span>New</span>
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1.5 font-display text-base font-bold text-[#2B1B12] leading-tight">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs font-bold text-[#5A3F2D] leading-relaxed">
                    {item.body}
                  </p>

                  {item.rewardCoins || item.rewardSkinId ? (
                    claimedRewardIds.includes(item.id) ? (
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#D1FAE5] border border-[#059669] text-[11px] font-extrabold text-[#065F46]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
                        <span>{item.rewardHint ?? 'Reward'} — Claimed</span>
                      </div>
                    ) : onClaimItem ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onClaimItem(item);
                        }}
                        className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#D97706] text-[11px] font-extrabold text-[#92400E] cursor-pointer"
                      >
                        <Gift className="w-3.5 h-3.5 text-[#D97706]" />
                        <span>Tap to claim {item.rewardHint ?? `${(item.rewardCoins ?? 0).toLocaleString()} coins`}</span>
                      </button>
                    ) : (
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FEF3C7] border border-[#D97706] text-[11px] font-extrabold text-[#92400E]">
                        <Gift className="w-3.5 h-3.5 text-[#D97706]" />
                        <span>Tap to claim {item.rewardHint ?? `${(item.rewardCoins ?? 0).toLocaleString()} coins`}</span>
                      </div>
                    )
                  ) : item.rewardHint ? (
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FEF3C7] border border-[#D97706] text-[11px] font-extrabold text-[#92400E]">
                      <Gift className="w-3.5 h-3.5 text-[#D97706]" />
                      <span>{item.rewardHint}</span>
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
