import {
  Check,
  Clock,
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
import { BagItemIcon } from './SagaBoosterIcons';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  equippedSkins?: Record<string, string>;
  gamepadConnected?: boolean;
  hideSummonSheaButton?: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onSummonShea?: () => void;
}

export function GameHud({
  hud,
  muted,
  equippedSkins,
  gamepadConnected,
  hideSummonSheaButton = false,
  onToggleMute,
  onPause,
  onSummonShea,
}: GameHudProps) {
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
  const kuyaEvent = hud.kuyaEvent;

  return (
    <>
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] flex items-start justify-between gap-2 text-[#FFF8EA]">
      {/* Top-Left: Floating Housemate Portraits + Emote Wheel */}
      <div className="pointer-events-auto flex flex-col items-start gap-1.5 max-w-[54vw] sm:max-w-[58vw]">
        <div
          className="flex items-center gap-1 sm:gap-1.5 flex-wrap drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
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
      </div>

      {/* Top-Right: Compact floating Timer, Coins, Active Power-Ups, Stamina, Mute & Pause */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Round Coins — comic medallion style matching CoinBadge */}
          <div
            className="flex items-center gap-1 px-2 py-1 rounded-2xl bg-gradient-to-b from-[#FFF3C4] to-[#FDE68A] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] text-xs sm:text-sm font-display font-bold tabular-nums text-[#78350F]"
            aria-label={`Round coins ${hud.roundCoins}`}
          >
            <span
              className="w-4 h-4 rounded-full bg-gradient-to-br from-[#FACC15] via-[#F59E0B] to-[#D97706] border-[1.5px] border-[#2B1B12] flex items-center justify-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.75)] shrink-0 text-[9px] font-display font-bold text-[#451A03] leading-none"
              aria-hidden="true"
            >
              ¢
            </span>
            <span className="leading-none">{hud.roundCoins >= 0 ? `+${hud.roundCoins}` : hud.roundCoins}</span>
          </div>

          {/* Compact Corner Timer */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-2xl border-2 shadow-[0_3px_0_#2B1B12] whitespace-nowrap font-display ${isFrozen
              ? 'bg-[#E0F2FE] border-[#0284C7] text-[#075985]'
              : isUrgent
                ? 'bg-[#FECACA] border-[#DC2626] text-[#991B1B]'
                : 'bg-[#FFF9EE] border-[#2B1B12] text-[#2B1B12]'
              }`}
          >
            {isFrozen ? (
              <Snowflake className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
            ) : (
              <Clock
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${isUrgent ? 'text-[#DC2626]' : hud.turboActive ? 'text-[#D97706]' : 'text-[#244EC2]'
                  }`}
                aria-hidden="true"
              />
            )}
            <span className="text-base sm:text-lg font-bold tabular-nums leading-none">
              {displayTime}
            </span>
          </div>

          {/* Sprint Stamina (Desktop/Tablet) */}
          <div
            className="hidden md:flex items-center gap-1.5 px-2 py-1.5 rounded-2xl bg-[#FFF9EE] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12]"
            aria-label={`Sprint energy ${Math.round(hud.stamina)} percent`}
          >
            <Zap
              className={`w-3.5 h-3.5 shrink-0 ${hud.turboActive
                ? 'text-[#D97706] fill-[#FBBF24]'
                : hud.staminaExhausted
                  ? 'text-[#DC2626]'
                  : 'text-[#059669]'
                }`}
              aria-hidden="true"
            />
            <svg width="60" height="9" viewBox="0 0 60 9" aria-hidden="true">
              <rect x="0" y="0.5" width="60" height="8" rx="4" fill="#F3E5CA" stroke="#2B1B12" strokeWidth="1.2" />
              <rect x="1" y="1.5" width={staminaWidth} height="6" rx="3" fill={staminaColor} />
            </svg>
          </div>

          {gamepadConnected && (
            <div
              className="w-10 h-10 rounded-xl bg-[#FFF9EE] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center text-[#059669]"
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
            className="ui-icon-btn w-10 h-10 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706]"
          >
            {muted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          {hud.phase === 'PLAYING' && (
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="ui-icon-btn w-10 h-10 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706]"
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
          {(hud.shieldCharges ?? 0) > 0 && (
            <span className="animate-card-in inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#D97706]/95 border border-[#FDE68A] text-white shadow-sm">
              🛡️ Shield ×{hud.shieldCharges}
            </span>
          )}
          {(hud.sheaDistractTimer ?? 0) > 0 && (
            <span className="animate-card-in inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#EC4899]/95 border border-[#FBCFE8] text-white shadow-sm">
              👑 Shea · {hud.sheaDistractTimer}s
            </span>
          )}
          {hud.turboActive && (
            <span className="animate-card-in inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#D97706]/90 border border-[#FDE68A] text-white shadow-sm">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              Boost
            </span>
          )}
          {hud.role === 'jeo' ? (
            <span className="animate-card-in inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#1D4ED8]/90 border border-[#BFDBFE] text-white shadow-sm">
              <ShieldAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
              Protect · {hud.jeoHits} bonk{hud.jeoHits === 1 ? '' : 's'}
            </span>
          ) : (
            (hud.stunned || hud.jeoAlert) && (
              <span className="animate-card-in inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#991B1B]/90 border border-[#FCA5A5] text-[#FEE2E2] shadow-sm">
                <ShieldAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
                {hud.stunned ? 'Bonked!' : 'Jeo Alert'}
              </span>
            )
          )}
          {!hud.stunned && !hud.jeoAlert && (
            <span className="hidden sm:inline px-2 py-0.5 rounded-lg bg-[#FFF9EE]/90 border border-[#2B1B12] text-[#2B1B12] font-display font-bold drop-shadow-sm transition-all duration-200">
              {hud.currentRoom}
            </span>
          )}
        </div>
      </div>
    </header>

      {/* Kuya Surprise Event — Frameless Large Display Text (no card background, no subtext) */}
      {kuyaEvent && hud.phase === 'PLAYING' && (
        <div className="pointer-events-none fixed left-1/2 -translate-x-1/2 top-[3.1rem] sm:top-[3.6rem] z-20 px-3 max-w-[95vw] text-center">
          <div className="animate-pop-in inline-flex items-baseline justify-center gap-2.5 sm:gap-3">
            <span
              className={`font-display text-2xl sm:text-4xl font-bold tracking-wide whitespace-nowrap title-stroke drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)] ${
                kuyaEvent.kind === 'brownout'
                  ? 'text-[#FDE68A]'
                  : kuyaEvent.kind === 'golden_hour'
                    ? 'text-[#FEF08A]'
                    : kuyaEvent.phase === 'active'
                      ? 'text-[#7DD3FC]'
                      : 'text-[#FDBA74]'
              }`}
            >
              {kuyaEvent.title}
            </span>
            <span className="font-display text-xl sm:text-3xl font-bold tabular-nums text-white title-stroke drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)] shrink-0">
              {Math.ceil(kuyaEvent.timer)}s
            </span>
          </div>
        </div>
      )}

      {/* Summon Shea Click-to-Trigger Button (PC [1 / E]; mobile moves icon-only above Hug button) */}
      {!hideSummonSheaButton && hud.phase === 'PLAYING' && hud.role !== 'jeo' && (hud.summonSheaCharges ?? 0) > 0 && onSummonShea && (
        <div className="pointer-events-auto fixed left-[max(0.75rem,env(safe-area-inset-left))] sm:left-[max(1.25rem,env(safe-area-inset-left))] top-[4.4rem] sm:top-[4.8rem] z-20">
          <button
            type="button"
            onClick={onSummonShea}
            aria-label="Summon Shea to distract Jeo for 30 seconds"
            title="Summon Shea (Key 1 or E)"
            className="ui-btn h-11 sm:h-12 pl-2 pr-3 rounded-2xl bg-gradient-to-b from-[#FCE7F3] to-[#FBCFE8] hover:brightness-105 border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center gap-1.5 text-[#831843] cursor-pointer active:translate-y-0.5 animate-pop-in"
          >
            <BagItemIcon id="summon_shea" className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
            <div className="flex flex-col items-start leading-none">
              <span className="font-display text-xs sm:text-sm font-black">Summon Shea</span>
              <span className="text-[9.5px] font-extrabold text-[#BE185D] mt-0.5">
                30s · [1 / E]
              </span>
            </div>
          </button>
        </div>
      )}
    </>
  );
}
