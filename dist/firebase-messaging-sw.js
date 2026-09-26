/**
 * Firebase Cloud Messaging Service Worker — AttendX
 *
 * Handles background push messages when the app tab is not in focus.
 * Deployed at the root of the hosting domain so FCM can reach it.
 *
 * Replace YOUR_* values with your actual Firebase config values.
 */

importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_AUTH_DOMAIN",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:             "YOUR_APP_ID",
});

const messaging = firebase.messaging();

// ─── Background message handler ───────────────────────────────────────────────

messaging.onBackgroundMessage((payload) => {
  const { title, body, icon, data } = payload.notification ?? {};

  const notificationOptions = {
    body:    body  ?? "You have a new notification from AttendX",
    icon:    icon  ?? "/favicon.ico",
    badge:   "/favicon.ico",
    tag:     data?.tag ?? "attendx-notification",
    data:    data  ?? {},
    actions: [{ action: "open", title: "Open AttendX" }],
    requireInteraction: false,
  };

  self.registration.showNotification(
    title ?? "AttendX",
    notificationOptions
  );
});

// ─── Notification click handler ───────────────────────────────────────────────

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const urlToOpen = event.notification.data?.url ?? "/";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        // Focus existing tab if already open
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && "focus" in client) {
            return client.focus();
          }
        }
        // Otherwise open a new tab
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});
