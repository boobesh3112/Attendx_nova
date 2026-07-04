/**
 * WebAuthn Client Utilities — AttendX
 */

import {
  startRegistration,
  startAuthentication,
  browserSupportsWebAuthn,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";

import {
  credentialStore,
  challengeStore,
  generateChallenge,
  bufferToBase64url,
  type StoredCredential,
} from "./webauthnStorage";

const RP_ID   = window.location.hostname;
const RP_NAME = "AttendX";
const TIMEOUT = 60_000;

export interface WebAuthnResult {
  success: boolean;
  userId?: string;
  credentialId?: string;
  error?: string;
}

export async function registerBiometric(
  userId: string,
  username: string,
  displayName = username
): Promise<WebAuthnResult> {
  if (!browserSupportsWebAuthn()) {
    return { success: false, error: "Biometrics not supported on this device." };
  }

  const challenge = generateChallenge();

  challengeStore.save(userId, {
    challenge,
    userId,
    type: "register",
    expiresAt: Date.now() + 5 * 60_000,
  });

  const options: PublicKeyCredentialCreationOptionsJSON = {
    rp:     { id: RP_ID, name: RP_NAME },
    user:   { id: bufferToBase64url(new TextEncoder().encode(userId)), name: username, displayName },
    challenge,
    pubKeyCredParams: [
      { type: "public-key", alg: -7  },
      { type: "public-key", alg: -257 },
    ],
    timeout:       TIMEOUT,
    attestation:   "none",
    authenticatorSelection: {
      authenticatorAttachment: "platform",
      userVerification: "preferred",
      residentKey: "preferred",
    },
    excludeCredentials: credentialStore
      .getCredentialsByUser(userId)
      .map(c => ({ id: c.credentialId, type: "public-key" as const })),
  };

  try {
    const response = await startRegistration({ optionsJSON: options });

    const stored: StoredCredential = {
      credentialId: response.id,
      publicKey:    response.response.publicKey ?? "",
      counter:      0,
      deviceType:   response.authenticatorAttachment === "platform" ? "platform" : "cross-platform",
      backedUp:     false, // ✅ Fixed — no longer calls checkBackedUp which caused the crash
      transports:   (response.response.transports ?? []) as AuthenticatorTransport[],
      userId,
      username,
      createdAt:    new Date().toISOString(),
      lastUsedAt:   new Date().toISOString(),
    };
    credentialStore.saveCredential(stored);
    challengeStore.consume(userId);

    return { success: true, credentialId: response.id };
  } catch (err: any) {
    return { success: false, error: mapWebAuthnError(err) };
  }
}

export async function authenticateBiometric(
  userId: string,
  userVerification: "required" | "preferred" = "preferred"
): Promise<WebAuthnResult> {
  if (!browserSupportsWebAuthn()) {
    return { success: false, error: "Biometrics not supported on this device." };
  }

  const credentials = credentialStore.getCredentialsByUser(userId);
  if (credentials.length === 0) {
    return { success: false, error: "No biometric registered. Please register first." };
  }

  const challenge = generateChallenge();
  challengeStore.save(userId, {
    challenge,
    userId,
    type: "authenticate",
    expiresAt: Date.now() + 5 * 60_000,
  });

  const options: PublicKeyCredentialRequestOptionsJSON = {
    rpId:             RP_ID,
    challenge,
    timeout:          TIMEOUT,
    userVerification,
    allowCredentials: credentials.map(c => ({
      id:         c.credentialId,
      type:       "public-key" as const,
      transports: c.transports,
    })),
  };

  try {
    const response = await startAuthentication({ optionsJSON: options });

    const matched = credentials.find(c => c.credentialId === response.id);
    if (!matched) {
      return { success: false, error: "Credential not recognized." };
    }

    const responseCounter = getResponseCounter(response.response.authenticatorData);
    if (responseCounter !== 0 && responseCounter <= matched.counter) {
      return { success: false, error: "Replay attack detected. Credential rejected." };
    }

    credentialStore.updateCounter(matched.credentialId, responseCounter);
    challengeStore.consume(userId);

    return { success: true, userId, credentialId: matched.credentialId };
  } catch (err: any) {
    return { success: false, error: mapWebAuthnError(err) };
  }
}

export async function authenticateForAttendance(userId: string): Promise<WebAuthnResult> {
  return authenticateBiometric(userId, "required");
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getResponseCounter(authenticatorDataB64?: string): number {
  // ✅ Fixed — added typeof check to prevent "replace of undefined" crash
  if (!authenticatorDataB64 || typeof authenticatorDataB64 !== "string") return 0;
  try {
    const padded = authenticatorDataB64
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(
        authenticatorDataB64.length +
        (4 - (authenticatorDataB64.length % 4)) % 4, "="
      );
    const bytes = Uint8Array.from(atob(padded), c => c.charCodeAt(0));
    return (bytes[33] << 24) | (bytes[34] << 16) | (bytes[35] << 8) | bytes[36];
  } catch {
    return 0;
  }
}

function checkBackedUp(authenticatorDataB64: string): boolean {
  // ✅ Fixed — added typeof check
  if (!authenticatorDataB64 || typeof authenticatorDataB64 !== "string") return false;
  try {
    const padded = authenticatorDataB64
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(
        authenticatorDataB64.length +
        (4 - (authenticatorDataB64.length % 4)) % 4, "="
      );
    const bytes = Uint8Array.from(atob(padded), c => c.charCodeAt(0));
    const flags = bytes[32];
    return !!(flags & 0x10);
  } catch {
    return false;
  }
}

export function mapWebAuthnError(err: any): string {
  const name = err?.name ?? "";
  switch (name) {
    case "NotAllowedError":
      return "Biometric cancelled or timed out. Please try again.";
    case "InvalidStateError":
      return "This device is already registered. Remove and re-add if needed.";
    case "NotSupportedError":
      return "Your device does not support biometric authentication.";
    case "SecurityError":
      return "Biometrics require HTTPS. Please ensure a secure connection.";
    case "AbortError":
      return "Biometric request was aborted.";
    case "UnknownError":
      return "An unknown error occurred. Please try again.";
    default:
      return err?.message ?? "Biometric authentication failed. Please try again.";
  }
}

export { browserSupportsWebAuthn as isBiometricSupported };

// ─── Helper exports for Profile.tsx ──────────────────────────────────────────

export function isWebAuthnSupported(): boolean {
  return browserSupportsWebAuthn();
}

export function isWebAuthnRegistered(): boolean {
  return credentialStore.getCredentialsByUser(
    (() => {
      try {
        return JSON.parse(localStorage.getItem("user") ?? "{}").email ?? "attendx-user";
      } catch {
        return "attendx-user";
      }
    })()
  ).length > 0;
}

export function isHttps(): boolean {
  return (
    window.location.protocol === "https:" ||
    window.location.hostname === "localhost"
  );
}

export function registerWebAuthn(userId: string, displayName: string) {
  return registerBiometric(userId, userId, displayName);
}

export function clearStoredCredential(): void {
  try {
    const user = JSON.parse(localStorage.getItem("user") ?? "{}");
    const userId = user.email ?? "attendx-user";
    credentialStore
      .getCredentialsByUser(userId)
      .forEach(c => credentialStore.deleteCredential(c.credentialId));
  } catch {
    localStorage.removeItem("webauthn_credential");
  }
}
