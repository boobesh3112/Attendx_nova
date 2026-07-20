/**
 * WebAuthn Credential Storage
 *
 * Production-ready structure with localStorage as the backing store
 * (swappable to any DB by replacing the load/save functions).
 *
 * Security model:
 *   • Private key never leaves the authenticator (hardware/platform)
 *   • We store only the PUBLIC credential ID + public key bytes + counter
 *   • Replay attacks prevented by monotonically-increasing counter check
 *   • Challenges are single-use: generated fresh, consumed on verify
 */

export interface StoredCredential {
  credentialId: string;          // base64url-encoded credential ID
  publicKey: string;             // base64url-encoded COSE public key
  counter: number;               // sign counter for replay protection
  deviceType: string;            // "platform" | "cross-platform"
  backedUp: boolean;
  transports?: AuthenticatorTransport[];
  userId: string;
  username: string;
  createdAt: string;
  lastUsedAt: string;
}

export interface PendingChallenge {
  challenge: string;             // base64url random bytes
  userId: string;
  type: "register" | "authenticate" | "attendance";
  expiresAt: number;             // epoch ms
  sessionId?: string;            // for attendance use-case
}

const CRED_KEY = "wa_credentials";
const CHALL_KEY = "wa_challenges";

// ─── Credentials ─────────────────────────────────────────────────────────────

function loadCredentials(): StoredCredential[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(CRED_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function saveCredentials(list: StoredCredential[]): void {
  localStorage.setItem(CRED_KEY, JSON.stringify(list));
}

export const credentialStore = {
  saveCredential(cred: StoredCredential): void {
    const list = loadCredentials().filter(c => c.credentialId !== cred.credentialId);
    saveCredentials([...list, cred]);
  },

  getCredentialsByUser(userId: string): StoredCredential[] {
    return loadCredentials().filter(c => c.userId === userId);
  },

  getCredentialById(credentialId: string): StoredCredential | undefined {
    return loadCredentials().find(c => c.credentialId === credentialId);
  },

  updateCounter(credentialId: string, newCounter: number): void {
    const list = loadCredentials();
    const idx  = list.findIndex(c => c.credentialId === credentialId);
    if (idx === -1) return;
    list[idx] = { ...list[idx], counter: newCounter, lastUsedAt: new Date().toISOString() };
    saveCredentials(list);
  },

  removeCredentialsByUser(userId: string): void {
    saveCredentials(loadCredentials().filter(c => c.userId !== userId));
  },

  hasCredentials(userId: string): boolean {
    return loadCredentials().some(c => c.userId === userId);
  },

  getAllCredentials(): StoredCredential[] {
    return loadCredentials();
  },
};

// ─── Challenges (single-use, expire in 5 min) ────────────────────────────────

function loadChallenges(): Record<string, PendingChallenge> {
  try { return JSON.parse(localStorage.getItem(CHALL_KEY) ?? "{}"); }
  catch { return {}; }
}

function saveChallenges(map: Record<string, PendingChallenge>): void {
  localStorage.setItem(CHALL_KEY, JSON.stringify(map));
}

export const challengeStore = {
  save(userId: string, challenge: PendingChallenge): void {
    const map = loadChallenges();
    // Purge expired challenges
    const now = Date.now();
    Object.keys(map).forEach(k => { if (map[k].expiresAt < now) delete map[k]; });
    map[userId] = challenge;
    saveChallenges(map);
  },

  consume(userId: string): PendingChallenge | null {
    const map = loadChallenges();
    const ch  = map[userId];
    if (!ch) return null;
    if (ch.expiresAt < Date.now()) {
      delete map[userId];
      saveChallenges(map);
      return null;
    }
    delete map[userId];
    saveChallenges(map);
    return ch;
  },

  peek(userId: string): PendingChallenge | null {
    const map = loadChallenges();
    const ch  = map[userId];
    if (!ch || ch.expiresAt < Date.now()) return null;
    return ch;
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Generate a cryptographically-random base64url challenge */
export function generateChallenge(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bufferToBase64url(bytes);
}

export function bufferToBase64url(buf: ArrayBuffer | Uint8Array): string {
  const uint8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let str = "";
  for (const byte of uint8) str += String.fromCharCode(byte);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

export function base64urlToBuffer(b64: string): Uint8Array {
  const padded = b64.replace(/-/g, "+").replace(/_/g, "/").padEnd(
    b64.length + (4 - (b64.length % 4)) % 4, "="
  );
  const bin = atob(padded);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf;
}

/** Derive a stable userId from the stored user object */
export function deriveUserId(): string {
  try {
    const user = JSON.parse(localStorage.getItem("user") ?? "{}");
    return user.email || user.name || "attendx-user";
  } catch {
    return "attendx-user";
  }
}
