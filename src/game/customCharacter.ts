export type BodyTypeId = 'slim' | 'petite' | 'standard' | 'athletic';

export interface CustomCharacterConfig {
  id: string;
  name: string;
  createdAt: number;
  bodyType: BodyTypeId;
  skinTone: string;
  eyeStyle: 'round' | 'sparkle' | 'almond' | 'wink' | 'chill' | 'fierce';
  eyeColor: string;
  browStyle: 'soft' | 'arched' | 'thick' | 'straight';
  lashes: boolean;
  blush: 'none' | 'soft' | 'rosy' | 'peach';
  cheekExtra: 'none' | 'freckles' | 'beauty-mark' | 'bandaid';
  facialHair: 'none' | 'mustache' | 'goatee' | 'stubble';
  hairGroup: 'girl' | 'boy';
  hairStyle: string;
  hairColor: string;
  topCategory: 'top' | 'jacket' | 'polo' | 'dress';
  topStyle: string;
  topColor: string;
  topAccentColor: string;
  bottomColor: string;
  headwear: string;
  headwearColor: string;
  shoesStyle: string;
  shoesColor: string;
}

export interface CustomCharacterInventory {
  unlockedSlots: number;
  characters: CustomCharacterConfig[];
  activeCustomId: string | null;
}

export const CUSTOM_CHARS_STORAGE_KEY = 'hah-custom-chars-v1';
export const FIRST_CUSTOM_SLOT_COST = 1000;
export const EXTRA_CUSTOM_SLOT_COST = 10000;

export function getNextCustomSlotCost(unlockedSlots: number): number {
  return unlockedSlots <= 0 ? FIRST_CUSTOM_SLOT_COST : EXTRA_CUSTOM_SLOT_COST;
}

export function isCustomCharacterId(characterId: string | null | undefined): boolean {
  return typeof characterId === 'string' && characterId.startsWith('custom:');
}

export interface CatalogItem {
  id: string;
  label: string;
}

export const BODY_TYPES: Array<{ id: BodyTypeId; label: string; desc: string }> = [
  { id: 'slim', label: 'Slim', desc: 'Lean proportions' },
  { id: 'petite', label: 'Petite', desc: 'Compact chibi frame' },
  { id: 'standard', label: 'Standard', desc: 'Classic housemate fit' },
  { id: 'athletic', label: 'Athletic', desc: 'Broad gym-ready build' },
];

export const SKIN_TONES: Array<{ id: string; color: string; label: string }> = [
  { id: 'porcelain', color: '#FDE7D6', label: 'Porcelain' },
  { id: 'fair', color: '#FED7AA', label: 'Fair Warm' },
  { id: 'peach', color: '#FAD3B6', label: 'Natural Peach' },
  { id: 'golden', color: '#F4BE91', label: 'Golden Glow' },
  { id: 'morena', color: '#E2A373', label: 'Morena' },
  { id: 'caramel', color: '#C68251', label: 'Caramel' },
  { id: 'espresso', color: '#9D6038', label: 'Deep Tan' },
  { id: 'cocoa', color: '#754326', label: 'Rich Cocoa' },
];

export const EYE_STYLES: Array<{ id: CustomCharacterConfig['eyeStyle']; label: string }> = [
  { id: 'round', label: 'Classic Round' },
  { id: 'sparkle', label: 'Idol Sparkle' },
  { id: 'almond', label: 'Sweet Almond' },
  { id: 'wink', label: 'Playful Wink' },
  { id: 'chill', label: 'Chill Half-Lid' },
  { id: 'fierce', label: 'Fierce Focus' },
];

export const EYE_COLORS: string[] = [
  '#23160E',
  '#3B2314',
  '#1E3A8A',
  '#065F46',
  '#7C2D12',
  '#6D28D9',
  '#B45309',
  '#BE123C',
];

export const BROW_STYLES: Array<{ id: CustomCharacterConfig['browStyle']; label: string }> = [
  { id: 'soft', label: 'Soft Curve' },
  { id: 'arched', label: 'High Arch' },
  { id: 'thick', label: 'Bold Thick' },
  { id: 'straight', label: 'K-Style Straight' },
];

export const BLUSH_OPTIONS: Array<{ id: CustomCharacterConfig['blush']; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'soft', label: 'Soft Pink' },
  { id: 'rosy', label: 'Rosy Glow' },
  { id: 'peach', label: 'Sun Peach' },
];

export const CHEEK_EXTRA_OPTIONS: Array<{
  id: CustomCharacterConfig['cheekExtra'];
  label: string;
}> = [
  { id: 'none', label: 'Clean Cheek' },
  { id: 'freckles', label: 'Freckles' },
  { id: 'beauty-mark', label: 'Beauty Mark' },
  { id: 'bandaid', label: 'Cute Band-Aid' },
];

export const FACIAL_HAIR_OPTIONS: Array<{
  id: CustomCharacterConfig['facialHair'];
  label: string;
}> = [
  { id: 'none', label: 'Clean Shaven' },
  { id: 'mustache', label: 'Mustache' },
  { id: 'goatee', label: 'Goatee' },
  { id: 'stubble', label: 'Light Stubble' },
];

export const HAIR_COLORS: string[] = [
  '#231E1C',
  '#3B2820',
  '#6E3E22',
  '#A66E38',
  '#EAB308',
  '#F5D0A9',
  '#B91C1C',
  '#EC4899',
  '#7C3AED',
  '#2563EB',
  '#0F766E',
  '#E2E8F0',
];

export const GIRL_HAIRSTYLES: CatalogItem[] = [
  { id: 'g-long-waves', label: 'Long Waves' },
  { id: 'g-low-ponytail', label: 'Low Ponytail' },
  { id: 'g-high-side-ponytail', label: 'High Side Ponytail' },
  { id: 'g-twin-buns', label: 'Twin Buns' },
  { id: 'g-braided-pigtails', label: 'Braided Pigtails' },
  { id: 'g-shoulder-bob', label: 'Shoulder Bob' },
  { id: 'g-twin-braids', label: 'Twin Braids' },
  { id: 'g-curtain-bangs', label: 'Curtain Bangs' },
  { id: 'g-curly-afro-puff', label: 'Curly Afro Puff' },
  { id: 'g-half-up-ribbon', label: 'Half-Up Ribbon' },
  { id: 'g-wolf-cut', label: 'Wolf Cut' },
  { id: 'g-messy-top-bun', label: 'Messy Top Bun' },
  { id: 'g-space-buns', label: 'Space Buns w/ Tendrils' },
  { id: 'g-hime-cut', label: 'Hime Cut' },
  { id: 'g-pixie-cut', label: 'Pixie Cut' },
  { id: 'g-ribboned-curls', label: 'Ribboned Curls' },
  { id: 'g-layered-bangs', label: 'Layered Bangs' },
  { id: 'g-slicked-back', label: 'Slicked Back' },
  { id: 'g-festive-braid', label: 'Festive Braid' },
  { id: 'g-wavy-halo', label: 'Wavy Halo' },
];

export const BOY_HAIRSTYLES: CatalogItem[] = [
  { id: 'b-curly-crop', label: 'Curly Crop' },
  { id: 'b-spiky-fade', label: 'Spiky Fade' },
  { id: 'b-side-part-pompadour', label: 'Side-Part Pompadour' },
  { id: 'b-messy-fringe', label: 'Messy Fringe' },
  { id: 'b-center-part-curtain', label: 'Center-Part Curtain' },
  { id: 'b-buzz-shine', label: 'Buzz / Shaved Shine' },
  { id: 'b-low-bun-headband', label: 'Low Bun + Headband' },
  { id: 'b-shaggy-mullet', label: 'Shaggy Mullet' },
  { id: 'b-slick-back', label: 'Slick Back' },
  { id: 'b-wavy-undercut', label: 'Wavy Undercut' },
  { id: 'b-bowl-cut', label: 'Bowl Cut' },
  { id: 'b-textured-quiff', label: 'Textured Quiff' },
  { id: 'b-twin-twists', label: 'Twin Dreads / Twists' },
  { id: 'b-surfer-swoop', label: 'Surfer Swoop' },
  { id: 'b-fade-mohawk', label: 'Fade Mohawk' },
  { id: 'b-fluffy-curls', label: 'Fluffy Curls' },
  { id: 'b-tapered-crop', label: 'Tapered Crop' },
  { id: 'b-tie-back-ponytail', label: 'Tie-Back Ponytail' },
  { id: 'b-tousled-layers', label: 'Tousled Layers' },
  { id: 'b-kpop-comma', label: 'K-Pop Comma Hair' },
];

export const TOP_STYLES: CatalogItem[] = [
  { id: 't-classic-tee', label: 'Classic Tee' },
  { id: 't-ringer-tee', label: 'Ringer Tee' },
  { id: 't-oversized-hoodie', label: 'Oversized Hoodie' },
  { id: 't-crop-top', label: 'Crop Top' },
  { id: 't-cardigan', label: 'Cardigan' },
  { id: 't-shirt-tie', label: 'Collared Shirt + Tie' },
  { id: 't-flannel-check', label: 'Flannel Check' },
  { id: 't-varsity-vest', label: 'Varsity Vest' },
  { id: 't-tank-top', label: 'Tank Top' },
  { id: 't-graphic-jersey', label: 'Graphic Jersey' },
  { id: 't-knit-sweater', label: 'Knit Sweater' },
  { id: 't-halter-top', label: 'Halter Top' },
  { id: 't-sleeveless-athletic', label: 'Sleeveless Athletic' },
  { id: 't-longsleeve-mockneck', label: 'Longsleeve Mockneck' },
  { id: 't-hoodie-cross', label: 'Hoodie w/ Cross' },
  { id: 't-pocket-tee', label: 'Pocket Tee' },
  { id: 't-striped-polo', label: 'Striped Polo' },
  { id: 't-zip-sweatshirt', label: 'Zip Sweatshirt' },
  { id: 't-off-shoulder', label: 'Off-Shoulder Top' },
  { id: 't-waffle-henley', label: 'Waffle Henley' },
  { id: 't-patchwork-top', label: 'Patchwork Top' },
  { id: 't-satin-camisole', label: 'Satin Camisole' },
  { id: 't-crop-jacket-tee', label: 'Crop Jacket Tee' },
  { id: 't-rugby-polo', label: 'Rugby Polo' },
  { id: 't-mesh-jersey', label: 'Mesh Jersey' },
  { id: 't-turtleneck', label: 'Turtleneck' },
  { id: 't-boxy-pocket', label: 'Boxy Pocket Shirt' },
  { id: 't-tie-dye-tee', label: 'Tie-Dye Tee' },
  { id: 't-pbb-jersey', label: 'PBB House Jersey' },
  { id: 't-beach-open', label: 'Beach Style' },
];

export const JACKET_STYLES: CatalogItem[] = [
  { id: 'j-denim', label: 'Denim Jacket' },
  { id: 'j-brown-bomber', label: 'Brown Bomber' },
  { id: 'j-varsity-letterman', label: 'Varsity Letterman' },
  { id: 'j-cropped-puffer', label: 'Cropped Puffer' },
  { id: 'j-open-blazer', label: 'Open Tuxedo Blazer' },
  { id: 'j-windbreaker', label: 'Windbreaker' },
  { id: 'j-leather-moto', label: 'Leather Moto' },
  { id: 'j-flannel-overshirt', label: 'Flannel Overshirt' },
  { id: 'j-zip-track', label: 'Zip Track Jacket' },
  { id: 'j-oversized-trench', label: 'Oversized Trench' },
  { id: 'j-fleece-zip', label: 'Fleece Zip-Up' },
  { id: 'j-varsity-hoodie', label: 'Varsity Hoodie' },
];

export const POLO_STYLES: CatalogItem[] = [
  { id: 'p-striped-royal', label: 'Striped Royal Polo' },
  { id: 'p-classic-pique', label: 'Classic Pique Polo' },
  { id: 'p-collared-knit', label: 'Collared Knit Polo' },
  { id: 'p-contrast-trim', label: 'Contrast-Trim Polo' },
  { id: 'p-rugby-collar', label: 'Rugby Collar' },
  { id: 'p-embroidered-crest', label: 'Embroidered Crest Polo' },
  { id: 'p-zip-polo', label: 'Zip Polo' },
  { id: 'p-preppy-vneck', label: 'Preppy V-Neck Polo' },
];

export const DRESS_STYLES: CatalogItem[] = [
  { id: 'd-pink-mini', label: 'Mini Dress' },
  { id: 'd-halter', label: 'Halter Dress' },
  { id: 'd-satin-gown', label: 'Satin Gown + Drape' },
  { id: 'd-tube-dress', label: 'Tube Dress' },
  { id: 'd-floral-sundress', label: 'Floral Sundress' },
  { id: 'd-school-pinafore', label: 'Collared Pinafore' },
  { id: 'd-velvet-cocktail', label: 'Velvet Cocktail' },
  { id: 'd-tiered-ruffle', label: 'Tiered Ruffle Dress' },
  { id: 'd-denim-overall', label: 'Denim Overall Dress' },
  { id: 'd-cozy-tunic', label: 'Cozy Lounge Tunic' },
];

export const HEADWEAR_STYLES: CatalogItem[] = [
  { id: 'none', label: 'None' },
  { id: 'hw-maroon-bandana', label: 'Maroon Paisley Bandana' },
  { id: 'hw-red-headwrap', label: 'Full Red Headwrap' },
  { id: 'hw-backwards-cap', label: 'Backwards Snapback' },
  { id: 'hw-front-cap', label: 'Front Baseball Cap' },
  { id: 'hw-ribbon-headband', label: 'Ribbon Headband' },
  { id: 'hw-athletic-band', label: 'Athletic Sweatband' },
  { id: 'hw-santa-hat', label: 'Santa Hat' },
  { id: 'hw-cat-ears', label: 'X-Pins + Cat Ears' },
  { id: 'hw-pearl-crown', label: 'Pearl Crown / Tiara' },
  { id: 'hw-knit-beanie', label: 'Knit Beanie' },
];

export const SHOES_STYLES: CatalogItem[] = [
  { id: 's-white-sneakers', label: 'White Sneakers' },
  { id: 's-chunky-runners', label: 'Chunky Runners' },
  { id: 's-black-loafers', label: 'Dress Loafers' },
  { id: 's-high-top-canvas', label: 'High-Top Canvas' },
  { id: 's-slip-slides', label: 'Slip-On Slides' },
  { id: 's-combat-boots', label: 'Combat Boots' },
  { id: 's-pastel-heels', label: 'Pastel Heels' },
  { id: 's-sporty-trainers', label: 'Sporty Trainers' },
  { id: 's-fuzzy-slippers', label: 'Fuzzy Slippers' },
  { id: 's-turf-cleats', label: 'Turf Cleats' },
];

export const OUTFIT_COLORS: string[] = [
  '#D92654',
  '#244EC2',
  '#F59E0B',
  '#059669',
  '#7C3AED',
  '#EC4899',
  '#0EA5E9',
  '#EA580C',
  '#FFFFFF',
  '#1F2937',
  '#78350F',
  '#FDE68A',
];

export const PANTS_COLORS: string[] = [
  '#254275',
  '#1F2937',
  '#475569',
  '#92400E',
  '#E2E8F0',
  '#7C2332',
  '#065F46',
  '#BE185D',
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function createDefaultCustomConfig(slotIndex: number): CustomCharacterConfig {
  const num = slotIndex + 1;
  return {
    id: `custom:${num}-${Math.random().toString(36).slice(2, 7)}`,
    name: `My Housemate ${num}`,
    createdAt: Date.now(),
    bodyType: 'standard',
    skinTone: '#FAD3B6',
    eyeStyle: 'sparkle',
    eyeColor: '#23160E',
    browStyle: 'soft',
    lashes: num % 2 === 1,
    blush: 'soft',
    cheekExtra: 'none',
    facialHair: 'none',
    hairGroup: num % 2 === 1 ? 'girl' : 'boy',
    hairStyle: num % 2 === 1 ? 'g-long-waves' : 'b-kpop-comma',
    hairColor: '#231E1C',
    topCategory: 'top',
    topStyle: num % 2 === 1 ? 't-pbb-jersey' : 't-oversized-hoodie',
    topColor: num % 2 === 1 ? '#D92654' : '#244EC2',
    topAccentColor: '#FDE68A',
    bottomColor: '#254275',
    headwear: 'none',
    headwearColor: '#D92654',
    shoesStyle: 's-white-sneakers',
    shoesColor: '#FFFFFF',
  };
}

export function randomizeCustomConfig(base: CustomCharacterConfig): CustomCharacterConfig {
  const hairGroup = Math.random() < 0.5 ? 'girl' : 'boy';
  const topCategories: CustomCharacterConfig['topCategory'][] = ['top', 'jacket', 'polo', 'dress'];
  const topCategory = pick(topCategories);
  const topPool =
    topCategory === 'jacket'
      ? JACKET_STYLES
      : topCategory === 'polo'
        ? POLO_STYLES
        : topCategory === 'dress'
          ? DRESS_STYLES
          : TOP_STYLES;
  return {
    ...base,
    bodyType: pick(BODY_TYPES).id,
    skinTone: pick(SKIN_TONES).color,
    eyeStyle: pick(EYE_STYLES).id,
    eyeColor: pick(EYE_COLORS),
    browStyle: pick(BROW_STYLES).id,
    lashes: hairGroup === 'girl' ? Math.random() < 0.85 : Math.random() < 0.2,
    blush: pick(BLUSH_OPTIONS).id,
    cheekExtra: pick(CHEEK_EXTRA_OPTIONS).id,
    facialHair: hairGroup === 'boy' && Math.random() < 0.3 ? pick(FACIAL_HAIR_OPTIONS).id : 'none',
    hairGroup,
    hairStyle: pick(hairGroup === 'girl' ? GIRL_HAIRSTYLES : BOY_HAIRSTYLES).id,
    hairColor: pick(HAIR_COLORS),
    topCategory,
    topStyle: pick(topPool).id,
    topColor: pick(OUTFIT_COLORS),
    topAccentColor: pick(OUTFIT_COLORS),
    bottomColor: pick(PANTS_COLORS),
    headwear: Math.random() < 0.45 ? pick(HEADWEAR_STYLES).id : 'none',
    headwearColor: pick(OUTFIT_COLORS),
    shoesStyle: pick(SHOES_STYLES).id,
    shoesColor: pick(['#FFFFFF', '#1F2937', '#F472B6', '#2563EB', '#D97706', '#DC2626']),
  };
}

export function sanitizeCustomAvatar(raw: unknown): CustomCharacterConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const safeHex = (val: unknown, fallback: string) =>
    typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val) ? val : fallback;
  const safeStr = (val: unknown, fallback: string, max = 40) =>
    typeof val === 'string' && val.trim().length > 0 ? val.trim().slice(0, max) : fallback;

  const id = safeStr(obj.id, `custom:${Math.random().toString(36).slice(2, 7)}`, 48);
  if (!id.startsWith('custom:')) return null;

  const bodyType: BodyTypeId =
    obj.bodyType === 'slim' ||
    obj.bodyType === 'petite' ||
    obj.bodyType === 'athletic'
      ? obj.bodyType
      : 'standard';
  const eyeStyle: CustomCharacterConfig['eyeStyle'] =
    obj.eyeStyle === 'sparkle' ||
    obj.eyeStyle === 'almond' ||
    obj.eyeStyle === 'wink' ||
    obj.eyeStyle === 'chill' ||
    obj.eyeStyle === 'fierce'
      ? obj.eyeStyle
      : 'round';
  const browStyle: CustomCharacterConfig['browStyle'] =
    obj.browStyle === 'arched' || obj.browStyle === 'thick' || obj.browStyle === 'straight'
      ? obj.browStyle
      : 'soft';
  const blush: CustomCharacterConfig['blush'] =
    obj.blush === 'none' || obj.blush === 'rosy' || obj.blush === 'peach' ? obj.blush : 'soft';
  const cheekExtra: CustomCharacterConfig['cheekExtra'] =
    obj.cheekExtra === 'freckles' ||
    obj.cheekExtra === 'beauty-mark' ||
    obj.cheekExtra === 'bandaid'
      ? obj.cheekExtra
      : 'none';
  const facialHair: CustomCharacterConfig['facialHair'] =
    obj.facialHair === 'mustache' || obj.facialHair === 'goatee' || obj.facialHair === 'stubble'
      ? obj.facialHair
      : 'none';
  const hairGroup: 'girl' | 'boy' = obj.hairGroup === 'boy' ? 'boy' : 'girl';
  const topCategory: CustomCharacterConfig['topCategory'] =
    obj.topCategory === 'jacket' || obj.topCategory === 'polo' || obj.topCategory === 'dress'
      ? obj.topCategory
      : 'top';

  return {
    id,
    name: safeStr(obj.name, 'Housemate', 22),
    createdAt:
      typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
        ? obj.createdAt
        : Date.now(),
    bodyType,
    skinTone: safeHex(obj.skinTone, '#FAD3B6'),
    eyeStyle,
    eyeColor: safeHex(obj.eyeColor, '#23160E'),
    browStyle,
    lashes: Boolean(obj.lashes),
    blush,
    cheekExtra,
    facialHair,
    hairGroup,
    hairStyle: safeStr(obj.hairStyle, hairGroup === 'girl' ? 'g-long-waves' : 'b-kpop-comma'),
    hairColor: safeHex(obj.hairColor, '#231E1C'),
    topCategory,
    topStyle: safeStr(obj.topStyle, 't-classic-tee'),
    topColor: safeHex(obj.topColor, '#D92654'),
    topAccentColor: safeHex(obj.topAccentColor, '#FDE68A'),
    bottomColor: safeHex(obj.bottomColor, '#254275'),
    headwear: safeStr(obj.headwear, 'none'),
    headwearColor: safeHex(obj.headwearColor, '#D92654'),
    shoesStyle: safeStr(obj.shoesStyle, 's-white-sneakers'),
    shoesColor: safeHex(obj.shoesColor, '#FFFFFF'),
  };
}

export function loadCustomCharacterInventory(): CustomCharacterInventory {
  try {
    const raw = localStorage.getItem(CUSTOM_CHARS_STORAGE_KEY);
    if (!raw) {
      return { unlockedSlots: 0, characters: [], activeCustomId: null };
    }
    const parsed = JSON.parse(raw) as Partial<CustomCharacterInventory>;
    const chars = Array.isArray(parsed.characters)
      ? parsed.characters
          .map((c) => sanitizeCustomAvatar(c))
          .filter((c): c is CustomCharacterConfig => Boolean(c))
      : [];
    const unlockedSlots = Math.max(
      chars.length,
      typeof parsed.unlockedSlots === 'number' && Number.isFinite(parsed.unlockedSlots)
        ? Math.max(0, Math.floor(parsed.unlockedSlots))
        : 0,
    );
    const activeCustomId =
      typeof parsed.activeCustomId === 'string' && chars.some((c) => c.id === parsed.activeCustomId)
        ? parsed.activeCustomId
        : chars[0]?.id ?? null;
    return { unlockedSlots, characters: chars, activeCustomId };
  } catch {
    return { unlockedSlots: 0, characters: [], activeCustomId: null };
  }
}

export function saveCustomCharacterInventory(inv: CustomCharacterInventory): void {
  try {
    localStorage.setItem(CUSTOM_CHARS_STORAGE_KEY, JSON.stringify(inv));
  } catch {
    // ignore quota errors
  }
}

export function getCustomAvatarMap(
  chars: CustomCharacterConfig[],
): Record<string, CustomCharacterConfig> {
  const map: Record<string, CustomCharacterConfig> = {};
  for (const c of chars) {
    map[c.id] = c;
  }
  return map;
}
