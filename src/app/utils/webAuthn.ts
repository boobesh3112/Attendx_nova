/**
 * WebAuthn Client Utilities — AttendX
 * Uses native WebAuthn API directly for maximum compatibility.
 */

import { browserSupportsWebAuthn } from "@simplewebauthn/browser";

import {
  credentialStore,
  generateChallenge,
  bufferToBase64url,
  base64urlToBuffer,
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

// ─── Registration ─────────────────────────────────────────────────────────────

export async function registerBiometric(
  userId: string,
  username: string,
  displayName = username
): Promise<WebAuthnResult> {
  if (!browserSupportsWebAuthn()) {
    return { success: false, error: "Biometrics not supported on this device." };
  }

  try {
    // Generate random challenge
    const challengeBytes = new Uint8Array(32);
    crypto.getRandomValues(challengeBytes);

    // Generate random user id bytes
    const userIdBytes = new Uint8Array(16);
    crypto.getRandomValues(userIdBytes);

    const credential = await navigator.credentials.create({
      publicKey: {
        challenge: challengeBytes,
        rp: { name: RP_NAME, id: RP_ID },
        user: {
          id: userIdBytes,
          name: username,
          displayName: displayName,
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },   // ES256
          { type: "public-key", alg: -257 },  // RS256
        ],
        timeout: TIMEOUT,
        attestation: "none",
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "preferred",
          residentKey: "preferred",
        },
      },
    }) as PublicKeyCredential;

    if (!credential) {
      return { success: false, error: "Registration failed — no credential returned." };
    }

    const credId = credential.id;
    const stored: StoredCredential = {
      credentialId: credId,
      publicKey:    "",
      counter:      0,
      deviceType:   "platform",
      backedUp:     false,
      transports:   [],
      userId,
      username,
      createdAt:    new Date().toISOString(),
      lastUsedAt:   new Date().toISOString(),
    };
    credentialStore.saveCredential(stored);

    return { success: true, credentialId: credId };
  } catch (err: any) {
    return { success: false, error: mapWebAuthnError(err) };
  }
}

// ─── Authentication ───────────────────────────────────────────────────────────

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

  try {
    const challengeBytes = new Uint8Array(32);
    crypto.getRandomValues(challengeBytes);

    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: challengeBytes,
        rpId: RP_ID,
        timeout: TIMEOUT,
        userVerification,
        allowCredentials: credentials.map(c => ({
          id: base64urlToBuffer(c.credentialId),
          type: "public-key" as const,
        })),
      },
    }) as PublicKeyCredential;

    if (!assertion) {
      return { success: false, error: "Authentication failed." };
    }

    credentialStore.updateCounter(assertion.id, Date.now());

    return { success: true, userId, credentialId: assertion.id };
  } catch (err: any) {
    return { success: false, error: mapWebAuthnError(err) };
  }
}

export async function authenticateForAttendance(
  userId: string
): Promise<WebAuthnResult> {
  return authenticateBiometric(userId, "required");
}

// ─── Error mapping ────────────────────────────────────────────────────────────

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
  return !!window.PublicKeyCredential;
}

export function isWebAuthnRegistered(): boolean {
  try {
    const user = JSON.parse(localStorage.getItem("user") ?? "{}");
    const userId = user.email ?? user.name ?? "attendx-user";
    return credentialStore.getCredentialsByUser(userId).length > 0;
  } catch {
    return false;
  }
}

export function isHttps(): boolean {
  return (
    window.location.protocol === "https:" ||
    window.location.hostname === "localhost"
  );
}

export function registerWebAuthn(
  userId: string,
  displayName: string
): Promise<WebAuthnResult> {
  return registerBiometric(userId, userId, displayName);
}

export function clearStoredCredential(): void {
  try {
    const user = JSON.parse(localStorage.getItem("user") ?? "{}");
    const userId = user.email ?? user.name ?? "attendx-user";
    credentialStore
      .getCredentialsByUser(userId)
      .forEach(c => credentialStore.deleteCredential(c.credentialId));
  } catch {
    localStorage.removeItem("webauthn_credential");
  }
}
