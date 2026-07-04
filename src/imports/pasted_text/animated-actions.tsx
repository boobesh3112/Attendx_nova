
**PROMPT 1 — Download, Upload, Share Animations**

Add animated states to all download, upload and share actions across the app:
```ts
// CREATE src/components/AnimatedAction.tsx

// DOWNLOAD ANIMATION:
// Button idle: Download icon normal
// On click phase 1: icon bounces down repeatedly
// On click phase 2: progress bar fills across button
// On click phase 3: checkmark appears with particle burst
// On click phase 4: button flashes green briefly
// Duration: 2000ms total animation
// Progress bar color: purple to green gradient

// UPLOAD ANIMATION:
// Button idle: Upload icon normal
// On click phase 1: icon bounces up repeatedly
// On click phase 2: progress bar fills with pulse
// On click phase 3: cloud icon appears with checkmark
// On click phase 4: success particles burst upward
// Duration: 2000ms total animation
// Progress bar color: blue to purple gradient

// SHARE ANIMATION:
// Button idle: Share icon normal
// On click: icon spins 360 degrees
// Simultaneously: 3 small dots fly outward from icon
// Dots represent sharing to multiple platforms
// After spin: icon scales up then settles
// Duration: 600ms total

// TECHNICAL:
// Use AnimatePresence for phase transitions
// Use framer-motion variants for each phase
// Export three components: DownloadButton, UploadButton, ShareButton
// Each accepts: onClick, isLoading, label, className props
// Replace all existing download/upload/share buttons in:
// Profile.tsx backup section
// Any other page with download/upload/share actions

// RULES:
// Only replace button UI not the actual logic behind them
// Keep all existing onClick handlers intact
// Do not modify any data export or import logic
```

---

**PROMPT 2 — Tooltips System**

Create a global tooltip system and add tooltips across all pages:
```ts
// CREATE src/components/Tooltip.tsx

// TOOLTIP DESIGN:
// Glass morphism background matching app theme
// Purple border 1px rgba(167,139,250,0.4)
// Soft glow box-shadow rgba(167,139,250,0.2)
// White text 12px font-medium
// Rounded corners 8px
// Arrow pointer toward trigger element
// Max width 200px auto wrapping

// TOOLTIP ANIMATIONS:
// Appear: scale from 0.8 to 1 + fade in (200ms spring)
// Disappear: scale to 0.8 + fade out (150ms)
// Entrance direction based on position:
//   top: slides down slightly
//   bottom: slides up slightly
//   left: slides right slightly
//   right: slides left slightly
// Delay before showing: 600ms hover
// Instant hide on mouse leave

// TOOLTIP POSITIONS:
// Auto detect: if near screen edge flip to opposite side
// Props: content, position, delay, children

// ADD TOOLTIPS TO THESE ELEMENTS:
// Dashboard: notification bell → "Notifications"
// Dashboard: network icon → "Network Status"
// Dashboard: each stat card → describe what stat means
// Attendance: present button → "Mark as Present"
// Attendance: absent button → "Mark as Absent"
// Timetable: add period button → "Add New Period"
// Students: add student button → "Add New Student"
// Profile: each toggle → describe what toggle does
// Profile: theme buttons → "Switch to X mode"
// Profile: backup button → "Download your data"
// Profile: restore button → "Upload backup file"
// ScrollIndicator → "Scroll to top"
// All social cards → "Open platform name"

// RULES:
// Tooltip desktop only (hide on touch devices)
// Use pointer-events media query for mobile check
// Do not modify any existing component logic
// Wrap trigger elements with Tooltip component
```

---

**PROMPT 3 — App Share Button in Profile**

Add a highly animated share button at the bottom of Profile.tsx:
```ts
// SHARE BUTTON PLACEMENT:
// Add at very bottom of Profile.tsx
// Above the logout button
// Full width card with glass morphism

// SHARE BUTTON DESIGN:
// Gradient background: purple to pink
// Icon: Share2 from lucide-react
// Text: "Share AttendX"
// Subtitle: "Invite your classmates"
// Animated gradient border rotating continuously
// Glow pulse animation breathing effect
// Particles floating around button constantly
// On hover: glow explodes outward + scale 1.02
// On tap: ripple from tap point + icon spins

// SHARE BOTTOM SHEET:
// Opens as large bottom sheet (75vh)
// Title: "Share AttendX 🚀"
// Subtitle: "Help your classmates discover AttendX"

// APP LINK DISPLAY:
// Rounded card showing app URL
// URL: "YOUR_VERCEL_URL_HERE" (placeholder)
// Copy button beside URL
// On copy: button flashes green + checkmark
// Toast: "Link copied to clipboard!"
// Copied state resets after 3 seconds

// QR CODE SECTION:
// Generate QR code for app URL
// Use qrcode.react npm package
// QR code centered in card
// Purple colored QR code matching theme
// Download QR button below it
// On QR download: DownloadButton animation from Prompt 1

// PLATFORM SHARE BUTTONS:
// Grid 3 columns of platform buttons
// Each button has platform icon + name
// Platforms: WhatsApp, Telegram, Instagram,
//   Twitter/X, Facebook, LinkedIn,
//   Threads, Gmail, Copy Link
// Each button has platform brand color
// On tap: button ripples + platform opens in new tab

// SHARE URLS FOR EACH PLATFORM:
const APP_URL = "YOUR_VERCEL_URL_HERE"
const APP_NAME = "AttendX"
const SHARE_TEXT = "Check out AttendX — a smart attendance manager for class representatives!"

// WhatsApp: https://wa.me/?text=${SHARE_TEXT} ${APP_URL}
// Telegram: https://t.me/share/url?url=${APP_URL}&text=${SHARE_TEXT}
// Twitter/X: https://twitter.com/intent/tweet?text=${SHARE_TEXT}&url=${APP_URL}
// Facebook: https://www.facebook.com/sharer/sharer.php?u=${APP_URL}
// LinkedIn: https://www.linkedin.com/sharing/share-offsite/?url=${APP_URL}
// Gmail: mailto:?subject=${APP_NAME}&body=${SHARE_TEXT} ${APP_URL}
// Instagram: copy link (instagram has no direct share URL)
// Threads: https://www.threads.net/intent/post?text=${SHARE_TEXT} ${APP_URL}

// NATIVE SHARE:
// First try navigator.share() on mobile
// If supported: trigger native share sheet immediately
// If not supported: open custom bottom sheet instead
// Native share passes title, text, and url

// PLATFORM BUTTON ANIMATIONS:
// Entrance: staggered bounce in one by one
// Stagger: 0.05s between each button
// Hover: scale 1.1 + glow matching brand color
// Tap: scale down 0.9 then spring bounce back
// Icon inside: spins 360 on tap

// RULES:
// Install qrcode.react for QR generation
// APP_URL placeholder must be easy to find and replace
// Use existing BottomSheet component for share sheet
// Do not modify any auth session or logout logic
// Do not break any existing Profile functionality
// Share button must scroll into view when tapped
// using existing scrollToAndOpen pattern
```
