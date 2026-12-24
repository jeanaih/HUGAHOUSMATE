import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import {
  sanitizeCustomAvatar,
  type CustomCharacterInventory,
} from '../game/customCharacter';
import type { DailyQuestsState } from '../game/dailyQuests';
import { sanitizeBagInventory, type BagInventory } from '../game/bagItems';
import {
  sanitizeHousemateRoster,
  type HousemateRosterState,
} from '../game/newHousemates';
import { sanitizeSagaBoosters, type SagaBoosterInventory } from '../game/sagaBoosters';
import type { BestRecordsMap, CareerStats } from '../game/types';
import firebaseConfig from '../../firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export interface CloudUserSave {
  ownedSkinIds?: string[];
  equippedSkins?: Record<string, string>;
  careerStats?: Partial<CareerStats>;
  bestRecords?: Partial<BestRecordsMap>;
  rankStars?: number;
  favoriteCharacter?: string;
  claimedMailIds?: string[];
  readMailIds?: string[];
  dailyQuests?: DailyQuestsState;
  sagaBoosters?: SagaBoosterInventory;
  bagItems?: BagInventory;
  housemateRoster?: HousemateRosterState;
  pinnedBadgeIds?: string[];
}

export interface CloudPlayerProfile {
  uid: string;
  displayName: string;
  favoriteCharacter: string;
  equippedSkinsJson: string;
  coins: number;
  totalHugs: number;
  gehleeHugs: number;
  wins: number;
  matchesPlayed: number;
  bonksLanded: number;
  tagsMade: number;
  pizzaDeliveries: number;
  donutCaptures: number;
  donutKings: number;
  totalStarsEarned: number;
  playerCode?: string;
  pinnedBadgeIds?: string[];
  equippedSkins?: Record<string, string>;
  customCharactersJson?: string;
  customCharacters?: CustomCharacterInventory;
}

const app: FirebaseApp = initializeApp(firebaseConfig);
export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const firebaseProjectId: string = firebaseConfig.projectId;

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const CLIENT_ERROR_LOG_THROTTLE_MS = 15_000;
const clientErrorLogSeen = new Map<string, number>();

// Fire-and-forget client error log → Firestore `clientErrors` collection.
// Throttled per error signature so a broken client can't flood the quota.
// Readable only via Firebase Console (rules deny client reads) = admin view.
async function logClientError(
  operationType: OperationType,
  path: string | null,
  message: string,
): Promise<void> {
  try {
    const key = `${operationType}|${path ?? ''}|${message.slice(0, 120)}`;
    const now = Date.now();
    if (now - (clientErrorLogSeen.get(key) ?? 0) < CLIENT_ERROR_LOG_THROTTLE_MS) {
      return;
    }
    clientErrorLogSeen.set(key, now);
    if (clientErrorLogSeen.size > 200) {
      const oldest = clientErrorLogSeen.keys().next().value;
      if (oldest !== undefined) clientErrorLogSeen.delete(oldest);
    }
    await addDoc(collection(db, 'clientErrors'), {
      uid: auth.currentUser?.uid ?? null,
      operationType,
      path: path ?? '',
      message: message.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Logging must never throw or break the app.
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  void logClientError(operationType, path, errInfo.error);
  // Generic message — raw Firestore/auth details stay in console + clientErrors only.
  throw new Error('Cloud sync failed. Please try again.');
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGooglePopup(): Promise<User> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '')
        : '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Sign-in popup was closed. Tap Sign in with Google to try again.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error('Browser blocked the Google popup. Please allow popups and try again.');
    }
    if (code === 'auth/network-request-failed') {
      throw new Error('Network error. Check your internet connection and try again.');
    }
    if (code === 'auth/unauthorized-domain') {
      throw new Error('This domain is not authorized for Google Sign-In yet.');
    }
    throw new Error('Could not sign in with Google. Please try again or continue as Guest.');
  }
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

function sanitizeDisplayName(name: string | null | undefined): string {
  const cleaned = (name ?? '').replace(/[^\p{L}\p{N}\s._-]/gu, '').trim().slice(0, 24);
  return cleaned.length >= 1 ? cleaned : 'Housemate';
}

function sanitizeCharacterId(id: string | null | undefined): string {
  const cleaned = (id ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  return cleaned.length >= 1 ? cleaned : 'ronnie';
}

function sanitizePinnedBadgeIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = item.replace(/[^a-z0-9_-]/gi, '').slice(0, 40);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= 3) break;
  }
  return out;
}

function parseEquippedSkins(json: string | undefined): Record<string, string> {
  if (!json) return {};
  try {
    const parsed = JSON.parse(json) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof k === 'string' && typeof v === 'string') {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

const CUSTOM_CHARS_JSON_MAX = 40000;

function customInventoryToJson(inv: CustomCharacterInventory | undefined): string | undefined {
  if (!inv || inv.characters.length === 0) return undefined;
  try {
    return JSON.stringify(inv).slice(0, CUSTOM_CHARS_JSON_MAX);
  } catch {
    return undefined;
  }
}

function parseCustomInventory(json: string | undefined): CustomCharacterInventory | undefined {
  if (!json) return undefined;
  try {
    const parsed = JSON.parse(json) as Partial<CustomCharacterInventory>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.characters)) {
      return undefined;
    }
    const characters = parsed.characters
      .map((c) => sanitizeCustomAvatar(c))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    if (characters.length === 0) return undefined;
    const unlockedSlots = Math.max(
      characters.length,
      typeof parsed.unlockedSlots === 'number' && Number.isFinite(parsed.unlockedSlots)
        ? Math.max(0, Math.floor(parsed.unlockedSlots))
        : 0,
    );
    const activeCustomId =
      typeof parsed.activeCustomId === 'string' &&
        characters.some((c) => c.id === parsed.activeCustomId)
        ? parsed.activeCustomId
        : characters[0].id;
    return { unlockedSlots, characters, activeCustomId };
  } catch {
    return undefined;
  }
}

function toCloudProfile(uid: string, data: Record<string, unknown>): CloudPlayerProfile {
  const equippedSkinsJson =
    typeof data.equippedSkinsJson === 'string' ? data.equippedSkinsJson : '{}';
  return {
    uid,
    displayName: sanitizeDisplayName(typeof data.displayName === 'string' ? data.displayName : 'Housemate'),
    favoriteCharacter: sanitizeCharacterId(
      typeof data.favoriteCharacter === 'string' ? data.favoriteCharacter : 'ronnie',
    ),
    equippedSkinsJson,
    equippedSkins: parseEquippedSkins(equippedSkinsJson),
    coins: typeof data.coins === 'number' && Number.isFinite(data.coins) ? Math.max(0, Math.floor(data.coins)) : 0,
    totalHugs:
      typeof data.totalHugs === 'number' && Number.isFinite(data.totalHugs)
        ? Math.max(0, Math.floor(data.totalHugs))
        : 0,
    gehleeHugs:
      typeof data.gehleeHugs === 'number' && Number.isFinite(data.gehleeHugs)
        ? Math.max(0, Math.floor(data.gehleeHugs))
        : 0,
    wins: typeof data.wins === 'number' && Number.isFinite(data.wins) ? Math.max(0, Math.floor(data.wins)) : 0,
    matchesPlayed:
      typeof data.matchesPlayed === 'number' && Number.isFinite(data.matchesPlayed)
        ? Math.max(0, Math.floor(data.matchesPlayed))
        : 0,
    bonksLanded:
      typeof data.bonksLanded === 'number' && Number.isFinite(data.bonksLanded)
        ? Math.max(0, Math.floor(data.bonksLanded))
        : 0,
    tagsMade:
      typeof data.tagsMade === 'number' && Number.isFinite(data.tagsMade)
        ? Math.max(0, Math.floor(data.tagsMade))
        : 0,
    pizzaDeliveries:
      typeof data.pizzaDeliveries === 'number' && Number.isFinite(data.pizzaDeliveries)
        ? Math.max(0, Math.floor(data.pizzaDeliveries))
        : 0,
    donutCaptures:
      typeof data.donutCaptures === 'number' && Number.isFinite(data.donutCaptures)
        ? Math.max(0, Math.floor(data.donutCaptures))
        : 0,
    donutKings:
      typeof data.donutKings === 'number' && Number.isFinite(data.donutKings)
        ? Math.max(0, Math.floor(data.donutKings))
        : 0,
    totalStarsEarned:
      typeof data.totalStarsEarned === 'number' && Number.isFinite(data.totalStarsEarned)
        ? Math.max(0, Math.floor(data.totalStarsEarned))
        : 0,
    playerCode:
      typeof data.playerCode === 'string' && data.playerCode.length <= 16
        ? data.playerCode
        : undefined,
    pinnedBadgeIds: Array.isArray(data.pinnedBadgeIds)
      ? sanitizePinnedBadgeIds(data.pinnedBadgeIds)
      : undefined,
    customCharactersJson:
      typeof data.customCharactersJson === 'string' ? data.customCharactersJson : undefined,
    customCharacters: parseCustomInventory(
      typeof data.customCharactersJson === 'string' ? data.customCharactersJson : undefined,
    ),
  };
}

// Deterministic short friend code derived from the Firebase uid (HH-XXXX-XXXX).
const PLAYER_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function generatePlayerCode(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  let code = '';
  for (let i = 0; i < 8; i++) {
    hash = (hash * 1103515245 + 12345) >>> 0;
    code += PLAYER_CODE_ALPHABET[hash % PLAYER_CODE_ALPHABET.length];
  }
  return `HH-${code.slice(0, 4)}-${code.slice(4)}`;
}

function extractCloudUserSave(data: Record<string, unknown> | undefined): CloudUserSave | null {
  if (!data) return null;
  const save: CloudUserSave = {};
  let hasAny = false;

  if (Array.isArray(data.ownedSkinIds)) {
    save.ownedSkinIds = data.ownedSkinIds
      .filter((id): id is string => typeof id === 'string' && id.length <= 64)
      .slice(0, 200);
    hasAny = true;
  }
  if (data.equippedSkins && typeof data.equippedSkins === 'object' && !Array.isArray(data.equippedSkins)) {
    const map: Record<string, string> = {};
    for (const [k, v] of Object.entries(data.equippedSkins as Record<string, unknown>)) {
      if (typeof k === 'string' && typeof v === 'string') {
        map[k] = v;
      }
    }
    save.equippedSkins = map;
    hasAny = true;
  }
  if (data.careerStats && typeof data.careerStats === 'object' && !Array.isArray(data.careerStats)) {
    save.careerStats = data.careerStats as Partial<CareerStats>;
    hasAny = true;
  }
  if (data.bestRecords && typeof data.bestRecords === 'object' && !Array.isArray(data.bestRecords)) {
    save.bestRecords = data.bestRecords as Partial<BestRecordsMap>;
    hasAny = true;
  }
  if (typeof data.rankStars === 'number' && Number.isFinite(data.rankStars) && data.rankStars >= 0) {
    save.rankStars = Math.floor(data.rankStars);
    hasAny = true;
  }
  if (typeof data.favoriteCharacter === 'string' && data.favoriteCharacter.length > 0) {
    save.favoriteCharacter = sanitizeCharacterId(data.favoriteCharacter);
    hasAny = true;
  }
  if (Array.isArray(data.claimedMailIds)) {
    save.claimedMailIds = data.claimedMailIds
      .filter((id): id is string => typeof id === 'string' && id.length <= 64)
      .slice(0, 100);
    hasAny = true;
  }
  if (Array.isArray(data.readMailIds)) {
    save.readMailIds = data.readMailIds
      .filter((id): id is string => typeof id === 'string' && id.length <= 64)
      .slice(0, 200);
    hasAny = true;
  }
  if (data.dailyQuests && typeof data.dailyQuests === 'object' && !Array.isArray(data.dailyQuests)) {
    save.dailyQuests = data.dailyQuests as DailyQuestsState;
    hasAny = true;
  }
  if (data.sagaBoosters && typeof data.sagaBoosters === 'object' && !Array.isArray(data.sagaBoosters)) {
    save.sagaBoosters = sanitizeSagaBoosters(data.sagaBoosters);
    hasAny = true;
  }
  if (data.bagItems && typeof data.bagItems === 'object' && !Array.isArray(data.bagItems)) {
    save.bagItems = sanitizeBagInventory(data.bagItems);
    hasAny = true;
  }
  if (
    data.housemateRoster &&
    typeof data.housemateRoster === 'object' &&
    !Array.isArray(data.housemateRoster)
  ) {
    save.housemateRoster = sanitizeHousemateRoster(data.housemateRoster);
    hasAny = true;
  }
  if (Array.isArray(data.pinnedBadgeIds)) {
    save.pinnedBadgeIds = sanitizePinnedBadgeIds(data.pinnedBadgeIds);
    hasAny = true;
  }

  return hasAny ? save : null;
}

function buildUserSavePatch(save: CloudUserSave): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (save.ownedSkinIds !== undefined) {
    patch.ownedSkinIds = Array.from(
      new Set(save.ownedSkinIds.filter((id): id is string => typeof id === 'string' && id.length > 0)),
    ).slice(0, 200);
  }
  if (save.equippedSkins !== undefined) {
    const cleanEquipped: Record<string, string> = {};
    let count = 0;
    for (const [k, v] of Object.entries(save.equippedSkins)) {
      if (count >= 30) break;
      if (typeof k === 'string' && typeof v === 'string' && k.length > 0 && v.length > 0) {
        cleanEquipped[k.slice(0, 32)] = v.slice(0, 64);
        count++;
      }
    }
    patch.equippedSkins = cleanEquipped;
  }
  if (save.careerStats !== undefined) {
    const cleanStats: Record<string, unknown> = {};
    let count = 0;
    for (const [k, v] of Object.entries(save.careerStats)) {
      if (count >= 60) break;
      if (k === 'claimedBadgeIds' && Array.isArray(v)) {
        cleanStats[k] = Array.from(
          new Set(v.filter((id): id is string => typeof id === 'string' && id.length > 0)),
        ).slice(0, 200);
        count++;
      } else if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        cleanStats[k] = Math.floor(v);
        count++;
      }
    }
    patch.careerStats = cleanStats;
  }
  if (save.bestRecords !== undefined) {
    const cleanRecords: Record<string, { bestElapsedSec: number | null; bestHugs: number }> = {};
    for (const diff of ['chill', 'classic', 'rush'] as const) {
      const rec = save.bestRecords[diff];
      if (rec && typeof rec === 'object') {
        cleanRecords[diff] = {
          bestElapsedSec:
            typeof rec.bestElapsedSec === 'number' && Number.isFinite(rec.bestElapsedSec)
              ? Math.max(0, Math.round(rec.bestElapsedSec * 100) / 100)
              : null,
          bestHugs:
            typeof rec.bestHugs === 'number' && Number.isFinite(rec.bestHugs)
              ? Math.max(0, Math.floor(rec.bestHugs))
              : 0,
        };
      }
    }
    patch.bestRecords = cleanRecords;
  }
  if (save.rankStars !== undefined && Number.isFinite(save.rankStars)) {
    patch.rankStars = Math.max(0, Math.floor(save.rankStars));
  }
  if (save.favoriteCharacter !== undefined) {
    patch.favoriteCharacter = sanitizeCharacterId(save.favoriteCharacter);
  }
  if (save.claimedMailIds !== undefined) {
    patch.claimedMailIds = Array.from(
      new Set(save.claimedMailIds.filter((id): id is string => typeof id === 'string' && id.length > 0)),
    ).slice(0, 100);
  }
  if (save.readMailIds !== undefined) {
    patch.readMailIds = Array.from(
      new Set(save.readMailIds.filter((id): id is string => typeof id === 'string' && id.length > 0)),
    ).slice(0, 200);
  }
  if (save.dailyQuests !== undefined && typeof save.dailyQuests === 'object') {
    patch.dailyQuests = save.dailyQuests;
  }
  if (save.sagaBoosters !== undefined && typeof save.sagaBoosters === 'object') {
    patch.sagaBoosters = sanitizeSagaBoosters(save.sagaBoosters);
  }
  if (save.bagItems !== undefined && typeof save.bagItems === 'object') {
    patch.bagItems = sanitizeBagInventory(save.bagItems);
  }
  if (save.housemateRoster !== undefined && typeof save.housemateRoster === 'object') {
    patch.housemateRoster = sanitizeHousemateRoster(save.housemateRoster);
  }
  if (save.pinnedBadgeIds !== undefined) {
    patch.pinnedBadgeIds = sanitizePinnedBadgeIds(save.pinnedBadgeIds);
  }
  return patch;
}

export async function saveCloudUserSave(uid: string, save: CloudUserSave): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const patch = buildUserSavePatch(save);
    if (Object.keys(patch).length === 0) return;
    await updateDoc(userRef, {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export function subscribeCloudUserSave(
  uid: string,
  onChange: (save: CloudUserSave | null) => void,
): () => void {
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(extractCloudUserSave(snap.data() as Record<string, unknown>));
    },
    (error) => {
      console.warn('subscribeCloudUserSave failed:', error);
    },
  );
}

export interface EnsureCloudAccountResult {
  profile: CloudPlayerProfile;
  userSave: CloudUserSave | null;
  isNewAccount: boolean;
}

export async function ensureCloudAccountSync(
  user: User,
  localFallback: {
    displayName: string;
    coins: number;
    totalHugs: number;
    gehleeHugs: number;
    wins?: number;
    matchesPlayed?: number;
    bonksLanded?: number;
    tagsMade?: number;
    pizzaDeliveries?: number;
    donutCaptures?: number;
    donutKings?: number;
    totalStarsEarned?: number;
    equippedSkins: Record<string, string>;
    favoriteCharacter?: string;
    customInventory?: CustomCharacterInventory;
    userSave?: CloudUserSave;
  },
  options?: { mergeLocalGuest?: boolean },
): Promise<EnsureCloudAccountResult> {
  const mergeLocalGuest = Boolean(options?.mergeLocalGuest);
  const userPath = `users/${user.uid}`;
  const profilePath = `playerProfiles/${user.uid}`;
  const fallbackDisplayName = sanitizeDisplayName(
    (mergeLocalGuest ? localFallback.displayName : '') || user.displayName || localFallback.displayName,
  );

  // 1. Ensure private /users/{uid} exists & read existing cross-device save
  let existingUserSave: CloudUserSave | null = null;
  try {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      const initialSavePatch = localFallback.userSave
        ? buildUserSavePatch(localFallback.userSave)
        : {};
      await setDoc(userRef, {
        uid: user.uid,
        ...(user.email ? { email: user.email.slice(0, 200) } : {}),
        displayName: fallbackDisplayName.slice(0, 32),
        ...initialSavePatch,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      existingUserSave = localFallback.userSave ?? null;
    } else {
      const rawUser = userSnap.data() as Record<string, unknown>;
      existingUserSave = extractCloudUserSave(rawUser);
      const nextEmail = user.email ? user.email.slice(0, 200) : undefined;
      const emailChanged = Boolean(nextEmail && rawUser.email !== nextEmail);
      const existingName = typeof rawUser.displayName === 'string' ? rawUser.displayName : '';
      const needsName = !existingName;
      if (emailChanged || needsName) {
        await updateDoc(userRef, {
          ...(emailChanged && nextEmail ? { email: nextEmail } : {}),
          ...(needsName ? { displayName: fallbackDisplayName.slice(0, 32) } : {}),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  // 2. Ensure public non-PII /playerProfiles/{uid} exists
  try {
    const profileRef = doc(db, 'playerProfiles', user.uid);
    const profileSnap = await getDoc(profileRef);
    if (!profileSnap.exists()) {
      const equippedJson = JSON.stringify(localFallback.equippedSkins ?? {}).slice(0, 1500);
      const favChar = sanitizeCharacterId(localFallback.favoriteCharacter ?? 'ronnie');
      const customCharsJson = customInventoryToJson(localFallback.customInventory);
      const payload = {
        uid: user.uid,
        displayName: fallbackDisplayName,
        favoriteCharacter: favChar,
        equippedSkinsJson: equippedJson,
        ...(customCharsJson ? { customCharactersJson: customCharsJson } : {}),
        coins: Math.max(0, Math.floor(localFallback.coins || 0)),
        totalHugs: Math.max(0, Math.floor(localFallback.totalHugs || 0)),
        gehleeHugs: Math.max(0, Math.floor(localFallback.gehleeHugs || 0)),
        wins: Math.max(0, Math.floor(localFallback.wins || 0)),
        matchesPlayed: Math.max(0, Math.floor(localFallback.matchesPlayed || 0)),
        bonksLanded: Math.max(0, Math.floor(localFallback.bonksLanded || 0)),
        tagsMade: Math.max(0, Math.floor(localFallback.tagsMade || 0)),
        pizzaDeliveries: Math.max(0, Math.floor(localFallback.pizzaDeliveries || 0)),
        donutCaptures: Math.max(0, Math.floor(localFallback.donutCaptures || 0)),
        donutKings: Math.max(0, Math.floor(localFallback.donutKings || 0)),
        totalStarsEarned: Math.max(0, Math.floor(localFallback.totalStarsEarned || 0)),
        playerCode: generatePlayerCode(user.uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(profileRef, payload);
      return {
        profile: toCloudProfile(user.uid, payload),
        userSave: existingUserSave,
        isNewAccount: true,
      };
    }

    const existing = toCloudProfile(user.uid, profileSnap.data() as Record<string, unknown>);
    const rawProfileData = profileSnap.data() as Record<string, unknown>;
    const statKeys = [
      'coins',
      'totalHugs',
      'gehleeHugs',
      'wins',
      'matchesPlayed',
      'bonksLanded',
      'tagsMade',
      'pizzaDeliveries',
      'donutCaptures',
      'donutKings',
      'totalStarsEarned',
    ] as const;

    const missingStatKeys = statKeys.filter((key) => rawProfileData[key] === undefined);
    const needsPlayerCode = !existing.playerCode;

    // Clean login (new device / returning session / post-logout): restore cloud profile cleanly without local bleed!
    if (!mergeLocalGuest) {
      if (!needsPlayerCode && missingStatKeys.length === 0) {
        return { profile: existing, userSave: existingUserSave, isNewAccount: false };
      }
      const backfill: Record<string, unknown> = { updatedAt: serverTimestamp() };
      for (const key of missingStatKeys) {
        backfill[key] = existing[key] ?? 0;
      }
      if (needsPlayerCode) {
        backfill.playerCode = generatePlayerCode(user.uid);
      }
      await updateDoc(profileRef, backfill);
      const refreshed = await getDoc(profileRef);
      return {
        profile: toCloudProfile(user.uid, (refreshed.data() ?? {}) as Record<string, unknown>),
        userSave: existingUserSave,
        isNewAccount: false,
      };
    }

    // Upgrading from Guest session -> merge unsynced Guest progress into existing Google account!
    const localStats: Record<(typeof statKeys)[number], number> = {
      coins: localFallback.coins,
      totalHugs: localFallback.totalHugs,
      gehleeHugs: localFallback.gehleeHugs,
      wins: localFallback.wins ?? 0,
      matchesPlayed: localFallback.matchesPlayed ?? 0,
      bonksLanded: localFallback.bonksLanded ?? 0,
      tagsMade: localFallback.tagsMade ?? 0,
      pizzaDeliveries: localFallback.pizzaDeliveries ?? 0,
      donutCaptures: localFallback.donutCaptures ?? 0,
      donutKings: localFallback.donutKings ?? 0,
      totalStarsEarned: localFallback.totalStarsEarned ?? 0,
    };
    const mergedStats: Record<string, number> = {};
    let statsChanged = false;
    for (const key of statKeys) {
      const merged =
        key === 'coins'
          ? Math.max(0, Math.floor((existing.coins || 0) + Math.max(0, localStats.coins || 0)))
          : Math.max(existing[key] || 0, Math.floor(localStats[key] || 0));
      mergedStats[key] = merged;
      if (merged !== existing[key]) statsChanged = true;
    }

    // Merge custom characters (union by id)
    let mergedCustomJson: string | undefined;
    if (localFallback.customInventory && localFallback.customInventory.characters.length > 0) {
      const cloudInv = existing.customCharacters;
      if (!cloudInv) {
        mergedCustomJson = customInventoryToJson(localFallback.customInventory);
      } else {
        const cloudIds = new Set(cloudInv.characters.map((c) => c.id));
        const extra = localFallback.customInventory.characters.filter((c) => !cloudIds.has(c.id));
        if (extra.length > 0) {
          const combined = [...cloudInv.characters, ...extra];
          mergedCustomJson = customInventoryToJson({
            unlockedSlots: Math.max(
              cloudInv.unlockedSlots,
              localFallback.customInventory.unlockedSlots,
              combined.length,
            ),
            characters: combined,
            activeCustomId: cloudInv.activeCustomId ?? combined[0]?.id ?? null,
          });
        }
      }
    }

    if (!statsChanged && !mergedCustomJson && !needsPlayerCode && missingStatKeys.length === 0) {
      return { profile: existing, userSave: existingUserSave, isNewAccount: false };
    }

    const updateBody: Record<string, unknown> = { updatedAt: serverTimestamp() };
    for (const key of missingStatKeys) {
      updateBody[key] = mergedStats[key] ?? 0;
    }
    if (needsPlayerCode) {
      updateBody.playerCode = generatePlayerCode(user.uid);
    }
    if (statsChanged) {
      for (const key of statKeys) {
        if (mergedStats[key] !== existing[key]) updateBody[key] = mergedStats[key];
      }
    }
    if (mergedCustomJson) {
      updateBody.customCharactersJson = mergedCustomJson;
    }
    await updateDoc(profileRef, updateBody);
    const refreshed = await getDoc(profileRef);
    return {
      profile: toCloudProfile(user.uid, (refreshed.data() ?? {}) as Record<string, unknown>),
      userSave: existingUserSave,
      isNewAccount: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function ensureCloudPlayerProfile(
  user: User,
  localFallback: Parameters<typeof ensureCloudAccountSync>[1],
): Promise<CloudPlayerProfile> {
  const { profile } = await ensureCloudAccountSync(user, localFallback, { mergeLocalGuest: false });
  return profile;
}

export async function fetchCloudPlayerProfile(uid: string): Promise<CloudPlayerProfile | null> {
  const path = `playerProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'playerProfiles', uid));
    if (!snap.exists()) return null;
    return toCloudProfile(uid, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeCloudPlayerProfile(
  uid: string,
  onChange: (profile: CloudPlayerProfile | null) => void,
): () => void {
  const ref = doc(db, 'playerProfiles', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(toCloudProfile(uid, snap.data() as Record<string, unknown>));
    },
    (error) => {
      console.warn('subscribeCloudPlayerProfile failed:', error);
    },
  );
}

export async function updateCloudPlayerProfile(
  uid: string,
  patch: Partial<{
    displayName: string;
    favoriteCharacter: string;
    equippedSkins: Record<string, string>;
    customCharacters: CustomCharacterInventory;
    coins: number;
    pinnedBadgeIds: string[];
  }>,
): Promise<CloudPlayerProfile> {
  const path = `playerProfiles/${uid}`;
  try {
    const ref = doc(db, 'playerProfiles', uid);
    const updateBody: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.displayName !== undefined) {
      updateBody.displayName = sanitizeDisplayName(patch.displayName);
    }
    if (patch.favoriteCharacter !== undefined) {
      updateBody.favoriteCharacter = sanitizeCharacterId(patch.favoriteCharacter);
    }
    if (patch.equippedSkins !== undefined) {
      updateBody.equippedSkinsJson = JSON.stringify(patch.equippedSkins).slice(0, 1500);
    }
    if (patch.customCharacters !== undefined) {
      const json = customInventoryToJson(patch.customCharacters);
      if (json) {
        updateBody.customCharactersJson = json;
      }
    }
    if (patch.coins !== undefined) {
      updateBody.coins = Math.max(0, Math.floor(patch.coins));
    }
    if (patch.pinnedBadgeIds !== undefined) {
      updateBody.pinnedBadgeIds = sanitizePinnedBadgeIds(patch.pinnedBadgeIds);
    }
    await updateDoc(ref, updateBody);
    const refreshed = await getDoc(ref);
    return toCloudProfile(uid, (refreshed.data() ?? {}) as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordMatchStatsToFirestore(
  uid: string,
  delta: {
    coins?: number;
    totalHugs?: number;
    gehleeHugs?: number;
    wins?: number;
    matchesPlayed?: number;
    bonksLanded?: number;
    tagsMade?: number;
    pizzaDeliveries?: number;
    donutCaptures?: number;
    donutKings?: number;
    totalStarsEarned?: number;
    totalStarsEarnedAbsolute?: number;
  },
): Promise<CloudPlayerProfile | null> {
  const path = `playerProfiles/${uid}`;
  try {
    const ref = doc(db, 'playerProfiles', uid);
    const body: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    const safeInt = (val: number | undefined) =>
      typeof val === 'number' && Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;

    const dCoins = safeInt(delta.coins);
    const dHugs = safeInt(delta.totalHugs);
    const dGehlee = safeInt(delta.gehleeHugs);
    const dWins = safeInt(delta.wins);
    const dMatches = safeInt(delta.matchesPlayed);
    const dBonks = safeInt(delta.bonksLanded);
    const dTags = safeInt(delta.tagsMade);
    const dPizza = safeInt(delta.pizzaDeliveries);
    const dDonutCaps = safeInt(delta.donutCaptures);
    const dDonutKings = safeInt(delta.donutKings);
    const dStars = safeInt(delta.totalStarsEarned);

    if (dCoins > 0) body.coins = increment(dCoins);
    if (dHugs > 0) body.totalHugs = increment(dHugs);
    if (dGehlee > 0) body.gehleeHugs = increment(dGehlee);
    if (dWins > 0) body.wins = increment(dWins);
    if (dMatches > 0) body.matchesPlayed = increment(dMatches);
    if (dBonks > 0) body.bonksLanded = increment(dBonks);
    if (dTags > 0) body.tagsMade = increment(dTags);
    if (dPizza > 0) body.pizzaDeliveries = increment(dPizza);
    if (dDonutCaps > 0) body.donutCaptures = increment(dDonutCaps);
    if (dDonutKings > 0) body.donutKings = increment(dDonutKings);
    if (
      typeof delta.totalStarsEarnedAbsolute === 'number' &&
      Number.isFinite(delta.totalStarsEarnedAbsolute)
    ) {
      body.totalStarsEarned = Math.max(0, Math.floor(delta.totalStarsEarnedAbsolute));
    } else if (dStars > 0) {
      body.totalStarsEarned = increment(dStars);
    }

    await updateDoc(ref, body);
    const refreshed = await getDoc(ref);
    if (!refreshed.exists()) return null;
    return toCloudProfile(uid, refreshed.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export type LeaderboardMetric =
  | 'totalHugs'
  | 'gehleeHugs'
  | 'wins'
  | 'pizzaDeliveries'
  | 'donutCaptures'
  | 'bonksLanded'
  | 'totalStarsEarned';

const LEADERBOARD_CACHE_TTL_MS = 5 * 60_000;
const leaderboardCache = new Map<
  LeaderboardMetric,
  { at: number; limit: number; rows: CloudPlayerProfile[] }
>();

export function invalidateLeaderboardCache(): void {
  leaderboardCache.clear();
}

export async function fetchGlobalLeaderboard(
  metric: LeaderboardMetric,
  limitCount = 50,
  forceRefresh = false,
): Promise<CloudPlayerProfile[]> {
  const path = 'playerProfiles';
  const clampedLimit = Math.max(1, Math.min(50, Math.floor(limitCount || 50)));
  const cached = leaderboardCache.get(metric);
  if (
    !forceRefresh &&
    cached &&
    Date.now() - cached.at < LEADERBOARD_CACHE_TTL_MS &&
    cached.limit >= clampedLimit
  ) {
    return cached.rows.slice(0, clampedLimit);
  }
  try {
    const q = query(collection(db, 'playerProfiles'), orderBy(metric, 'desc'), limit(clampedLimit));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => toCloudProfile(d.id, d.data() as Record<string, unknown>));
    leaderboardCache.set(metric, { at: Date.now(), limit: clampedLimit, rows });
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// Mail broadcasts + per-user claims
// ---------------------------------------------------------------------------

export interface MailBroadcast {
  id: string;
  title: string;
  body: string;
  tag: string;
  rewardCoins: number;
  rewardSkinId?: string;
  rewardSkinName?: string;
  createdAtMs: number;
}

function parseMailDoc(d: { id: string; data: () => Record<string, unknown> }): MailBroadcast {
  const data = d.data() as Record<string, unknown>;
  const ts = data.createdAt as { toMillis?: () => number } | undefined;
  return {
    id: d.id,
    title: typeof data.title === 'string' ? data.title.slice(0, 80) : 'Mail',
    body: typeof data.body === 'string' ? data.body.slice(0, 2000) : '',
    tag: typeof data.tag === 'string' ? data.tag.slice(0, 24) : 'Kuya',
    rewardCoins:
      typeof data.rewardCoins === 'number' && Number.isFinite(data.rewardCoins)
        ? Math.max(0, Math.floor(data.rewardCoins))
        : 0,
    rewardSkinId:
      typeof data.rewardSkinId === 'string' && data.rewardSkinId.length <= 64
        ? data.rewardSkinId
        : undefined,
    rewardSkinName:
      typeof data.rewardSkinName === 'string' ? data.rewardSkinName.slice(0, 80) : undefined,
    createdAtMs: ts?.toMillis?.() ?? 0,
  };
}

export async function fetchMailBroadcasts(): Promise<MailBroadcast[]> {
  const path = 'mailBroadcasts';
  try {
    const q = query(collection(db, 'mailBroadcasts'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map(parseMailDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/** Fetch targeted inbox mails for a user (admin-sent, per-player). */
export async function fetchInboxMails(uid: string): Promise<MailBroadcast[]> {
  const path = `playerMail/${uid}/inbox`;
  try {
    const q = query(
      collection(db, 'playerMail', uid, 'inbox'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map(parseMailDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Live-subscribe to a user's inbox — fires whenever admin sends new mail.
 * Returns an unsubscribe function.
 */
export function subscribeInboxMails(
  uid: string,
  onChange: (mails: MailBroadcast[]) => void,
): () => void {
  const q = query(
    collection(db, 'playerMail', uid, 'inbox'),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(snap.docs.map(parseMailDoc));
    },
    (error) => {
      console.warn('subscribeInboxMails failed:', error);
    },
  );
}

export async function fetchClaimedMailIds(uid: string): Promise<string[]> {
  const path = `mailClaims (uid=${uid})`;
  try {
    const q = query(
      collection(db, 'mailClaims'),
      where('uid', '==', uid),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => (d.data() as { mailId?: unknown }).mailId)
      .filter((id): id is string => typeof id === 'string');
  } catch (error) {
    // Missing index / permission issues shouldn't break mail — return empty.
    console.warn('fetchClaimedMailIds failed:', error);
    return [];
  }
}

/**
 * Claim a broadcast mail reward once per user.
 * Writes an idempotent mailClaims receipt, then increments cloud coins.
 * Returns true if the reward was granted by THIS call.
 */
export async function claimBroadcastMailReward(
  uid: string,
  mailId: string,
  coins: number,
): Promise<boolean> {
  const safeCoins = Math.max(0, Math.floor(coins));

  // 1. Idempotency check — already claimed?
  const existingQ = query(
    collection(db, 'mailClaims'),
    where('uid', '==', uid),
    where('mailId', '==', mailId),
    limit(1),
  );
  const existing = await getDocs(existingQ);
  if (!existing.empty) return false;

  // 2. Write the claim receipt first (create-only per rules).
  await addDoc(collection(db, 'mailClaims'), {
    uid,
    mailId,
    claimedAt: serverTimestamp(),
  });

  // 3. Credit coins on the public profile (rules allow owner coin updates).
  //    Claim receipt already exists — don't fail the claim if the profile doc
  //    is missing/mid-creation; the coin delta is best-effort here.
  //    Skin-only mails pass coins=0 — the receipt still marks them claimed.
  if (safeCoins > 0) {
    try {
      await updateDoc(doc(db, 'playerProfiles', uid), {
        coins: increment(safeCoins),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.warn('claimBroadcastMailReward: coin credit failed:', error);
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Redeem Codes (Profile -> atomic House Mail inbox delivery)
// ---------------------------------------------------------------------------

export interface RedeemGiftCodeResult {
  ok: boolean;
  code?: string;
  title?: string;
  rewardCoins?: number;
  rewardSkinName?: string;
  error?: string;
}

const REDEEM_CODE_REGEX = /^[A-Z0-9_-]{3,32}$/;

/**
 * Redeem a promo code for a Google-signed-in account.
 * Atomically records redeemClaims/{uid}_{CODE} (1 claim per account per code)
 * and delivers the exact reward mail into playerMail/{uid}/inbox/redeem_{CODE}.
 */
export async function redeemGiftCode(
  uid: string,
  rawCode: string,
): Promise<RedeemGiftCodeResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, error: 'Mag-type o mag-paste muna ng redeem code.' };
  }
  if (!REDEEM_CODE_REGEX.test(code)) {
    return {
      ok: false,
      error: 'Invalid code format. Letters, numbers, "-" o "_" lang (3–32 characters).',
    };
  }

  try {
    const codeRef = doc(db, 'redeemCodes', code);
    let codeSnap;
    try {
      codeSnap = await getDocFromServer(codeRef);
    } catch {
      codeSnap = await getDoc(codeRef);
    }

    if (!codeSnap.exists()) {
      return { ok: false, error: 'Invalid o hindi makita ang redeem code na ito.' };
    }

    const data = codeSnap.data() as Record<string, unknown>;
    if (data.active !== true) {
      return { ok: false, error: 'Expired o naka-pause na ang code na ito.' };
    }

    const claimId = `${uid}_${code}`;
    const claimRef = doc(db, 'redeemClaims', claimId);
    let claimSnap;
    try {
      claimSnap = await getDocFromServer(claimRef);
    } catch {
      claimSnap = await getDoc(claimRef);
    }

    if (claimSnap.exists()) {
      return { ok: false, error: 'Na-redeem mo na ang code na ito! I-check ang Mail mo.' };
    }

    const title = typeof data.title === 'string' ? data.title : 'Redeem Reward';
    const body = typeof data.body === 'string' ? data.body : 'Enjoy your reward!';
    const tag = typeof data.tag === 'string' ? data.tag : 'Reward';
    const rewardCoins =
      typeof data.rewardCoins === 'number' && Number.isFinite(data.rewardCoins)
        ? Math.max(0, Math.floor(data.rewardCoins))
        : 0;
    const rewardSkinId = typeof data.rewardSkinId === 'string' ? data.rewardSkinId : '';
    const rewardSkinName = typeof data.rewardSkinName === 'string' ? data.rewardSkinName : '';

    const inboxRef = doc(db, 'playerMail', uid, 'inbox', `redeem_${code}`);
    const batch = writeBatch(db);
    batch.set(claimRef, {
      uid,
      code,
      claimedAt: serverTimestamp(),
    });
    batch.set(inboxRef, {
      title,
      body,
      tag,
      rewardCoins,
      rewardSkinId,
      rewardSkinName,
      redeemCode: code,
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      ok: true,
      code,
      title,
      rewardCoins,
      rewardSkinName: rewardSkinName || undefined,
    };
  } catch (err) {
    const errCode = (err as { code?: string })?.code ?? '';
    if (errCode === 'permission-denied') {
      return {
        ok: false,
        error: 'Hindi ma-redeem ang code (baka na-claim na o kailangan ng verified Google account).',
      };
    }
    console.warn('redeemGiftCode failed:', err);
    return { ok: false, error: 'May error sa connection. Subukan ulit maya-maya.' };
  }
}

export type ShipVoteId =
  | 'jeo_gehlee'
  | 'jeo_winwyn'
  | 'primo_victoria'
  | 'lorelaine_race'
  | 'nathan_winwyn'
  | 'ronnie_lexi'
  | 'nathan_gehlee'
  | 'jeo_mikee'
  | 'allen_bela'
  | 'eugene_daniela'
  | 'raheel_shea'
  | 'bela_race'
  | 'allen_lorelaine'
  | 'raheel_daniela'
  | 'jeo_shea'
  | 'primo_bela'
  | 'primo_shea'
  | 'anthony_bela';

export interface ShipPairDef {
  id: ShipVoteId;
  shipName: string;
  subtitle: string;
  description: string;
  leftId: string;
  rightId: string;
  accent: string;
  hullColor: string;
  stripeColor: string;
  subColor: string;
}

export const SHIP_PAIRS: ShipPairDef[] = [
  {
    id: 'jeo_gehlee',
    shipName: 'JEOLEE',
    subtitle: 'JEO & GEHLEE · PARTNERS OF THE NIGHT',
    description:
      'Flagship luxury cruiser propelled by effortless chemistry, Christmas Ball Partners of the Night magic, and unstoppable fan support.',
    leftId: 'jeo',
    rightId: 'gehlee',
    accent: '#EC4899',
    hullColor: '#EC4899',
    stripeColor: '#FDE047',
    subColor: '#EC4899',
  },
  {
    id: 'jeo_winwyn',
    shipName: 'JEOWYN',
    subtitle: 'JEO & WINWYN · HOUSE ROYALTY',
    description:
      'Smooth sailing through kitchen teamwork, warm laughter, and big-hearted housemate energy.',
    leftId: 'jeo',
    rightId: 'winwyn',
    accent: '#F59E0B',
    hullColor: '#0EA5E9',
    stripeColor: '#FACC15',
    subColor: '#06B6D4',
  },
  {
    id: 'primo_victoria',
    shipName: 'PRICTORIA',
    subtitle: 'PRIMO & VICTORIA · COOL & CHIC DUO',
    description:
      'Effortlessly stylish vibes, cute crush energy, and undeniable main-character presence across the house.',
    leftId: 'primo',
    rightId: 'victoria',
    accent: '#EA580C',
    hullColor: '#F97316',
    stripeColor: '#FDE68A',
    subColor: '#F59E0B',
  },
  {
    id: 'lorelaine_race',
    shipName: 'LORERACE',
    subtitle: 'LORELAINE & RACE · MOST TALENTED PARTNERS',
    description:
      'Showstopping Christmas Ball performance, sweet duets, and hilariously synced tulala moments.',
    leftId: 'lorelaine',
    rightId: 'race',
    accent: '#6366F1',
    hullColor: '#6366F1',
    stripeColor: '#93C5FD',
    subColor: '#6366F1',
  },
  {
    id: 'nathan_winwyn',
    shipName: 'NATHWYN',
    subtitle: 'NATHAN & WINWYN · BALLROOM SPARK',
    description:
      'Charming Christmas Ball tandem bringing effortless giggles, geng-geng banter, and gentle sweetness.',
    leftId: 'nathan',
    rightId: 'winwyn',
    accent: '#0EA5E9',
    hullColor: '#0284C7',
    stripeColor: '#FDE047',
    subColor: '#0EA5E9',
  },
  {
    id: 'ronnie_lexi',
    shipName: 'ROLEX',
    subtitle: 'RONNIE & LEXI · SWEET LIGAWAN PAIR',
    description:
      'Playful teasing, kitchen snack raids, and unforgettable kilig moments inside Kuya’s house.',
    leftId: 'ronnie',
    rightId: 'lexi',
    accent: '#D97706',
    hullColor: '#D97706',
    stripeColor: '#FDE047',
    subColor: '#CA8A04',
  },
  {
    id: 'nathan_gehlee',
    shipName: 'NATHLEE',
    subtitle: 'NATHAN & GEHLEE · GENG GENG HARMONY',
    description:
      'Eyyy geng geng hype meets golden vocals — keeping the whole living room laughing and singing along.',
    leftId: 'nathan',
    rightId: 'gehlee',
    accent: '#2563EB',
    hullColor: '#2563EB',
    stripeColor: '#F9A8D4',
    subColor: '#1D4ED8',
  },
  {
    id: 'jeo_mikee',
    shipName: 'JEOKEE',
    subtitle: 'JEO & MIKEE · FIERCE ENERGY DUO',
    description:
      'High-speed banter, bold competitive spirit, and unstoppable housemate energy from dawn till midnight.',
    leftId: 'jeo',
    rightId: 'mikee',
    accent: '#DB2777',
    hullColor: '#DB2777',
    stripeColor: '#67E8F9',
    subColor: '#EC4899',
  },
  {
    id: 'allen_bela',
    shipName: 'ALBEL',
    subtitle: 'ALLEN & BELA · QUIET CHARM DUO',
    description:
      'Soft smiles, late-night dining chika, and comforting calm vibes that quietly win over fans.',
    leftId: 'allen',
    rightId: 'bela',
    accent: '#059669',
    hullColor: '#10B981',
    stripeColor: '#FEF08A',
    subColor: '#14B8A6',
  },
  {
    id: 'eugene_daniela',
    shipName: 'EUGELA',
    subtitle: 'EUGENE & DANIELA · CONYO & CONFIDENT',
    description:
      'Crisp English banter meets fierce poise — iconic couch conversations and unexpected comedic chemistry.',
    leftId: 'eugene',
    rightId: 'daniela',
    accent: '#7C3AED',
    hullColor: '#8B5CF6',
    stripeColor: '#FDE68A',
    subColor: '#7C3AED',
  },
  {
    id: 'raheel_shea',
    shipName: 'RASHEA',
    subtitle: 'RAHEEL & SHEA · KNOCKOUT ROYALTY',
    description:
      'Brusko boxing gloves meet Rizal pageant grace — a showstopping fan-favorite pairing with instant sparks.',
    leftId: 'raheel',
    rightId: 'shea',
    accent: '#E11D48',
    hullColor: '#E11D48',
    stripeColor: '#E2E8F0',
    subColor: '#BE123C',
  },
  {
    id: 'bela_race',
    shipName: 'BELRACE',
    subtitle: 'BELA & RACE · SPEED & CHILL DUO',
    description:
      'Task-focused drive meets laid-back tulala charm — effortless balance and unexpected kilig moments.',
    leftId: 'bela',
    rightId: 'race',
    accent: '#0D9488',
    hullColor: '#0D9488',
    stripeColor: '#FDE047',
    subColor: '#0F766E',
  },
  {
    id: 'allen_lorelaine',
    shipName: 'ALLORE',
    subtitle: 'ALLEN & LORELAINE · PUNS & MELODIES',
    description:
      'Corny dad jokes meet soulful singing — guaranteed laughter and cozy living-room duets.',
    leftId: 'allen',
    rightId: 'lorelaine',
    accent: '#8B5CF6',
    hullColor: '#7C3AED',
    stripeColor: '#F9A8D4',
    subColor: '#6D28D9',
  },
  {
    id: 'raheel_daniela',
    shipName: 'RAHNIEL',
    subtitle: 'RAHEEL & DANIELA · BOLD & POISED',
    description:
      'Fearless Las Piñas boxer energy meets calm, confident charm — undeniable main-stage chemistry.',
    leftId: 'raheel',
    rightId: 'daniela',
    accent: '#DC2626',
    hullColor: '#DC2626',
    stripeColor: '#FDE68A',
    subColor: '#991B1B',
  },
  {
    id: 'jeo_shea',
    shipName: 'JEOSHEA',
    subtitle: 'JEO & SHEA · GUARDIAN & QUEEN',
    description:
      'Cool house protector vibes paired with sparkling silver elegance that keeps fans glued to every scene.',
    leftId: 'jeo',
    rightId: 'shea',
    accent: '#4F46E5',
    hullColor: '#4F46E5',
    stripeColor: '#E0F2FE',
    subColor: '#4338CA',
  },
  {
    id: 'primo_bela',
    shipName: 'PRILLA',
    subtitle: 'PRIMO & BELA · PLAYFUL TASK PARTNERS',
    description:
      'Witty house banter meets unstoppable task determination — high-energy chemistry in every room.',
    leftId: 'primo',
    rightId: 'bela',
    accent: '#F59E0B',
    hullColor: '#EA580C',
    stripeColor: '#FEF08A',
    subColor: '#D97706',
  },
  {
    id: 'primo_shea',
    shipName: 'PRISHEA',
    subtitle: 'PRIMO & SHEA · SMOOTH & SPARKLING',
    description:
      'Effortless humor paired with radiant Rizal charm — turning casual couch talks into kilig highlights.',
    leftId: 'primo',
    rightId: 'shea',
    accent: '#0284C7',
    hullColor: '#0369A1',
    stripeColor: '#FBCFE8',
    subColor: '#0284C7',
  },
  {
    id: 'anthony_bela',
    shipName: 'ANTBELA',
    subtitle: 'ANTHONY & BELA · GYM POWER DUO',
    description:
      'Treadmill sprints and dumbbell reps together — the fittest, most supportive tandem in the PBB House.',
    leftId: 'anthony',
    rightId: 'bela',
    accent: '#16A34A',
    hullColor: '#15803D',
    stripeColor: '#BAE6FD',
    subColor: '#166534',
  },
];

export const ALL_SHIP_IDS: ShipVoteId[] = SHIP_PAIRS.map((s) => s.id);

export function createEmptyShipCounts(): Record<ShipVoteId, number> {
  return {
    jeo_gehlee: 0,
    jeo_winwyn: 0,
    primo_victoria: 0,
    lorelaine_race: 0,
    nathan_winwyn: 0,
    ronnie_lexi: 0,
    nathan_gehlee: 0,
    jeo_mikee: 0,
    allen_bela: 0,
    eugene_daniela: 0,
    raheel_shea: 0,
    bela_race: 0,
    allen_lorelaine: 0,
    raheel_daniela: 0,
    jeo_shea: 0,
    primo_bela: 0,
    primo_shea: 0,
    anthony_bela: 0,
  };
}

const PHT_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Returns YYYY-MM-DD in Philippine Time (UTC+8) so Ship Voting resets cleanly every 12:00 AM PHT. */
export function getShipVotePhtDateKey(nowMs = Date.now()): string {
  const shifted = new Date(nowMs + PHT_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Returns milliseconds remaining until the next 12:00 AM PHT daily Ship Vote reset. */
export function getMsUntilNextShipVoteReset(nowMs = Date.now()): number {
  const shiftedMs = nowMs + PHT_OFFSET_MS;
  const elapsedToday = ((shiftedMs % DAY_MS) + DAY_MS) % DAY_MS;
  return Math.max(0, DAY_MS - elapsedToday);
}

export function formatShipVoteCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function timestampToPhtDateKey(raw: unknown): string | null {
  if (!raw) return null;
  if (typeof raw === 'object' && raw !== null) {
    const maybeTs = raw as { toMillis?: () => number; seconds?: number };
    if (typeof maybeTs.toMillis === 'function') {
      const ms = maybeTs.toMillis();
      if (Number.isFinite(ms)) return getShipVotePhtDateKey(ms);
    }
    if (typeof maybeTs.seconds === 'number' && Number.isFinite(maybeTs.seconds)) {
      return getShipVotePhtDateKey(maybeTs.seconds * 1000);
    }
  }
  return null;
}

export interface ShipVotesSummary {
  counts: Record<ShipVoteId, number>;
  /** Ship the current user voted for on their most recent voting day. */
  myLastShipId: ShipVoteId | null;
  /** YYYY-MM-DD (PHT) date when the current user last cast a vote. */
  myLastVoteDate: string | null;
  /** Ship the current user voted for TODAY (null if today's daily vote is still available). */
  myVote: ShipVoteId | null;
  totalVotes: number;
}

export function subscribeShipVotes(
  currentUid: string | null,
  onChange: (summary: ShipVotesSummary) => void,
): () => void {
  const q = query(collection(db, 'shipVotes'), limit(1000));
  return onSnapshot(
    q,
    (snap) => {
      const counts = createEmptyShipCounts();
      const todayKey = getShipVotePhtDateKey(Date.now());
      let myLastShipId: ShipVoteId | null = null;
      let myLastVoteDate: string | null = null;
      let myVote: ShipVoteId | null = null;
      let totalVotes = 0;

      snap.forEach((docSnap) => {
        const data = docSnap.data() as {
          uid?: string;
          shipId?: string;
          lastVoteDate?: string;
          votesByShip?: Record<string, unknown>;
          updatedAt?: unknown;
        };
        const isMe = Boolean(currentUid && (docSnap.id === currentUid || data.uid === currentUid));
        const docDateKey =
          typeof data.lastVoteDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.lastVoteDate)
            ? data.lastVoteDate
            : timestampToPhtDateKey(data.updatedAt);

        if (data.votesByShip && typeof data.votesByShip === 'object') {
          let topShip: ShipVoteId | null = null;
          let topCount = 0;
          for (const sid of ALL_SHIP_IDS) {
            const raw = data.votesByShip[sid];
            const n = typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
            if (n > 0) {
              counts[sid] += n;
              totalVotes += n;
              if (n > topCount) {
                topCount = n;
                topShip = sid;
              }
            }
          }
          if (isMe) {
            const resolvedShip =
              typeof data.shipId === 'string' && data.shipId in counts
                ? (data.shipId as ShipVoteId)
                : topShip;
            myLastShipId = resolvedShip;
            myLastVoteDate = docDateKey;
            myVote = docDateKey === todayKey ? resolvedShip : null;
          }
        } else if (typeof data.shipId === 'string' && data.shipId in counts) {
          // Legacy single-vote document compatibility (+1 preserved, resets automatically next PHT day)
          const sid = data.shipId as ShipVoteId;
          counts[sid] += 1;
          totalVotes += 1;
          if (isMe) {
            myLastShipId = sid;
            myLastVoteDate = docDateKey;
            myVote = docDateKey === todayKey ? sid : null;
          }
        }
      });

      onChange({ counts, myLastShipId, myLastVoteDate, myVote, totalVotes });
    },
    (error) => {
      console.warn('subscribeShipVotes failed:', error);
    },
  );
}

export async function castShipVote(uid: string, shipId: ShipVoteId): Promise<void> {
  const path = `shipVotes/${uid}`;
  try {
    const ref = doc(db, 'shipVotes', uid);
    const todayKey = getShipVotePhtDateKey(Date.now());
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          uid,
          shipId,
          lastVoteDate: todayKey,
          votesByShip: { [shipId]: 1 },
          totalVotes: 1,
          updatedAt: serverTimestamp(),
        });
        return;
      }

      const existing = snap.data() as {
        shipId?: string;
        lastVoteDate?: string;
        votesByShip?: Record<string, unknown>;
        updatedAt?: unknown;
      };
      const existingDateKey =
        typeof existing.lastVoteDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(existing.lastVoteDate)
          ? existing.lastVoteDate
          : timestampToPhtDateKey(existing.updatedAt);

      if (existingDateKey === todayKey) {
        throw new Error('ALREADY_VOTED_TODAY');
      }

      const nextVotesByShip: Record<string, number> = {};
      if (existing.votesByShip && typeof existing.votesByShip === 'object') {
        for (const sid of ALL_SHIP_IDS) {
          const raw = existing.votesByShip[sid];
          const n = typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
          if (n > 0) nextVotesByShip[sid] = n;
        }
      } else if (typeof existing.shipId === 'string' && ALL_SHIP_IDS.includes(existing.shipId as ShipVoteId)) {
        // Preserve player's legacy 1 vote when upgrading to daily cumulative format
        nextVotesByShip[existing.shipId] = 1;
      }

      nextVotesByShip[shipId] = (nextVotesByShip[shipId] ?? 0) + 1;
      const nextTotalVotes = Object.values(nextVotesByShip).reduce((sum, n) => sum + n, 0);

      tx.set(ref, {
        uid,
        shipId,
        lastVoteDate: todayKey,
        votesByShip: nextVotesByShip,
        totalVotes: nextTotalVotes,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'ALREADY_VOTED_TODAY') {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}


