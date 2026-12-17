import {
  Check,
  Clock,
  Coins,
  Gamepad2,
  Pause,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { applyEquippedSkinToProfile, formatDuration, HOUSEMATE_PROFILES } from '../game/config';
import type { HudSnapshot } from '../game/types';
import { HousematePortrait } from './CharacterAvatar';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  equippedSkins?: Record<string, string>;
  gamepadConnected?: boolean;
  onToggleMute: () => void;
  onPause: () => void;
}

export function GameHud({ hud, muted, equippedSkins, gamepadConnected, onToggleMute, onPause }: GameHudProps) {
  const isUrgent = hud.timeLeft <= 10 && hud.phase === 'PLAYING';
  const isFrozen = hud.timeFreezeTimer > 0;
  const huggedSet = new Set(hud.huggedIds);
  const deployedProfiles = hud.deployedIds
    .map((id) => HOUSEMATE_PROFILES.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => applyEquippedSkinToProfile(p, equippedSkins));

  const staminaWidth = Math.max(0, Math.min(58, (hud.stamina / 100) * 58));
  const staminaColor = hud.turboActive
    ? '#FBBF24'
    : hud.staminaExhausted
      ? '#F87171'
      : '#34D399';

  const displayTime = formatDuration(hud.timeLeft);

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] flex items-start justify-between gap-2 text-[#FFF8EA]">
      {/* Top-Left: Floating Housemate Portraits (no background bar, no heart 0/10 counter) */}
      <div
        className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 flex-wrap max-w-[54vw] sm:max-w-[58vw] drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
        aria-label={`Hugged ${hud.huggedCount} of ${hud.totalHousemates} housemates`}
      >
        {deployedProfiles.map((profile) => {
          const isHugged = huggedSet.has(profile.id);
          const isGehlee = profile.id === 'gehlee';
          return (
            <div
              key={profile.id}
              title={isHugged ? `${profile.name} — hugged` : profile.name}
              className={`relative transition-transform duration-200 ${isHugged
                ? isGehlee
                  ? 'scale-110 opacity-100 drop-shadow-[0_0_8px_rgba(245,158,11,0.95)]'
                  : 'scale-105 opacity-100'
                : isGehlee
                  ? 'opacity-95'
                  : 'opacity-70'
                }`}
            >
              <HousematePortrait
                profile={profile}
                hugged={isHugged}
                goldOutline={isGehlee}
                className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8"
              />
              {isHugged && (
                <span
                  className={`animate-pop-in absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center ${isGehlee
                    ? 'bg-[#D97706] border-[#FEF08A]'
                    : 'bg-[#E83663] border-[#2B1B12]'
                    }`}
                  aria-hidden="true"
                >
                  <Check className="w-2.5 h-2.5 text-white stroke-[3.5]" />
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Top-Right: Compact floating Timer, Coins, Active Power-Ups, Stamina, Mute & Pause */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Round Coins */}
          <div
            className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#221710]/68 backdrop-blur-[4px] border border-[#F59E0B]/40 text-xs sm:text-sm font-extrabold tabular-nums text-[#FDE68A] shadow-sm"
            aria-label={`Round coins ${hud.roundCoins}`}
          >
            <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FBBF24] shrink-0" aria-hidden="true" />
            <span>{hud.roundCoins >= 0 ? `+${hud.roundCoins}` : hud.roundCoins}</span>
          </div>

          {/* Compact Corner Timer */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl backdrop-blur-[4px] border shadow-sm whitespace-nowrap ${isFrozen
              ? 'bg-[#0C4A6E]/80 border-[#38BDF8] text-[#E0F2FE]'
              : isUrgent
                ? 'bg-[#881337]/82 border-[#FDA4AF] text-[#FFE4E6]'
                : 'bg-[#221710]/68 border-[#FFF8EA]/20 text-[#FFF8EA]'
              }`}
          >
            {isFrozen ? (
              <Snowflake className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#7DD3FC] shrink-0" aria-hidden="true" />
            ) : (
              <Clock
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${isUrgent ? 'text-[#FDA4AF]' : hud.turboActive ? 'text-[#FBBF24]' : 'text-[#93C5FD]'
                  }`}
                aria-hidden="true"
              />
            )}
            <span className="font-display text-base sm:text-lg font-bold tabular-nums leading-none">
              {displayTime}
            </span>
          </div>

          {/* Sprint Stamina (Desktop/Tablet) */}
          <div
            className="hidden md:flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-[#221710]/68 backdrop-blur-[4px] border border-[#FFF8EA]/18"
            aria-label={`Sprint energy ${Math.round(hud.stamina)} percent`}
          >
            <Zap
              className={`w-3.5 h-3.5 shrink-0 ${hud.turboActive
                ? 'text-[#FBBF24] fill-[#FBBF24]'
                : hud.staminaExhausted
                  ? 'text-[#F87171]'
                  : 'text-[#6EE7B7]'
                }`}
              aria-hidden="true"
            />
            <svg width="60" height="9" viewBox="0 0 60 9" aria-hidden="true">
              <rect x="0" y="0.5" width="60" height="8" rx="4" fill="#1C130E" stroke="#5A402E" strokeWidth="1.2" />
              <rect x="1" y="1.5" width={staminaWidth} height="6" rx="3" fill={staminaColor} />
            </svg>
          </div>

          {gamepadConnected && (
            <div
              className="w-10 h-10 rounded-xl bg-[#221710]/72 backdrop-blur-[4px] border border-[#34D399]/50 flex items-center justify-center text-[#6EE7B7]"
              aria-label="Controller connected"
              title="Controller connected"
            >
              <Gamepad2 className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </div>
          )}

          {/* Mute & Pause */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="ui-icon-btn w-10 h-10 rounded-xl bg-[#221710]/72 hover:bg-[#3A281C]/90 backdrop-blur-[4px] border border-[#FFF8EA]/25 flex items-center justify-center text-[#FFF8EA] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBBF24]"
          >
            {muted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          {hud.phase === 'PLAYING' && (
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="ui-icon-btn w-10 h-10 rounded-xl bg-[#221710]/72 hover:bg-[#3A281C]/90 backdrop-blur-[4px] border border-[#FFF8EA]/25 flex items-center justify-center text-[#FFF8EA] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBBF24]"
            >
              <Pause className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}
        </div>

        {/* Active rare power-ups & live Jeo/Room indicator */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 text-[11px] font-extrabold tabular-nums">
          {hud.calmTimer > 0 && (
            <span className="animate-card-in inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#EA580C]/90 border border-[#FED7AA] text-white shadow-sm">
              🍕 Calm {Math.ceil(hud.calmTimer)}s
            </span>
          )}
          {hud.invisibleTimer > 0 && (
            <span className="animate-card-in inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#7C3AED]/90 border border-[#DDD6FE] text-white shadow-sm">
              🍩 Ghost {Math.ceil(hud.invisibleTimer)}s
            </span>
          )}
          {hud.timeFreezeTimer > 0 && (
            <span className="animate-card-in inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#0284C7]/90 border border-[#BAE6FD] text-white shadow-sm">
              🧊 Freeze {Math.ceil(hud.timeFreezeTimer)}s
            </span>
          )}
          {hud.turboActive && (
            <span className="animate-card-in inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#D97706]/90 border border-[#FDE68A] text-white shadow-sm">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              Boost
            </span>
          )}
          {(hud.stunned || hud.jeoAlert) && (
            <span className="animate-card-in inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#991B1B]/90 border border-[#FCA5A5] text-[#FEE2E2] shadow-sm">
              <ShieldAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
              {hud.stunned ? 'Bonked!' : 'Jeo Alert'}
            </span>
          )}
          {!hud.stunned && !hud.jeoAlert && (
            <span className="hidden sm:inline px-2 py-0.5 rounded-lg bg-[#221710]/55 text-[#FDE68A]/90 drop-shadow-sm transition-all duration-200">
              {hud.currentRoom}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
