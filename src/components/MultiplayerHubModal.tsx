import {
  Check,
  Copy,
  Crown,
  Flame,
  Gamepad2,
  Globe,
  Hash,
  Heart,
  Lock,
  Pencil,
  Pizza,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trophy,
  Unlock,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import previewDonut from '../assets/images/preview_dowee_donut_1797657211934.jpg';
import previewHug from '../assets/images/preview_hug_game_1797657211517.jpg';
import previewPizza from '../assets/images/preview_pasa_picha_1797657212342.jpg';
import previewTag from '../assets/images/preview_tag_habulan_1797657211530.jpg';
import {
  fetchCloudPlayerProfile,
  fetchGlobalLeaderboard,
  type CloudPlayerProfile,
} from '../lib/firebase';
import { isCustomCharacterId, type CustomCharacterConfig } from '../game/customCharacter';
import type {
  MultiplayerMode,
  MultiplayerSnapshot,
  PublicRoomSummary,
} from '../game/multiplayerTypes';
import { computeRankProgress } from '../game/rank';
import { buildPlayableCastList, CastAvatar } from './CastAvatar';
import { CoinBadge } from './CoinBadge';
import { RankBadgeCard, RankTierIcon } from './RankBadgeCard';

type HubTab = 'browse' | 'create' | 'code' | 'leaderboard';

interface MultiplayerHubModalProps {
  open: boolean;
  user: User | null;
  localUid: string;
  authLoading: boolean;
  authError: string | null;
  cloudProfile: CloudPlayerProfile | null;
  localName: string;
  localCoins: number;
  favoriteCharacter?: string;
  rankStars: number;
  equippedSkins: Record<string, string>;
  customCharacters?: CustomCharacterConfig[];
  sessionTransport?: 'local' | 'online';
  serverConnected?: boolean;
  lanUrls?: string[];
  publicRooms: PublicRoomSummary[];
  roomSnapshot: MultiplayerSnapshot | null;
  errorToast: string | null;
  onClose: () => void;
  onOpenProfile?: () => void;
  onGoogleSignIn: () => void;
  onRefreshRooms: () => void;
  onCreateRoom: (opts: {
    name: string;
    mode: MultiplayerMode;
    isPrivate: boolean;
    durationSec: number;
    maxPlayers: number;
    tagTargetPlayers?: number;
    tagChaserCount?: number;
    characterId: string;
    transport: 'local' | 'online';
  }) => void;
  onJoinRoom: (code: string, characterId: string, isLocalRoom?: boolean) => void;
  onLeaveRoom: () => void;
  onSelectCharacter: (characterId: string) => void;
  onUpdateRoomConfig: (patch: {
    mode?: MultiplayerMode;
    durationSec?: number;
    isPrivate?: boolean;
    tagTargetPlayers?: number;
    tagChaserCount?: number;
  }) => void;
  onToggleReady: () => void;
  onStartMatch: () => void;
  onSwapTeam?: () => void;
  onSetTeam?: (team: 'a' | 'b') => void;
}

const MODE_LABELS: Record<
  MultiplayerMode,
  {
    title: string;
    shortTag: string;
    desc: string;
    badge: string;
    accent: string;
    icon: typeof Heart;
    preview: string;
  }
> = {
  tambay: {
    title: 'Tambay / Lobby',
    shortTag: 'No Timer · Hangout',
    desc: 'Open CR & Confession · Interactive furniture · Kuya Activity events',
    badge: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]',
    accent: '#D97706',
    icon: Users,
    preview: previewHug,
  },
  classic: {
    title: 'Hug a Housemate',
    shortTag: 'Random Roles · Full Cast',
    desc: 'Ronnie Hugger, Jeo Guard & Gehlee randomly assigned · Full AI housemates',
    badge: 'bg-[#FFE4EC] text-[#9F1239] border-[#E83663]',
    accent: '#D92654',
    icon: Heart,
    preview: previewHug,
  },
  tag: {
    title: 'Tag / Habulan',
    shortTag: '1–4 Chasers · AI Fill',
    desc: 'No hugs · Free Sprint · Dynamic Chasers vs Runners',
    badge: 'bg-[#DBEAFE] text-[#1E40AF] border-[#3B82F6]',
    accent: '#2563EB',
    icon: Flame,
    preview: previewTag,
  },
  pasa_picha: {
    title: "Domino's Pasa-Picha",
    shortTag: '2×3 Pizza Patintero',
    desc: '1v1–3v3 · Switchable Defenders (L1/CTR/L2) vs Runners',
    badge: 'bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]',
    accent: '#EA580C',
    icon: Pizza,
    preview: previewPizza,
  },
  dowee_donut: {
    title: 'Dowee Donut Dama',
    shortTag: '8×8 Choco Dama',
    desc: '1v1–3v3 · Choco vs Strawberry Dama · 2-POV flip + team turns',
    badge: 'bg-[#FCE7F3] text-[#9D174D] border-[#EC4899]',
    accent: '#DB2777',
    icon: Gamepad2,
    preview: previewDonut,
  },
};

export function MultiplayerHubModal({
  open,
  user,
  localUid,
  authLoading,
  authError,
  cloudProfile,
  localName,
  localCoins,
  favoriteCharacter = 'ronnie',
  rankStars,
  equippedSkins,
  customCharacters = [],
  sessionTransport: _sessionTransport = 'online',
  serverConnected = false,
  publicRooms,
  roomSnapshot,
  errorToast,
  onClose,
  onOpenProfile,
  onGoogleSignIn,
  onRefreshRooms,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onSelectCharacter,
  onUpdateRoomConfig,
  onToggleReady,
  onStartMatch,
  onSwapTeam,
  onSetTeam,
}: MultiplayerHubModalProps) {
  const [tab, setTab] = useState<HubTab>('browse');
  const [roomName, setRoomName] = useState<string>(() => `${localName || 'Kuya'}'s PBB Room`);
  const [mode, setMode] = useState<MultiplayerMode>('tambay');
  const [isPrivate, setIsPrivate] = useState<boolean>(false);
  const [durationSec, setDurationSec] = useState<number>(300);
  const [maxPlayers, setMaxPlayers] = useState<number>(20);
  const [tagTargetPlayers, setTagTargetPlayers] = useState<number>(18);
  const [tagChaserCount, setTagChaserCount] = useState<number>(2);
  const [preferredChar, setPreferredChar] = useState<string>(
    cloudProfile?.favoriteCharacter || favoriteCharacter || 'ronnie',
  );
  const [joinCode, setJoinCode] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const [lbMetric, setLbMetric] = useState<'wins' | 'totalHugs' | 'gehleeHugs'>('wins');
  const [lbSource, setLbSource] = useState<'global' | 'live'>(() => (user ? 'global' : 'live'));
  const [leaderboard, setLeaderboard] = useState<CloudPlayerProfile[]>([]);
  const [lbLoading, setLbLoading] = useState<boolean>(false);
  const [inspectedProfile, setInspectedProfile] = useState<CloudPlayerProfile | null>(null);

  const playableCast = buildPlayableCastList(customCharacters);

  useEffect(() => {
    const nextChar = cloudProfile?.favoriteCharacter || favoriteCharacter;
    if (nextChar) {
      setPreferredChar(nextChar);
    }
  }, [cloudProfile, favoriteCharacter]);

  useEffect(() => {
    if (user && lbSource === 'live' && tab !== 'leaderboard') {
      setLbSource('global');
    } else if (!user && lbSource === 'global') {
      setLbSource('live');
    }
  }, [user, lbSource, tab]);

  const loadLeaderboard = useCallback(
    async (
      metric: 'wins' | 'totalHugs' | 'gehleeHugs',
      source: 'global' | 'live' = user ? 'global' : 'live',
      forceRefresh = false,
    ) => {
      setLbLoading(true);
      try {
        if (source === 'global' && user) {
          const rows = await fetchGlobalLeaderboard(metric, 50, forceRefresh);
          setLeaderboard(rows);
        } else {
          const res = await fetch(
            `/api/leaderboard?metric=${encodeURIComponent(metric)}&limit=50`,
            { cache: 'no-store' },
          );
          if (!res.ok) throw new Error('Leaderboard unavailable');
          const data = (await res.json()) as {
            rows?: Array<{
              uid: string;
              displayName: string;
              favoriteCharacter: string;
              equippedSkins?: Record<string, string>;
              wins: number;
              totalHugs: number;
              gehleeHugs: number;
              matchesPlayed: number;
              tagsMade: number;
              bonksLanded: number;
            }>;
          };
          const mapped: CloudPlayerProfile[] = (data.rows ?? []).map((r) => ({
            uid: r.uid,
            displayName: r.displayName,
            favoriteCharacter: r.favoriteCharacter,
            equippedSkinsJson: JSON.stringify(r.equippedSkins ?? {}),
            equippedSkins: r.equippedSkins ?? {},
            coins: 0,
            totalHugs: r.totalHugs,
            gehleeHugs: r.gehleeHugs,
            wins: r.wins,
            matchesPlayed: r.matchesPlayed,
            bonksLanded: r.bonksLanded,
            tagsMade: r.tagsMade,
          }));
          setLeaderboard(mapped);
        }
      } catch {
        setLeaderboard([]);
      } finally {
        setLbLoading(false);
      }
    },
    [user],
  );

  useEffect(() => {
    if (open && tab === 'leaderboard') {
      void loadLeaderboard(lbMetric, user ? lbSource : 'live');
    }
  }, [open, user, tab, lbMetric, lbSource, loadLeaderboard]);

  useEffect(() => {
    if (open && tab === 'browse' && !roomSnapshot) {
      onRefreshRooms();
    }
  }, [open, tab, roomSnapshot, onRefreshRooms]);

  const handleInspectUid = async (uid: string) => {
    if (uid.startsWith('local-') || uid.startsWith('guest-') || uid.startsWith('bot-')) return;
    try {
      const prof = await fetchCloudPlayerProfile(uid);
      if (prof) setInspectedProfile(prof);
    } catch {
      // ignore unavailable profile
    }
  };

  if (!open) return null;

  // Hide modal while actively playing inside a room (MultiplayerGameOverlay renders over canvas)
  if (roomSnapshot && (roomSnapshot.status === 'playing' || roomSnapshot.status === 'ended')) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center lg:p-3 bg-[#221710]/70 backdrop-blur-[3px] animate-backdrop-in">
      <div className="relative w-full h-dvh lg:h-auto lg:max-w-[960px] lg:max-h-[calc(100dvh-1.5rem)] rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pl-[max(0.9rem,env(safe-area-inset-left))] pr-[max(0.9rem,env(safe-area-inset-right))] pt-[max(0.45rem,env(safe-area-inset-top))] pb-2 lg:px-5 lg:py-3 border-b-2 border-[#E5CFA9] bg-[#F7E8CC] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl bg-[#D92654] border-2 border-[#2B1B12] flex items-center justify-center text-white shrink-0">
              <Users className="w-4 h-4 lg:w-5 lg:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-[#2B1B12] truncate leading-tight">
                {roomSnapshot ? roomSnapshot.name : 'PBB Multiplayer Hub'}
              </h2>
              <p className="text-[10px] sm:text-[11px] font-bold text-[#6E513E] truncate">
                {roomSnapshot
                  ? `${MODE_LABELS[roomSnapshot.mode].title} · Code ${roomSnapshot.code} (${roomSnapshot.players.length}/${roomSnapshot.maxPlayers})`
                  : 'Tambay · Hug a Housemate · Habulan · Activity Tasks'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onOpenProfile ? (
              <button
                type="button"
                onClick={onOpenProfile}
                title="Open Profile, Rank & Account"
                className="cursor-pointer transition-transform hover:scale-105 focus:outline-none"
              >
                <RankBadgeCard compact title="Rank" stars={rankStars} />
              </button>
            ) : (
              <RankBadgeCard compact title="Rank" stars={rankStars} />
            )}
            <CoinBadge
              coins={cloudProfile ? Math.max(localCoins, cloudProfile.coins || 0) : localCoins}
              compact
              className="hidden sm:inline-flex"
            />
            <button
              type="button"
              onClick={roomSnapshot ? onLeaveRoom : onClose}
              aria-label={roomSnapshot ? 'Leave lobby' : 'Close multiplayer'}
              className="w-9 h-9 rounded-xl bg-[#FFF9EE] hover:bg-[#FEE2E2] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toast Alert */}
        {(errorToast || authError) && (
          <div className="px-4 py-2 bg-[#FEE2E2] border-b-2 border-[#FCA5A5] text-xs font-extrabold text-[#991B1B] text-center">
            {errorToast || authError}
          </div>
        )}

        {/* Wireless Wi-Fi / Online Banner + Optional Google Sign-In for Cloud Profile & Top 10 */}
        {!roomSnapshot && (() => {
          if (user) return null;
          return (
            <div className="px-3 sm:px-5 py-2 bg-[#EFF6FF] border-b-2 border-[#BFDBFE] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-extrabold text-[#1E3A8A]">
                <Wifi className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                <span>
                  {serverConnected
                    ? 'Wireless Server ready! Play with friends on Wi-Fi or online.'
                    : 'Connecting to multiplayer server...'}
                </span>
              </div>
              {!user && (
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onGoogleSignIn}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#D92654] hover:bg-[#C41E49] disabled:opacity-60 text-white font-display text-xs font-bold border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer shrink-0"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{authLoading ? 'Signing In...' : 'Sign In Google'}</span>
                </button>
              )}
            </div>
          );
        })()}

        {roomSnapshot ? (
          /* PRE-GAME LOBBY VIEW */
          (() => {
            const isHost = roomSnapshot.hostUid === localUid;
            const localMember = roomSnapshot.players.find((p) => p.uid === localUid);
            const takenByOthers = new Set(
              roomSnapshot.players.filter((p) => p.uid !== localUid).map((p) => p.characterId),
            );
            const allCastFull = playableCast
              .filter((c) => !c.customConfig)
              .every((c) => roomSnapshot.players.some((p) => p.characterId === c.id));
            const isMiniGame =
              roomSnapshot.mode === 'pasa_picha' || roomSnapshot.mode === 'dowee_donut';
            const assignments = roomSnapshot.teamAssignments ?? {};
            const teamAPlayers = isMiniGame
              ? roomSnapshot.players.filter((p, idx) => (assignments[p.uid] ?? (idx % 2 === 0 ? 'a' : 'b')) === 'a')
              : [];
            const teamBPlayers = isMiniGame
              ? roomSnapshot.players.filter((p, idx) => (assignments[p.uid] ?? (idx % 2 === 0 ? 'a' : 'b')) === 'b')
              : [];
            const myTeam: 'a' | 'b' = teamAPlayers.some((p) => p.uid === localUid) ? 'a' : 'b';
            const canStart = roomSnapshot.players.length >= 1;

            const teamALabel =
              roomSnapshot.mode === 'pasa_picha' ? 'Team Defenders' : 'Team Choco';
            const teamASub =
              roomSnapshot.mode === 'pasa_picha' ? 'Line 1 · Center · Line 2' : 'Dark Choco Donuts';
            const teamBLabel =
              roomSnapshot.mode === 'pasa_picha' ? 'Team Runners' : 'Team Strawberry';
            const teamBSub =
              roomSnapshot.mode === 'pasa_picha' ? 'Deliver Pizzas Across Grid' : 'Pink Strawberry Donuts';

            const renderTeamColumn = (
              side: 'a' | 'b',
              label: string,
              sub: string,
              members: typeof roomSnapshot.players,
            ) => {
              const isA = side === 'a';
              const headerBg =
                roomSnapshot.mode === 'pasa_picha'
                  ? isA
                    ? 'bg-[#DC2626] text-white'
                    : 'bg-[#1D62B8] text-white'
                  : isA
                    ? 'bg-[#5C321A] text-[#FDE68A]'
                    : 'bg-[#EC4899] text-white';
              const borderTone =
                roomSnapshot.mode === 'pasa_picha'
                  ? isA
                    ? 'border-[#DC2626]'
                    : 'border-[#1D62B8]'
                  : isA
                    ? 'border-[#78350F]'
                    : 'border-[#DB2777]';
              const onThisSide = myTeam === side;
              const full = members.length >= 3;
              const handleJoinSide = () => {
                if (onThisSide || full) return;
                if (onSetTeam) onSetTeam(side);
                else onSwapTeam?.();
              };

              return (
                <div className={`rounded-2xl bg-[#FFFDF8] border-[2.5px] ${borderTone} overflow-hidden flex flex-col shadow-[0_3px_0_rgba(43,27,18,0.18)]`}>
                  <div className={`px-3 py-1.5 flex items-center justify-between gap-2 ${headerBg}`}>
                    <div className="min-w-0">
                      <div className="font-display text-sm sm:text-base font-bold leading-tight truncate">
                        {label}
                      </div>
                      <div className="text-[10px] font-bold opacity-90 truncate">{sub}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-black/25 text-[11px] font-extrabold shrink-0">
                      {members.length}/3
                    </span>
                  </div>

                  <div className="p-2 space-y-1.5 flex-1">
                    {[0, 1, 2].map((slotIdx) => {
                      const p = members[slotIdx];
                      if (!p) {
                        return (
                          <div
                            key={slotIdx}
                            className="flex items-center gap-2 px-2 py-1.5 rounded-xl border-2 border-dashed border-[#D7BD8E] bg-[#FFF9EE]/70"
                          >
                            <div className="w-9 h-9 rounded-full bg-[#EFE1C5] border-2 border-[#C9AF82] flex items-center justify-center text-[#8D6E53] font-display text-[11px] font-bold shrink-0">
                              AI
                            </div>
                            <div className="min-w-0">
                              <div className="text-[11.5px] font-extrabold text-[#8D6E53] leading-tight">
                                Open Slot #{slotIdx + 1}
                              </div>
                              <div className="text-[9.5px] font-bold text-[#A3896B] leading-tight">
                                Random Housemate AI if empty
                              </div>
                            </div>
                          </div>
                        );
                      }
                      const castName =
                        p.customAvatar?.name ??
                        playableCast.find((c) => c.id === p.characterId)?.name ??
                        p.characterId;
                      return (
                        <button
                          key={p.uid}
                          type="button"
                          onClick={() => void handleInspectUid(p.uid)}
                          className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-xl border-2 text-left cursor-pointer transition-colors ${p.uid === localUid
                            ? 'bg-[#ECFDF5] border-[#059669]'
                            : 'bg-[#FFF9EE] hover:bg-[#F6E8CC] border-[#DEC498]'
                            }`}
                        >
                          <div className="relative shrink-0">
                            <CastAvatar
                              characterId={p.characterId}
                              equippedSkins={p.equippedSkins}
                              customAvatar={p.customAvatar}
                              customCharacters={customCharacters}
                              className="w-9 h-9"
                            />
                            {p.isHost && (
                              <span className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-[#FACC15] border border-[#2B1B12] flex items-center justify-center shadow-sm">
                                <Crown className="w-2.5 h-2.5 text-[#2B1B12]" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-display text-xs sm:text-sm font-bold text-[#2B1B12] truncate leading-tight">
                                {p.displayName}
                              </span>
                              {p.uid === localUid && (
                                <span className="px-1 py-0.2 rounded bg-[#059669] text-white text-[8.5px] font-extrabold">
                                  YOU
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-bold text-[#6E513E] truncate leading-tight">
                              {castName}
                              {p.ready ? ' · Ready' : ''}
                            </div>
                          </div>
                          {p.ready && (
                            <span className="w-5.5 h-5.5 rounded-full bg-[#D1FAE5] border border-[#059669] flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 text-[#059669]" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="px-2 pb-2">
                    <button
                      type="button"
                      disabled={onThisSide || full}
                      onClick={handleJoinSide}
                      className={`w-full py-1.5 rounded-xl border-2 font-display text-xs sm:text-sm font-bold transition-all ${onThisSide
                        ? 'bg-[#ECFDF5] border-[#059669] text-[#065F46] cursor-default'
                        : full
                          ? 'bg-[#E7E5E4] border-[#A8A29E] text-[#78716C] cursor-not-allowed'
                          : 'bg-[#FFF9EE] hover:bg-[#FEF3C7] border-[#2B1B12] text-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer'
                        }`}
                    >
                      {onThisSide ? 'Your Current Team' : full ? 'Team Full (3/3)' : `Join ${label}`}
                    </button>
                  </div>
                </div>
              );
            };

            return (
              <div className="flex-1 overflow-y-auto p-3 sm:p-3.5 space-y-2.5">
                {/* Top Room Code & Locked Mode Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F6E8CC] rounded-2xl px-3 py-1.5 border-2 border-[#DEC498]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border-2 text-[11px] font-extrabold ${MODE_LABELS[roomSnapshot.mode].badge}`}>
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>{MODE_LABELS[roomSnapshot.mode].title}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-extrabold text-[#6E513E]">CODE:</span>
                      <span className="font-display text-base sm:text-lg font-bold tracking-widest text-[#2B1B12]">
                        {roomSnapshot.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(roomSnapshot.code);
                          setCopiedCode(true);
                          setTimeout(() => setCopiedCode(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFF9EE] border border-[#2B1B12] text-[10.5px] font-extrabold cursor-pointer"
                      >
                        {copiedCode ? <Check className="w-3 h-3 text-[#059669]" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-extrabold text-[#6E513E]">
                      Mode locked for this room
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-[#FFF9EE] border border-[#DEC498] text-xs font-extrabold text-[#9A4B16]">
                      {roomSnapshot.players.length}/{roomSnapshot.maxPlayers}
                    </span>
                  </div>
                </div>

                {isMiniGame ? (
                  /* 3v3 VS ACTIVITY AREA LOBBY */
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-2.5 items-stretch">
                      {renderTeamColumn('a', teamALabel, teamASub, teamAPlayers)}
                      <div className="flex items-center justify-center">
                        <div className="w-10 h-10 rounded-xl bg-[#2B1B12] text-[#FDE047] border-2 border-[#FFF9EE] shadow-[0_3px_0_rgba(0,0,0,0.3)] flex items-center justify-center font-display text-base font-bold">
                          VS
                        </div>
                      </div>
                      {renderTeamColumn('b', teamBLabel, teamBSub, teamBPlayers)}
                    </div>

                    {/* Exclusive Cast Picker + Match Controls */}
                    <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-2.5">
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5 px-0.5">
                          <span>Pick Housemate</span>
                          <span className="text-[#D92654]">
                            {playableCast.find((c) => c.id === localMember?.characterId)?.name ?? ''}
                          </span>
                        </div>
                        <div className="grid grid-cols-6 sm:grid-cols-9 gap-2 place-items-center py-1">
                          {playableCast.map((c) => {
                            const mine = localMember?.characterId === c.id;
                            const locked =
                              !isCustomCharacterId(c.id) &&
                              takenByOthers.has(c.id) &&
                              !allCastFull;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                disabled={locked}
                                onClick={() => onSelectCharacter(c.id)}
                                title={c.name}
                                className={`relative w-10 h-10 sm:w-11 sm:h-11 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform bg-transparent p-0 focus:outline-none ${mine
                                  ? 'scale-110 ring-[3px] ring-[#D92654] ring-offset-2 ring-offset-[#FFF9EE] cursor-default'
                                  : locked
                                    ? 'opacity-40 grayscale cursor-not-allowed'
                                    : 'hover:scale-105 opacity-90 hover:opacity-100 cursor-pointer'
                                  }`}
                              >
                                <CastAvatar
                                  characterId={c.id}
                                  equippedSkins={equippedSkins}
                                  customAvatar={c.customConfig}
                                  customCharacters={customCharacters}
                                  className="w-full h-full"
                                />
                                {locked && (
                                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#2B1B12] text-white flex items-center justify-center">
                                    <Lock className="w-2.5 h-2.5" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="rounded-2xl bg-[#F6E8CC] border-2 border-[#DEC498] p-2.5 flex flex-col justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                            Match Timer
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            {(roomSnapshot.mode === 'pasa_picha' ? [120, 180] : [300, 480]).map((sec) => (
                              <button
                                key={sec}
                                type="button"
                                disabled={!isHost}
                                onClick={() => onUpdateRoomConfig({ durationSec: sec })}
                                className={`py-1.5 rounded-xl border-2 font-display text-sm font-bold ${roomSnapshot.durationSec === sec
                                  ? 'bg-[#D92654] text-white border-[#2B1B12]'
                                  : 'bg-[#FFF9EE] text-[#2B1B12] border-[#D7BD8E]'
                                  } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                              >
                                {sec / 60} Minutes
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {isHost ? (
                            <>
                              {!canStart ? (
                                <p className="text-[11px] font-extrabold text-[#B45309] text-center">
                                  Need at least 1 player on BOTH teams to start!
                                </p>
                              ) : (
                                <p className="text-[11px] font-extrabold text-[#059669] text-center">
                                  Ready! Empty slots will be filled with random Housemate AI.
                                </p>
                              )}
                              <button
                                type="button"
                                disabled={!canStart}
                                onClick={onStartMatch}
                                className="w-full py-2.5 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] disabled:opacity-50 text-white font-display text-base sm:text-lg font-bold border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer"
                              >
                                <Play className="w-4 h-4 fill-white" />
                                <span>Start Match</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={onToggleReady}
                              className={`w-full py-2.5 rounded-2xl font-display text-base font-bold border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] cursor-pointer ${localMember?.ready
                                ? 'bg-[#059669] text-white'
                                : 'bg-[#FEF3C7] text-[#2B1B12]'
                                }`}
                            >
                              {localMember?.ready ? 'Ready! Waiting for Host...' : 'Mark Ready'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={onLeaveRoom}
                            className="w-full py-1.5 rounded-xl bg-[#FFF9EE] hover:bg-[#FEE2E2] text-[#7F1D1D] font-extrabold text-xs border-2 border-[#DEC498] cursor-pointer"
                          >
                            Leave Room
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* STANDARD HOUSE LOBBY (Hug a Housemate & Tag — Mode Locked) */
                  <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4">
                    <div className="flex flex-col gap-3">
                      <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-3">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-[#6E513E] mb-2">
                          Housemates in Lobby (Tap a player to inspect)
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                          {roomSnapshot.players.map((p) => (
                            <button
                              key={p.uid}
                              type="button"
                              onClick={() => void handleInspectUid(p.uid)}
                              className={`flex items-center gap-2 p-2 rounded-xl border-2 text-left cursor-pointer transition-colors ${p.uid === localUid
                                ? 'bg-[#ECFDF5] border-[#059669]'
                                : 'bg-[#FFF9EE] hover:bg-[#F7E8CC] border-[#DEC498]'
                                }`}
                            >
                              <div className="relative shrink-0">
                                <CastAvatar
                                  characterId={p.characterId}
                                  equippedSkins={p.equippedSkins}
                                  customAvatar={p.customAvatar}
                                  customCharacters={customCharacters}
                                  className="w-9 h-9"
                                />
                                {p.isHost && (
                                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FACC15] border border-[#2B1B12] flex items-center justify-center shadow-sm">
                                    <Crown className="w-2.5 h-2.5 text-[#2B1B12]" />
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1">
                                  {p.isHost && <Crown className="w-3 h-3 text-[#D97706] shrink-0" />}
                                  <span className="text-xs font-extrabold text-[#2B1B12] truncate">
                                    {p.displayName}
                                  </span>
                                </div>
                                <div className="text-[10px] font-bold text-[#6E513E] truncate">
                                  {p.customAvatar?.name ??
                                    playableCast.find((c) => c.id === p.characterId)?.name ??
                                    p.characterId}
                                  {p.ready ? ' · Ready' : ''}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {roomSnapshot.mode === 'classic' ? (
                        <div className="rounded-2xl bg-[#FFE4EC] border-2 border-[#E83663] p-3.5 text-center space-y-1">
                          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#9F1239]">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Random Character & Role Assignment</span>
                          </div>
                          <p className="text-xs font-bold text-[#6E2139] leading-snug">
                            No character pick in Hug a Housemate! When the match starts, players are randomly assigned{' '}
                            <span className="font-extrabold">Ronnie</span>, <span className="font-extrabold">Gehlee</span>, and{' '}
                            <span className="font-extrabold">Jeo</span> first. All remaining housemates join as AI!
                          </p>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-[#6E513E] mb-2 px-0.5">
                            <span>Pick Housemate</span>
                            <span className="text-[#D92654]">
                              {playableCast.find((c) => c.id === localMember?.characterId)?.name ?? ''}
                            </span>
                          </div>
                          <div className="grid grid-cols-6 sm:grid-cols-9 gap-2 place-items-center py-1">
                            {playableCast.map((c) => {
                              const mine = localMember?.characterId === c.id;
                              const locked =
                                !isCustomCharacterId(c.id) &&
                                takenByOthers.has(c.id) &&
                                !allCastFull;
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  disabled={locked}
                                  onClick={() => onSelectCharacter(c.id)}
                                  title={c.name}
                                  className={`relative w-10 h-10 sm:w-11 sm:h-11 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform bg-transparent p-0 focus:outline-none ${mine
                                    ? 'scale-110 ring-[3px] ring-[#D92654] ring-offset-2 ring-offset-[#FFF9EE] cursor-default'
                                    : locked
                                      ? 'opacity-40 grayscale cursor-not-allowed'
                                      : 'hover:scale-105 opacity-90 hover:opacity-100 cursor-pointer'
                                    }`}
                                >
                                  <CastAvatar
                                    characterId={c.id}
                                    equippedSkins={equippedSkins}
                                    customAvatar={c.customConfig}
                                    customCharacters={customCharacters}
                                    className="w-full h-full"
                                  />
                                  {locked && (
                                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#2B1B12] text-white flex items-center justify-center">
                                      <Lock className="w-2.5 h-2.5" />
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col justify-between gap-3 rounded-2xl bg-[#F6E8CC] border-2 border-[#DEC498] p-4">
                      <div className="space-y-3">
                        <div className="rounded-xl bg-[#2B1B12] text-[#FFF9EE] p-3 border-2 border-[#2B1B12]">
                          <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FDE68A]">
                            <Lock className="w-3 h-3" />
                            <span>Locked Room Mode</span>
                          </div>
                          <div className="mt-1 font-display text-lg font-bold">
                            {MODE_LABELS[roomSnapshot.mode].title}
                          </div>
                          <div className="text-[11px] font-bold text-[#E7D5BA] mt-0.5">
                            {MODE_LABELS[roomSnapshot.mode].desc}
                          </div>
                        </div>

                        {roomSnapshot.mode !== 'tambay' && (
                          <div>
                            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                              Match Timer
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                              {[300, 600].map((sec) => (
                                <button
                                  key={sec}
                                  type="button"
                                  disabled={!isHost}
                                  onClick={() => onUpdateRoomConfig({ durationSec: sec })}
                                  className={`py-2 rounded-xl border-2 font-display text-sm font-bold ${roomSnapshot.durationSec === sec
                                    ? 'bg-[#D92654] text-white border-[#2B1B12]'
                                    : 'bg-[#FFF9EE] text-[#2B1B12] border-[#D7BD8E]'
                                    } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                                >
                                  {sec / 60} Minutes
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        {roomSnapshot.mode === 'tag' && (
                          <div className="rounded-xl bg-[#FFF9EE] border-2 border-[#DEC498] p-2.5 space-y-2">
                            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#1E40AF]">
                              Tag / Habulan AI Slot Fill
                            </p>
                            <div className="grid grid-cols-2 gap-2.5">
                              <div>
                                <div className="flex justify-between text-[10px] font-extrabold text-[#5A3F2D]">
                                  <span>Total Cast</span>
                                  <span className="tabular-nums">{roomSnapshot.tagTargetPlayers ?? 18}/18</span>
                                </div>
                                <input
                                  type="range"
                                  min={4}
                                  max={18}
                                  disabled={!isHost}
                                  value={roomSnapshot.tagTargetPlayers ?? 18}
                                  onChange={(e) =>
                                    onUpdateRoomConfig({ tagTargetPlayers: Number(e.target.value) })
                                  }
                                  className="w-full accent-[#2563EB] cursor-pointer mt-0.5 disabled:opacity-50"
                                />
                              </div>
                              <div>
                                <div className="flex justify-between text-[10px] font-extrabold text-[#5A3F2D]">
                                  <span>Taya Count</span>
                                  <span className="text-[#DC2626] tabular-nums">{roomSnapshot.tagChaserCount ?? 2}</span>
                                </div>
                                <input
                                  type="range"
                                  min={1}
                                  max={4}
                                  disabled={!isHost}
                                  value={roomSnapshot.tagChaserCount ?? 2}
                                  onChange={(e) =>
                                    onUpdateRoomConfig({ tagChaserCount: Number(e.target.value) })
                                  }
                                  className="w-full accent-[#DC2626] cursor-pointer mt-0.5 disabled:opacity-50"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2 pt-2 border-t border-[#DEC498]">
                        {isHost ? (
                          <>
                            {roomSnapshot.mode !== 'tambay' && roomSnapshot.players.length < (roomSnapshot.mode === 'classic' ? 3 : 4) && (
                              <p className="text-[11px] font-extrabold text-[#059669] text-center">
                                AI Housemates will fill empty slots automatically!
                              </p>
                            )}
                            <button
                              type="button"
                              disabled={!canStart}
                              onClick={onStartMatch}
                              className="w-full py-3 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] disabled:opacity-50 text-white font-display text-lg font-bold border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <Play className="w-5 h-5 fill-white" />
                              <span>Start {MODE_LABELS[roomSnapshot.mode].title}</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={onToggleReady}
                            className={`w-full py-3 rounded-2xl font-display text-lg font-bold border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] cursor-pointer ${localMember?.ready
                              ? 'bg-[#059669] text-white'
                              : 'bg-[#FEF3C7] text-[#2B1B12]'
                              }`}
                          >
                            {localMember?.ready ? 'Ready! Waiting for Host...' : 'Mark Ready'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={onLeaveRoom}
                          className="w-full py-2 rounded-xl bg-[#FFF9EE] hover:bg-[#FEE2E2] text-[#7F1D1D] font-extrabold text-xs border-2 border-[#DEC498] cursor-pointer"
                        >
                          Leave Room
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()
        ) : (
          /* MULTIPLAYER HUB TABS */
          <div className="flex-1 flex flex-col min-h-0">
            {/* Navigation Tabs — compact, safe-area padded, never clipped */}
            <div className="flex items-center gap-1 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] lg:px-4 py-1.5 bg-[#EFE1C5] border-b-2 border-[#DEC498] overflow-x-auto shrink-0">
              {(
                [
                  { id: 'browse', label: 'Servers', fullLabel: 'Join Server', icon: Users },
                  { id: 'create', label: 'Create', fullLabel: 'Create Server', icon: Plus },
                  { id: 'code', label: 'Code', fullLabel: 'Join via Code', icon: Hash },
                  { id: 'leaderboard', label: 'Top 10', fullLabel: 'Top 10 Ranks', icon: Trophy },
                ] as const
              ).map(({ id, label, fullLabel, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl font-display text-[11px] sm:text-sm font-bold border-2 whitespace-nowrap cursor-pointer transition-all ${active
                      ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12]'
                      : 'bg-[#FFF9EE] hover:bg-[#F7E8CC] text-[#2B1B12] border-[#D7BD8E]'
                      }`}
                  >
                    <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span className="sm:hidden">{label}</span>
                    <span className="hidden sm:inline">{fullLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Content */}
            <div className="flex-1 min-h-0 overflow-y-auto pl-[max(0.9rem,env(safe-area-inset-left))] pr-[max(0.9rem,env(safe-area-inset-right))] py-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] lg:p-5">
              {tab === 'browse' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm font-extrabold text-[#4A3222]">
                      Active Public PBB House Servers
                    </p>
                    <button
                      type="button"
                      onClick={onRefreshRooms}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] text-xs font-extrabold text-[#2B1B12] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Refresh</span>
                    </button>
                  </div>

                  {publicRooms.length === 0 ? (
                    <div className="rounded-2xl bg-[#F6E8CC] border-2 border-dashed border-[#C7B089] p-8 text-center">
                      <p className="font-display text-lg font-bold text-[#2B1B12]">
                        No public servers active yet!
                      </p>
                      <p className="mt-1 text-xs font-bold text-[#6E513E]">
                        Be the first Host—create a Tambay hangout, Hug a Housemate, or Habulan room!
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab('create')}
                        className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#D92654] text-white font-display font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Create Server</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {publicRooms.map((r) => (
                        <button
                          key={`${r.isLocal ? 'L' : 'O'}-${r.code}`}
                          type="button"
                          onClick={() => onJoinRoom(r.code, preferredChar, Boolean(r.isLocal))}
                          className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FFFDF8] hover:bg-[#F6E8CC] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] text-left cursor-pointer ui-btn"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded-md border text-[9px] font-extrabold uppercase shrink-0 bg-[#DBEAFE] text-[#1E40AF] border-[#2563EB]">
                                LIVE
                              </span>
                              {r.isPrivate && <Lock className="w-3.5 h-3.5 text-[#D97706] shrink-0" />}
                              <span className="font-display text-base font-bold text-[#2B1B12] truncate">
                                {r.name}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded-lg border text-[10px] font-extrabold ${MODE_LABELS[r.mode].badge}`}
                              >
                                {MODE_LABELS[r.mode].title}
                              </span>
                              <span className="text-[11px] font-bold text-[#6E513E]">
                                Host: {r.hostName}
                              </span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-display text-base font-bold text-[#D92654]">
                              {r.playerCount} / {r.maxPlayers}
                            </div>
                            <div className="text-[10px] font-extrabold uppercase text-[#059669]">
                              {r.status === 'playing' ? 'Live Now' : 'In Lobby'}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'create' && (
                <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-3 sm:gap-4 items-start">
                  {/* Left Sidebar: Choose Game Mode */}
                  <nav className="flex flex-col gap-1.5" aria-label="Multiplayer game modes">
                    {(['tambay', 'classic', 'tag', 'pasa_picha', 'dowee_donut'] as MultiplayerMode[]).map((m) => {
                      const info = MODE_LABELS[m];
                      const Icon = info.icon;
                      const active = mode === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setMode(m);
                            if (m === 'pasa_picha') {
                              setDurationSec(180);
                              setMaxPlayers(6);
                            } else if (m === 'dowee_donut') {
                              setDurationSec(480);
                              setMaxPlayers(6);
                            } else {
                              if (durationSec < 300) setDurationSec(300);
                              if (maxPlayers < 6) setMaxPlayers(20);
                            }
                          }}
                          className={`w-full rounded-2xl border-2 px-2.5 py-2 text-left flex items-center gap-2 transition-all cursor-pointer ${active
                            ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_3px_0_#D92654]'
                            : 'bg-[#FFFDF8] hover:bg-[#F3E5CA] text-[#2B1B12] border-[#C9AF82]'
                            }`}
                        >
                          <span
                            className="w-8 h-8 rounded-xl border-2 border-[#2B1B12] flex items-center justify-center text-white shrink-0"
                            style={{ backgroundColor: info.accent }}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="font-display text-xs sm:text-sm font-bold leading-tight truncate">
                              {info.title}
                            </div>
                            <div
                              className={`text-[9.5px] font-bold truncate ${active ? 'text-[#E7D5BA]' : 'text-[#6E513E]'
                                }`}
                            >
                              {info.shortTag}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </nav>

                  {/* Right Column: Preview Banner + Room Config + Circular Pick Housemate */}
                  <div className="flex flex-col gap-2.5">

                    {/* Preview Banner */}
                    <div className="relative w-full h-24 sm:h-28 rounded-2xl overflow-hidden border-2 border-[#2B1B12] bg-[#2B1B12]">
                      <img
                        src={MODE_LABELS[mode].preview}
                        alt={MODE_LABELS[mode].title}
                        className="w-full h-full object-cover"
                        draggable={false}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#221710]/80 via-[#221710]/20 to-transparent" />
                      <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-display text-lg sm:text-xl font-bold text-white drop-shadow-[0_2px_0_#2B1B12] leading-none truncate">
                            {MODE_LABELS[mode].title}
                          </h3>
                          <p className="text-[10.5px] font-bold text-[#FDE68A] drop-shadow truncate mt-0.5">
                            {MODE_LABELS[mode].desc}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-lg bg-[#FFF9EE]/95 border border-[#2B1B12] text-[10px] font-extrabold text-[#2B1B12] shrink-0">
                          {MODE_LABELS[mode].shortTag}
                        </span>
                      </div>
                    </div>

                    {/* Room Settings Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_auto_1fr] gap-2 items-end">
                      <div>
                        <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1">
                          Room Name
                        </label>
                        <input
                          type="text"
                          maxLength={28}
                          value={roomName}
                          onChange={(e) => setRoomName(e.target.value)}
                          placeholder="PBB Bahay ni Kuya"
                          className="w-full px-3 py-1.5 rounded-xl bg-white border-2 border-[#2B1B12] text-sm font-bold text-[#2B1B12]"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsPrivate(!isPrivate)}
                        className={`h-[38px] px-3 rounded-xl border-2 font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${isPrivate
                          ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                          : 'bg-[#ECFDF5] border-[#059669] text-[#065F46]'
                          }`}
                      >
                        {isPrivate ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                        <span>{isPrivate ? 'Private' : 'Public'}</span>
                      </button>

                      <div>
                        <div className="flex justify-between text-[10.5px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1">
                          <span>{mode === 'pasa_picha' || mode === 'dowee_donut' ? 'Team Cap' : 'Max Players'}</span>
                          <span className="text-[#D92654] tabular-nums">
                            {mode === 'pasa_picha' || mode === 'dowee_donut' ? '3v3 (6)' : maxPlayers}
                          </span>
                        </div>
                        {mode === 'pasa_picha' || mode === 'dowee_donut' ? (
                          <div className="h-[38px] px-3 rounded-xl bg-[#FEF3C7] border-2 border-[#D97706] text-[#92400E] font-display text-xs font-bold flex items-center justify-center">
                            Max 6 Players
                          </div>
                        ) : (
                          <div className="h-[38px] flex items-center px-1">
                            <input
                              type="range"
                              min={2}
                              max={20}
                              value={maxPlayers}
                              onChange={(e) => setMaxPlayers(Number(e.target.value))}
                              className="w-full accent-[#D92654] cursor-pointer"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Timer + Tag AI Fill Controls */}
                    {mode !== 'tambay' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                          Timer
                        </span>
                        {(mode === 'pasa_picha'
                          ? [120, 180]
                          : mode === 'dowee_donut'
                            ? [300, 480]
                            : [300, 600]
                        ).map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => setDurationSec(sec)}
                            className={`px-3.5 py-1 rounded-xl border-2 font-display text-xs font-bold cursor-pointer ${durationSec === sec
                              ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                              : 'bg-[#FFFDF8] text-[#2B1B12] border-[#D7BD8E]'
                              }`}
                          >
                            {sec / 60} min
                          </button>
                        ))}

                        {mode === 'tag' && (
                          <div className="flex-1 min-w-[200px] grid grid-cols-2 gap-2.5 pl-1">
                            <div>
                              <div className="flex justify-between text-[10px] font-extrabold text-[#1E3A8A]">
                                <span>Cast</span>
                                <span className="tabular-nums">{tagTargetPlayers}/18</span>
                              </div>
                              <input
                                type="range"
                                min={4}
                                max={18}
                                value={tagTargetPlayers}
                                onChange={(e) => setTagTargetPlayers(Number(e.target.value))}
                                className="w-full accent-[#2563EB] cursor-pointer"
                              />
                            </div>
                            <div>
                              <div className="flex justify-between text-[10px] font-extrabold text-[#991B1B]">
                                <span>Taya</span>
                                <span className="tabular-nums">{tagChaserCount}</span>
                              </div>
                              <input
                                type="range"
                                min={1}
                                max={4}
                                value={tagChaserCount}
                                onChange={(e) => setTagChaserCount(Number(e.target.value))}
                                className="w-full accent-[#DC2626] cursor-pointer"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {mode === 'classic' ? (
                      <div className="rounded-2xl bg-[#FFE4EC] border-2 border-[#E83663] p-3 text-center space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#9F1239]">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Random Roles on Match Start</span>
                        </div>
                        <p className="text-[11px] font-bold text-[#6E2139] leading-snug">
                          Players are randomly assigned <span className="font-extrabold">Ronnie</span>,{' '}
                          <span className="font-extrabold">Gehlee</span>, and <span className="font-extrabold">Jeo</span>.
                          Unassigned housemates are controlled by AI so the entire PBB House cast plays!
                        </p>
                      </div>
                    ) : (
                      <div className="pt-0.5">
                        <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                          <span className="uppercase tracking-wider">Pick Housemate</span>
                          <span style={{ color: MODE_LABELS[mode].accent }}>
                            {playableCast.find((c) => c.id === preferredChar)?.name ?? preferredChar}
                          </span>
                        </div>
                        <div className="grid grid-cols-6 sm:grid-cols-9 gap-2 place-items-center py-1">
                          {playableCast.map((c) => {
                            const selected = preferredChar === c.id;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setPreferredChar(c.id)}
                                title={c.name}
                                className={`w-10 h-10 sm:w-11 sm:h-11 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform cursor-pointer bg-transparent p-0 focus:outline-none ${selected
                                  ? 'scale-110'
                                  : 'hover:scale-105 opacity-90 hover:opacity-100'
                                  }`}
                                style={
                                  selected
                                    ? {
                                      boxShadow: `0 0 0 3px #FFF9EE, 0 0 0 6px ${MODE_LABELS[mode].accent}, 0 4px 10px rgba(43,27,18,0.28)`,
                                    }
                                    : undefined
                                }
                              >
                                <CastAvatar
                                  characterId={c.id}
                                  equippedSkins={equippedSkins}
                                  customAvatar={c.customConfig}
                                  customCharacters={customCharacters}
                                  className="w-full h-full"
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        onCreateRoom({
                          name: roomName.trim() || "Kuya's House",
                          mode,
                          isPrivate,
                          durationSec,
                          maxPlayers:
                            mode === 'pasa_picha' || mode === 'dowee_donut' ? 6 : maxPlayers,
                          tagTargetPlayers: mode === 'tag' ? tagTargetPlayers : undefined,
                          tagChaserCount: mode === 'tag' ? tagChaserCount : undefined,
                          characterId: preferredChar,
                          transport: 'online',
                        })
                      }
                      className="w-full h-11 sm:h-12 rounded-2xl text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer ui-btn"
                      style={{ backgroundColor: MODE_LABELS[mode].accent }}
                    >
                      <Play className="w-5 h-5 fill-white" />
                      <span>Launch {MODE_LABELS[mode].title}</span>
                    </button>
                  </div>
                </div>
              )}

              {tab === 'code' && (
                <div className="max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-[1.05fr_1fr] gap-4 items-center py-1 sm:py-3">
                  {/* Private Pass Card */}
                  <div className="rounded-3xl bg-gradient-to-b from-[#F7E8CC] to-[#EFE0C3] border-[3px] border-[#2B1B12] shadow-[0_6px_0_#2B1B12] p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-[#244EC2] border-[2.5px] border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center text-white shrink-0">
                        <Hash className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <span className="inline-block px-2 py-0.5 rounded-full bg-[#DBEAFE] border border-[#244EC2] text-[10px] font-extrabold uppercase tracking-wider text-[#1E3A8A]">
                          Private Room Pass
                        </span>
                        <h3 className="font-display text-xl sm:text-2xl font-bold text-[#2B1B12] leading-tight mt-0.5">
                          Join via Room Code
                        </h3>
                      </div>
                    </div>

                    <p className="text-xs font-bold text-[#5A3F2D] leading-snug">
                      Type the 6-character code shared by your host to enter their private PBB House lobby.
                    </p>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                        <span>Room Code</span>
                        <span className={joinCode.trim().length >= 4 ? 'text-[#059669]' : 'text-[#8D6E53]'}>
                          {joinCode.trim().length >= 4 ? 'Ready to Enter' : `${joinCode.trim().length}/6 chars`}
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={8}
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && joinCode.trim().length >= 4) {
                            onJoinRoom(joinCode.trim().toUpperCase(), preferredChar);
                          }
                        }}
                        placeholder="ROOM CODE"
                        className="w-full text-center font-display text-2xl sm:text-3xl font-bold tracking-[0.28em] px-4 py-3 rounded-2xl bg-[#FFFDF8] border-[3px] border-[#2B1B12] shadow-[inset_0_2px_0_rgba(43,27,18,0.12)] text-[#2B1B12] placeholder:text-[#C8B28E] placeholder:tracking-[0.14em] placeholder:text-lg sm:placeholder:text-xl uppercase focus:outline-none focus:ring-2 focus:ring-[#244EC2]"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={joinCode.trim().length < 4}
                      onClick={() => onJoinRoom(joinCode.trim().toUpperCase(), preferredChar)}
                      className="w-full py-3 rounded-2xl bg-[#244EC2] hover:bg-[#1D4ED8] disabled:opacity-45 text-white font-display text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer ui-btn"
                    >
                      <Play className="w-5 h-5 fill-white" />
                      <span>Enter House</span>
                    </button>
                  </div>

                  {/* Circular Pick Housemate Panel */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3 px-1">
                      <CastAvatar
                        characterId={preferredChar}
                        equippedSkins={equippedSkins}
                        customCharacters={customCharacters}
                        className="w-12 h-12 shrink-0 drop-shadow-[0_3px_0_rgba(43,27,18,0.25)]"
                      />
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                          Joining As
                        </div>
                        <div className="font-display text-lg font-bold text-[#244EC2] truncate leading-tight">
                          {playableCast.find((c) => c.id === preferredChar)?.name ?? preferredChar}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[#5A3F2D] mb-1.5 px-0.5">
                        <span>Pick Housemate</span>
                        <span className="text-[#6E513E]">Tap Avatar</span>
                      </div>
                      <div className="grid grid-cols-6 gap-2 place-items-center py-1">
                        {playableCast.map((c) => {
                          const selected = preferredChar === c.id;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setPreferredChar(c.id)}
                              title={c.name}
                              className={`w-10 h-10 sm:w-11 sm:h-11 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform cursor-pointer bg-transparent p-0 focus:outline-none ${selected
                                ? 'scale-110'
                                : 'hover:scale-105 opacity-90 hover:opacity-100'
                                }`}
                              style={
                                selected
                                  ? {
                                    boxShadow:
                                      '0 0 0 3px #FFF9EE, 0 0 0 6px #244EC2, 0 4px 10px rgba(43,27,18,0.28)',
                                  }
                                  : undefined
                              }
                            >
                              <CastAvatar
                                characterId={c.id}
                                equippedSkins={equippedSkins}
                                customAvatar={c.customConfig}
                                customCharacters={customCharacters}
                                className="w-full h-full"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'leaderboard' && (() => {
                const effectiveSource: 'global' | 'live' = user ? lbSource : 'live';
                const callerUid = user?.uid || localUid;
                const callerIdx = leaderboard.findIndex((r) => r.uid === callerUid);
                const callerRankLabel = callerIdx >= 0 ? `#${callerIdx + 1}` : 'Top 50+';
                const callerRow = callerIdx >= 0 ? leaderboard[callerIdx] : null;
                const callerDisplayName =
                  callerRow?.displayName || cloudProfile?.displayName || localName || 'Housemate';
                const callerChar =
                  callerRow?.favoriteCharacter ||
                  cloudProfile?.favoriteCharacter ||
                  favoriteCharacter ||
                  'ronnie';
                const callerSkins = callerRow?.equippedSkins || equippedSkins;
                const callerWins = callerRow?.wins ?? cloudProfile?.wins ?? 0;
                const callerTotalHugs = callerRow?.totalHugs ?? cloudProfile?.totalHugs ?? 0;
                const callerGehleeHugs = callerRow?.gehleeHugs ?? cloudProfile?.gehleeHugs ?? 0;
                const callerMatches = callerRow?.matchesPlayed ?? cloudProfile?.matchesPlayed ?? 0;
                const callerMetricValue =
                  lbMetric === 'wins'
                    ? callerWins
                    : lbMetric === 'totalHugs'
                      ? callerTotalHugs
                      : callerGehleeHugs;

                return (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() => setLbMetric('wins')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-display text-xs sm:text-sm font-bold border-2 cursor-pointer ${lbMetric === 'wins'
                            ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                            : 'bg-[#FFFDF8] text-[#2B1B12] border-[#D7BD8E]'
                            }`}
                        >
                          <Trophy className="w-3.5 h-3.5" />
                          <span>Wins</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setLbMetric('totalHugs')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-display text-xs sm:text-sm font-bold border-2 cursor-pointer ${lbMetric === 'totalHugs'
                            ? 'bg-[#D92654] text-white border-[#2B1B12]'
                            : 'bg-[#FFFDF8] text-[#2B1B12] border-[#D7BD8E]'
                            }`}
                        >
                          <Heart className="w-3.5 h-3.5" />
                          <span>Most Hugs</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setLbMetric('gehleeHugs')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-display text-xs sm:text-sm font-bold border-2 cursor-pointer ${lbMetric === 'gehleeHugs'
                            ? 'bg-[#D97706] text-white border-[#2B1B12]'
                            : 'bg-[#FFFDF8] text-[#2B1B12] border-[#D7BD8E]'
                            }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Gehlee Hugs</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {user && (
                          <div className="inline-flex rounded-xl border-2 border-[#D7BD8E] bg-[#FFFDF8] p-0.5 text-[11px] font-extrabold">
                            <button
                              type="button"
                              onClick={() => setLbSource('global')}
                              className={`px-2.5 py-1 rounded-lg cursor-pointer ${effectiveSource === 'global'
                                ? 'bg-[#2B1B12] text-[#FDE68A]'
                                : 'text-[#6E513E]'
                                }`}
                            >
                              Top 50 Global
                            </button>
                            <button
                              type="button"
                              onClick={() => setLbSource('live')}
                              className={`px-2.5 py-1 rounded-lg cursor-pointer ${effectiveSource === 'live'
                                ? 'bg-[#244EC2] text-white'
                                : 'text-[#6E513E]'
                                }`}
                            >
                              Live Server
                            </button>
                          </div>
                        )}
                        {!user && (
                          <span className="px-2.5 py-1 rounded-full bg-[#DBEAFE] border border-[#3B82F6] text-[10.5px] font-extrabold uppercase tracking-wider text-[#1E40AF]">
                            Live Standings · Top 50
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => void loadLeaderboard(lbMetric, effectiveSource, true)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F3E5CA] border-2 border-[#2B1B12] text-xs font-extrabold cursor-pointer"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${lbLoading ? 'animate-spin' : ''}`} />
                          <span>Refresh</span>
                        </button>
                      </div>
                    </div>

                    {!user && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#FFFBEB] border-2 border-[#F59E0B]">
                        <div className="text-xs font-bold text-[#92400E]">
                          Sign in with Google to view the persistent Top 50 Global Leaderboard and save your career rank.
                        </div>
                        <button
                          type="button"
                          disabled={authLoading}
                          onClick={onGoogleSignIn}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-xs font-bold border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer shrink-0"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          <span>{authLoading ? 'Signing In...' : 'Sign In'}</span>
                        </button>
                      </div>
                    )}

                    {lbLoading ? (
                      <div className="py-10 text-center text-sm font-bold text-[#6E513E]">
                        {effectiveSource === 'global'
                          ? 'Loading Top 50 Global Housemates...'
                          : 'Loading Live Server Standings...'}
                      </div>
                    ) : leaderboard.length === 0 ? (
                      <div className="py-10 text-center text-sm font-bold text-[#6E513E]">
                        {effectiveSource === 'global'
                          ? 'No leaderboard records yet. Play a match to claim #1 in the Top 50!'
                          : 'No completed live matches on this server yet. Start a round to appear here!'}
                      </div>
                    ) : (
                      <div className="max-h-[44vh] overflow-y-auto pr-1 space-y-1.5">
                        {leaderboard.slice(0, 50).map((row, idx) => (
                          <button
                            key={row.uid}
                            type="button"
                            onClick={() => setInspectedProfile(row)}
                            className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border-2 text-left cursor-pointer transition-colors ${row.uid === callerUid
                              ? 'bg-[#ECFDF5] border-[#059669]'
                              : idx === 0
                                ? 'bg-[#FFFBEB] hover:bg-[#FEF3C7] border-[#D97706]'
                                : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] border-[#DEC498]'
                              }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-xs sm:text-sm border-2 border-[#2B1B12] shadow-[0_2px_0_rgba(43,27,18,0.22)] shrink-0 ${idx === 0
                                  ? 'bg-[#FACC15] text-[#2B1B12]'
                                  : idx === 1
                                    ? 'bg-[#E2E8F0] text-[#2B1B12]'
                                    : idx === 2
                                      ? 'bg-[#FDBA74] text-[#2B1B12]'
                                      : 'bg-[#FFF9EE] text-[#6E513E]'
                                  }`}
                              >
                                #{idx + 1}
                              </span>
                              <CastAvatar
                                characterId={row.favoriteCharacter}
                                equippedSkins={row.equippedSkins}
                                className="w-9 h-9 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-display text-sm sm:text-base font-bold text-[#2B1B12] truncate">
                                    {row.displayName}
                                  </span>
                                  {row.uid === callerUid && (
                                    <span className="px-1.5 py-0.2 rounded-full bg-[#059669] text-white text-[9px] font-extrabold shrink-0">
                                      YOU
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10.5px] font-bold text-[#6E513E]">
                                  Wins: {row.wins} · Matches: {row.matchesPlayed}
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              {lbMetric === 'wins' ? (
                                (() => {
                                  const r = computeRankProgress(row.wins);
                                  return (
                                    <div className="flex items-center gap-1.5">
                                      <RankTierIcon tierId={r.tier.id} className="w-8 h-8 shrink-0" />
                                      <div className="text-right leading-tight">
                                        <div className="font-display text-xs sm:text-sm font-bold" style={{ color: r.tier.text }}>
                                          {r.shortLabel}
                                        </div>
                                        <div className="text-[10px] font-extrabold text-[#6E513E] tabular-nums">
                                          {row.wins} {row.wins === 1 ? 'win' : 'wins'}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })()
                              ) : (
                                <>
                                  <div className="font-display text-lg font-bold text-[#D92654] tabular-nums">
                                    {(lbMetric === 'totalHugs' ? row.totalHugs : row.gehleeHugs).toLocaleString()}
                                  </div>
                                  <div className="text-[10px] font-extrabold uppercase text-[#6E513E]">
                                    {lbMetric === 'totalHugs' ? 'Total Hugs' : 'Gehlee Hugs'}
                                  </div>
                                </>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Pinned Caller Rank Card */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#ECFDF5] border-2 border-[#059669] shadow-[0_3px_0_rgba(5,150,105,0.22)]">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-2.5 h-8 rounded-full flex items-center justify-center font-display font-bold text-xs bg-[#059669] text-white border-2 border-[#2B1B12] shrink-0">
                          {callerRankLabel}
                        </span>
                        <CastAvatar
                          characterId={callerChar}
                          equippedSkins={callerSkins}
                          customCharacters={customCharacters}
                          className="w-9 h-9 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-sm font-bold text-[#064E3B] truncate">
                              {callerDisplayName}
                            </span>
                            <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#047857]">
                              Your Rank
                            </span>
                          </div>
                          <div className="text-[10.5px] font-bold text-[#047857] tabular-nums">
                            {lbMetric === 'wins'
                              ? `${callerMetricValue.toLocaleString()} ${callerMetricValue === 1 ? 'win' : 'wins'}`
                              : lbMetric === 'totalHugs'
                                ? `${callerMetricValue.toLocaleString()} Total Hugs`
                                : `${callerMetricValue.toLocaleString()} Gehlee Hugs`}{' '}
                            · Matches: {callerMatches}
                          </div>
                        </div>
                      </div>

                      {onOpenProfile && (
                        <button
                          type="button"
                          onClick={onOpenProfile}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFDF8] hover:bg-[#FEF3C7] text-[#2B1B12] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] text-xs font-extrabold cursor-pointer shrink-0"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit Profile</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* Inspect Other Player Card Modal */}
        {inspectedProfile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
            <div className="max-w-sm w-full rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12] p-5 text-center relative animate-pop-in">
              <button
                type="button"
                onClick={() => setInspectedProfile(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-xl bg-[#F3E5CA] border-2 border-[#2B1B12] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex justify-center">
                <CastAvatar
                  characterId={inspectedProfile.favoriteCharacter}
                  equippedSkins={inspectedProfile.equippedSkins}
                  className="w-16 h-16"
                />
              </div>
              <h4 className="mt-2 font-display text-xl font-bold text-[#2B1B12]">
                {inspectedProfile.displayName}
              </h4>
              <p className="text-xs font-extrabold text-[#9A4B16]">
                Main: {playableCast.find((c) => c.id === inspectedProfile.favoriteCharacter)?.name ?? 'Housemate'}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-bold">
                <div className="p-2 rounded-xl bg-[#FFE4EC] border border-[#F9A8D4]">
                  <div className="font-display text-lg text-[#BE123C]">{inspectedProfile.totalHugs}</div>
                  <div>Total Hugs</div>
                </div>
                <div className="p-2 rounded-xl bg-[#FEF3C7] border border-[#FCD34D]">
                  <div className="font-display text-lg text-[#B45309]">{inspectedProfile.gehleeHugs}</div>
                  <div>Gehlee Hugs</div>
                </div>
                <div className="p-2 rounded-xl bg-[#ECFDF5] border border-[#6EE7B7]">
                  <div className="font-display text-lg text-[#047857]">{inspectedProfile.wins}</div>
                  <div>Wins</div>
                </div>
                <div className="p-2 rounded-xl bg-[#DBEAFE] border border-[#93C5FD]">
                  <div className="font-display text-lg text-[#1D4ED8]">{inspectedProfile.tagsMade}</div>
                  <div>Tags Made</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
