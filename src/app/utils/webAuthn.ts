/**
 * webAuthn.ts — Final WebAuthn implementation for AttendX
 * Uses native navigator.credentials API directly.
 * No external libraries needed.
 */

const CREDENTIAL_KEY = "webauthn_credential";
const RP_NAME        = "AttendX";
const TIMEOUT_MS     = 60_000;

// ─── Support checks ───────────────────────────────────────────────────────────

export function isWebAuthnSupported(): boolean {
  return typeof window !== "undefined" && !!window.PublicKeyCredential;
}

export function isHttps(): boolean {
  return (
    window.location.protocol === "https:" ||
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
  );
}

export function isWebAuthnRegistered(): boolean {
  return !!localStorage.getItem(CREDENTIAL_KEY);
}

export function getStoredCredentialId(): string | null {
  return localStorage.getItem(CREDENTIAL_KEY);
}

export function clearStoredCredential(): void {
  localStorage.removeItem(CREDENTIAL_KEY);
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface WebAuthnRegisterResult {
  success: boolean;
  credentialId?: string;
  error?: string;
}

export interface WebAuthnAuthResult {
  success: boolean;
  error?: string;
}

// Keeps Profile.tsx happy
export interface WebAuthnResult {
  success: boolean;
  credentialId?: string;
  error?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function randomChallenge(): Uint8Array {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytes;
}

function base64urlToUint8(b64: string): Uint8Array {
  // ✅ Safety check prevents "replace of undefined" crash
  if (!b64 || typeof b64 !== "string") return new Uint8Array(0);
  const padded = b64
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(b64.length + (4 - b64.length % 4) % 4, "=");
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}

function uint8ToBase64url(buf: Uint8Array): string {
  // ✅ Safety check
  if (!buf) return "";
  let str = "";
  for (const b of buf) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

// ─── Registration ─────────────────────────────────────────────────────────────

export async function registerWebAuthn(
  userId: string,
  username: string,
): Promise<WebAuthnRegisterResult> {
  if (!isWebAuthnSupported()) {
    return { success: false, error: "Your device does not support biometric authentication." };
  }
  if (!isHttps()) {
    return { success: false, error: "Biometric authentication requires a secure connection (HTTPS)." };
  }

  const userIdBytes = new TextEncoder().encode(userId);

  const options: PublicKeyCredentialCreationOptions = {
    rp:        { id: window.location.hostname, name: RP_NAME },
    user:      { id: userIdBytes, name: username, displayName: username },
    challenge: randomChallenge(),
    pubKeyCredParams: [
      { type: "public-key", alg: -7   }, // ES256
      { type: "public-key", alg: -257 }, // RS256
    ],
    timeout:     TIMEOUT_MS,
    attestation: "none",
    authenticatorSelection: {
      authenticatorAttachment: "platform",   // ✅ forces THIS device fingerprint/face
      userVerification:        "preferred",
      residentKey:             "discouraged", // ✅ hides external security key options
    },
  };

  try {
    const credential = await navigator.credentials.create({ publicKey: options });
    if (!credential || credential.type !== "public-key") {
      return { success: false, error: "Registration failed — no credential returned." };
    }

    const pkCred      = credential as PublicKeyCredential;
    const credentialId = uint8ToBase64url(new Uint8Array(pkCred.rawId));

    // Store only the public credential ID
    localStorage.setItem(CREDENTIAL_KEY, credentialId);

    return { success: true, credentialId };
  } catch (err) {
    return { success: false, error: mapWebAuthnError(err) };
  }
}

// ─── Authentication ───────────────────────────────────────────────────────────

export async function authenticateWebAuthn(): Promise<WebAuthnAuthResult> {
  if (!isWebAuthnSupported()) {
    return { success: false, error: "Your device does not support biometric authentication." };
  }
  if (!isHttps()) {
    return { success: false, error: "Biometric authentication requires a secure connection (HTTPS)." };
  }

  const storedId = localStorage.getItem(CREDENTIAL_KEY);
  if (!storedId) {
    return { success: false, error: "No fingerprint registered. Please register in Profile → Security first." };
  }

  const options: PublicKeyCredentialRequestOptions = {
    challenge:        randomChallenge(),
    rpId:             window.location.hostname,
    timeout:          TIMEOUT_MS,
    userVerification: "preferred",
    allowCredentials: [
      {
        id:         base64urlToUint8(storedId),
        type:       "public-key",
        transports: ["internal"],
      },
    ],
  };

  try {
    const assertion = await navigator.credentials.get({ publicKey: options });
    if (!assertion || assertion.type !== "public-key") {
      return { success: false, error: "Authentication failed — no assertion returned." };
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: mapWebAuthnError(err) };
  }
}

// ─── Error mapping ────────────────────────────────────────────────────────────

export function mapWebAuthnError(err: unknown): string {
  const name = (err as DOMException)?.name ?? "";
  switch (name) {
    case "NotAllowedError":
      return "Biometric cancelled or timed out. Please try again.";
    case "InvalidStateError":
      return "This device is already registered.";
    case "NotSupportedError":
      return "Your device does not support biometrics.";
    case "SecurityError":
      return "Biometrics require a secure connection (HTTPS).";
    case "AbortError":
      return "Biometric request was aborted.";
    case "UnknownError":
      return "An unknown error occurred. Please try again.";
    default:
      return (err as Error)?.message ??
        "Biometric authentication failed. Please try again.";
  }
}

// ─── Compat exports for Profile.tsx ──────────────────────────────────────────

export function registerBiometric(
  userId: string,
  username: string,
): Promise<WebAuthnRegisterResult> {
  return registerWebAuthn(userId, username);
}

export function authenticateBiometric(
  _userId: string,
  _userVerification?: string,
): Promise<WebAuthnAuthResult> {
  return authenticateWebAuthn();
}

export function authenticateForAttendance(
  _userId: string,
): Promise<WebAuthnAuthResult> {
  return authenticateWebAuthn();
}

export function isBiometricSupported(): boolean {
  return isWebAuthnSupported();
}
