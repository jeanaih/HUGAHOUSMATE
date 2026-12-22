import type { HousemateProfile } from './types';

export type ShopHousemateGender = 'boy' | 'girl';

export interface ShopHousemateDef {
  id: string;
  name: string;
  moniker: string;
  gender: ShopHousemateGender;
  price: number;
  accent: string;
  badgeBg: string;
  profile: HousemateProfile;
}

export interface HousemateRosterState {
  ownedIds: string[];
  /**
   * Maps a replaceable default housemate ID (NEVER jeo, gehlee, or ronnie)
   * to an owned Shop Housemate ID that replaces them in the active 18-cast house!
   */
  replacements: Record<string, string>;
}

export const HOUSEMATE_ROSTER_STORAGE_KEY = 'hugahousemate_roster_v1';

// Jeo, Gehlee, and Ronnie are core housemates and can NEVER be unequipped or replaced
export const CORE_PROTECTED_HOUSEMATE_IDS = new Set<string>(['jeo', 'gehlee', 'ronnie']);

// Replaceable default cast IDs (15 total: 9 girls + 6 boys)
export const REPLACEABLE_GIRL_IDS = [
  'mikee',
  'lorelaine',
  'daniela',
  'lexi',
  'bela',
  'lans',
  'winwyn',
  'victoria',
  'yza',
] as const;

export const REPLACEABLE_BOY_IDS = [
  'nathan',
  'primo',
  'race',
  'eugene',
  'allen',
  'anthony',
] as const;

export const REPLACEABLE_GIRL_ID_SET = new Set<string>(REPLACEABLE_GIRL_IDS);
export const REPLACEABLE_BOY_ID_SET = new Set<string>(REPLACEABLE_BOY_IDS);

export const ALL_REPLACEABLE_DEFAULT_IDS = new Set<string>([
  ...REPLACEABLE_GIRL_IDS,
  ...REPLACEABLE_BOY_IDS,
]);

export const SHOP_HOUSEMATES: ShopHousemateDef[] = [
  {
    id: 'robbie',
    name: 'Robbie',
    moniker: 'Ang Dedicated Son ng Pasig',
    gender: 'boy',
    price: 1500,
    accent: '#2554C7',
    badgeBg: '#DBEAFE',
    profile: {
      id: 'robbie',
      name: 'Robbie',
      primary: '#2554C7',
      stripe: '#FFFFFF',
      pants: '#1E293B',
      hair: '#1E1916',
      skin: '#EEB88E',
      accent: '#FFFFFF',
      hairStyle: 'robbie-swept',
      outfitStyle: 'robbie-paisley',
      baseSpeed: 114,
      fleeSpeed: 252,
      jukeStrength: 0.36,
      jukeFreq: 2.3,
      fleeLines: ['Wait lang, bro!', 'Pasig sprint!', 'Hala takbo!'],
      idleLines: ['Dedicated sa task!', 'Pasig represent!', 'Smile lang lagi!'],
      hugLines: ['Solid hug, bro!', 'Good vibes!', 'Salamat housemate!'],
    },
  },
  {
    id: 'ethan',
    name: 'Ethan',
    moniker: 'Ang Sporty Palangga ng Bacolod',
    gender: 'boy',
    price: 1500,
    accent: '#9F1239',
    badgeBg: '#FFE4E6',
    profile: {
      id: 'ethan',
      name: 'Ethan',
      primary: '#881337',
      stripe: '#1E3A5F',
      pants: '#1E293B',
      hair: '#261D19',
      skin: '#ECB488',
      accent: '#E2E8F0',
      hairStyle: 'ethan-wavy-part',
      outfitStyle: 'ethan-maroon-jersey',
      baseSpeed: 118,
      fleeSpeed: 258,
      jukeStrength: 0.4,
      jukeFreq: 2.5,
      fleeLines: ['Bacolod speed!', 'Catch me if you can!', 'Game on!'],
      idleLines: ['Sporty palangga!', 'Tara warm-up!', 'Jersey #7 ready!'],
      hugLines: ['Palangga hug!', 'Nice game!', 'Good vibes sa bahay!'],
    },
  },
  {
    id: 'calix',
    name: 'Calix',
    moniker: 'Ang Rampanalong Apo ng Pampanga',
    gender: 'boy',
    price: 1800,
    accent: '#15803D',
    badgeBg: '#DCFCE7',
    profile: {
      id: 'calix',
      name: 'Calix',
      primary: '#6B4E3D',
      stripe: '#15803D',
      pants: '#4A362A',
      hair: '#1D1A18',
      skin: '#F3C39E',
      accent: '#F8FAFC',
      hairStyle: 'calix-parted',
      outfitStyle: 'calix-pageant-suit',
      baseSpeed: 114,
      fleeSpeed: 250,
      jukeStrength: 0.35,
      jukeFreq: 2.2,
      fleeLines: ['Rampa walk muna!', 'Pampanga pride!', 'Hold that pose!'],
      idleLines: ['Mister Teen vibes!', 'Fresh suit check!', 'Pampanga represent!'],
      hugLines: ['Gentleman hug!', 'Thank you!', 'Rampanalo sa bahay!'],
    },
  },
  {
    id: 'nicole',
    name: 'Nicole',
    moniker: 'Ang Pretty Dependable Ate ng Bohol',
    gender: 'girl',
    price: 1800,
    accent: '#EC4899',
    badgeBg: '#FCE7F3',
    profile: {
      id: 'nicole',
      name: 'Nicole',
      primary: '#F43F5E',
      stripe: '#F9A8D4',
      pants: '#FFFDF8',
      hair: '#36241B',
      skin: '#E5A275',
      accent: '#F9A8D4',
      hairStyle: 'nicole-halfup',
      outfitStyle: 'nicole-pink-tiedye',
      baseSpeed: 116,
      fleeSpeed: 254,
      jukeStrength: 0.38,
      jukeFreq: 2.4,
      fleeLines: ['Bohol sprint!', 'Wait lang po!', 'Ate mode ON!'],
      idleLines: ['Dependable Ate ng Bohol!', 'Floral earrings check! 🌸', 'Smile lang!'],
      hugLines: ['So sweet!', 'Ate hug! 💕', 'Thank you!'],
    },
  },
  {
    id: 'raheel',
    name: 'Raheel',
    moniker: 'Ang Brusko Boksingero ng Las Piñas',
    gender: 'boy',
    price: 2000,
    accent: '#DC2626',
    badgeBg: '#FEE2E2',
    profile: {
      id: 'raheel',
      name: 'Raheel',
      primary: '#18181B',
      stripe: '#DC2626',
      pants: '#F8FAFC',
      hair: '#1F1A17',
      skin: '#F1BE98',
      accent: '#DC2626',
      hairStyle: 'raheel-tousled',
      outfitStyle: 'raheel-boxer',
      baseSpeed: 118,
      fleeSpeed: 260,
      jukeStrength: 0.42,
      jukeFreq: 2.6,
      fleeLines: ['Bob & weave! 🥊', 'Las Piñas footwork!', 'Can’t touch this!'],
      idleLines: ['Shadowboxing muna! 🥊', 'Gloves on, ready!', 'Brusko Boksingero!'],
      hugLines: ['Careful sa gloves! 🥊', 'Respect bro!', 'Good round!'],
    },
  },
  {
    id: 'cianne',
    name: 'Cianne',
    moniker: 'Ang Madlang Babe ng Antipolo',
    gender: 'girl',
    price: 2000,
    accent: '#DC2626',
    badgeBg: '#FEE2E2',
    profile: {
      id: 'cianne',
      name: 'Cianne',
      primary: '#DC2626',
      stripe: '#B91C1C',
      pants: '#B91C1C',
      hair: '#4A251B',
      skin: '#E9AA7D',
      accent: '#FCA5A5',
      hairStyle: 'cianne-glam-waves',
      outfitStyle: 'cianne-red-ruffle',
      baseSpeed: 116,
      fleeSpeed: 254,
      jukeStrength: 0.39,
      jukeFreq: 2.4,
      fleeLines: ['Madlang run!', 'Antipolo slay!', 'Wait lang!'],
      idleLines: ['What’s up madlang housemates!', 'Red glam check! ❤️', 'Antipolo pride!'],
      hugLines: ['Sweet naman! ❤️', 'Aww thank you!', 'Slay hug!'],
    },
  },
  {
    id: 'shea',
    name: 'Shea',
    moniker: 'Ang Miss Ma-beauting Anak ng Rizal',
    gender: 'girl',
    price: 2200,
    accent: '#64748B',
    badgeBg: '#F1F5F9',
    profile: {
      id: 'shea',
      name: 'Shea',
      primary: '#9CA3AF',
      stripe: '#E2E8F0',
      pants: '#9CA3AF',
      hair: '#181514',
      skin: '#E2A476',
      accent: '#F8FAFC',
      hairStyle: 'shea-sleek-straight',
      outfitStyle: 'shea-silver-corset',
      baseSpeed: 115,
      fleeSpeed: 252,
      jukeStrength: 0.36,
      jukeFreq: 2.3,
      fleeLines: ['Graceful escape!', 'Rizal queen run!', 'Watch the gown!'],
      idleLines: ['Miss Ma-beauting Anak ng Rizal! 👑', 'Crown check! ✨', 'Sparkle lang!'],
      hugLines: ['So sweet! ✨', 'Queen hug!', 'Thank you!'],
    },
  },
  {
    id: 'ahtisa',
    name: 'Ahtisa',
    moniker: 'Miss Universe Philippines Queen',
    gender: 'girl',
    price: 2500,
    accent: '#D97706',
    badgeBg: '#FEF3C7',
    profile: {
      id: 'ahtisa',
      name: 'Ahtisa',
      primary: '#18181B',
      stripe: '#F8FAFC',
      pants: '#18181B',
      hair: '#1F1815',
      skin: '#F7D0B5',
      accent: '#F59E0B',
      hairStyle: 'ahtisa-crown-waves',
      outfitStyle: 'ahtisa-muph-sash',
      baseSpeed: 117,
      fleeSpeed: 256,
      jukeStrength: 0.4,
      jukeFreq: 2.5,
      fleeLines: ['Pasarela dash! 👑', 'Universe walk!', 'Catch the queen!'],
      idleLines: ['Miss Universe Philippines! 👑', 'Sash & gold cuffs ready! ✨', 'Confidence is key!'],
      hugLines: ['Royal hug! 👑', 'So sweet naman!', 'Mabuhay! ✨'],
    },
  },
  {
    id: 'andrei',
    name: 'Andrei',
    moniker: 'Converge FiberXers #9 Baller',
    gender: 'boy',
    price: 2200,
    accent: '#6D28D9',
    badgeBg: '#EDE9FE',
    profile: {
      id: 'andrei',
      name: 'Andrei',
      primary: '#5B21B6',
      stripe: '#2DD4BF',
      pants: '#5B21B6',
      hair: '#1F1B18',
      skin: '#E9B087',
      accent: '#2DD4BF',
      hairStyle: 'andrei-buzz',
      outfitStyle: 'andrei-converge-9',
      baseSpeed: 120,
      fleeSpeed: 262,
      jukeStrength: 0.44,
      jukeFreq: 2.6,
      fleeLines: ['Fast break! 🏀', 'Crossover move!', '#9 on the move!'],
      idleLines: ['Converge #9 ready! 🏀', 'Shootaround muna!', 'Defense wins games!'],
      hugLines: ['Team huddle hug! 🏀', 'Good game bro!', 'Solid!'],
    },
  },
];

export const SHOP_HOUSEMATE_PROFILES: HousemateProfile[] = SHOP_HOUSEMATES.map((h) => h.profile);

export const SHOP_HOUSEMATE_ID_SET = new Set<string>(SHOP_HOUSEMATES.map((h) => h.id));

export function getShopHousemateById(id: string): ShopHousemateDef | undefined {
  return SHOP_HOUSEMATES.find((h) => h.id === id);
}

export function findShopHousemateProfile(id: string): HousemateProfile | undefined {
  return SHOP_HOUSEMATES.find((h) => h.id === id)?.profile;
}

export function isValidReplacementPair(baseId: string, shopHousemateId: string): boolean {
  if (CORE_PROTECTED_HOUSEMATE_IDS.has(baseId)) return false;
  const shopDef = getShopHousemateById(shopHousemateId);
  if (!shopDef) return false;
  return shopDef.gender === 'boy'
    ? REPLACEABLE_BOY_ID_SET.has(baseId)
    : REPLACEABLE_GIRL_ID_SET.has(baseId);
}

export function emptyHousemateRoster(): HousemateRosterState {
  return {
    ownedIds: [],
    replacements: {},
  };
}

export function sanitizeHousemateRoster(raw: unknown): HousemateRosterState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return emptyHousemateRoster();
  }
  const obj = raw as Record<string, unknown>;
  const ownedSet = new Set<string>();
  if (Array.isArray(obj.ownedIds)) {
    for (const id of obj.ownedIds) {
      if (typeof id === 'string' && SHOP_HOUSEMATE_ID_SET.has(id)) {
        ownedSet.add(id);
      }
    }
  }
  const replacements: Record<string, string> = {};
  const usedNewIds = new Set<string>();
  if (obj.replacements && typeof obj.replacements === 'object' && !Array.isArray(obj.replacements)) {
    for (const [baseId, newId] of Object.entries(obj.replacements as Record<string, unknown>)) {
      if (
        typeof newId === 'string' &&
        isValidReplacementPair(baseId, newId) &&
        ownedSet.has(newId) &&
        !usedNewIds.has(newId)
      ) {
        replacements[baseId] = newId;
        usedNewIds.add(newId);
      }
    }
  }
  return {
    ownedIds: Array.from(ownedSet),
    replacements,
  };
}

export function mergeHousemateRoster(
  local: HousemateRosterState,
  cloud?: Partial<HousemateRosterState> | null,
): HousemateRosterState {
  const cleanLocal = sanitizeHousemateRoster(local);
  if (!cloud) return cleanLocal;
  const cleanCloud = sanitizeHousemateRoster(cloud);
  const ownedSet = new Set<string>([...cleanCloud.ownedIds, ...cleanLocal.ownedIds]);
  // Start from cloud replacements, then fill in any non-conflicting local replacements
  const mergedRep: Record<string, string> = { ...cleanCloud.replacements };
  const usedNew = new Set<string>(Object.values(mergedRep));
  for (const [baseId, newId] of Object.entries(cleanLocal.replacements)) {
    if (!mergedRep[baseId] && ownedSet.has(newId) && !usedNew.has(newId)) {
      mergedRep[baseId] = newId;
      usedNew.add(newId);
    }
  }
  return sanitizeHousemateRoster({
    ownedIds: Array.from(ownedSet),
    replacements: mergedRep,
  });
}

export function loadHousemateRoster(): HousemateRosterState {
  try {
    const raw = window.localStorage.getItem(HOUSEMATE_ROSTER_STORAGE_KEY);
    if (!raw) return emptyHousemateRoster();
    return sanitizeHousemateRoster(JSON.parse(raw));
  } catch {
    return emptyHousemateRoster();
  }
}

export function saveHousemateRoster(roster: HousemateRosterState): void {
  try {
    window.localStorage.setItem(
      HOUSEMATE_ROSTER_STORAGE_KEY,
      JSON.stringify(sanitizeHousemateRoster(roster)),
    );
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Returns which default housemate ID (if any) a given shop housemate is currently replacing.
 */
export function getReplacedDefaultId(
  roster: HousemateRosterState,
  shopHousemateId: string,
): string | null {
  for (const [baseId, newId] of Object.entries(roster.replacements)) {
    if (newId === shopHousemateId) return baseId;
  }
  return null;
}

/**
 * Equip an owned shop housemate by replacing a specific replaceable default housemate
 * (NEVER Jeo, Gehlee, or Ronnie).
 */
export function equipShopHousemateInRoster(
  roster: HousemateRosterState,
  shopHousemateId: string,
  replaceDefaultId: string,
): HousemateRosterState {
  const clean = sanitizeHousemateRoster(roster);
  if (!clean.ownedIds.includes(shopHousemateId)) return clean;
  if (!isValidReplacementPair(replaceDefaultId, shopHousemateId)) {
    return clean;
  }
  const nextRep: Record<string, string> = {};
  for (const [baseId, newId] of Object.entries(clean.replacements)) {
    // Remove previous slot if this shop housemate was already equipped elsewhere
    if (newId === shopHousemateId) continue;
    nextRep[baseId] = newId;
  }
  nextRep[replaceDefaultId] = shopHousemateId;
  return sanitizeHousemateRoster({
    ownedIds: clean.ownedIds,
    replacements: nextRep,
  });
}

/**
 * Unequip an active shop housemate, restoring the original default housemate.
 */
export function unequipShopHousemateInRoster(
  roster: HousemateRosterState,
  shopHousemateId: string,
): HousemateRosterState {
  const clean = sanitizeHousemateRoster(roster);
  const nextRep: Record<string, string> = {};
  for (const [baseId, newId] of Object.entries(clean.replacements)) {
    if (newId !== shopHousemateId) nextRep[baseId] = newId;
  }
  return sanitizeHousemateRoster({
    ownedIds: clean.ownedIds,
    replacements: nextRep,
  });
}

/**
 * Resolve an active cast ID given a default cast ID and the player's roster replacements.
 */
export function resolveActiveCastId(
  defaultId: string,
  roster?: HousemateRosterState | null,
): string {
  if (!roster || CORE_PROTECTED_HOUSEMATE_IDS.has(defaultId)) return defaultId;
  const rep = roster.replacements[defaultId];
  if (
    rep &&
    roster.ownedIds.includes(rep) &&
    SHOP_HOUSEMATE_ID_SET.has(rep) &&
    isValidReplacementPair(defaultId, rep)
  ) {
    return rep;
  }
  return defaultId;
}

/**
 * Apply roster replacements onto a base profile array (preserving slot bedId & isNpc role).
 */
export function applyRosterToProfiles(
  baseProfiles: HousemateProfile[],
  roster?: HousemateRosterState | null,
): HousemateProfile[] {
  if (!roster || Object.keys(roster.replacements).length === 0) {
    return baseProfiles;
  }
  return baseProfiles.map((base) => {
    const activeId = resolveActiveCastId(base.id, roster);
    if (activeId === base.id) return base;
    const shopDef = getShopHousemateById(activeId);
    if (!shopDef) return base;
    return {
      ...shopDef.profile,
      bedId: base.bedId,
      isNpc: base.isNpc,
    };
  });
}
