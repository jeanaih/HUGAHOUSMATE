export type BagItemId = 'mop' | 'speed_soda' | 'shield_charm' | 'summon_shea';

export type BagInventory = Record<BagItemId, number>;

export const BAG_ITEMS_STORAGE_KEY = 'hugahousemate_bag_items_v1';
export const EQUIP_MOP_STORAGE_KEY = 'hugahousemate_equip_mop_v1';
export const EQUIP_SHIELD_STORAGE_KEY = 'hugahousemate_equip_shield_v1';
export const EQUIP_SPEED_SODA_STORAGE_KEY = 'hugahousemate_equip_speed_soda_v1';
export const EQUIP_SUMMON_SHEA_STORAGE_KEY = 'hugahousemate_equip_summon_shea_v1';

export interface HouseShopItem {
  id: BagItemId;
  name: string;
  shortName: string;
  gameLabel: string;
  effectLabel: string;
  description: string;
  price: number;
  accent: string;
  badgeBg: string;
}

export const HOUSE_SHOP_ITEMS: HouseShopItem[] = [
  {
    id: 'mop',
    name: 'House Mop',
    shortName: 'Mop',
    gameLabel: 'Hug a Housemate',
    effectLabel: '1-Match Weapon',
    description:
      'Start holding your own Mop to bonk & stun Jeo! Drops when you hug—watch out, Jeo guards and reclaims it! Consumed after 1 game.',
    price: 4000,
    accent: '#0284C7',
    badgeBg: '#E0F2FE',
  },
  {
    id: 'shield_charm',
    name: 'Shield Charm',
    shortName: 'Shield',
    gameLabel: 'Hug a Housemate',
    effectLabel: 'Blocks 2 Bonks',
    description:
      'Golden charm that absorbs your first 2 Jeo hits with zero stun or coin penalty! Consumed after 1 game.',
    price: 1000,
    accent: '#D97706',
    badgeBg: '#FEF3C7',
  },
  {
    id: 'summon_shea',
    name: 'Summon Shea',
    shortName: 'Shea',
    gameLabel: 'Hug a Housemate',
    effectLabel: '30s Jeo Distract',
    description:
      'Tap button or press 1 in-game to summon Shea! She talks to Jeo for 30s so he completely ignores you. Consumed on use.',
    price: 6700,
    accent: '#EC4899',
    badgeBg: '#FCE7F3',
  },
  {
    id: 'speed_soda',
    name: 'Speed Soda',
    shortName: 'Soda',
    gameLabel: 'Tag / Habulan',
    effectLabel: '12s Turbo Boost',
    description:
      'Tap the Soda button or press 2 in Solo or Online Tag / Habulan for 12s of Turbo Speed & infinite stamina! Consumed on use.',
    price: 3000,
    accent: '#059669',
    badgeBg: '#D1FAE5',
  },
];

export function emptyBagInventory(): BagInventory {
  return {
    mop: 0,
    speed_soda: 0,
    shield_charm: 0,
    summon_shea: 0,
  };
}

function clampCount(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(99, Math.floor(v)));
}

export function sanitizeBagInventory(raw: unknown): BagInventory {
  const base = emptyBagInventory();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;
  return {
    mop: clampCount(obj.mop),
    speed_soda: clampCount(obj.speed_soda),
    shield_charm: clampCount(obj.shield_charm),
    summon_shea: clampCount(obj.summon_shea),
  };
}

export function mergeBagInventory(
  local: BagInventory,
  cloud?: Partial<BagInventory> | null,
): BagInventory {
  if (!cloud) return sanitizeBagInventory(local);
  return {
    mop: Math.min(99, clampCount(local.mop) + clampCount(cloud.mop)),
    speed_soda: Math.min(99, clampCount(local.speed_soda) + clampCount(cloud.speed_soda)),
    shield_charm: Math.min(99, clampCount(local.shield_charm) + clampCount(cloud.shield_charm)),
    summon_shea: Math.min(99, clampCount(local.summon_shea) + clampCount(cloud.summon_shea)),
  };
}

export function loadBagInventory(): BagInventory {
  try {
    const raw = window.localStorage.getItem(BAG_ITEMS_STORAGE_KEY);
    if (!raw) return emptyBagInventory();
    return sanitizeBagInventory(JSON.parse(raw));
  } catch {
    return emptyBagInventory();
  }
}

export function saveBagInventory(inv: BagInventory): void {
  try {
    window.localStorage.setItem(BAG_ITEMS_STORAGE_KEY, JSON.stringify(sanitizeBagInventory(inv)));
  } catch {
    // ignore storage errors
  }
}

export function loadEquipMopForHug(): boolean {
  try {
    return window.localStorage.getItem(EQUIP_MOP_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveEquipMopForHug(enabled: boolean): void {
  try {
    window.localStorage.setItem(EQUIP_MOP_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function loadEquipShieldForHug(): boolean {
  try {
    return window.localStorage.getItem(EQUIP_SHIELD_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveEquipShieldForHug(enabled: boolean): void {
  try {
    window.localStorage.setItem(EQUIP_SHIELD_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function loadEquipSpeedSodaForTag(): boolean {
  try {
    return window.localStorage.getItem(EQUIP_SPEED_SODA_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveEquipSpeedSodaForTag(enabled: boolean): void {
  try {
    window.localStorage.setItem(EQUIP_SPEED_SODA_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function loadEquipSummonSheaForHug(): boolean {
  try {
    return window.localStorage.getItem(EQUIP_SUMMON_SHEA_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveEquipSummonSheaForHug(enabled: boolean): void {
  try {
    window.localStorage.setItem(EQUIP_SUMMON_SHEA_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}
