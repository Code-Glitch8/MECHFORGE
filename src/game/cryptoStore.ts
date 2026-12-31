/**
 * MECHFORGE Encrypted Local Profile Store
 * - Uses IndexedDB with TWO separate object stores:
 *     - 'keys': holds non-stringified CryptoKey (AES-GCM 256-bit) per profileId
 *     - 'profiles': holds versioned AES-GCM ciphertext envelopes with unique random 12-byte IV per write
 * - Never uses username or hardcoded game secrets as encryption keys.
 * - Export/Import encrypted backups use PBKDF2 (SHA-256, 150,000 iterations, random 16-byte salt)
 *   to derive a wrapping AES-GCM-256 key from a user-supplied recovery passphrase.
 * - Note: Client-side encryption protects against casual inspection/accidental exposure,
 *   not a technically capable device owner modifying their own browser storage.
 */

import { STARTER_UNLOCKED_IDS } from './catalog';
import { STARTER_ROBOTS } from './presets';
import { CURRENT_PROFILE_VERSION, migrateProfile } from './profileMigrations';
import { DEFAULT_SKIN_IDS, defaultSkinIdFor } from './skins';
import { defaultKeyBindings, ensureAbilitySlots } from './stats';
import type { Achievement, LocalFriend, PlayerProfile, RobotDesign } from './types';

const DB_NAME = 'mechforge_local_v2';
const DB_VERSION = 1;
const STORE_KEYS = 'keys';
const STORE_PROFILES = 'profiles';
const META_KEY = 'mechforge_active_profile_id';

export interface EncryptedEnvelope {
  version: 1;
  alg: 'AES-GCM-256';
  profileId: string;
  iv: string; // base64
  ciphertext: string; // base64
  updatedAt: number;
}

export interface BackupEnvelope {
  format: 'MECHFORGE_ENCRYPTED_BACKUP_V1';
  alg: 'AES-GCM-256';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string; // base64
  iv: string; // base64
  profileId: string;
  ciphertext: string; // base64
  exportedAt: number;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toArrayBuffer(view: Uint8Array): ArrayBuffer {
  const ab = new ArrayBuffer(view.byteLength);
  new Uint8Array(ab).set(view);
  return ab;
}

function randomProfileId(): string {
  const buf = new Uint8Array(12);
  crypto.getRandomValues(buf);
  return 'pf_' + Array.from(buf).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KEYS)) db.createObjectStore(STORE_KEYS);
      if (!db.objectStoreNames.contains(STORE_PROFILES)) db.createObjectStore(STORE_PROFILES);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbGet<T>(storeName: string, key: string): Promise<T | undefined> {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result as T | undefined);
        req.onerror = () => reject(req.error);
      })
  );
}

function idbPut(storeName: string, key: string, value: unknown): Promise<void> {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      })
  );
}

function idbDelete(storeName: string, key: string): Promise<void> {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      })
  );
}

export function defaultAchievements(): Achievement[] {
  return [
    { id: 'first_match', title: 'First Sortie', description: 'Complete your first piloted match or practice run.', reward: 150, progress: 0, target: 1, unlocked: false },
    { id: 'first_win', title: 'Arena Victor', description: 'Win a 1v1 or Free-for-All match.', reward: 250, progress: 0, target: 1, unlocked: false },
    { id: 'ffa_podium', title: 'Last Mech Standing', description: 'Win a 1v1v1v1 Four-Player Free-for-All match.', reward: 400, progress: 0, target: 1, unlocked: false },
    { id: 'collector_38', title: 'Armory Engineer', description: 'Unlock 38 or more distinct components.', reward: 450, progress: STARTER_UNLOCKED_IDS.length, target: 38, unlocked: false },
    { id: 'builder_4', title: 'Mech Hangar', description: 'Maintain 4 or more saved robot designs.', reward: 250, progress: STARTER_ROBOTS.length, target: 4, unlocked: false },
    { id: 'damage_2500', title: 'Heavy Firepower', description: 'Deal 2,500 cumulative combat damage.', reward: 350, progress: 0, target: 2500, unlocked: false }
  ];
}

export function createDefaultProfile(username: string): PlayerProfile {
  const robots: RobotDesign[] = JSON.parse(JSON.stringify(STARTER_ROBOTS));
  for (const r of robots) {
    r.abilitySlots = ensureAbilitySlots(r);
    r.partSkinIds = Object.fromEntries(r.parts.map((p) => [p.uid, defaultSkinIdFor(p.componentId)]));
  }
  const profileId = randomProfileId();
  return {
    profileVersion: CURRENT_PROFILE_VERSION,
    profileId,
    username: username.trim().slice(0, 22) || 'PILOT',
    credits: 1800,
    localRating: 1050,
    wins: 0,
    losses: 0,
    ffaWins: 0,
    matchesPlayed: 0,
    totalKills: 0,
    totalDamage: 0,
    favoriteRobotId: robots[0].id,
    activeRobotId: robots[0].id,
    unlockedParts: [...STARTER_UNLOCKED_IDS],
    unlockedSkinIds: [...DEFAULT_SKIN_IDS],
    crateOpenCount: 0,
    robots,
    savedBlueprints: [],
    matchHistory: [],
    achievements: defaultAchievements(),
    friends: [] as LocalFriend[],
    settings: {
      audioEnabled: true,
      sfxVolume: 0.42,
      graphicsQuality: 'high',
      reducedEffects: false,
      mouseSensitivity: 1.0,
      invertY: false,
      controllerEnabled: false,
      defaultBuilderMode: 'simple',
      keybindings: defaultKeyBindings()
    },
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

async function generateProfileKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function encryptJson(key: CryptoKey, data: unknown): Promise<{ iv: string; ciphertext: string }> {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const encoded = new TextEncoder().encode(JSON.stringify(data));
  const buf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: toArrayBuffer(iv) }, key, toArrayBuffer(encoded));
  return { iv: bytesToBase64(iv), ciphertext: bytesToBase64(new Uint8Array(buf)) };
}

async function decryptJson<T>(key: CryptoKey, ivB64: string, ciphertextB64: string): Promise<T> {
  const iv = base64ToBytes(ivB64);
  const ct = base64ToBytes(ciphertextB64);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: toArrayBuffer(iv) }, key, toArrayBuffer(ct));
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}

async function deriveKeyFromPassphrase(passphrase: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const enc = new TextEncoder().encode(passphrase);
  const baseKey = await crypto.subtle.importKey('raw', toArrayBuffer(enc), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: toArrayBuffer(salt), iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function saveEncryptedProfile(profile: PlayerProfile): Promise<void> {
  profile.updatedAt = Date.now();
  let key = await idbGet<CryptoKey>(STORE_KEYS, profile.profileId);
  if (!key) {
    key = await generateProfileKey();
    await idbPut(STORE_KEYS, profile.profileId, key);
  }
  const { iv, ciphertext } = await encryptJson(key, profile);
  const envelope: EncryptedEnvelope = {
    version: 1,
    alg: 'AES-GCM-256',
    profileId: profile.profileId,
    iv,
    ciphertext,
    updatedAt: Date.now()
  };
  await idbPut(STORE_PROFILES, profile.profileId, envelope);
  localStorage.setItem(META_KEY, profile.profileId);
}

export async function loadEncryptedProfile(): Promise<{ profile: PlayerProfile | null; error?: string }> {
  try {
    // Browser storage access can throw in restricted/private contexts. Keep it
    // inside this guard so startup always resolves to a usable app state.
    const activeId = localStorage.getItem(META_KEY);
    if (!activeId) return { profile: null };
    const key = await idbGet<CryptoKey>(STORE_KEYS, activeId);
    const envelope = await idbGet<EncryptedEnvelope>(STORE_PROFILES, activeId);
    if (!key || !envelope) return { profile: null };
    if (envelope.version !== 1 || envelope.alg !== 'AES-GCM-256') {
      return { profile: null, error: 'Unsupported encrypted profile format version.' };
    }
    const rawProfile = await decryptJson<PlayerProfile>(key, envelope.iv, envelope.ciphertext);
    if (!rawProfile?.profileId || !Array.isArray(rawProfile.robots)) {
      return { profile: null, error: 'Decrypted profile payload is corrupted.' };
    }
    const profile = migrateProfile(rawProfile, createDefaultProfile(rawProfile.username).settings);
    return { profile };
  } catch {
    return { profile: null, error: 'Unable to load saved profile data. Try refreshing or importing a recovery backup.' };
  }
}

export async function createNewLocalProfile(username: string): Promise<PlayerProfile> {
  const profile = createDefaultProfile(username);
  const key = await generateProfileKey();
  await idbPut(STORE_KEYS, profile.profileId, key);
  await saveEncryptedProfile(profile);
  return profile;
}

export async function deleteLocalProfile(profileId: string): Promise<void> {
  await idbDelete(STORE_KEYS, profileId);
  await idbDelete(STORE_PROFILES, profileId);
  if (localStorage.getItem(META_KEY) === profileId) {
    localStorage.removeItem(META_KEY);
  }
}

export async function exportEncryptedBackup(profile: PlayerProfile, passphrase: string): Promise<string> {
  if (!passphrase || passphrase.length < 6) {
    throw new Error('Recovery passphrase must be at least 6 characters long.');
  }
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const iterations = 150000;
  const wrapKey = await deriveKeyFromPassphrase(passphrase, salt, iterations);
  const { iv, ciphertext } = await encryptJson(wrapKey, profile);
  const backup: BackupEnvelope = {
    format: 'MECHFORGE_ENCRYPTED_BACKUP_V1',
    alg: 'AES-GCM-256',
    kdf: 'PBKDF2-SHA256',
    iterations,
    salt: bytesToBase64(salt),
    iv,
    profileId: profile.profileId,
    ciphertext,
    exportedAt: Date.now()
  };
  return JSON.stringify(backup, null, 2);
}

export async function importEncryptedBackup(rawJson: string, passphrase: string): Promise<PlayerProfile> {
  let parsed: BackupEnvelope;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Backup file is not valid JSON.');
  }
  if (!parsed || parsed.format !== 'MECHFORGE_ENCRYPTED_BACKUP_V1' || !parsed.salt || !parsed.iv || !parsed.ciphertext) {
    throw new Error('Invalid or unsupported MECHFORGE backup format.');
  }
  if (!passphrase) {
    throw new Error('Enter the recovery passphrase used when exporting this backup.');
  }
  const salt = base64ToBytes(parsed.salt);
  const iterations = typeof parsed.iterations === 'number' && parsed.iterations >= 50000 ? parsed.iterations : 150000;
  const wrapKey = await deriveKeyFromPassphrase(passphrase, salt, iterations);
  let decrypted: PlayerProfile;
  try {
    decrypted = await decryptJson<PlayerProfile>(wrapKey, parsed.iv, parsed.ciphertext);
  } catch {
    throw new Error('Decryption failed: incorrect recovery passphrase or corrupted backup data.');
  }
  if (!decrypted?.profileId || !Array.isArray(decrypted.robots)) {
    throw new Error('Backup contents are incomplete or corrupted.');
  }
  const migrated = migrateProfile(decrypted, createDefaultProfile(decrypted.username).settings);
  // Persist into IndexedDB with a fresh per-device AES-GCM key
  const newKey = await generateProfileKey();
  await idbPut(STORE_KEYS, migrated.profileId, newKey);
  await saveEncryptedProfile(migrated);
  return migrated;
}

export function getWsUrl(): string {
  const localFallback = (): string => {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  };

  const configuredUrl = import.meta.env.VITE_MATCH_SERVER_URL?.trim();
  if (!configuredUrl) return localFallback();

  try {
    const endpoint = new URL(configuredUrl);

    if (endpoint.protocol === 'https:') endpoint.protocol = 'wss:';
    else if (endpoint.protocol === 'http:') endpoint.protocol = 'ws:';

    if (endpoint.protocol !== 'wss:' && endpoint.protocol !== 'ws:') {
      return localFallback();
    }

    const basePath = endpoint.pathname.replace(/\/+$/, '');
    endpoint.pathname = basePath.endsWith('/ws') ? basePath : `${basePath}/ws`;
    endpoint.search = '';
    endpoint.hash = '';
    return endpoint.toString();
  } catch {
    return localFallback();
  }
}
