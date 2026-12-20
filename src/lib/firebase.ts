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
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import {
  sanitizeCustomAvatar,
  type CustomCharacterInventory,
} from '../game/customCharacter';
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
  playerCode?: string;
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
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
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
    playerCode:
      typeof data.playerCode === 'string' && data.playerCode.length <= 16
        ? data.playerCode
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

export async function ensureCloudPlayerProfile(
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
    equippedSkins: Record<string, string>;
    favoriteCharacter?: string;
    customInventory?: CustomCharacterInventory;
  },
): Promise<CloudPlayerProfile> {
  const userPath = `users/${user.uid}`;
  const profilePath = `playerProfiles/${user.uid}`;
  const displayName = sanitizeDisplayName(localFallback.displayName || user.displayName);

  // 1. Ensure private /users/{uid} exists
  try {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        ...(user.email ? { email: user.email.slice(0, 200) } : {}),
        displayName: displayName.slice(0, 32),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        ...(user.email ? { email: user.email.slice(0, 200) } : {}),
        displayName: displayName.slice(0, 32),
        updatedAt: serverTimestamp(),
      });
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
        displayName,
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
        playerCode: generatePlayerCode(user.uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(profileRef, payload);
      return toCloudProfile(user.uid, payload);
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
    ] as const;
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
    };
    const mergedStats: Record<string, number> = {};
    let statsChanged = false;
    for (const key of statKeys) {
      const merged = Math.max(existing[key] || 0, Math.floor(localStats[key] || 0));
      mergedStats[key] = merged;
      if (merged !== existing[key]) statsChanged = true;
    }

    const localCustomJson = customInventoryToJson(localFallback.customInventory);
    const needsCustomChars = !existing.customCharactersJson && Boolean(localCustomJson);
    const needsPlayerCode = !existing.playerCode;
    // Backfill stat fields missing from legacy docs — Firestore rules require
    // all schema fields present on every write, so absent keys would fail.
    const missingStatKeys = statKeys.filter((key) => rawProfileData[key] === undefined);

    if (!statsChanged && !needsCustomChars && !needsPlayerCode && missingStatKeys.length === 0) {
      return existing;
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
    if (needsCustomChars && localCustomJson) {
      updateBody.customCharactersJson = localCustomJson;
    }
    await updateDoc(profileRef, updateBody);
    const refreshed = await getDoc(profileRef);
    return toCloudProfile(user.uid, (refreshed.data() ?? {}) as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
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

export async function updateCloudPlayerProfile(
  uid: string,
  patch: Partial<{
    displayName: string;
    favoriteCharacter: string;
    equippedSkins: Record<string, string>;
    customCharacters: CustomCharacterInventory;
    coins: number;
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
  | 'bonksLanded';

const LEADERBOARD_CACHE_TTL_MS = 30_000;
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
  createdAtMs: number;
}

export async function fetchMailBroadcasts(): Promise<MailBroadcast[]> {
  const path = 'mailBroadcasts';
  try {
    const q = query(collection(db, 'mailBroadcasts'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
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
        createdAtMs: ts?.toMillis?.() ?? 0,
      };
    });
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
    return snap.docs.map((d) => {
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
        createdAtMs: ts?.toMillis?.() ?? 0,
      };
    });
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
      onChange(
        snap.docs.map((d) => {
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
            createdAtMs: ts?.toMillis?.() ?? 0,
          };
        }),
      );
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
  if (safeCoins <= 0) return false;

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
  try {
    await updateDoc(doc(db, 'playerProfiles', uid), {
      coins: increment(safeCoins),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('claimBroadcastMailReward: coin credit failed:', error);
  }
  return true;
}
