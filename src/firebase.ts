/**
 * Firebase Configuration — AttendX
 *
 * ─── SETUP INSTRUCTIONS ──────────────────────────────────────────────────────
 * 1. Go to https://console.firebase.google.com
 * 2. Create a new project (or use an existing one)
 * 3. Go to Project Settings → General → Your apps → Add app (Web)
 * 4. Copy the firebaseConfig values below
 * 5. Go to Project Settings → Cloud Messaging → Web Push certificates
 * 6. Generate a key pair and copy the VAPID key into firebaseConfig.vapidKey
 * 7. Replace every "YOUR_*" placeholder with your real values
 * 8. Copy public/firebase-messaging-sw.js to your hosting root
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getMessaging, type Messaging } from "firebase/messaging";

const firebaseConfig = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_AUTH_DOMAIN",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:             "YOUR_APP_ID",
  // VAPID key from Firebase Console → Project Settings → Cloud Messaging
  vapidKey:          "YOUR_VAPID_KEY",
};

// Initialise once — guard against hot-module-reload double init
let app: FirebaseApp;
let messaging: Messaging | null = null;

const isConfigured = !firebaseConfig.apiKey.startsWith("YOUR_");

if (isConfigured) {
  app = getApps().length === 0
    ? initializeApp(firebaseConfig)
    : getApps()[0];

  // FCM is only available in browsers that support service workers
  if (typeof window !== "undefined" && "serviceWorker" in navigator) {
    try {
      messaging = getMessaging(app);
    } catch {
      // Silently ignore — e.g. Safari without service worker support
    }
  }
}

export { messaging, firebaseConfig, isConfigured };
