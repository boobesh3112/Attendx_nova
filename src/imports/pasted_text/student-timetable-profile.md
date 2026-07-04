**PROMPT 1 — Global Microinteraction Utilities**

Create `src/utils/microinteractions.ts` and `src/components/MagicButton.tsx`:
```ts
// MAGIC BUTTON COMPONENT:
// Wraps any button with premium press effects
// On press: scale down 0.94 + ripple wave from tap point
// On release: spring bounce back 1.06 then settle to 1
// Ripple: expanding circle from exact tap coordinates
// Ripple color: white/30 fading out over 600ms
// Magnetic hover: button slightly follows cursor position
// Glow pulse on hover: box-shadow explosion effect
// Success state: green flash + checkmark particle burst
// Error state: red flash + shake animation (x: -8,8,-8,8)
// Loading state: shimmer sweep animation across button
// All animations use framer-motion spring physics
// Props: children, onClick, variant, isLoading, isSuccess, isError

// CARD HOVER COMPONENT — MagicCard.tsx:
// Wraps any card with 3D tilt effect
// On hover: card tilts toward cursor (max 15 degrees)
// Tilt uses cursor position relative to card center
// Shine effect: gradient follows cursor across card
// Scale: 1.02 on hover with spring physics
// Shadow: deepens on hover matching tilt direction
// On tap: quick scale down then spring bounce
// Border: animated gradient border on hover
// Use useMotionValue for cursor tracking

// RULES: Create these as reusable wrapper components
// Do not modify any existing components yet
**PROMPT 2 — Dashboard Microinteractions**

Add heavy microinteractions to Dashboard/Home page:
```ts
// STAT CARDS:
// Numbers animate count up from 0 on page load
// Count up speed: fast start slow end (easeOut)
// Each stat card entrance: staggered slide up + fade
// Stagger delay: 0.1s between each card
// Attendance percentage: animated circular progress ring
// Ring draws itself clockwise on load
// Percentage number counts up as ring draws
// On tap stat card: ripple + number briefly scales up

// ATTENDANCE PERCENTAGE DISPLAY:
// Large percentage number counts up from 0
// Color transitions: red(0-60%) yellow(60-75%) green(75%+)
// Color change animates smoothly not instantly
// Particles burst when percentage loads above 75%

// QUICK ACTION BUTTONS:
// Wrap with MagicButton component
// Magnetic hover effect on desktop
// Ripple on every tap
// Icon inside spins/bounces on hover

// PAGE ENTRANCE:
// Hero section slides down from top
// Cards cascade in with stagger
// Bottom nav slides up from bottom
// Total entrance duration: 800ms

// RULES: Only modify Dashboard page
// Use MagicButton and MagicCard created in Prompt 1
// Do not touch any data logic or attendance calculation
```

---

**PROMPT 3 — Attendance Page Microinteractions**

```ts
// MARK ATTENDANCE BUTTONS:
// Present button: green ripple explosion on tap
// Absent button: red shake + ripple on tap
// After marking: confetti burst for Present
// After marking: brief red flash for Absent
// Button morphs shape briefly on press (squish effect)
// Success: checkmark draws itself with stroke animation
// Error: X draws itself with stroke animation

// SUBJECT CARDS:
// Entrance: cards fly in from right with stagger
// Each card has attendance bar that fills on load
// Bar fills with spring physics left to right
// Bar color transitions red to yellow to green
// Percentage on bar counts up as bar fills
// On hover: card lifts with shadow deepening
// On tap: 3D press down effect

// SWIPE GESTURES:
// Swipe card right: mark Present (green overlay flash)
// Swipe card left: mark Absent (red overlay flash)
// Drag shows colored overlay as you drag
// Release snaps back with spring if not swiped enough
// Velocity threshold 500 to trigger mark
// Haptic feedback on successful swipe

// ATTENDANCE SUMMARY:
// Donut chart animates drawing on load
// Each segment draws in sequence
// Numbers inside count up simultaneously
// Tap segment: it pops outward + shows tooltip
// RULES: Only modify Attendance page
// Keep all existing attendance logic intact
// Do not change how attendance is stored
**PROMPT 4 — Students + Timetable + Profile Microinteractions**
```ts
// STUDENTS PAGE:
// Student list entrance: staggered slide from right
// Each student card: MagicCard 3D tilt on hover
// Search bar: expands width on focus with spring
// Search results filter with layout animation
// Add student button: magnetic + ripple effect
// Delete: card slides out left + collapses height
// Avatar: subtle pulse animation on hover

// TIMETABLE PAGE:
// Period cells entrance: cascade from top left to bottom right
// Current period: glowing pulse border animation
// Period cells on hover: lift + glow matching subject color
// Switching days: smooth slide transition
// Empty periods: shimmer skeleton animation
// Period tap: ripple + brief scale up

// PROFILE PAGE:
// Section entrance: staggered fade up on scroll into view
// Use Intersection Observer for scroll triggered animations
// Toggle switches: spring physics thumb movement
// Toggle ON: green ripple spreads across card
// Toggle OFF: ripple reverses back to center
// Setting cards: MagicCard tilt on desktop hover
// Avatar: rotate on hover + glow pulse
// Logout button: red glow builds on hover

// LOADING SKELETONS (ALL PAGES):
// Replace any loading states with shimmer skeletons
// Skeleton matches exact shape of real content
// Shimmer sweeps left to right repeatedly
// Skeleton color: white/10 with white/20 shimmer
// Smooth crossfade from skeleton to real content
// SUCCESS AND ERROR FEEDBACK:
// Success: green checkmark particle burst + toast
// Error: red X shake + toast
// Warning: yellow pulse ring + toast
// All feedback uses spring physics
// Sound effects trigger with each feedback type
// RULES:
// Use MagicButton and MagicCard from Prompt 1
// Use framer-motion layout animations for list changes
// Do not change any data logic on any page
// Do not modify auth session or logout
// Respect existing animationLevel setting (off/balanced/high)
// When animationLevel is off: skip all microinteractions
```