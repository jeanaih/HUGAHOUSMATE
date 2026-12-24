export type SagaBoosterId = 'fudgee' | 'pizza' | 'donut' | 'domino';

export type SagaBoosterInventory = Record<SagaBoosterId, number>;

export const SAGA_BOOSTERS_STORAGE_KEY = 'hugahousemate_saga_boosters_v1';

export interface SagaBoosterShopItem {
  id: SagaBoosterId;
  name: string;
  shortName: string;
  effectLabel: string;
  description: string;
  price: number;
  accent: string;
  badgeBg: string;
}

export const SAGA_BOOSTER_SHOP_ITEMS: SagaBoosterShopItem[] = [
  {
    id: 'fudgee',
    name: 'Fudgee Barr',
    shortName: 'Fudgee',
    effectLabel: 'Line Zap',
    description: 'Tap any Housemate head in Saga to turn it into an electric Row/Column Line Zap (0 moves).',
    price: 500,
    accent: '#0284C7',
    badgeBg: '#E0F2FE',
  },
  {
    id: 'pizza',
    name: 'Pizza Bomb',
    shortName: 'Pizza',
    effectLabel: '3×3 Bomb',
    description: 'Tap any Housemate head in Saga to arm a crispy 3×3 Area Bomb blast (0 moves).',
    price: 650,
    accent: '#EA580C',
    badgeBg: '#FFEDD5',
  },
  {
    id: 'donut',
    name: 'Housemates Donut',
    shortName: 'Donut',
    effectLabel: 'Cross Zap',
    description: 'Tap any Housemate head in Saga to unleash a full Row + Column Cross Lightning blast (0 moves).',
    price: 800,
    accent: '#DB2777',
    badgeBg: '#FCE7F3',
  },
  {
    id: 'domino',
    name: 'Housemates Zap',
    shortName: 'Chain Zap',
    effectLabel: 'Chain Zap',
    description: 'Tap any Housemate head in Saga to forge a Prismatic Chain Zap that wipes an entire cast (0 moves).',
    price: 1000,
    accent: '#D97706',
    badgeBg: '#FEF3C7',
  },
];

export function emptySagaBoosters(): SagaBoosterInventory {
  return {
    fudgee: 0,
    pizza: 0,
    donut: 0,
    domino: 0,
  };
}

function clampCount(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(99, Math.floor(v)));
}

export function sanitizeSagaBoosters(raw: unknown): SagaBoosterInventory {
  const base = emptySagaBoosters();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;
  return {
    fudgee: clampCount(obj.fudgee),
    pizza: clampCount(obj.pizza),
    donut: clampCount(obj.donut),
    domino: clampCount(obj.domino),
  };
}

export function mergeSagaBoosters(
  local: SagaBoosterInventory,
  cloud?: Partial<SagaBoosterInventory> | null,
): SagaBoosterInventory {
  if (!cloud) return sanitizeSagaBoosters(local);
  return {
    fudgee: Math.min(99, clampCount(local.fudgee) + clampCount(cloud.fudgee)),
    pizza: Math.min(99, clampCount(local.pizza) + clampCount(cloud.pizza)),
    donut: Math.min(99, clampCount(local.donut) + clampCount(cloud.donut)),
    domino: Math.min(99, clampCount(local.domino) + clampCount(cloud.domino)),
  };
}

export function loadSagaBoosters(): SagaBoosterInventory {
  try {
    const raw = window.localStorage.getItem(SAGA_BOOSTERS_STORAGE_KEY);
    if (!raw) return emptySagaBoosters();
    return sanitizeSagaBoosters(JSON.parse(raw));
  } catch {
    return emptySagaBoosters();
  }
}

export function saveSagaBoosters(inv: SagaBoosterInventory): void {
  try {
    window.localStorage.setItem(SAGA_BOOSTERS_STORAGE_KEY, JSON.stringify(sanitizeSagaBoosters(inv)));
  } catch {
    // ignore storage errors
  }
}
