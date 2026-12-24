import { ArrowRight, Coins, Crown, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SHOP_SKINS, SKIN_RARITY_META } from '../game/config';
import type { CustomCharacterConfig } from '../game/customCharacter';
import { HouseRenderer } from '../game/renderer';
import { sound } from '../game/sound';
import type { AchievementTier } from '../game/types';
import { BadgeCrest } from './BadgeCrest';
import { ALL_PLAYABLE_CAST } from './CastAvatar';
import { CharacterPovCanvas } from './CharacterPreviewModal';

interface ConfessionRewardModalProps {
  rewards: AchievementTier[];
  playerName: string;
  characterId?: string;
  customAvatar?: CustomCharacterConfig;
  equippedSkins?: Record<string, string>;
  ronnieSkinId?: string;
  onCompleteClaim: (claimedTiers: AchievementTier[]) => void;
}

const RONNIE_QUOTES = [
  'I like hugging!',
  'Para sa bahay, Kuya!',
  'Hug time ulit mamaya!',
  'Thank you po, Kuya!',
];

const JEO_QUOTES = [
  'Malinis na ang bahay, Kuya!',
  'Congrats sa achievement, housemate!',
  'Bawal pasaway sa sala ha!',
  'Thank you po, Kuya!',
];

const GEHLEE_QUOTES = [
  'Hi! Ready na sa Confession Room!',
  'Super proud sa’yo si Kuya!',
  'Smile muna tayo sa camera!',
  'Para sa bahay, fighting!',
];

function getHousemateQuotes(characterId: string, charName: string): string[] {
  if (characterId === 'ronnie') return RONNIE_QUOTES;
  if (characterId === 'jeo') return JEO_QUOTES;
  if (characterId === 'gehlee') return GEHLEE_QUOTES;
  return [
    `Hi from ${charName}!`,
    'Thank you po, Kuya!',
    'Congrats sa bagong reward!',
    'Para sa bahay natin!',
  ];
}

function ConfessionHousemateCanvas({
  characterId,
  skinId,
  customAvatar,
  charName,
  onTap,
}: {
  characterId: string;
  skinId?: string;
  customAvatar?: CustomCharacterConfig;
  charName: string;
  onTap: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<HouseRenderer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!rendererRef.current) {
      rendererRef.current = new HouseRenderer();
    }
    const renderer = rendererRef.current;
    const LOGICAL_W = 360;
    const LOGICAL_H = 380;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_W * dpr;
    canvas.height = LOGICAL_H * dpr;

    let rafId = 0;
    const startMs = performance.now();

    const renderFrame = (now: number) => {
      const t = Math.max(0, (now - startMs) / 1000);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Soft warm cushion contact shadow
      ctx.fillStyle = 'rgba(202, 138, 4, 0.42)';
      ctx.beginPath();
      ctx.ellipse(LOGICAL_W / 2, 326, 68, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Draw seated & waving chosen default housemate + skin
      renderer.drawCastChibi(
        ctx,
        characterId,
        LOGICAL_W / 2,
        326,
        'front',
        t,
        false,
        3.25,
        skinId,
        true,
        customAvatar,
      );

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [characterId, skinId, customAvatar]);

  return (
    <canvas
      ref={canvasRef}
      onClick={onTap}
      aria-label={`Tap ${charName} waving on the Confession Room couch`}
      className="w-full h-full block cursor-pointer"
    />
  );
}

function PbbEyeMini({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" fill="none" aria-hidden="true" className={className}>
      <path
        d="M4 20C12 8 24 4 32 4C23 9 20 20 26 30C28 33 30 35 32 36C20 36 10 29 4 20Z"
        fill="#2563EB"
        stroke="#FFF9EE"
        strokeWidth="2"
      />
      <path
        d="M60 20C52 8 40 4 32 4C41 9 44 20 38 30C36 33 34 35 32 36C44 36 54 29 60 20Z"
        fill="#E11D48"
        stroke="#FFF9EE"
        strokeWidth="2"
      />
      <circle cx="32" cy="20" r="8.5" fill="#FACC15" stroke="#FFF9EE" strokeWidth="2" />
      <circle cx="32" cy="20" r="4" fill="#FFFBEB" />
    </svg>
  );
}

export function ConfessionRewardModal({
  rewards,
  playerName,
  characterId = 'ronnie',
  customAvatar,
  equippedSkins,
  ronnieSkinId,
  onCompleteClaim,
}: ConfessionRewardModalProps) {
  const activeCharId = characterId || 'ronnie';
  const activeSkinId =
    equippedSkins?.[activeCharId] ?? (activeCharId === 'ronnie' ? ronnieSkinId : undefined);
  const charMeta = ALL_PLAYABLE_CAST.find((c) => c.id === activeCharId);
  const charName = customAvatar?.name ?? charMeta?.name ?? 'Ronnie';
  const quotes = getHousemateQuotes(activeCharId, charName);
  const isMangKanor = activeSkinId === 'ronnie-mang-kanor';
  const isWhiteJacket = activeSkinId === 'ronnie-can-i-have-a-hug';

  const [beat, setBeat] = useState<'call' | 'room'>('call');
  const [activeIndex, setActiveIndex] = useState(0);
  const [showSpeech, setShowSpeech] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const bubbleTimerRef = useRef<number | null>(null);

  const rewardKey = rewards.map((r) => r.id).join(',');

  useEffect(() => {
    if (rewards.length === 0) return;
    setBeat('call');
    setActiveIndex(0);
    setShowSpeech(false);
    setQuoteIdx(0);
    sound.playPickup();

    const timer = window.setTimeout(() => {
      setBeat('room');
      sound.playVictory();
      setShowSpeech(true);
      bubbleTimerRef.current = window.setTimeout(() => setShowSpeech(false), 2600);
    }, 900);

    return () => {
      window.clearTimeout(timer);
      if (bubbleTimerRef.current !== null) {
        window.clearTimeout(bubbleTimerRef.current);
      }
    };
  }, [rewardKey, rewards.length]);

  if (rewards.length === 0) return null;

  const activeTier = rewards[Math.min(activeIndex, rewards.length - 1)];
  const activeRewardSkin = activeTier.skinRewardId
    ? SHOP_SKINS.find((s) => s.id === activeTier.skinRewardId) ?? null
    : null;
  const activeSkinMeta = activeRewardSkin ? SKIN_RARITY_META[activeRewardSkin.rarity] : null;
  const isLast = activeIndex >= rewards.length - 1;
  const totalBatchCoins = rewards.reduce((sum, t) => sum + t.coinReward, 0);

  const handleEnterRoomNow = () => {
    sound.playVictory();
    setBeat('room');
    setShowSpeech(true);
    if (bubbleTimerRef.current !== null) {
      window.clearTimeout(bubbleTimerRef.current);
    }
    bubbleTimerRef.current = window.setTimeout(() => setShowSpeech(false), 2600);
  };

  const handleTapHousemate = () => {
    sound.playClick();
    if (bubbleTimerRef.current !== null) {
      window.clearTimeout(bubbleTimerRef.current);
    }
    setQuoteIdx((prev) => (prev + 1) % quotes.length);
    setShowSpeech(true);
    bubbleTimerRef.current = window.setTimeout(() => setShowSpeech(false), 2600);
  };

  const handleNextOrClaim = () => {
    sound.playClick();
    if (!isLast) {
      setActiveIndex((prev) => prev + 1);
      sound.playPickup();
      setShowSpeech(true);
      if (bubbleTimerRef.current !== null) {
        window.clearTimeout(bubbleTimerRef.current);
      }
      bubbleTimerRef.current = window.setTimeout(() => setShowSpeech(false), 2200);
    } else {
      onCompleteClaim(rewards);
    }
  };

  const handleClaimAll = () => {
    sound.playVictory();
    onCompleteClaim(rewards);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confession-reward-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120C09] overflow-hidden select-none animate-backdrop-in"
    >
      {beat === 'call' ? (
        <div
          onClick={handleEnterRoomNow}
          className="relative w-full h-full flex flex-col items-center justify-center px-6 text-center cursor-pointer bg-[radial-gradient(circle_at_center,#2B1B12_0%,#120C09_74%)] animate-pop-in"
        >
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#221710] border-[3px] border-[#FBBF24] flex items-center justify-center animate-kuya-eye">
            <PbbEyeMini className="w-16 h-10 sm:w-20 sm:h-12" />
          </div>

          <p className="mt-4 text-xs sm:text-sm font-extrabold uppercase tracking-[0.22em] text-[#FBBF24]">
            PBB House Announcement
          </p>

          <h2
            id="confession-reward-title"
            className="mt-1.5 font-display text-2xl sm:text-4xl font-bold text-[#FFF9EE] leading-tight max-w-xl"
          >
            {playerName}, pumasok ka sa Confession Room!
          </h2>

          <p className="mt-2 text-xs sm:text-sm font-bold text-[#E7D5BA]">
            May reward na inihanda si Kuya para sa iyo...
          </p>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleEnterRoomNow();
            }}
            className="ui-btn mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-base sm:text-lg font-bold border-[2.5px] border-[#FFF9EE] shadow-[0_4px_0_#000000] cursor-pointer whitespace-nowrap"
          >
            <span>Pumasok sa Confession Room</span>
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="relative w-full h-full flex items-center justify-center bg-[#18110C] overflow-hidden">
          {/* Responsive 16:9 Vector Confession Room Stage */}
          <div className="relative w-full h-full max-w-[1280px] max-h-full aspect-video overflow-hidden animate-confession-zoom">
            {/* Interactive Speech Bubble when Default Housemate is tapped */}
            <div
              aria-live="polite"
              className={`pointer-events-none absolute top-[21%] left-[57%] z-30 px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl bg-white text-[#2B1B12] border-[3px] border-[#2B1B12] shadow-[0_5px_0_rgba(0,0,0,0.22)] font-display text-xs sm:text-base font-bold whitespace-nowrap transition-all duration-300 ${
                showSpeech
                  ? 'opacity-100 scale-100 translate-y-0'
                  : 'opacity-0 scale-50 translate-y-3'
              }`}
            >
              <span>{quotes[quoteIdx % quotes.length]}</span>
              <span
                aria-hidden="true"
                className="absolute -bottom-2 left-4 w-3.5 h-3.5 bg-white border-r-[3px] border-b-[3px] border-[#2B1B12] rotate-45"
              />
            </div>

            {/* Clean Animated 2D Vector Confession Room Scene */}
            <svg
              viewBox="0 0 1280 720"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full block"
              aria-label={`Animated Confession Room featuring ${charName} waving on the couch`}
            >
              <defs>
                <pattern id="confessionBanig" width="80" height="80" patternUnits="userSpaceOnUse">
                  <rect width="80" height="80" fill="#c79e6b" />
                  <rect x="0" y="0" width="80" height="36" fill="#d8b282" stroke="#8a6239" strokeWidth="2" />
                  <rect x="0" y="40" width="80" height="36" fill="#b98d59" stroke="#8a6239" strokeWidth="2" />
                  <rect x="0" y="0" width="36" height="80" fill="#cfa470" opacity="0.72" stroke="#8a6239" strokeWidth="2" />
                  <rect x="40" y="0" width="36" height="80" fill="#e2be91" opacity="0.58" stroke="#8a6239" strokeWidth="2" />
                </pattern>
                <radialGradient id="confessionBlueGlow" cx="15%" cy="35%" r="48%">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.75" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="confessionWarmGlow" cx="85%" cy="35%" r="48%">
                  <stop offset="0%" stopColor="#f97316" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="confessionSofaTeal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#9ad0c9" />
                  <stop offset="100%" stopColor="#6faaa3" />
                </linearGradient>
                <linearGradient id="confessionSofaYellow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fde047" />
                  <stop offset="100%" stopColor="#eab308" />
                </linearGradient>
                <linearGradient id="confessionWoodTable" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#b08456" />
                  <stop offset="100%" stopColor="#7c5634" />
                </linearGradient>
              </defs>

              {/* Side Walls */}
              <rect x="0" y="0" width="1280" height="720" fill="#2d1f16" />
              <rect x="0" y="0" width="110" height="580" fill="#1b2654" />
              <rect x="1170" y="0" width="110" height="580" fill="#5e1f14" />

              {/* Woven Bamboo Wall */}
              <g stroke="#4a3118" strokeWidth="4">
                <rect x="110" y="0" width="235" height="500" fill="url(#confessionBanig)" />
                <rect x="345" y="0" width="590" height="500" fill="url(#confessionBanig)" />
                <rect x="935" y="0" width="235" height="500" fill="url(#confessionBanig)" />
              </g>
              <g fill="#d97706" stroke="#4a3118" strokeWidth="2">
                <rect x="339" y="0" width="12" height="500" />
                <rect x="929" y="0" width="12" height="500" />
              </g>

              {/* Ambient Pulsing Lights */}
              <rect x="0" y="0" width="640" height="560" fill="url(#confessionBlueGlow)" className="confession-ambient-blue" />
              <rect x="640" y="0" width="640" height="560" fill="url(#confessionWarmGlow)" className="confession-ambient-warm" />

              {/* Curved Teal & Yellow Confession Sofa */}
              <g stroke="#2b1d14" strokeWidth="5" strokeLinejoin="round">
                <path
                  d="M 30 565 C 30 375, 145 335, 320 335 L 960 335 C 1135 335, 1250 375, 1250 565 L 1250 640 L 30 640 Z"
                  fill="url(#confessionSofaTeal)"
                />
                <path
                  d="M 105 535 C 105 470, 210 465, 330 465 L 950 465 C 1070 465, 1175 470, 1175 535 L 1175 620 L 105 620 Z"
                  fill="url(#confessionSofaYellow)"
                />
                <line x1="450" y1="468" x2="435" y2="618" stroke="#ca8a04" strokeWidth="3" opacity="0.55" />
                <line x1="830" y1="468" x2="845" y2="618" stroke="#ca8a04" strokeWidth="3" opacity="0.55" />
              </g>

              {/* Decorative Pillows */}
              <circle cx="220" cy="405" r="58" fill="#e6dcc8" stroke="#2b1d14" strokeWidth="4" />
              <circle cx="290" cy="415" r="54" fill="#3f7368" stroke="#2b1d14" strokeWidth="4" />
              <circle cx="290" cy="415" r="10" fill="#284d45" />
              <g transform="translate(390, 412)" stroke="#2b1d14" strokeWidth="4">
                <circle cx="0" cy="-34" r="24" fill="#f3cbd2" />
                <circle cx="32" cy="-10" r="24" fill="#f3cbd2" />
                <circle cx="20" cy="28" r="24" fill="#f3cbd2" />
                <circle cx="-20" cy="28" r="24" fill="#f3cbd2" />
                <circle cx="-32" cy="-10" r="24" fill="#f3cbd2" />
                <circle cx="0" cy="0" r="15" fill="#7c4a46" />
              </g>
              <circle cx="510" cy="418" r="52" fill="#4f8376" stroke="#2b1d14" strokeWidth="4" />
              <circle cx="510" cy="418" r="9" fill="#2f544b" />
              <circle cx="770" cy="418" r="52" fill="#e6dcc8" stroke="#2b1d14" strokeWidth="4" />
              <rect
                x="820"
                y="362"
                width="128"
                height="114"
                rx="18"
                fill="#9a7eb8"
                stroke="#2b1d14"
                strokeWidth="4"
                transform="rotate(-4 884 419)"
              />
              <g transform="translate(1025, 415)" stroke="#2b1d14" strokeWidth="4">
                <circle cx="0" cy="-34" r="24" fill="#f3cbd2" />
                <circle cx="32" cy="-10" r="24" fill="#f3cbd2" />
                <circle cx="20" cy="28" r="24" fill="#f3cbd2" />
                <circle cx="-20" cy="28" r="24" fill="#f3cbd2" />
                <circle cx="-32" cy="-10" r="24" fill="#f3cbd2" />
                <circle cx="0" cy="0" r="15" fill="#7c4a46" />
              </g>
              <circle cx="1115" cy="410" r="52" fill="#9cb591" stroke="#2b1d14" strokeWidth="4" />

              {/* ORIGINAL RONNIE CHIBI (Seated & Animated on Confession Couch when Ronnie is Default) */}
              {activeCharId === 'ronnie' && (
                <g
                  onClick={handleTapHousemate}
                  className="cursor-pointer"
                  transform="translate(482, 232) scale(3.15)"
                >
                  <g className="confession-chibi-body">
                    {/* Soft Couch Contact Shadow */}
                    <ellipse cx="50" cy="96" rx="22" ry="4.5" fill="#ca8a04" opacity="0.45" />

                  <g transform="translate(10, 6)">
                    {/* Seated Legs & White Sneakers */}
                    <g transform="translate(27, 72)">
                      <rect x="0" y="0" width="9.5" height="14" rx="4" fill={isWhiteJacket ? '#1F2024' : '#254275'} stroke="#2B1B12" strokeWidth="2.2" />
                      <ellipse cx="4.5" cy="16" rx="7" ry="4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.2" />
                    </g>
                    <g transform="translate(43.5, 72)">
                      <rect x="0" y="0" width="9.5" height="14" rx="4" fill={isWhiteJacket ? '#1F2024' : '#254275'} stroke="#2B1B12" strokeWidth="2.2" />
                      <ellipse cx="5" cy="16" rx="7" ry="4" fill="#FFFFFF" stroke="#2B1B12" strokeWidth="2.2" />
                    </g>

                    {/* Left Resting Arm */}
                    <g transform="translate(25, 53) rotate(18)">
                      <rect
                        x={isWhiteJacket ? '-7.2' : '-6.5'}
                        y="0"
                        width={isWhiteJacket ? '10.2' : '9'}
                        height="16"
                        rx="4.5"
                        fill={isMangKanor ? '#FED7AA' : isWhiteJacket ? '#F8FAFC' : '#1D4ED8'}
                        stroke="#2B1B12"
                        strokeWidth="2.2"
                      />
                      {!isMangKanor && !isWhiteJacket && <rect x="-5.5" y="4.5" width="7" height="4" fill="#60A5FA" />}
                      {isWhiteJacket && (
                        <>
                          <line x1="-6" y1="5.2" x2="2" y2="5.2" stroke="#CBD5E1" strokeWidth="1.3" />
                          <line x1="-6" y1="10.4" x2="2" y2="10.4" stroke="#CBD5E1" strokeWidth="1.3" />
                        </>
                      )}
                      <circle cx="-2" cy="17.5" r="4.3" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2" />
                    </g>

                    {/* Right Animated Waving Arm */}
                    <g transform="translate(55, 53)">
                      <g className="confession-chibi-wave">
                        <g transform="rotate(-118)">
                          <rect
                            x={isWhiteJacket ? '-3' : '-2.5'}
                            y="0"
                            width={isWhiteJacket ? '10.2' : '9'}
                            height="16"
                            rx="4.5"
                            fill={isMangKanor ? '#FED7AA' : isWhiteJacket ? '#F8FAFC' : '#1D4ED8'}
                            stroke="#2B1B12"
                            strokeWidth="2.2"
                          />
                          {!isMangKanor && !isWhiteJacket && <rect x="-1.5" y="4.5" width="7" height="4" fill="#60A5FA" />}
                          {isWhiteJacket && (
                            <>
                              <line x1="-2" y1="5.2" x2="6" y2="5.2" stroke="#CBD5E1" strokeWidth="1.3" />
                              <line x1="-2" y1="10.4" x2="6" y2="10.4" stroke="#CBD5E1" strokeWidth="1.3" />
                            </>
                          )}
                          <circle cx="2" cy="17.5" r="4.3" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2" />
                        </g>
                      </g>
                    </g>

                    {/* Shirtless Mang Kanor Torso, White Puffer Jacket, OR Original Striped Blue Polo */}
                    {isMangKanor ? (
                      <>
                        <rect x="25" y="48" width="30" height="27" rx="6" fill="#FED7AA" />
                        <path d="M25 66 L55 66 L55 69 Q55 75 49 75 L31 75 Q25 75 25 69 Z" fill="#254275" />
                        <rect x="25" y="48" width="30" height="27" rx="6" fill="none" stroke="#2B1B12" strokeWidth="2.6" />
                        <circle cx="32" cy="55.2" r="1.4" fill="#D49A6A" />
                        <circle cx="48" cy="55.2" r="1.4" fill="#D49A6A" />
                        <path d="M29 57.5 Q32 59.5 35 57.5" fill="none" stroke="#D49A6A" strokeWidth="1.5" strokeLinecap="round" />
                        <path d="M45 57.5 Q48 59.5 51 57.5" fill="none" stroke="#D49A6A" strokeWidth="1.5" strokeLinecap="round" />
                        <ellipse cx="40" cy="62.6" rx="1.1" ry="1.4" fill="#D49A6A" />
                      </>
                    ) : isWhiteJacket ? (
                      <>
                        <rect x="23.5" y="48" width="33" height="27" rx="7.5" fill="#F8FAFC" stroke="#2B1B12" strokeWidth="2.6" />
                        <line x1="25.5" y1="56.5" x2="54.5" y2="56.5" stroke="#CBD5E1" strokeWidth="1.6" />
                        <line x1="25.5" y1="64" x2="54.5" y2="64" stroke="#CBD5E1" strokeWidth="1.6" />
                        <line x1="40" y1="53.5" x2="40" y2="74" stroke="#94A3B8" strokeWidth="1.6" />
                        <polygon points="33.5,48 40,55.5 46.5,48" fill="#1F2024" stroke="#2B1B12" strokeWidth="1.6" />
                        <rect x="25.5" y="70.5" width="29" height="4.5" rx="2" fill="#1F2024" stroke="#2B1B12" strokeWidth="1.6" />
                      </>
                    ) : (
                      <>
                        <rect x="25" y="48" width="30" height="27" rx="6" fill="#1D4ED8" stroke="#2B1B12" strokeWidth="2.6" />
                        <rect x="26.5" y="54" width="27" height="4.8" fill="#60A5FA" />
                        <rect x="26.5" y="63.5" width="27" height="4.8" fill="#60A5FA" />
                        <path d="M31 48 L35 54 L40 50 L45 54 L49 48 Z" fill="#172554" stroke="#2B1B12" strokeWidth="2" />
                        <circle cx="40" cy="56.5" r="1.9" fill="#FBBF24" />
                      </>
                    )}

                    {/* Original Head */}
                    <g transform="translate(0, -1)">
                      <circle cx="19" cy="31" r="5" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2.2" />
                      <circle cx="61" cy="31" r="5" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2.2" />
                      <ellipse cx="40" cy="30" rx="21" ry="17" fill="#FED7AA" stroke="#2B1B12" strokeWidth="2.6" />

                      {/* Curly Dark Hair */}
                      <path
                        d="M18 28 C14 15, 22 6, 31 9 C35 3, 45 3, 49 9 C58 6, 66 15, 62 28 Q59 19 53 21 Q48 16 43 21 Q38 16 33 21 Q27 17 23 22 Q19 23 18 28 Z"
                        fill="#231E1C"
                        stroke="#2B1B12"
                        strokeWidth="2.4"
                        strokeLinejoin="round"
                      />

                      {/* Blinking Eyes */}
                      <g className="confession-chibi-eyes">
                        <circle cx="31" cy="29.5" r="3.9" fill="#23160E" />
                        <circle cx="49" cy="29.5" r="3.9" fill="#23160E" />
                        <circle cx="32.2" cy="28" r="1.4" fill="#FFFFFF" />
                        <circle cx="50.2" cy="28" r="1.4" fill="#FFFFFF" />
                      </g>

                      {/* Eyebrows */}
                      <path
                        d="M26 23.5 Q31 22 35 24"
                        fill="none"
                        stroke="#2B1B12"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                      <path
                        d="M54 23.5 Q49 22 45 24"
                        fill="none"
                        stroke="#2B1B12"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />

                      {/* Rosy Cheeks */}
                      <ellipse cx="24.5" cy="33.5" rx="3.7" ry="2.4" fill="#FF7680" opacity="0.58" />
                      <ellipse cx="55.5" cy="33.5" rx="3.7" ry="2.4" fill="#FF7680" opacity="0.58" />

                      {/* Warm Smile */}
                      <path
                        d="M35.5 34.5 Q40 38.5 44.5 34.5"
                        fill="none"
                        stroke="#2B1B12"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                      />
                    </g>
                  </g>
                </g>
              </g>
              )}

              {/* Dynamic Default Housemate Canvas (pixel-locked to Confession Sofa when anyone other than Ronnie is Default) */}
              {activeCharId !== 'ronnie' && (
                <foreignObject x="460" y="185" width="360" height="380">
                  <ConfessionHousemateCanvas
                    characterId={activeCharId}
                    skinId={activeSkinId}
                    customAvatar={customAvatar}
                    charName={charName}
                    onTap={handleTapHousemate}
                  />
                </foreignObject>
              )}

              {/* Boom Microphone Stand from Left */}
              <g stroke="#2b1d14" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none">
                <line x1="292" y1="620" x2="292" y2="480" stroke="#1e293b" strokeWidth="14" />
                <line x1="292" y1="620" x2="292" y2="480" stroke="#475569" strokeWidth="5" />
                <rect x="278" y="485" width="28" height="32" rx="6" fill="#334155" strokeWidth="4" />
                <line x1="168" y1="518" x2="578" y2="416" stroke="#111827" strokeWidth="12" />
                <line x1="168" y1="518" x2="578" y2="416" stroke="#475569" strokeWidth="3" />
                <g transform="translate(588, 412) rotate(-14)">
                  <rect x="-18" y="-12" width="36" height="24" rx="12" fill="#334155" strokeWidth="4" />
                  <line x1="-6" y1="-10" x2="-6" y2="10" stroke="#64748b" strokeWidth="2" />
                  <line x1="2" y1="-10" x2="2" y2="10" stroke="#64748b" strokeWidth="2" />
                  <line x1="10" y1="-8" x2="10" y2="8" stroke="#64748b" strokeWidth="2" />
                </g>
              </g>

              {/* Empty Wooden Coffee Table */}
              <g stroke="#2b1d14" strokeWidth="5" className="pointer-events-none">
                <ellipse cx="640" cy="692" rx="645" ry="68" fill="url(#confessionWoodTable)" />
                <ellipse cx="640" cy="680" rx="630" ry="52" fill="#b88d60" stroke="#8a6239" strokeWidth="3" opacity="0.45" />
              </g>
            </svg>
          </div>

          {/* Top Dialogue Strip (Keeps Ronnie completely clear) */}
          <div className="absolute top-2.5 left-2.5 right-2.5 sm:top-4 sm:left-4 sm:right-4 flex justify-center pointer-events-none z-30">
            <div className="pointer-events-auto w-full max-w-2xl rounded-2xl bg-[#221710]/92 backdrop-blur-[3px] border-2 border-[#FBBF24] shadow-[0_6px_24px_rgba(0,0,0,0.45)] px-3 py-2 sm:px-4 sm:py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <PbbEyeMini className="w-8 h-5 sm:w-10 sm:h-6 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-[#FBBF24]">
                    Kuya · Confession Room
                  </p>
                  <p key={activeTier.id} className="text-xs sm:text-sm font-bold text-[#FFF9EE] leading-snug animate-tab-switch">
                    “{playerName}, {activeTier.kuyaLine}”
                  </p>
                </div>
              </div>

              {rewards.length > 1 && (
                <div className="shrink-0 text-right">
                  <span className="text-[10px] sm:text-xs font-extrabold text-[#FDE68A] tabular-nums whitespace-nowrap">
                    {activeIndex + 1} / {rewards.length}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Pop-up Animated Skin Reward Showcase (for achievement skins like Shea Ako Ang Bagyo) */}
          {activeRewardSkin && activeSkinMeta && (
            <div className="absolute inset-x-3 top-20 bottom-20 sm:top-24 sm:bottom-24 z-30 flex items-center justify-center pointer-events-none">
              <div
                key={`skin-pop-${activeRewardSkin.id}`}
                className="pointer-events-auto relative w-full max-w-[290px] sm:max-w-[320px] rounded-[26px] border-[3px] px-4 py-3 sm:py-4 flex flex-col items-center text-center shadow-2xl animate-pop-in"
                style={{
                  borderColor: activeSkinMeta.borderColor,
                  background: activeSkinMeta.accentBg,
                  boxShadow: `0 20px 48px rgba(0,0,0,0.52), 0 6px 0 ${activeSkinMeta.borderColor}88`,
                }}
              >
                <div
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/90 border text-[10px] font-black uppercase tracking-[0.12em]"
                  style={{ borderColor: activeSkinMeta.borderColor, color: activeSkinMeta.labelColor }}
                >
                  <Crown className="w-3 h-3 shrink-0" />
                  <span>New {activeSkinMeta.shortLabel} Skin Unlocked!</span>
                </div>

                <div className="relative my-1.5 w-full flex items-center justify-center">
                  <div
                    className="absolute w-36 h-36 sm:w-40 sm:h-40 rounded-full pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0) 68%)',
                    }}
                  />
                  <CharacterPovCanvas
                    characterId={activeRewardSkin.housemateId}
                    skinId={activeRewardSkin.id}
                    direction="front"
                    width={176}
                    height={176}
                    maxScale={1.7}
                    animate
                    className="relative z-10"
                  />
                </div>

                <p
                  className="text-[9.5px] font-black uppercase tracking-[0.12em]"
                  style={{ color: activeSkinMeta.labelColor }}
                >
                  {activeRewardSkin.subtitle}
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-black text-[#2B1B12] leading-tight">
                  {activeRewardSkin.name}
                </h3>
                <p className="text-[10.5px] font-bold text-[#4B3627] mt-0.5 leading-snug">
                  Added to your Wardrobe!
                </p>
              </div>
            </div>
          )}

          {/* Minimal Horizontal Bottom Achievement Claim Bar */}
          <div className="absolute bottom-2.5 inset-x-3 sm:bottom-4 sm:inset-x-6 z-30 flex justify-center animate-pop-in">
            <div className="w-full max-w-2xl rounded-2xl bg-[#FFF9EE]/96 border-[2.5px] border-[#2B1B12] shadow-[0_5px_0_#2B1B12,0_16px_32px_rgba(0,0,0,0.45)] px-3 py-2 sm:px-4 sm:py-2.5 flex items-center justify-between gap-2.5 sm:gap-3.5">
              <div key={activeTier.id} className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 animate-tab-switch">
                <BadgeCrest
                  trackId={activeTier.trackId}
                  level={activeTier.level}
                  unlocked
                  accent={activeTier.accent}
                  className="w-9 h-9 sm:w-11 sm:h-11 shrink-0"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h2
                      id="confession-reward-title"
                      className="font-display text-sm sm:text-base font-bold text-[#2B1B12] leading-tight truncate"
                    >
                      {activeTier.title}
                    </h2>
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#FEF3C7] border border-[#D97706] text-[10px] sm:text-[11px] font-extrabold text-[#92400E] tabular-nums shrink-0">
                      <Coins className="w-3 h-3 text-[#D97706]" aria-hidden="true" />
                      +{activeTier.coinReward}
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-xs font-bold text-[#6E513E] leading-tight truncate mt-0.5">
                    Lv.{activeTier.level} · {activeTier.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {!isLast && (
                  <button
                    type="button"
                    onClick={handleClaimAll}
                    className="ui-btn h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] text-[#2B1B12] font-extrabold text-[11px] sm:text-xs border-2 border-[#2B1B12] cursor-pointer whitespace-nowrap tabular-nums"
                  >
                    Claim All
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleNextOrClaim}
                  className="ui-btn h-9 sm:h-10 inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-display text-xs sm:text-sm font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer whitespace-nowrap"
                >
                  <span>{isLast ? 'Thank You, Kuya!' : 'Next'}</span>
                  {!isLast && <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
