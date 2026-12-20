import {
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coins,
  Crown,
  FlipVertical,
  LogOut,
  MessageCircle,
  Send,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatDuration } from '../game/config';
import type { CustomCharacterConfig } from '../game/customCharacter';
import type {
  DonutTeam,
  MultiplayerMatchResult,
  MultiplayerSnapshot,
  PasaPichaLineId,
  RoomChatMessage,
} from '../game/multiplayerTypes';
import { CastAvatar } from './CastAvatar';
import { FloatingJoystick } from './TouchControls';

interface MiniGameOverlayProps {
  snapshot: MultiplayerSnapshot;
  localUid: string;
  chatMessages: RoomChatMessage[];
  matchResult: MultiplayerMatchResult | null;
  donutFlipped: boolean;
  equippedSkins?: Record<string, string>;
  customCharacters?: CustomCharacterConfig[];
  muted?: boolean;
  isSinglePlayer?: boolean;
  showTouchPad?: boolean;
  cameraFollow?: boolean;
  onToggleMute?: () => void;
  onToggleDonutFlip: () => void;
  onToggleCameraFollow?: () => void;
  onSwitchLine: (lineId: PasaPichaLineId) => void;
  onJoystick: (dx: number, dy: number) => void;
  onSprintChange: (held: boolean) => void;
  onSendChat: (text: string) => void;
  onReturnToLobby: () => void;
  onStartAgain: () => void;
  onLeaveRoom: () => void;
}

const LINE_LABELS: Record<PasaPichaLineId, { short: string; name: string; axis: 'h' | 'v' }> = {
  line1: { short: 'L1', name: 'Line 1', axis: 'h' },
  line2: { short: 'L2', name: 'Line 2', axis: 'h' },
  center: { short: 'CTR', name: 'Center', axis: 'v' },
};

export function MiniGameOverlay({
  snapshot,
  localUid,
  chatMessages,
  matchResult,
  donutFlipped,
  equippedSkins = {},
  customCharacters = [],
  muted = false,
  isSinglePlayer = false,
  showTouchPad = false,
  cameraFollow = true,
  onToggleMute,
  onToggleDonutFlip,
  onToggleCameraFollow,
  onSwitchLine,
  onJoystick,
  onSprintChange,
  onSendChat,
  onReturnToLobby,
  onStartAgain,
  onLeaveRoom,
}: MiniGameOverlayProps) {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [hasUnreadChat, setHasUnreadChat] = useState(false);
  const [sprintHeld, setSprintHeld] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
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

  const isHost = snapshot.hostUid === localUid;
  const pp = snapshot.pasaPicha;
  const dd = snapshot.doweeDonut;

  const localPpUnit = pp?.units.find((u) => u.controllerUid === localUid) ?? null;
  const isDefender = localPpUnit?.team === 'defender';
  const isRunner = localPpUnit?.team === 'runner';
  const defenderLineId: PasaPichaLineId = localPpUnit?.lineId ?? 'line1';
  const defenderAxis = LINE_LABELS[defenderLineId].axis;

  const myDonutTeam: DonutTeam | null = dd
    ? dd.chocoRoster.some((r) => r.uid === localUid)
      ? 'choco'
      : dd.strawberryRoster.some((r) => r.uid === localUid)
        ? 'strawberry'
        : null
    : null;
  const isMyDonutTurn = Boolean(dd && dd.activePlayerUid === localUid);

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

  const holdAxis = (dx: number, dy: number) => onJoystick(dx, dy);
  const releaseAxis = () => onJoystick(0, 0);

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between pl-[max(0.65rem,env(safe-area-inset-left))] pr-[max(0.65rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] select-none">
      {/* Top Floating HUD — Timer & Turn moved to TOP-RIGHT so center banner is 100% clear! */}
      <div className="relative z-30 flex items-start justify-between gap-2">
        {/* Top-Left: Scoreboard + Room Code + Multiplayer Chat Drawer */}
        <div className="pointer-events-auto flex flex-col gap-1.5 items-start">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="px-2.5 py-1 rounded-2xl bg-[#FFF9EE]/95 border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#D92654]" />
              <span className="font-display text-xs font-bold text-[#2B1B12]">
                {isSinglePlayer ? 'SOLO' : snapshot.code}
              </span>
            </div>

            {snapshot.mode === 'pasa_picha' && pp && (
              <div className="px-2.5 py-1 rounded-2xl bg-[#2B1B12]/90 border-2 border-[#FFF9EE]/80 text-xs font-extrabold text-white shadow-[0_3px_0_#2B1B12]">
                <span className="text-[#60A5FA]">RUN {pp.runnersScore}</span>
                <span className="mx-1.5 text-[#94A3B8]">-</span>
                <span className="text-[#F87171]">DEF {pp.defendersScore}</span>
              </div>
            )}

            {snapshot.mode === 'dowee_donut' && dd && (
              <div className="px-2.5 py-1 rounded-2xl bg-[#2B1B12]/90 border-2 border-[#FFF9EE]/80 text-xs font-extrabold text-white shadow-[0_3px_0_#2B1B12]">
                <span className="text-[#FBBF24]">CHOCO {dd.chocoScore}</span>
                <span className="mx-1.5 text-[#94A3B8]">-</span>
                <span className="text-[#F9A8D4]">STRAW {dd.strawberryScore}</span>
              </div>
            )}
          </div>

          {/* Left side kept clean for scores & Dowee Donut Strawberry roster */}
        </div>

        {/* Top-Right: Flip + Timer directly beside Audio/Mute + Exit + Right-side Chat Drawer */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            {snapshot.mode === 'pasa_picha' && onToggleCameraFollow && (
              <button
                type="button"
                onClick={onToggleCameraFollow}
                title={cameraFollow ? 'Camera: Follow Player (tap for full view)' : 'Camera: Full View (tap to follow player)'}
                aria-label="Toggle camera follow"
                className={`p-2 rounded-full bg-transparent lg:bg-[#FFF9EE]/90 border-0 lg:border-2 lg:border-[#2B1B12] shadow-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] cursor-pointer ${cameraFollow ? 'text-[#FDE68A] lg:text-[#D97706]' : 'text-[#FFF9EE] lg:text-[#2B1B12]'
                  }`}
              >
                <Camera className="w-5 h-5 lg:w-4 lg:h-4" />
              </button>
            )}

            {snapshot.mode === 'dowee_donut' && (
              <button
                type="button"
                onClick={onToggleDonutFlip}
                title="Flip Board POV"
                className="p-2 rounded-full bg-transparent lg:bg-[#FFF9EE]/90 border-0 lg:border-2 lg:border-[#2B1B12] text-[#FFF9EE] lg:text-[#2B1B12] shadow-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] cursor-pointer"
              >
                <FlipVertical className="w-5 h-5 lg:w-4 lg:h-4" />
              </button>
            )}

            <div
              aria-label="Time remaining"
              className={`inline-flex items-center justify-center h-7 sm:h-8 px-2.5 sm:px-3 rounded-full border-[1.5px] sm:border-2 font-display text-[12px] sm:text-sm leading-none font-bold tabular-nums whitespace-nowrap shadow-sm ${snapshot.timeLeft <= 20
                ? 'bg-[#FEE2E2]/95 border-[#DC2626] text-[#B91C1C]'
                : 'bg-[#FFF9EE]/95 border-[#2B1B12] text-[#2B1B12]'
                }`}
            >
              {formatDuration(snapshot.timeLeft)}
            </div>

            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                title={muted ? 'Unmute audio' : 'Mute audio'}
                className="p-2 rounded-full bg-transparent lg:bg-[#FFF9EE]/90 border-0 lg:border-2 lg:border-[#2B1B12] text-[#FFF9EE] lg:text-[#2B1B12] shadow-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-5 h-5 lg:w-4 lg:h-4 text-[#FCA5A5] lg:text-[#DC2626]" />
                ) : (
                  <Volume2 className="w-5 h-5 lg:w-4 lg:h-4" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setConfirmExitOpen(true)}
              title={isSinglePlayer ? 'Exit to Menu' : 'Exit Room'}
              aria-label={isSinglePlayer ? 'Exit to Menu' : 'Exit Room'}
              className="p-2 rounded-full bg-transparent lg:bg-[#FEE2E2]/95 border-0 lg:border-2 lg:border-[#2B1B12] text-[#FECACA] lg:text-[#991B1B] shadow-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] cursor-pointer"
            >
              <LogOut className="w-5 h-5 lg:w-4 lg:h-4" />
            </button>
          </div>

          {!isSinglePlayer && (
            <div className="flex flex-col items-end gap-1.5">
              <button
                type="button"
                onClick={handleToggleChat}
                aria-label={chatOpen ? 'Hide chat' : 'Open chat'}
                title={chatOpen ? 'Hide chat' : 'Open chat'}
                className={`relative p-2 rounded-full bg-[#221710]/50 lg:bg-[#FFF9EE]/90 border border-white/25 lg:border-2 lg:border-[#2B1B12] shadow-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] cursor-pointer transition-transform active:scale-95 ${chatOpen ? 'text-[#FDE68A] lg:text-[#D92654]' : 'text-[#FFF9EE] lg:text-[#244EC2]'
                  }`}
              >
                <MessageCircle className="w-5 h-5 lg:w-4 lg:h-4" />
                {hasUnreadChat && !chatOpen && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#EF4444] ring-2 ring-white animate-pulse" />
                )}
              </button>

              {chatOpen && (
                <div className="w-60 sm:w-72 rounded-2xl bg-[#221710]/90 backdrop-blur-[6px] border border-white/25 p-2.5 text-white flex flex-col gap-1.5 shadow-xl animate-pop-in">
                  <div className="max-h-28 sm:max-h-36 overflow-y-auto space-y-1 text-[11px] pr-1">
                    {chatMessages.length === 0 ? (
                      <p className="text-[#E7D5BA]/80 italic">No chat yet...</p>
                    ) : (
                      chatMessages.map((m) => (
                        <div key={m.id} className="leading-snug break-words">
                          <span className="font-extrabold text-[#FDE68A]">{m.senderName}: </span>
                          <span>{m.text}</span>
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
                        if (e.key === 'Escape') setChatOpen(false);
                      }}
                      placeholder="Chat..."
                      className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-white/95 text-[#2B1B12] text-xs font-bold outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Send chat"
                      className="w-7 h-7 rounded-lg bg-[#D92654] text-white flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {snapshot.mode === 'dowee_donut' && dd && (
            <div
              className={`px-3 py-0.5 rounded-full border-2 border-[#2B1B12] text-[10.5px] sm:text-[11px] font-extrabold shadow-sm ${isMyDonutTurn
                ? 'bg-[#FACC15] text-[#2B1B12]'
                : dd.activeTeam === 'choco'
                  ? 'bg-[#5C321A] text-[#FDE68A]'
                  : 'bg-[#EC4899] text-white'
                }`}
            >
              {isMyDonutTurn
                ? `YOUR TURN! (${Math.ceil(dd.turnTimeLeft)}s)`
                : `${dd.activePlayerName}'s Turn (${Math.ceil(dd.turnTimeLeft)}s)`}
            </div>
          )}

          {(pp?.lastEventText || dd?.lastEventText) && snapshot.status === 'playing' && (
            <div className="max-w-[210px] sm:max-w-[260px] px-2.5 py-1 rounded-xl bg-[#2B1B12]/80 text-[#FDE68A] text-[10px] font-extrabold text-right shadow leading-tight">
              {snapshot.mode === 'pasa_picha' ? pp?.lastEventText : dd?.lastEventText}
            </div>
          )}
        </div>
      </div>

      {/* DOWEE DONUT LEFT (TEAM STRAWBERRY) & RIGHT (TEAM CHOCO) PLAYER TURN PROFILES */}
      {snapshot.mode === 'dowee_donut' && dd && snapshot.status === 'playing' && (
        <>
          {/* LEFT: TEAM STRAWBERRY */}
          <div className="pointer-events-none fixed left-[max(0.5rem,env(safe-area-inset-left))] sm:left-[max(0.9rem,env(safe-area-inset-left))] top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2 w-[118px] sm:w-[152px] md:w-[172px]">
            <div className="px-2.5 py-1 rounded-xl bg-[#BE185D]/95 border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] text-center">
              <div className="font-display text-[10px] sm:text-xs font-bold tracking-wide text-white uppercase">
                Strawberry
              </div>
              <div className="text-[9.5px] font-extrabold text-[#FCE7F3] tabular-nums">
                Score: {dd.strawberryScore}
              </div>
            </div>
            {dd.strawberryRoster.map((r, i) => {
              const active =
                dd.activeTeam === 'strawberry' &&
                dd.strawberryTurnIdx % dd.strawberryRoster.length === i;
              const isMe = r.uid === localUid;
              const rosterSkins =
                snapshot.players.find((p) => p.uid === r.uid)?.equippedSkins ?? equippedSkins;
              return (
                <div
                  key={r.uid}
                  className={`relative flex items-center gap-2 p-1.5 sm:p-2 rounded-2xl border-2 transition-all duration-200 ${active
                    ? 'bg-[#FFF9EE] border-[#FACC15] ring-2 ring-[#FACC15]/85 scale-[1.06] shadow-[0_0_18px_rgba(250,204,21,0.85)] opacity-100 z-10'
                    : 'bg-[#4A1230]/78 border-[#F472B6]/70 text-white opacity-72 shadow-md'
                    }`}
                >
                  <div
                    className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl border-2 overflow-hidden shrink-0 flex items-center justify-center ${active
                      ? 'bg-[#FCE7F3] border-[#DB2777]'
                      : 'bg-[#831843]/80 border-[#F472B6]/60'
                      }`}
                  >
                    <CastAvatar
                      characterId={r.characterId}
                      equippedSkins={rosterSkins}
                      customAvatar={r.customAvatar}
                      customCharacters={customCharacters}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`font-display text-[11px] sm:text-xs font-bold leading-tight break-words ${active ? 'text-[#2B1B12]' : 'text-white'
                        }`}
                    >
                      {r.displayName}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1">
                      <span
                        className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${active
                          ? 'bg-[#EC4899] text-white'
                          : 'bg-black/25 text-[#FBCFE8]'
                          }`}
                      >
                        P{i + 1}
                        {isMe ? ' · YOU' : r.isAi ? ' · AI' : ''}
                      </span>
                      {active && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-[#FACC15] text-[#2B1B12] animate-pulse">
                          {Math.ceil(dd.turnTimeLeft)}s
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* RIGHT: TEAM CHOCO */}
          <div className="pointer-events-none fixed right-[max(0.5rem,env(safe-area-inset-right))] sm:right-[max(0.9rem,env(safe-area-inset-right))] top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2 w-[118px] sm:w-[152px] md:w-[172px]">
            <div className="px-2.5 py-1 rounded-xl bg-[#5C321A]/95 border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] text-center">
              <div className="font-display text-[10px] sm:text-xs font-bold tracking-wide text-[#FDE68A] uppercase">
                Team Choco
              </div>
              <div className="text-[9.5px] font-extrabold text-[#FEF3C7] tabular-nums">
                Score: {dd.chocoScore}
              </div>
            </div>
            {dd.chocoRoster.map((r, i) => {
              const active =
                dd.activeTeam === 'choco' &&
                dd.chocoTurnIdx % dd.chocoRoster.length === i;
              const isMe = r.uid === localUid;
              const rosterSkins =
                snapshot.players.find((p) => p.uid === r.uid)?.equippedSkins ?? equippedSkins;
              return (
                <div
                  key={r.uid}
                  className={`relative flex flex-row-reverse items-center gap-2 p-1.5 sm:p-2 rounded-2xl border-2 text-right transition-all duration-200 ${active
                    ? 'bg-[#FFF9EE] border-[#FACC15] ring-2 ring-[#FACC15]/85 scale-[1.06] shadow-[0_0_18px_rgba(250,204,21,0.85)] opacity-100 z-10'
                    : 'bg-[#361D0F]/80 border-[#D97706]/70 text-white opacity-72 shadow-md'
                    }`}
                >
                  <div
                    className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl border-2 overflow-hidden shrink-0 flex items-center justify-center ${active
                      ? 'bg-[#FEF3C7] border-[#B45309]'
                      : 'bg-[#451A03]/80 border-[#D97706]/60'
                      }`}
                  >
                    <CastAvatar
                      characterId={r.characterId}
                      equippedSkins={rosterSkins}
                      customAvatar={r.customAvatar}
                      customCharacters={customCharacters}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`font-display text-[11px] sm:text-xs font-bold leading-tight break-words ${active ? 'text-[#2B1B12]' : 'text-white'
                        }`}
                    >
                      {r.displayName}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center justify-end gap-1">
                      {active && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-[#FACC15] text-[#2B1B12] animate-pulse">
                          {Math.ceil(dd.turnTimeLeft)}s
                        </span>
                      )}
                      <span
                        className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${active
                          ? 'bg-[#78350F] text-[#FDE68A]'
                          : 'bg-black/25 text-[#FDE68A]'
                          }`}
                      >
                        P{i + 1}
                        {isMe ? ' · YOU' : r.isAi ? ' · AI' : ''}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Spacer pushes bottom controls to edges */}
      <div className="flex-1" />

      {snapshot.mode === 'dowee_donut' && dd && snapshot.status === 'playing' && myDonutTeam && (
        <div className="pointer-events-none self-center px-3 py-1 rounded-full bg-[#2B1B12]/78 border border-white/25 text-[10px] font-extrabold text-[#A7F3D0] shadow">
          {donutFlipped ? 'POV: Strawberry Bottom' : 'POV: Choco Bottom'}
        </div>
      )}

      {/* PASA-PICHA BOTTOM CONTROLS — Mobile & Tablet Touch ONLY (matches main Hug game logic!) */}
      {snapshot.mode === 'pasa_picha' && pp && snapshot.status === 'playing' && (
        showTouchPad ? (
          isRunner ? (
            <div
              data-touch-controls="true"
              onContextMenu={(e) => e.preventDefault()}
              className="pointer-events-none absolute inset-0 z-20 select-none"
            >
              {/* Exact same dynamic FloatingJoystick component & physics as main Hug game */}
              <FloatingJoystick onJoystick={onJoystick} />

              {/* Ergonomic Charge → Hold → Release Dash button bottom-right */}
              {(() => {
                const charge = Math.max(0, Math.min(1, localPpUnit?.chargeRatio ?? 0));
                const dashCd = localPpUnit?.dashCooldown ?? 0;
                const isDashing = (localPpUnit?.dashTimer ?? 0) > 0;
                const isCharging = Boolean(localPpUnit?.isCharging) || sprintHeld;
                const isFull = charge >= 0.96;
                const cooling = dashCd > 0 && !isDashing;
                const pct = isDashing
                  ? 100
                  : isCharging
                    ? Math.round(charge * 100)
                    : cooling
                      ? Math.round(Math.max(0, Math.min(100, (1 - dashCd / 0.72) * 100)))
                      : 100;
                const label = isDashing
                  ? 'DASH!'
                  : isFull && isCharging
                    ? 'MAX!'
                    : isCharging
                      ? `${Math.round(charge * 100)}%`
                      : cooling
                        ? 'WAIT'
                        : 'Dash';
                return (
                  <div className="pointer-events-auto absolute right-[max(1rem,env(safe-area-inset-right))] sm:right-[max(1.5rem,env(safe-area-inset-right))] md:right-[max(2rem,env(safe-area-inset-right))] bottom-[max(0.85rem,env(safe-area-inset-bottom))] md:bottom-[max(1.35rem,env(safe-area-inset-bottom))] flex flex-col items-end gap-1.5 touch-none select-none">
                    <div className="w-20 h-2.5 rounded-full bg-[#2B1B12]/75 border border-[#FFF9EE]/85 overflow-hidden shadow">
                      <div
                        className={`h-full transition-all duration-75 ${isDashing || (isFull && isCharging)
                          ? 'bg-[#38BDF8]'
                          : isCharging
                            ? 'bg-[#FACC15]'
                            : cooling
                              ? 'bg-[#94A3B8]'
                              : 'bg-[#34D399]'
                          }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      aria-label="Hold to charge, release to dash"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        setSprintHeld(true);
                        onSprintChange(true);
                      }}
                      onPointerUp={() => {
                        setSprintHeld(false);
                        onSprintChange(false);
                      }}
                      onPointerLeave={() => {
                        setSprintHeld(false);
                        onSprintChange(false);
                      }}
                      onPointerCancel={() => {
                        setSprintHeld(false);
                        onSprintChange(false);
                      }}
                      className={`w-[70px] h-[70px] sm:w-[78px] sm:h-[78px] md:w-[90px] md:h-[90px] rounded-full border-[3px] border-white font-display font-bold text-xs sm:text-sm md:text-base text-white flex flex-col items-center justify-center gap-0.5 touch-none cursor-pointer transition-[transform,box-shadow,background-color] duration-100 ease-out ${isDashing
                        ? 'bg-[#0284C7] scale-105 shadow-[0_0_16px_rgba(56,189,248,0.85)]'
                        : isFull && isCharging
                          ? 'bg-[#0284C7] translate-y-1 scale-95 shadow-[0_0_14px_rgba(56,189,248,0.9)]'
                          : isCharging
                            ? 'bg-[#D97706] translate-y-1 scale-95 shadow-[0_2px_0_#78350F]'
                            : cooling
                              ? 'bg-[#64748B] shadow-[0_4px_0_#334155]'
                              : 'bg-[#059669] shadow-[0_5px_0_#064E3B]'
                        }`}
                    >
                      <Zap className="w-5 h-5 fill-white" />
                      <span className="leading-none">{label}</span>
                    </button>
                  </div>
                );
              })()}
            </div>
          ) : isDefender ? (
            <div className="flex items-end justify-between gap-3 pb-1">
              {/* Defender Arrow Pad bottom-left */}
              <div className="pointer-events-auto flex items-center gap-2">
                {defenderAxis === 'h' ? (
                  <>
                    <button
                      type="button"
                      aria-label="Move Left"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        holdAxis(-1, 0);
                      }}
                      onPointerUp={releaseAxis}
                      onPointerLeave={releaseAxis}
                      onPointerCancel={releaseAxis}
                      className="w-16 h-16 rounded-2xl bg-[#FFF9EE]/92 active:bg-[#FDE047] border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] touch-none cursor-pointer"
                    >
                      <ChevronLeft className="w-9 h-9" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move Right"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        holdAxis(1, 0);
                      }}
                      onPointerUp={releaseAxis}
                      onPointerLeave={releaseAxis}
                      onPointerCancel={releaseAxis}
                      className="w-16 h-16 rounded-2xl bg-[#FFF9EE]/92 active:bg-[#FDE047] border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] touch-none cursor-pointer"
                    >
                      <ChevronRight className="w-9 h-9" />
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      aria-label="Move Up"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        holdAxis(0, -1);
                      }}
                      onPointerUp={releaseAxis}
                      onPointerLeave={releaseAxis}
                      onPointerCancel={releaseAxis}
                      className="w-16 h-14 rounded-2xl bg-[#FFF9EE]/92 active:bg-[#FDE047] border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] touch-none cursor-pointer"
                    >
                      <ChevronUp className="w-9 h-9" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move Down"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        holdAxis(0, 1);
                      }}
                      onPointerUp={releaseAxis}
                      onPointerLeave={releaseAxis}
                      onPointerCancel={releaseAxis}
                      className="w-16 h-14 rounded-2xl bg-[#FFF9EE]/92 active:bg-[#FDE047] border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] touch-none cursor-pointer"
                    >
                      <ChevronDown className="w-9 h-9" />
                    </button>
                  </div>
                )}
              </div>

              {/* Defender Sprint + Switch Line Buttons bottom-right */}
              <div className="pointer-events-auto flex items-end gap-2.5">
                <div className="flex flex-col items-center gap-1">
                  {localPpUnit && (
                    <div className="w-16 h-2 rounded-full bg-[#2B1B12]/70 border border-white/60 overflow-hidden">
                      <div
                        className="h-full transition-all duration-75"
                        style={{
                          width: `${Math.max(0, Math.min(100, localPpUnit.stamina))}%`,
                          backgroundColor: localPpUnit.staminaExhausted ? '#EF4444' : '#34D399',
                        }}
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    aria-label="Sprint"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setSprintHeld(true);
                      onSprintChange(true);
                    }}
                    onPointerUp={() => {
                      setSprintHeld(false);
                      onSprintChange(false);
                    }}
                    onPointerLeave={() => {
                      setSprintHeld(false);
                      onSprintChange(false);
                    }}
                    onPointerCancel={() => {
                      setSprintHeld(false);
                      onSprintChange(false);
                    }}
                    className={`w-[60px] h-[60px] sm:w-[68px] sm:h-[68px] rounded-full border-[3px] border-white font-display font-bold text-xs text-white flex flex-col items-center justify-center gap-0.5 touch-none cursor-pointer transition-[transform,box-shadow,background-color] duration-100 ease-out ${sprintHeld
                      ? 'bg-[#047857] translate-y-1 scale-95 shadow-[0_2px_0_#064E3B]'
                      : 'bg-[#059669] shadow-[0_5px_0_#064E3B]'
                      }`}
                  >
                    <Zap className="w-4 h-4 fill-white" />
                    <span>Run</span>
                  </button>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-[#2B1B12]/80 text-[#FDE68A] text-[10px] font-extrabold">
                    Switch Line
                  </span>
                  <div className="flex items-center gap-1.5">
                    {(['line1', 'center', 'line2'] as PasaPichaLineId[]).map((lid) => {
                      const unit = pp.units.find((u) => u.team === 'defender' && u.lineId === lid);
                      const mine = unit?.controllerUid === localUid;
                      const otherHuman = Boolean(unit?.controllerUid && unit.controllerUid !== localUid);
                      return (
                        <button
                          key={lid}
                          type="button"
                          disabled={otherHuman}
                          onClick={() => onSwitchLine(lid)}
                          className={`px-2.5 py-2 rounded-2xl border-[2.5px] font-display text-xs font-bold shadow-[0_3px_0_#2B1B12] transition-all ${mine
                            ? 'bg-[#FACC15] text-[#2B1B12] border-[#2B1B12] -translate-y-0.5 cursor-default'
                            : otherHuman
                              ? 'bg-[#94A3B8]/80 text-white border-[#475569] opacity-60 cursor-not-allowed'
                              : 'bg-[#DC2626] hover:bg-[#B91C1C] text-white border-[#2B1B12] cursor-pointer'
                            }`}
                        >
                          <div>{LINE_LABELS[lid].short}</div>
                          <div className="text-[9px] font-extrabold opacity-90">
                            {mine ? 'YOU' : unit?.isAi ? 'AI' : unit?.controllerName.slice(0, 5)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : null
        ) : (
          /* Desktop Keyboard Hint + Live Charge Dash Gauge ONLY (no touch buttons or joystick on desktop!) */
          <div className="pointer-events-none self-end flex items-center gap-2.5 px-3 py-1 rounded-full bg-[#2B1B12]/78 text-[#FFF9EE]/95 text-[10.5px] font-extrabold shadow">
            {isRunner && (() => {
              const charge = Math.max(0, Math.min(1, localPpUnit?.chargeRatio ?? 0));
              const dashCd = localPpUnit?.dashCooldown ?? 0;
              const isDashing = (localPpUnit?.dashTimer ?? 0) > 0;
              const isCharging = Boolean(localPpUnit?.isCharging);
              const pct = isDashing
                ? 100
                : isCharging
                  ? Math.round(charge * 100)
                  : dashCd > 0
                    ? Math.round(Math.max(0, Math.min(100, (1 - dashCd / 0.72) * 100)))
                    : 100;
              return (
                <div className="flex items-center gap-1.5">
                  <Zap
                    className={`w-3.5 h-3.5 ${isDashing || charge >= 0.96
                      ? 'text-[#38BDF8] fill-[#38BDF8]'
                      : isCharging
                        ? 'text-[#FACC15] fill-[#FACC15]'
                        : dashCd > 0
                          ? 'text-[#94A3B8]'
                          : 'text-[#34D399] fill-[#34D399]'
                      }`}
                  />
                  <div className="w-20 h-2 rounded-full bg-[#1C120C] border border-white/40 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-75 ${isDashing || charge >= 0.96
                        ? 'bg-[#38BDF8]'
                        : isCharging
                          ? 'bg-[#FACC15]'
                          : dashCd > 0
                            ? 'bg-[#94A3B8]'
                            : 'bg-[#34D399]'
                        }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })()}
            <span>
              {isDefender
                ? `Move: ${defenderAxis === 'h' ? 'A / D or ← / →' : 'W / S or ↑ / ↓'} · Sprint: Hold Left Click / Shift · Switch: 1 (L1) · 2 (CTR) · 3 (L2)`
                : 'Move: WASD / Arrows · Charge Dash: Hold & Release Left Click (or Shift / Space)'}
            </span>
          </div>
        )
      )}

      {/* END-OF-MATCH SCOREBOARD */}
      {snapshot.status === 'ended' && matchResult && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] py-2 bg-[#221710]/70 backdrop-blur-[2px]">
          <div className="max-w-lg w-full max-h-[94dvh] overflow-y-auto rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12] p-4 sm:p-5 animate-pop-in">
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] border-2 border-[#D97706] text-xs font-extrabold text-[#92400E] mb-2">
                <Trophy className="w-4 h-4" />
                <span>Activity Complete</span>
              </div>
              <h3 className="font-display text-2xl font-bold text-[#2B1B12]">
                {matchResult.headline}
              </h3>
              <p className="mt-1 text-xs sm:text-sm font-bold text-[#6E513E]">
                {matchResult.summary}
              </p>
            </div>

            <div className="mt-4 max-h-56 overflow-y-auto space-y-1.5 pr-1">
              {matchResult.players.map((p) => {
                const matchPlayer = snapshot.players.find((sp) => sp.uid === p.uid);
                return (
                  <div
                    key={p.uid}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2 ${p.uid === localUid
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
                        className="w-8 h-8 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 font-display text-sm font-bold text-[#2B1B12] truncate">
                          {p.won && <Crown className="w-3.5 h-3.5 text-[#D97706] shrink-0" />}
                          <span className="truncate">{p.displayName}</span>
                        </div>
                        <div className="text-[10px] font-bold text-[#6E513E]">
                          {p.role === 'pp_defender'
                            ? `Defender · Tags ${p.tags}`
                            : p.role === 'pp_runner'
                              ? `Runner · Points ${p.hugs}`
                              : p.role === 'donut_choco'
                                ? `Team Choco · Caps ${p.tags}`
                                : `Team Strawberry · Caps ${p.tags}`}
                        </div>
                      </div>
                    </div>
                    {!isSinglePlayer && (
                      <div className="inline-flex items-center gap-1 font-display text-sm font-bold text-[#D97706] shrink-0">
                        <Coins className="w-4 h-4" />
                        <span>+{p.coinsEarned}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {isHost ? (
                <>
                  <button
                    type="button"
                    onClick={onStartAgain}
                    className="px-5 py-2.5 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer"
                  >
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={onReturnToLobby}
                    className="px-5 py-2.5 rounded-2xl bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#2B1B12] font-display font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer"
                  >
                    {isSinglePlayer ? 'Change Setup' : 'Return to Lobby'}
                  </button>
                </>
              ) : (
                <p className="text-xs font-extrabold text-[#6E513E]">
                  Waiting for Host to restart or return to Lobby...
                </p>
              )}
              <button
                type="button"
                onClick={onLeaveRoom}
                className="px-4 py-2.5 rounded-2xl bg-[#FFF9EE] hover:bg-[#FEE2E2] text-[#991B1B] font-display font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer"
              >
                {isSinglePlayer ? 'Menu' : 'Leave'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXIT CONFIRMATION MODAL */}
      {confirmExitOpen && (
        <div
          onClick={() => setConfirmExitOpen(false)}
          className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#221710]/70 backdrop-blur-[2px] animate-backdrop-in"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="minigame-exit-confirm-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12] p-5 text-center animate-pop-in"
          >
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#FEE2E2] border-2 border-[#2B1B12] flex items-center justify-center text-[#DC2626] mb-3">
              <LogOut className="w-6 h-6" />
            </div>
            <h3
              id="minigame-exit-confirm-title"
              className="font-display text-xl sm:text-2xl font-bold text-[#2B1B12]"
            >
              Are you sure you want to exit?
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm font-bold text-[#6E513E]">
              {isSinglePlayer
                ? 'Your current match progress will end and return to the menu.'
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
