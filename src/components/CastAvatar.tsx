import { memo, useEffect, useRef } from 'react';
import {
  applyEquippedSkinToProfile,
  getOptimalCanvasDpr,
  HOUSEMATE_PROFILES,
  NPC_PROFILES,
} from '../game/config';
import {
  createDefaultCustomConfig,
  isCustomCharacterId,
  type CustomCharacterConfig,
} from '../game/customCharacter';
import { drawCustomChibi } from '../game/customCharacterRenderer';
import {
  findShopHousemateProfile,
  resolveActiveCastId,
  SHOP_HOUSEMATE_PROFILES,
  type HousemateRosterState,
} from '../game/newHousemates';
import type { HousemateProfile } from '../game/types';
import { HousematePortrait, JeoPortrait, RonniePortrait } from './CharacterAvatar';

const ALL_CAST_BASE_MAP = new Map<string, HousemateProfile>(
  [...HOUSEMATE_PROFILES, ...NPC_PROFILES, ...SHOP_HOUSEMATE_PROFILES].map((p) => [p.id, p]),
);
const SKINNED_PROFILE_CACHE = new Map<string, HousemateProfile>();

function getCachedSkinnedProfile(characterId: string, skinId?: string): HousemateProfile {
  const base =
    ALL_CAST_BASE_MAP.get(characterId) ??
    findShopHousemateProfile(characterId) ??
    HOUSEMATE_PROFILES[0];
  const key = `${base.id}:${skinId ?? ''}`;
  let skinned = SKINNED_PROFILE_CACHE.get(key);
  if (!skinned) {
    skinned = skinId
      ? applyEquippedSkinToProfile(base, { [base.id]: skinId })
      : base;
    SKINNED_PROFILE_CACHE.set(key, skinned);
  }
  return skinned;
}

export interface PlayableCastOption {
  id: string;
  name: string;
  tag: string;
  customConfig?: CustomCharacterConfig;
}

export const ALL_PLAYABLE_CAST: PlayableCastOption[] = [
  { id: 'ronnie', name: 'Ronnie', tag: 'Hugger' },
  { id: 'jeo', name: 'Jeo', tag: 'Guard' },
  ...HOUSEMATE_PROFILES.map((h) => ({
    id: h.id,
    name: h.name,
    tag: h.id === 'gehlee' ? 'Gold' : 'Girl',
  })),
  ...NPC_PROFILES.map((n) => ({
    id: n.id,
    name: n.name,
    tag: 'Boy',
  })),
];

export function buildPlayableCastList(
  customCharacters?: CustomCharacterConfig[],
  housemateRoster?: HousemateRosterState,
): PlayableCastOption[] {
  const customs: PlayableCastOption[] = (customCharacters ?? []).map((c, idx) => ({
    id: c.id,
    name: c.name || `Custom #${idx + 1}`,
    tag: 'Custom',
    customConfig: c,
  }));
  const activeBase = ALL_PLAYABLE_CAST.map((entry) => {
    const resolvedId = resolveActiveCastId(entry.id, housemateRoster);
    if (resolvedId === entry.id) return entry;
    const shopProf = findShopHousemateProfile(resolvedId);
    if (!shopProf) return entry;
    return {
      id: shopProf.id,
      name: shopProf.name,
      tag: 'New HM',
    };
  });
  return [...customs, ...activeBase];
}

export const CustomChibiPortrait = memo(function CustomChibiPortrait({
  config,
  className = 'w-10 h-10',
  direction = 'front',
}: {
  config: CustomCharacterConfig;
  className?: string;
  direction?: 'front' | 'back' | 'left' | 'right';
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = getOptimalCanvasDpr();
    const size = 96;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    drawCustomChibi(
      ctx,
      config,
      {
        x: size / 2,
        y: size * 0.94,
        direction,
        animTime: 0,
        isMoving: false,
        scale: 0.94,
      },
      0,
    );
  }, [config, direction]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={config.name}
      className={`block shrink-0 ${className}`}
    />
  );
});

interface CastAvatarProps {
  characterId: string;
  equippedSkins?: Record<string, string>;
  customAvatar?: CustomCharacterConfig;
  customCharacters?: CustomCharacterConfig[];
  frameless?: boolean;
  className?: string;
}

export const CastAvatar = memo(
  function CastAvatar({
    characterId,
    equippedSkins,
    customAvatar,
    customCharacters,
    frameless = false,
    className = 'w-10 h-10',
  }: CastAvatarProps) {
    const resolvedCustom =
      customAvatar ??
      (isCustomCharacterId(characterId)
        ? customCharacters?.find((c) => c.id === characterId) ?? {
            ...createDefaultCustomConfig(0),
            id: characterId,
            name: 'Custom',
          }
        : undefined);

    if (resolvedCustom) {
      return <CustomChibiPortrait config={resolvedCustom} className={className} />;
    }
    if (characterId === 'ronnie') {
      return <RonniePortrait skinId={equippedSkins?.ronnie} frameless={frameless} className={className} />;
    }
    if (characterId === 'jeo') {
      return <JeoPortrait skinId={equippedSkins?.jeo} frameless={frameless} className={className} />;
    }
    const skinned = getCachedSkinnedProfile(characterId, equippedSkins?.[characterId]);
    return (
      <HousematePortrait
        profile={skinned}
        goldOutline={skinned.id === 'gehlee'}
        frameless={frameless}
        className={className}
      />
    );
  },
  (prev, next) => {
    if (
      prev.characterId !== next.characterId ||
      prev.frameless !== next.frameless ||
      prev.className !== next.className
    ) {
      return false;
    }
    if (prev.customAvatar !== next.customAvatar) return false;
    if (isCustomCharacterId(prev.characterId) && prev.customCharacters !== next.customCharacters) {
      return false;
    }
    return prev.equippedSkins?.[prev.characterId] === next.equippedSkins?.[next.characterId];
  },
);
