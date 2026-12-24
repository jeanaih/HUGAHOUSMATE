import {
  Brush,
  Coins,
  Crown,
  Hand,
  Heart,
  LogOut,
  Megaphone,
  MessageCircle,
  Send,
  Sparkles,
  Trophy,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatDuration } from '../game/config';
import { getStarsForActivityResult } from '../game/rank';
import { isCustomCharacterId, type CustomCharacterConfig } from '../game/customCharacter';
import type {
  InteractiveSpotPrompt,
  MultiplayerMatchResult,
  MultiplayerSnapshot,
  RoomChatMessage,
  SpecialAbilityKind,
} from '../game/multiplayerTypes';
import { buildPlayableCastList, CastAvatar } from './CastAvatar';
import { BagItemIcon } from './SagaBoosterIcons';
import { TouchControls } from './TouchControls';

interface MultiplayerGameOverlayProps {
  snapshot: MultiplayerSnapshot;
  localUid: string;
  currentRoomLabel: string;
  nearestPrompt: InteractiveSpotPrompt | null;
  chatMessages: RoomChatMessage[];
  matchResult: MultiplayerMatchResult | null;
  showTouchPad: boolean;
  equippedSkins: Record<string, string>;
  customCharacters?: CustomCharacterConfig[];
  muted?: boolean;
  isSinglePlayer?: boolean;
  isLocalMode?: boolean;
  speedSodaReady?: boolean;
  onTriggerSpeedSoda?: () => void;
  onToggleMute?: () => void;
  onAction: () => void;
  onPush: () => void;
  onTriggerSpecial?: (kind: SpecialAbilityKind) => void;
  onJoystick: (dx: number, dy: number) => void;
  onSprintChange: (held: boolean) => void;
  onSendChat: (text: string) => void;
  onToggleActivityEvent: () => void;
  onLaunchMiniGame?: (mode: 'pasa_picha' | 'dowee_donut') => void;
  onSelectCharacter: (characterId: string) => void;
  onReturnToLobby: () => void;
  onStartAgain: () => void;
  onLeaveRoom: () => void;
}

const ROLE_BADGE: Record<string, { label: string; style: string }> = {
  resident: { label: 'Tambay', style: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]' },
  ronnie_hugger: { label: 'RONNIE (Hugger)', style: 'bg-[#FFE4EC] text-[#9F1239] border-[#E83663]' },
  jeo_guard: { label: 'JEO (Guard)', style: 'bg-[#DBEAFE] text-[#1E40AF] border-[#3B82F6]' },
  gehlee_target: { label: 'GOLD GEHLEE', style: 'bg-[#FEF3C7] text-[#B45309] border-[#F59E0B]' },
  housemate: { label: 'Survivor', style: 'bg-[#ECFDF5] text-[#065F46] border-[#10B981]' },
  tag_chaser: { label: 'TAYA (Chaser)', style: 'bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]' },
  tag_runner: { label: 'Runner', style: 'bg-[#ECFDF5] text-[#065F46] border-[#10B981]' },
  tag_out: { label: 'OUT / Talo', style: 'bg-[#E5E7EB] text-[#374151] border-[#9CA3AF]' },
};

export function MultiplayerGameOverlay({
  snapshot,
  localUid,
  currentRoomLabel,
  nearestPrompt,
  chatMessages,
  matchResult,
  showTouchPad,
  equippedSkins,
  customCharacters = [],
  muted = false,
  isSinglePlayer = false,
  isLocalMode = false,
  speedSodaReady = false,
  onTriggerSpeedSoda,
  onToggleMute,
  onAction,
  onPush,
  onTriggerSpecial,
  onJoystick,
  onSprintChange,
  onSendChat,
  onToggleActivityEvent,
  onLaunchMiniGame,
  onSelectCharacter,
  onReturnToLobby,
  onStartAgain,
  onLeaveRoom,
}: MultiplayerGameOverlayProps) {
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatDraft, setChatDraft] = useState<string>('');
  const [hasUnreadChat, setHasUnreadChat] = useState<boolean>(false);
  const [castPickerOpen, setCastPickerOpen] = useState<boolean>(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState<boolean>(false);
  const lastSeenChatIdRef = useRef<string | null>(
    chatMessages.length > 0 ? chatMessages[chatMessages.length - 1].id : null,
  );

  useEffect(() => {
    const latest = chatMessages.length > 0 ? chatMessages[chatMessages.length - 1] : null;
    if (!latest) return;
    if (chatOpen) {
      lastSeenChatIdRef.current = latest.id;
      setHasUnreadChat(false);
    } else if (latest.id !== lastSeenChatIdRef.current) {
      if (latest.uid !== localUid) {
        setHasUnreadChat(true);
      } else {
        lastSeenChatIdRef.current = latest.id;
      }
    }
  }, [chatMessages, chatOpen, localUid]);

  const localPlayer = snapshot.players.find((p) => p.uid === localUid);
  const isHost = snapshot.hostUid === localUid;
  const roleInfo = ROLE_BADGE[localPlayer?.role ?? 'resident'] ?? ROLE_BADGE.resident;
  const tagRunnersLeft =
    snapshot.mode === 'tag'
      ? snapshot.players.filter((p) => p.role === 'tag_runner' && !p.isOut).length
      : 0;
  const playableCast = buildPlayableCastList(customCharacters);

  // Jeo Special ("Clean") & Gehlee Proximity Special ("GEHLEEYAH!")
  const isLocalJeo = localPlayer?.characterId === 'jeo' && !localPlayer.isOut;
  const jeoBusy = Boolean(
    localPlayer &&
      (localPlayer.isSeated ||
        localPlayer.isLying ||
        localPlayer.inBed ||
        localPlayer.isSleeping ||
        localPlayer.onTreadmill ||
        localPlayer.isLiftingDumbbell ||
        localPlayer.isCooking ||
        localPlayer.isEating ||
        localPlayer.isWashingDishes ||
        localPlayer.isDoingLaundry),
  );
  const canJeoClean = Boolean(
    onTriggerSpecial &&
      isLocalJeo &&
      snapshot.status === 'playing' &&
      (snapshot.mode === 'tambay' || snapshot.mode === 'tag'),
  );
  const jeoIsMoppingNow = Boolean(localPlayer?.isMopping && !jeoBusy);

  const isLocalGehlee = localPlayer?.characterId === 'gehlee' && !localPlayer.isOut;
  const nearbyJeo =
    isLocalGehlee && localPlayer
      ? snapshot.players.find(
          (p) =>
            p.uid !== localUid &&
            p.characterId === 'jeo' &&
            !p.isOut &&
            Math.hypot(p.x - localPlayer.x, p.y - localPlayer.y) <= 185,
        )
      : undefined;
  const canGehleeVoice = Boolean(
    onTriggerSpecial &&
      nearbyJeo &&
      snapshot.status === 'playing' &&
      (snapshot.mode === 'tambay' || snapshot.mode === 'tag' || snapshot.mode === 'classic'),
  );

  const isFrozenLocal = Boolean(localPlayer?.isFrozen);
  const isNoSaveTag = snapshot.mode === 'tag' && snapshot.tagMode === 'no_save';
  const nearbyFrozenPlayer =
    snapshot.mode === 'tag' &&
    !isNoSaveTag &&
    localPlayer &&
    localPlayer.role === 'tag_runner' &&
    Boolean(localPlayer.isRescuer) &&
    !localPlayer.isOut
      ? snapshot.players.find(
          (p) =>
            p.uid !== localUid &&
            p.role === 'tag_runner' &&
            p.isFrozen &&
            Math.hypot(p.x - localPlayer.x, p.y - localPlayer.y) <= 84,
        ) ?? null
      : null;
  const nearbyFrozenAlly = Boolean(nearbyFrozenPlayer);

  const isTagRescuerRunner = Boolean(
    snapshot.mode === 'tag' &&
      !isNoSaveTag &&
      localPlayer?.role === 'tag_runner' &&
      localPlayer.isRescuer,
  );
  const hideTagPrimaryTouchButton = Boolean(
    snapshot.mode === 'tag' &&
      localPlayer?.role === 'tag_runner' &&
      !isTagRescuerRunner,
  );

  const primaryActionLabel =
    snapshot.mode === 'tambay'
      ? localPlayer?.activeSpotId
        ? 'Stand'
        : nearestPrompt?.actionLabel ?? 'Use'
      : snapshot.mode === 'tag'
        ? isFrozenLocal
          ? 'Frozen'
          : nearbyFrozenPlayer
            ? `Crack ${(nearbyFrozenPlayer.freezeCracks ?? 0)}/3`
            : localPlayer?.role === 'tag_chaser'
              ? 'Tag!'
              : 'Save'
        : localPlayer?.role === 'jeo_guard'
          ? 'Bonk!'
          : localPlayer?.role === 'tag_chaser'
            ? 'Tag!'
            : 'Hug!';

  const canUsePrimary =
    snapshot.mode === 'tambay'
      ? Boolean(nearestPrompt || localPlayer?.activeSpotId)
      : snapshot.mode === 'tag'
        ? !isFrozenLocal &&
          (localPlayer?.role === 'tag_chaser' || nearbyFrozenAlly)
        : localPlayer?.role === 'ronnie_hugger' ||
          localPlayer?.role === 'jeo_guard' ||
          localPlayer?.role === 'tag_chaser';

  const pushCooldown = localPlayer?.pushCooldown ?? 0;

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = chatDraft.trim();
    if (!cleaned) return;
    onSendChat(cleaned);
    setChatDraft('');
    setChatOpen(false);
    setHasUnreadChat(false);
  };

  const handleToggleChat = () => {
    setChatOpen((prev) => {
      const next = !prev;
      if (next) {
        const latest = chatMessages.length > 0 ? chatMessages[chatMessages.length - 1] : null;
        if (latest) lastSeenChatIdRef.current = latest.id;
        setHasUnreadChat(false);
      }
      return next;
    });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {/* Top Floating Bar + Top-Left Live Chat Directly Under Room Code */}
      <div className="relative z-30 flex items-start justify-between gap-2">
        {/* Left Column: Room Code + Role + Room Label, with Chat Drawer cleanly beneath */}
        <div className="pointer-events-auto flex flex-col items-start gap-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-2xl bg-[#FFF9EE]/95 border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center gap-1.5 sm:gap-2">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D92654]" />
              {!isSinglePlayer && (
                <span className="font-display text-xs sm:text-sm font-bold text-[#2B1B12]">
                  {snapshot.code}
                </span>
              )}
              {isLocalMode && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#ECFDF5] border border-[#059669] text-[9px] font-extrabold text-[#065F46]">
                  LOCAL
                </span>
              )}
              <span className="text-[11px] font-extrabold text-[#6E513E] tabular-nums">
                {snapshot.mode === 'tag'
                  ? `${tagRunnersLeft} left`
                  : `${snapshot.players.length}/${snapshot.maxPlayers}`}
              </span>
            </div>

            <div
              className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-2xl border-2 text-[11px] sm:text-xs font-extrabold shadow-[0_3px_0_#2B1B12] ${roleInfo.style}`}
            >
              {roleInfo.label}
            </div>

            <div className="hidden md:flex px-3 py-1.5 rounded-2xl bg-[#FFF9EE]/95 border-2 border-[#2B1B12] text-xs font-extrabold text-[#4A3222] shadow-[0_3px_0_#2B1B12]">
              {currentRoomLabel}
            </div>

            {snapshot.mode === 'tag' && isNoSaveTag && (
              <div className="px-2.5 py-1 rounded-2xl bg-[#FEE2E2] border-2 border-[#DC2626] text-[11px] font-extrabold text-[#991B1B] shadow-[0_3px_0_#2B1B12]">
                No Save
              </div>
            )}
            {snapshot.mode === 'tag' && !isNoSaveTag && localPlayer?.isRescuer && (
              <div className="px-2.5 py-1 rounded-2xl bg-[#D1FAE5] border-2 border-[#059669] text-[11px] font-extrabold text-[#065F46] shadow-[0_3px_0_#2B1B12]">
                Hero
              </div>
            )}
          </div>
        </div>

        {/* Right Controls — Timer directly beside Audio/Mute on ALL screen sizes + Right-side Chat Drawer */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <div className="flex items-center gap-1 sm:gap-1.5 h-9">
            {snapshot.mode === 'tambay' ? (
              <div className="hidden sm:inline-flex items-center h-7 px-2.5 rounded-full bg-[#FEF3C7]/95 border-[1.5px] border-[#2B1B12] font-display text-[11px] leading-none font-bold text-[#92400E] whitespace-nowrap shadow-sm">
                Tambay
              </div>
            ) : (
              <div
                aria-label="Time remaining"
                className={`inline-flex items-center justify-center h-7 sm:h-8 px-2.5 sm:px-3 rounded-full border-[1.5px] sm:border-2 font-display text-[12px] sm:text-sm leading-none font-bold tabular-nums whitespace-nowrap shadow-sm ${
                  snapshot.timeLeft <= 20
                    ? 'bg-[#FEE2E2]/95 border-[#DC2626] text-[#B91C1C]'
                    : 'bg-[#FFF9EE]/95 border-[#2B1B12] text-[#2B1B12]'
                }`}
              >
                {formatDuration(snapshot.timeLeft)}
              </div>
            )}

            {isHost && snapshot.mode === 'tambay' && (
              <button
                type="button"
                onClick={onToggleActivityEvent}
                aria-label={snapshot.activityEventUnlocked ? 'Activity Room Open' : 'Unlock Activity Room'}
                title={snapshot.activityEventUnlocked ? 'Activity Room Open (tap to lock)' : 'Unlock Activity Room'}
                className={`relative p-2 rounded-full bg-transparent border-0 shadow-none hover:bg-black/20 transition-transform active:scale-95 cursor-pointer drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${
                  snapshot.activityEventUnlocked ? 'text-[#34D399]' : 'text-[#FDE68A]'
                }`}
              >
                <Unlock className="w-5 h-5" />
                {snapshot.activityEventUnlocked && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#34D399] ring-1 ring-[#2B1B12]" />
                )}
              </button>
            )}

            {snapshot.mode === 'tambay' && (
              <button
                type="button"
                onClick={() => setCastPickerOpen(true)}
                aria-label="Switch Housemate"
                title="Switch Housemate"
                className="p-2 rounded-full bg-transparent border-0 shadow-none hover:bg-black/20 text-[#FBCFE8] transition-transform active:scale-95 cursor-pointer drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
              >
                <Sparkles className="w-5 h-5" />
              </button>
            )}

            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                title={muted ? 'Unmute audio' : 'Mute audio'}
                className={`p-2 rounded-full bg-transparent border-0 shadow-none hover:bg-black/20 transition-transform active:scale-95 cursor-pointer drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${
                  muted ? 'text-[#FCA5A5]' : 'text-white'
                }`}
              >
                {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => setConfirmExitOpen(true)}
              title={isSinglePlayer ? 'Exit to Menu' : 'Exit Room'}
              aria-label={isSinglePlayer ? 'Exit to Menu' : 'Exit Room'}
              className="p-2 rounded-full bg-transparent border-0 shadow-none hover:bg-black/20 text-[#FECACA] hover:text-[#FCA5A5] transition-transform active:scale-95 cursor-pointer drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>

          {!isSinglePlayer && (
            <div className="flex flex-col items-end gap-1.5">
              <button
                type="button"
                onClick={handleToggleChat}
                aria-label={chatOpen ? 'Hide chat' : 'Open chat'}
                title={chatOpen ? 'Hide chat' : 'Open chat'}
                className={`relative p-2 rounded-full bg-[#221710]/50 sm:bg-[#221710]/35 border border-white/25 shadow-none hover:bg-black/40 transition-transform active:scale-95 cursor-pointer drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${
                  chatOpen ? 'text-[#FDE68A]' : 'text-white'
                }`}
              >
                <MessageCircle className="w-5 h-5" />
                {hasUnreadChat && !chatOpen && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#EF4444] ring-2 ring-white animate-pulse" />
                )}
              </button>

              {chatOpen && (
                <div className="w-60 sm:w-72 md:w-80 rounded-2xl bg-[#221710]/88 backdrop-blur-[6px] border border-white/25 p-2.5 text-white flex flex-col gap-1.5 shadow-xl animate-pop-in">
                  <div className="max-h-28 sm:max-h-36 overflow-y-auto space-y-1 text-[11px] sm:text-xs pr-1">
                    {chatMessages.length === 0 ? (
                      <p className="text-[10.5px] text-[#E7D5BA]/85 italic">
                        Live chat auto-clears after 60s...
                      </p>
                    ) : (
                      chatMessages.map((m) => (
                        <div key={m.id} className="leading-snug break-words">
                          <span className="font-extrabold text-[#FDE68A]">{m.senderName}: </span>
                          <span className="text-[#FFF9EE]">{m.text}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleSubmitChat} className="flex items-center gap-1">
                    <input
                      type="text"
                      autoFocus
                      maxLength={120}
                      value={chatDraft}
                      onChange={(e) => setChatDraft(e.target.value)}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Escape') {
                          setChatOpen(false);
                        }
                      }}
                      placeholder="Type chat..."
                      className="flex-1 min-w-0 px-2.5 py-1 rounded-xl bg-white/95 text-[#2B1B12] text-xs font-bold outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Send chat"
                      className="w-7 h-7 rounded-xl bg-[#D92654] text-white flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Frozen Status Notice or Kuya Announcement Banner */}
      {isFrozenLocal && snapshot.mode === 'tag' && snapshot.status === 'playing' ? (
        <div className="self-center mt-2 px-4 py-1.5 rounded-2xl bg-[#0C4A6E]/92 text-[#E0F2FE] border-2 border-[#38BDF8] text-xs sm:text-sm font-extrabold text-center shadow-lg animate-pulse">
          {isNoSaveTag
            ? '🧊 FROZEN! No-Save Mode — wait for the round to end!'
            : `🧊 FROZEN! Wait for a Hero to crack the ice (${localPlayer?.freezeCracks ?? 0}/3)!`}
        </div>
      ) : (
        snapshot.announcement && (
          <div className="self-center mt-2 px-4 py-1.5 rounded-2xl bg-[#2B1B12]/90 text-[#FDE68A] border-2 border-[#F59E0B] text-xs sm:text-sm font-extrabold text-center shadow-lg animate-pop-in">
            {snapshot.announcement}
          </div>
        )
      )}

      {/* Host Activity Area Mini-Game Quick Launch (Tambay Mode) */}
      {isHost && snapshot.mode === 'tambay' && snapshot.activityEventUnlocked && onLaunchMiniGame && (
        <div className="pointer-events-auto self-center mt-2 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onLaunchMiniGame('pasa_picha')}
            className="px-3.5 py-1.5 rounded-2xl bg-[#DC2626] hover:bg-[#B91C1C] text-white border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs font-bold cursor-pointer"
          >
            Start Pasa-Picha
          </button>
          <button
            type="button"
            onClick={() => onLaunchMiniGame('dowee_donut')}
            className="px-3.5 py-1.5 rounded-2xl bg-[#EC4899] hover:bg-[#DB2777] text-white border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs font-bold cursor-pointer"
          >
            Start Donut Dama
          </button>
        </div>
      )}

      {/* Bottom Area: Desktop Action, Special Abilities & Push Buttons */}
      <div className="flex items-end justify-end gap-3">
        {!showTouchPad && (
          <div className="pointer-events-auto ml-auto flex flex-wrap items-center justify-end gap-2">
            {/* Jeo Special: Clean / Mop on demand */}
            {canJeoClean && (
              <button
                type="button"
                onClick={() => onTriggerSpecial?.('jeo_clean')}
                title="Clean / Mop Floor [Q]"
                className={`px-3.5 py-2 rounded-2xl border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
                  jeoIsMoppingNow
                    ? 'bg-[#059669] hover:bg-[#047857] text-white'
                    : 'bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#1E3A8A]'
                }`}
              >
                <Brush className="w-4 h-4" />
                <span>{jeoIsMoppingNow ? 'Mopping [Q]' : 'Clean [Q]'}</span>
              </button>
            )}

            {/* Gehlee Special: Proximity "GEHLEEYAH!" Voice Trigger when near Jeo */}
            {canGehleeVoice && (
              <button
                type="button"
                onClick={() => onTriggerSpecial?.('gehlee_voice')}
                title="Call out to Jeo [G]"
                className="px-4 py-2 rounded-2xl bg-[#EC4899] hover:bg-[#DB2777] text-white border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer animate-pulse"
              >
                <Megaphone className="w-4 h-4" />
                <span>GEHLEEYAH! [G]</span>
              </button>
            )}

            {!isSinglePlayer && snapshot.mode === 'tambay' && (
              <button
                type="button"
                disabled={pushCooldown > 0}
                onClick={onPush}
                className="px-3.5 py-2 rounded-2xl bg-[#FEF3C7] hover:bg-[#FDE68A] disabled:opacity-60 border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#92400E] flex items-center gap-1.5 cursor-pointer"
              >
                <Hand className="w-4 h-4" />
                <span>{pushCooldown > 0 ? `Push ${pushCooldown.toFixed(1)}s` : 'Push [F]'}</span>
              </button>
            )}

            {snapshot.mode === 'tag' && snapshot.status === 'playing' && speedSodaReady && onTriggerSpeedSoda && (
              <button
                type="button"
                onClick={onTriggerSpeedSoda}
                title="Activate Speed Soda 12s Turbo [2]"
                className="px-3.5 py-2 rounded-2xl bg-gradient-to-b from-[#D1FAE5] to-[#6EE7B7] hover:brightness-105 text-[#065F46] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer animate-pop-in"
              >
                <BagItemIcon id="speed_soda" className="w-5 h-5 shrink-0" />
                <span>Speed Soda [2]</span>
              </button>
            )}

            {canUsePrimary && (
              <button
                type="button"
                onClick={onAction}
                className="px-4 py-2 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Heart className="w-4 h-4 fill-white" />
                <span>{primaryActionLabel} [E]</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Vertical Tag/Habulan Stamina Bar — Center-Right */}
      {snapshot.mode === 'tag' && localPlayer && snapshot.status === 'playing' && (() => {
        const staminaPct = Math.max(0, Math.min(100, Math.round(localPlayer.stamina ?? 100)));
        const isTurbo = (localPlayer.turboTimer ?? 0) > 0;
        const isExhausted = Boolean(localPlayer.staminaExhausted) && !isTurbo;
        return (
          <div
            aria-label={`Stamina ${staminaPct}%`}
            className="pointer-events-none fixed right-[max(0.65rem,env(safe-area-inset-right))] sm:right-[max(1rem,env(safe-area-inset-right))] top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-1"
          >
            <div className="relative w-3 sm:w-3.5 h-32 sm:h-40 rounded-full bg-[#2B1B12]/75 border-2 border-[#FFF9EE]/85 overflow-hidden flex flex-col justify-end shadow-[0_4px_12px_rgba(0,0,0,0.45)]">
              {isExhausted && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 right-0 h-[2px] bg-white/80 z-10"
                  style={{ bottom: '42%' }}
                />
              )}
              <div
                className={`w-full rounded-full transition-[height,background-color] duration-75 ${
                  isTurbo
                    ? 'bg-[#FACC15]'
                    : isExhausted
                      ? 'bg-[#EF4444] animate-pulse'
                      : staminaPct > 50
                        ? 'bg-[#10B981]'
                        : staminaPct > 25
                          ? 'bg-[#F59E0B]'
                          : 'bg-[#EF4444]'
                }`}
                style={{ height: `${staminaPct}%` }}
              />
            </div>
            <Zap
              aria-hidden="true"
              className={`w-3.5 h-3.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] ${
                isTurbo
                  ? 'text-[#FACC15] fill-[#FACC15]'
                  : isExhausted
                    ? 'text-[#EF4444] fill-[#EF4444] animate-pulse'
                    : 'text-[#34D399] fill-[#34D399]'
              }`}
            />
          </div>
        );
      })()}

      {/* Mobile & iPad Touch Pad + Right-Side Action Strip (Push, Clean, GEHLEEYAH!) */}
      {showTouchPad && snapshot.status === 'playing' && (
        <>
          <TouchControls
            canHugNow={canUsePrimary}
            actionLabel={primaryActionLabel}
            hidePrimaryAction={hideTagPrimaryTouchButton}
            onJoystick={onJoystick}
            onSprintChange={onSprintChange}
            onHug={onAction}
          />
          <div className="pointer-events-auto absolute right-[max(1rem,env(safe-area-inset-right))] sm:right-[max(1.5rem,env(safe-area-inset-right))] bottom-[6.2rem] sm:bottom-[6.8rem] md:bottom-[8.2rem] flex flex-col items-end gap-2">
            {canGehleeVoice && (
              <button
                type="button"
                onClick={() => onTriggerSpecial?.('gehlee_voice')}
                className="px-3.5 py-2 rounded-full bg-[#EC4899] hover:bg-[#DB2777] text-white border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs font-bold flex items-center gap-1.5 cursor-pointer animate-pulse"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>GEHLEEYAH!</span>
              </button>
            )}
            {canJeoClean && (
              <button
                type="button"
                onClick={() => onTriggerSpecial?.('jeo_clean')}
                className={`px-3.5 py-1.5 rounded-full border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  jeoIsMoppingNow
                    ? 'bg-[#059669] text-white'
                    : 'bg-[#DBEAFE] text-[#1E3A8A]'
                }`}
              >
                <Brush className="w-3.5 h-3.5" />
                <span>{jeoIsMoppingNow ? 'Mopping' : 'Clean'}</span>
              </button>
            )}
            {snapshot.mode === 'tag' && speedSodaReady && onTriggerSpeedSoda && (
              <button
                type="button"
                onClick={onTriggerSpeedSoda}
                className="px-3 py-1.5 rounded-full bg-gradient-to-b from-[#D1FAE5] to-[#6EE7B7] text-[#065F46] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs font-bold flex items-center gap-1 cursor-pointer animate-pop-in"
              >
                <BagItemIcon id="speed_soda" className="w-4 h-4 shrink-0" />
                <span>Soda</span>
              </button>
            )}
            {!isSinglePlayer && snapshot.mode === 'tambay' && (
              <button
                type="button"
                disabled={pushCooldown > 0}
                onClick={onPush}
                className="px-3 py-1.5 rounded-full bg-[#FEF3C7] border-2 border-[#2B1B12] shadow-md text-xs font-extrabold text-[#92400E] cursor-pointer"
              >
                {pushCooldown > 0 ? `${pushCooldown.toFixed(1)}s` : 'Push'}
              </button>
            )}
          </div>
        </>
      )}

      {/* Quick Cast Switcher Modal inside Tambay Mode */}
      {castPickerOpen && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
          <div className="max-w-lg w-full rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12] p-4 animate-pop-in">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-lg font-bold text-[#2B1B12]">
                Switch Housemate Character
              </h3>
              <button
                type="button"
                onClick={() => setCastPickerOpen(false)}
                className="w-8 h-8 rounded-xl bg-[#F3E5CA] border-2 border-[#2B1B12] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-64 overflow-y-auto">
              {playableCast.map((c) => {
                const mine = localPlayer?.characterId === c.id;
                const takenByOther =
                  !isCustomCharacterId(c.id) &&
                  snapshot.players.some((p) => p.uid !== localUid && p.characterId === c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={takenByOther}
                    onClick={() => {
                      onSelectCharacter(c.id);
                      setCastPickerOpen(false);
                    }}
                    className={`flex flex-col items-center p-1.5 rounded-xl border-2 ${
                      mine
                        ? 'bg-[#FFE4EC] border-[#D92654]'
                        : takenByOther
                          ? 'bg-[#E7E5E4] opacity-45 cursor-not-allowed'
                          : 'bg-[#FFFDF8] hover:bg-[#F3E5CA] border-[#DEC498] cursor-pointer'
                    }`}
                  >
                    <CastAvatar
                      characterId={c.id}
                      equippedSkins={equippedSkins}
                      customAvatar={c.customConfig}
                      customCharacters={customCharacters}
                      className="w-8 h-8"
                    />
                    <span className="text-[10px] font-extrabold text-[#2B1B12] truncate w-full text-center">
                      {c.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* End-of-Match Scoreboard Modal — Mobile Landscape Safe with Scrollable Roster & Pinned Footer */}
      {snapshot.status === 'ended' && matchResult && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#221710]/72 backdrop-blur-[2px]">
          <div className="max-w-xl w-full max-h-[calc(100dvh-1rem)] rounded-2xl sm:rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_20px_40px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in">
            <div className="shrink-0 px-4 pt-3 pb-2.5 sm:px-5 sm:pt-4 sm:pb-3 text-center border-b-2 border-[#E6D4B3] bg-[#FFF4DC]">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] border-2 border-[#D97706] text-[10px] sm:text-xs font-extrabold text-[#92400E] mb-1">
                <Trophy className="w-3.5 h-3.5" />
                <span>Match Complete</span>
              </div>
              <h3 className="font-display text-lg sm:text-2xl font-bold text-[#2B1B12] leading-tight">
                {matchResult.headline}
              </h3>
              <p className="mt-0.5 text-[11px] sm:text-xs font-bold text-[#6E513E] leading-snug">
                {matchResult.summary}
              </p>
              {(() => {
                const me = matchResult.players.find((p) => p.uid === localUid);
                if (!me) return null;
                const delta = getStarsForActivityResult({
                  won: me.won,
                  isDraw: matchResult.winningSide === 'draw',
                  performanceBonus: me.hugs >= 2 || me.tags >= 2 || me.bonks >= 2,
                });
                return (
                  <div
                    className={`mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border-2 text-[11px] font-extrabold ${
                      delta > 0
                        ? 'bg-[#FEF9C3] border-[#CA8A04] text-[#854D0E]'
                        : delta < 0
                          ? 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B]'
                          : 'bg-[#F3E5CA] border-[#C9AF82] text-[#5A3F2D]'
                    }`}
                  >
                    <span>
                      Rank {delta > 0 ? `+${delta} ★` : delta < 0 ? `${delta} ★` : '0 ★ (Draw)'}
                    </span>
                  </div>
                );
              })()}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 sm:px-5 sm:py-3 space-y-1.5">
              {matchResult.players.map((p) => {
                const matchPlayer = snapshot.players.find((sp) => sp.uid === p.uid);
                return (
                  <div
                    key={p.uid}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl border-2 ${
                      p.uid === localUid
                        ? 'bg-[#ECFDF5] border-[#059669]'
                        : 'bg-[#FFFDF8] border-[#DEC498]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CastAvatar
                        characterId={p.characterId}
                        equippedSkins={matchPlayer?.equippedSkins ?? equippedSkins}
                        customAvatar={matchPlayer?.customAvatar}
                        customCharacters={customCharacters}
                        className="w-7 h-7 sm:w-8 sm:h-8 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 font-display text-xs sm:text-sm font-bold text-[#2B1B12] truncate">
                          {p.won && <Crown className="w-3.5 h-3.5 text-[#D97706] shrink-0" />}
                          <span className="truncate">{p.displayName}</span>
                        </div>
                        <div className="text-[10px] font-bold text-[#6E513E] truncate">
                          {ROLE_BADGE[p.role]?.label ?? p.role} · Hugs {p.hugs} · Bonks {p.bonks} · Tags {p.tags}
                        </div>
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1 font-display text-xs sm:text-sm font-bold text-[#D97706] shrink-0 tabular-nums">
                      <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span>+{p.coinsEarned}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="shrink-0 px-3 py-2.5 sm:px-5 sm:py-3 border-t-2 border-[#E6D4B3] bg-[#FFF4DC] flex flex-wrap items-center justify-center gap-2">
              {isHost ? (
                <>
                  <button
                    type="button"
                    onClick={onStartAgain}
                    className="ui-btn h-9 sm:h-11 px-4 sm:px-5 rounded-xl sm:rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-xs sm:text-base font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer"
                  >
                    Play Again
                  </button>
                  {!isSinglePlayer && (
                    <button
                      type="button"
                      onClick={onReturnToLobby}
                      className="ui-btn h-9 sm:h-11 px-4 sm:px-5 rounded-xl sm:rounded-2xl bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#2B1B12] font-display text-xs sm:text-base font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer"
                    >
                      Return to Lobby
                    </button>
                  )}
                </>
              ) : (
                <div className="text-[11px] sm:text-xs font-extrabold text-[#6E513E]">
                  Waiting for Host to restart or return to Lobby...
                </div>
              )}
              <button
                type="button"
                onClick={onLeaveRoom}
                className="ui-btn h-9 sm:h-11 px-4 rounded-xl sm:rounded-2xl bg-[#FFF9EE] hover:bg-[#FEE2E2] text-[#991B1B] font-display text-xs sm:text-base font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer"
              >
                {isSinglePlayer ? 'Back to Menu' : 'Leave Room'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {confirmExitOpen && (
        <div
          onClick={() => setConfirmExitOpen(false)}
          className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#221710]/70 backdrop-blur-[2px] animate-backdrop-in"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mp-exit-confirm-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12] p-5 text-center animate-pop-in"
          >
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#FEE2E2] border-2 border-[#2B1B12] flex items-center justify-center text-[#DC2626] mb-3">
              <LogOut className="w-6 h-6" />
            </div>
            <h3
              id="mp-exit-confirm-title"
              className="font-display text-xl sm:text-2xl font-bold text-[#2B1B12]"
            >
              Are you sure you want to exit?
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm font-bold text-[#6E513E]">
              {isSinglePlayer
                ? 'Your current match will end and return to the menu.'
                : 'You will leave the multiplayer match and room.'}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmExitOpen(false)}
                className="ui-btn py-2.5 rounded-2xl bg-[#F3E5CA] hover:bg-[#E7D0A5] text-[#2B1B12] font-display text-sm sm:text-base font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmExitOpen(false);
                  onLeaveRoom();
                }}
                className="ui-btn py-2.5 rounded-2xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-display text-sm sm:text-base font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer"
              >
                Yes, Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
