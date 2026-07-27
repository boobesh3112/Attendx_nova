# AttendX — localStorage Migration Report
> Generated: 2026-07-26 · Storage type analysed: **localStorage only** (no sessionStorage or IndexedDB found)

---

## Executive Summary

| Metric | Value |
|---|---|
| Total distinct storage keys | **38** |
| Files touching localStorage | **36** |
| Total localStorage read operations | **79+** |
| Total localStorage write operations | **58+** |
| Total localStorage remove operations | **22+** |
| IndexedDB / sessionStorage usage | **None found** |
| Core utility abstraction | `storage.ts` → `ls` object |
| Generic hook | `useLocalStorage.ts` |

---

## Section 1 — Complete Storage Key Inventory

---

### 1. `user`

| Field | Value |
|---|---|
| **Storage Key** | `user` |
| **Operations** | Read, Write, Update |
| **Category** | Authentication Data + User Settings |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/storage.ts` | 86, 98 | Read, Write (via `createBackup`, `restoreBackup`) |
| `src/app/utils/webauthnStorage.ts` | 158 | Read (`deriveUserId`) |
| `src/app/pages/SignUp.tsx` | 849, 1165, 1247 | Read, Write |
| `src/app/pages/Login.tsx` | 76, 135, 257 | Read, Write |
| `src/app/pages/Profile.tsx` | 83, 187, 241, 384, 869, 885, 901, 1184, 1218, 1230, 1405 | Read, Write, Update |
| `src/app/pages/Home.tsx` | 1092 | Write (update) |
| `src/app/components/AIChatbot.tsx` | 42, 150 | Read |
| `src/app/components/ForgotPasswordModal.tsx` | 52, 97 | Read, Write |
| `src/app/components/IntroExperience.tsx` | 238 | Read |
| `src/app/components/SecurityScoreWidget.tsx` | 39 | Read |

**Functions involved:** `getUser()`, `setUser()`, `updateUser()`, `handleComplete()`, `handleLogin()`, `handleProfileSave()`, `deriveUserId()`, `createBackup()`, `restoreBackup()`

**Data Structure:** Object

**JSON Schema:**
```json
{
  "name": "string",
  "email": "string",
  "phone": "string?",
  "password": "string (plain-text — SECURITY RISK)",
  "profilePhoto": "string (base64 compressed image)",
  "companion": "string ('hinata' | 'anime' | 'none')",
  "animationQuality": "string ('off' | 'balanced' | 'high')",
  "theme": "string ('light' | 'dark' | 'amoled')",
  "acceptedTerms": "boolean",
  "acceptedPrivacyPolicy": "boolean",
  "acceptedAt": "string (ISO date)",
  "acceptedVersion": "string",
  "securityQuestion": "string?",
  "securityAnswerHash": "string?"
}
```

**Dependent Components/Pages:** Login, SignUp, Profile, Home, AIChatbot, ForgotPasswordModal, IntroExperience, SecurityScoreWidget, webauthnStorage

**Migration Recommendation:** → **Supabase Auth** (identity fields) + **Supabase Database** `user_profiles` table (extended profile)

> [!CAUTION]
> Password is stored in plain-text in this object. This is a critical security issue that must be resolved during migration.

**Dependencies:** `setupData` (often read/written together), `session` (written together on login/signup)

---

### 2. `setupData`

| Field | Value |
|---|---|
| **Storage Key** | `setupData` |
| **Operations** | Read, Write, Update |
| **Category** | Application Data (Academic Config) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/storage.ts` | 85 | Read (`createBackup`) |
| `src/app/pages/SignUp.tsx` | 1188 | Write |
| `src/app/pages/Profile.tsx` | 86, 1219, 1231 | Read, Write |
| `src/app/pages/Home.tsx` | 1093 | Write |
| `src/app/pages/Students.tsx` | 557 | Read |
| `src/app/pages/Mark.tsx` | 225 | Read |
| `src/app/pages/Analytics.tsx` | 286 | Read |
| `src/app/components/AIChatbot.tsx` | 43, 151 | Read |

**Functions involved:** `getSetup()`, `saveSetup()`, `handleComplete()` (SignUp), `handleProfileSave()` (Profile)

**Data Structure:** Object

**JSON Schema:**
```json
{
  "collegeName": "string",
  "department": "string",
  "branch": "string",
  "semester": "string",
  "year": "string",
  "section": "string",
  "className": "string",
  "tutorName": "string?",
  "tutorPhone": "string?"
}
```

**Dependent Components/Pages:** SignUp, Profile, Students, Mark, Analytics, AIChatbot

**Migration Recommendation:** → **Supabase Database** `class_setup` table

**Dependencies:** `user` (read together), `students` (class context for attendance marking)

---

### 3. `session`

| Field | Value |
|---|---|
| **Storage Key** | `session` |
| **Operations** | Read, Write, Delete |
| **Category** | Authentication Data (Session Token) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/pages/SignUp.tsx` | 1283 | Write (`"active"`) |
| `src/app/pages/Login.tsx` | 49, 262 | Write |
| `src/app/pages/Profile.tsx` | 241 | Delete (logout) |
| `src/app/pages/Splash.tsx` | 24 | Read |
| `src/app/components/RequireAuth.tsx` | 19 | Read |
| `src/app/components/ExitConfirmation.tsx` | 58 | Delete |

**Functions involved:** `isAuthenticated()`, `handleLogin()`, `handleComplete()`, logout handlers

**Data Structure:** String (`"active"` or null)

**JSON Schema:**
```json
"active"
```

**Dependent Components/Pages:** RequireAuth (gate), Splash (redirect), ExitConfirmation, Login, SignUp, Profile

**Migration Recommendation:** → **Supabase Auth** (session management via `supabase.auth.getSession()`)

> [!IMPORTANT]
> This is the PRIMARY auth gate. Every protected route depends on this key. Must be migrated to Supabase Auth tokens before any other migration step.

**Dependencies:** `setupComplete`, `user`

---

### 4. `setupComplete`

| Field | Value |
|---|---|
| **Storage Key** | `setupComplete` |
| **Operations** | Read, Write |
| **Category** | Application State |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/pages/SignUp.tsx` | 1160, 1282 | Read, Write |
| `src/app/pages/Splash.tsx` | 25 | Read |
| `src/app/routes.tsx` | 16 | Read (`SetupRedirect`) |

**Functions involved:** `SetupRedirect()`, `handleComplete()`, splash navigation logic

**Data Structure:** String (`"true"`)

**JSON Schema:**
```json
"true"
```

**Dependent Components/Pages:** routes.tsx (SetupRedirect), Splash, SignUp

**Migration Recommendation:** → **Supabase Database** `user_profiles.setup_complete` boolean column

**Dependencies:** `session`, `user`

---

### 5. `students`

| Field | Value |
|---|---|
| **Storage Key** | `students` |
| **Operations** | Read, Write, Update, Delete, Clear |
| **Category** | Application Data (Core) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/storage.ts` | 30–57, 83, 95 | Read, Write, Update, Delete |
| `src/app/utils/seedData.ts` | 3, 84 | Read (guard), Write |
| `src/app/utils/backupRestore.ts` | 352 | Write (restore) |
| `src/app/pages/Profile.tsx` | 2204 | Clear (semester archive) |

**Functions involved:** `storage.getStudents()`, `storage.saveStudents()`, `storage.addStudent()`, `storage.updateStudent()`, `storage.deleteStudent()`, `seedDemoData()`, backup/restore

**Data Structure:** Array of objects

**JSON Schema:**
```json
[
  {
    "id": "string (timestamp)",
    "name": "string",
    "rollNo": "string",
    "regNo": "string",
    "phone": "string",
    "email": "string",
    "hostelStatus": "'Day Scholar' | 'Hosteller'",
    "profilePhoto": "string? (base64)"
  }
]
```

**Dependent Components/Pages:** Students, Mark, Analytics, Home, AIChatbot, StreakTracker, seedData, storage, backupRestore, Profile

**Migration Recommendation:** → **Supabase Database** `students` table

> [!IMPORTANT]
> This is the largest piece of application data. It must be migrated with its relationship to `attendanceRecords`.

**Dependencies:** `attendanceRecords` (attendance is keyed by student IDs), `setupData`

---

### 6. `attendanceRecords`

| Field | Value |
|---|---|
| **Storage Key** | `attendanceRecords` |
| **Operations** | Read, Write, Update, Clear |
| **Category** | Application Data (Core) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/storage.ts` | 61–78, 84, 96 | Read, Write, Update (lock/unlock) |
| `src/app/utils/seedData.ts` | 107 | Write |
| `src/app/components/AIChatbot.tsx` | 45, 147 | Read |
| `src/app/pages/Profile.tsx` | 2205 | Clear (semester archive) |

**Functions involved:** `storage.getAttendance()`, `storage.saveAttendance()`, `storage.unlockAttendance()`, AI chatbot read

**Data Structure:** Object keyed by ISO date strings

**JSON Schema:**
```json
{
  "2024-11-15": {
    "locked": "boolean",
    "savedAt": "string (ISO timestamp)",
    "records": [
      {
        "studentId": "string",
        "status": "'present' | 'absent' | 'onduty'"
      }
    ]
  }
}
```

**Dependent Components/Pages:** Mark, Analytics, Home, AIChatbot, StreakTracker, MonthlyAttendanceTimeline, DonutChart, storage, seedData, Profile

**Migration Recommendation:** → **Supabase Database** `attendance_records` table

**Dependencies:** `students` (studentId references), `setupData` (semester context)

---

### 7. `timetable`

| Field | Value |
|---|---|
| **Storage Key** | `timetable` |
| **Operations** | Read, Write |
| **Category** | Application Data |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/timetable.ts` | 56, 72 | Read, Write |
| `src/app/pages/Timetable.tsx` | 45 | Read |

**Functions involved:** `TimetableEngine.loadTimetable()`, `TimetableEngine.saveTimetable()`, `timetableEngine` singleton

**Data Structure:** Object (complex nested)

**JSON Schema:**
```json
{
  "semesterName": "string",
  "academicYear": "string",
  "set1": {
    "monday": [{ "id": "string", "periodNumber": "string", "subjectName": "string", "subjectCode": "string", "facultyName": "string", "facultyGender": "Sir|Mam", "startTime": "HH:mm", "endTime": "HH:mm", "classroom": "string?", "color": "string?", "isBreak": "boolean?" }],
    "tuesday": [...], "wednesday": [...], "thursday": [...], "friday": [...], "saturday": [...]
  },
  "set2": { "monday": [...], ... }
}
```

**Dependent Components/Pages:** Timetable, Home, Mark, CurrentClassCard, DayProgressBar, AmbientStatusRing, TimetableEngine

**Migration Recommendation:** → **Supabase Database** `timetable` table

**Dependencies:** `currentSet`, `setupData`

---

### 8. `currentSet`

| Field | Value |
|---|---|
| **Storage Key** | `currentSet` |
| **Operations** | Read, Write |
| **Category** | Application State / User Settings |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/timetable.ts` | 64, 77 | Read, Write |

**Functions involved:** `TimetableEngine.loadTimetable()`, `TimetableEngine.setCurrentSet()`

**Data Structure:** String (`"set1"` or `"set2"`)

**JSON Schema:**
```json
"set1"
```

**Dependent Components/Pages:** Timetable, TimetableEngine (used across all pages via singleton)

**Migration Recommendation:** → **Supabase Database** `user_preferences.current_timetable_set`

**Dependencies:** `timetable`

---

### 9. `custom_timetable`

| Field | Value |
|---|---|
| **Storage Key** | `custom_timetable` |
| **Operations** | Read, Write |
| **Category** | Application Data |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/pages/SignUp.tsx` | 629, 2290, 2339 | Write (template init), Read, Write |
| `src/app/pages/Profile.tsx` | (via Profile timetable editor) | Read, Write |

**Functions involved:** timetable setup wizard in SignUp, Profile timetable customizer

**Data Structure:** Object (same schema as `timetable` above)

**JSON Schema:** Same as `timetable` key schema

**Dependent Components/Pages:** SignUp (timetable step), Profile (timetable editor)

**Migration Recommendation:** → **Supabase Database** `timetable` table (merged with `timetable` key)

**Dependencies:** `timetable`

---

### 10. `attendx_faculty`

| Field | Value |
|---|---|
| **Storage Key** | `attendx_faculty` |
| **Operations** | Read, Write, Update, Delete |
| **Category** | Application Data |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/facultyStorage.ts` | 49, 60 (internal `load`/`persist`) | Read, Write, Update, Delete |
| `src/app/utils/backupRestore.ts` | 358, 359 | Write (restore) |

**Functions involved:** `facultyStorage.getAll()`, `facultyStorage.add()`, `facultyStorage.update()`, `facultyStorage.delete()`, `facultyStorage.toggleStatus()`, `useFaculty()` hook

**Data Structure:** Array of objects

**JSON Schema:**
```json
[
  {
    "id": "string (fac_timestamp_random)",
    "name": "string",
    "gender": "'Male' | 'Female' | 'Other'",
    "title": "'Sir' | 'Mam' | 'Dr.' | 'Prof.'",
    "department": "string",
    "designation": "string",
    "profilePhoto": "string? (base64 or URL)",
    "phone": "string?",
    "email": "string?",
    "staffCode": "string?",
    "subjects": ["string"],
    "isClassAdvisor": "boolean",
    "assignedClasses": ["string"],
    "notes": "string?",
    "status": "'Active' | 'Inactive'",
    "dateAdded": "string (ISO)",
    "lastUpdated": "string (ISO)"
  }
]
```

**Dependent Components/Pages:** Faculty page, AIChatbot (reads faculty data), timetable (faculty name refs), backupRestore

**Migration Recommendation:** → **Supabase Database** `faculty` table

**Dependencies:** `timetable` (faculty names appear in period objects)

---

### 11. `userPin`

| Field | Value |
|---|---|
| **Storage Key** | `userPin` |
| **Operations** | Read, Write, Delete |
| **Category** | Authentication Data |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/pages/SignUp.tsx` | 1270, 1272 | Write, Delete |
| `src/app/pages/Login.tsx` | 167 | Read |
| `src/app/pages/Profile.tsx` | 396, 397, 1591, 1602, 1610 | Read, Write |
| `src/app/components/SecurityScoreWidget.tsx` | 41 | Read (presence check) |

**Functions involved:** PIN setup wizard, `handlePINChange()`, login PIN verification

**Data Structure:** String (4-digit number as string)

**JSON Schema:**
```json
"1234"
```

**Dependent Components/Pages:** Login (PIN auth), Profile (PIN management), SignUp (setup wizard), SecurityScoreWidget

**Migration Recommendation:** → **Supabase Database** `user_security.pin_hash` (must be hashed before storing — currently stored as PLAIN TEXT)

> [!CAUTION]
> PIN is stored as plain text. This is a critical security vulnerability that must be fixed regardless of migration target.

**Dependencies:** `user`, `pinSkippedOnSetup`

---

### 12. `attendx_pattern`

| Field | Value |
|---|---|
| **Storage Key** | `attendx_pattern` |
| **Operations** | Read, Write, Delete |
| **Category** | Authentication Data |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/components/PatternLock.tsx` | 21, 22, 23 | Write, Read, Delete |
| `src/app/pages/SignUp.tsx` | 456 | Write (in setup wizard) |

**Functions involved:** `PatternLock.storage.save()`, `PatternLock.storage.load()`, `PatternLock.storage.remove()`

**Data Structure:** String (encoded pattern)

**JSON Schema:**
```json
"0-1-2-3-4"
```

**Dependent Components/Pages:** PatternLock component, Login (pattern auth), SignUp (pattern setup)

**Migration Recommendation:** → **Supabase Database** `user_security.pattern_hash` (must be hashed)

> [!CAUTION]
> Pattern is stored without hashing. Same security concern as `userPin`.

**Dependencies:** `user`

---

### 13. `webauthn_credential`

| Field | Value |
|---|---|
| **Storage Key** | `webauthn_credential` |
| **Operations** | Read, Write, Delete |
| **Category** | Authentication Data (Biometric) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/webAuthn.ts` | 26, 30, 34, 125, 143 | Read (x3), Write, Delete |
| `src/app/pages/Login.tsx` | 200, 516 | Read |
| `src/app/components/SecurityScoreWidget.tsx` | 42 | Read |

**Functions involved:** `isWebAuthnRegistered()`, `getStoredCredentialId()`, `clearStoredCredential()`, `registerWebAuthn()`, `authenticateWebAuthn()`

**Data Structure:** String (base64url credential ID)

**JSON Schema:**
```json
"base64url-encoded-credential-id-string"
```

**Dependent Components/Pages:** Login (biometric auth), Profile (security settings), SecurityScoreWidget

**Migration Recommendation:** → **Supabase Database** `user_security.webauthn_credential_id`

> [!NOTE]
> Only the public credential ID is stored (private key stays on device). This is architecturally correct. Migration is safe.

**Dependencies:** `user`, `wa_credentials`

---

### 14. `wa_credentials`

| Field | Value |
|---|---|
| **Storage Key** | `wa_credentials` |
| **Operations** | Read, Write, Update, Delete |
| **Category** | Authentication Data (WebAuthn Advanced) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/webauthnStorage.ts` | 42, 48 | Read, Write (via `loadCredentials`, `saveCredentials`) |

**Functions involved:** `credentialStore.saveCredential()`, `credentialStore.getCredentialsByUser()`, `credentialStore.updateCounter()`, `credentialStore.removeCredentialsByUser()`

**Data Structure:** Array of objects

**JSON Schema:**
```json
[
  {
    "credentialId": "string (base64url)",
    "publicKey": "string (base64url COSE public key)",
    "counter": "number",
    "deviceType": "string ('platform' | 'cross-platform')",
    "backedUp": "boolean",
    "transports": ["string?"],
    "userId": "string",
    "username": "string",
    "createdAt": "string (ISO)",
    "lastUsedAt": "string (ISO)"
  }
]
```

**Dependent Components/Pages:** webauthnStorage (credentialStore), Profile (security)

**Migration Recommendation:** → **Supabase Database** `webauthn_credentials` table

**Dependencies:** `webauthn_credential` (simpler key reads same credential ID), `user`

---

### 15. `wa_challenges`

| Field | Value |
|---|---|
| **Storage Key** | `wa_challenges` |
| **Operations** | Read, Write, Delete |
| **Category** | Temporary Authentication State |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/webauthnStorage.ts` | 89, 94 | Read, Write (via `loadChallenges`, `saveChallenges`) |

**Functions involved:** `challengeStore.save()`, `challengeStore.consume()`, `challengeStore.peek()`

**Data Structure:** Object (map of userId → challenge)

**JSON Schema:**
```json
{
  "userId-string": {
    "challenge": "string (base64url random bytes)",
    "userId": "string",
    "type": "'register' | 'authenticate' | 'attendance'",
    "expiresAt": "number (epoch ms)",
    "sessionId": "string?"
  }
}
```

**Dependent Components/Pages:** webauthnStorage (challengeStore)

**Migration Recommendation:** → **Remain client-side** (challenges are single-use, expire in 5 min; storing server-side introduces latency with no security benefit for a client-only auth flow)

**Dependencies:** `wa_credentials`

---

### 16. `face_descriptor`

| Field | Value |
|---|---|
| **Storage Key** | `face_descriptor` |
| **Operations** | Read, Write, Delete |
| **Category** | Authentication Data (Biometric) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/faceAuth.ts` | 245, 301, 392 | Write, Read, Delete |

**Functions involved:** `FaceAuthManager.register()`, `FaceAuthManager.authenticate()`, `FaceAuthManager.disable()`

**Data Structure:** String (base64-encoded encrypted Float32Array JSON)

**JSON Schema:**
```json
"base64EncodedEncryptedFloat32ArrayDescriptor"
```

**Dependent Components/Pages:** FaceScan component, Profile (face auth registration), Login (face auth)

**Migration Recommendation:** → **Supabase Storage** (private bucket `face-descriptors`) + **Supabase Database** `user_security.face_enabled`

> [!CAUTION]
> Biometric face descriptor stored unencrypted in localStorage is a serious privacy risk. Must be moved to secure server-side storage.

**Dependencies:** `face_user_id`, `face_user_name`, `face_enabled`, `face_registered_at`

---

### 17. `face_user_id`

| Field | Value |
|---|---|
| **Storage Key** | `face_user_id` |
| **Operations** | Read, Write, Delete |
| **Category** | Authentication Data |

**Files:** `faceAuth.ts` lines 246, 302, 393, 403

**JSON Schema:** `"string (user identifier)"`

**Migration Recommendation:** → Derived from Supabase Auth `user.id` — **DELETE after migration**

---

### 18. `face_user_name`

| Field | Value |
|---|---|
| **Storage Key** | `face_user_name` |
| **Operations** | Read, Write, Delete |

**Files:** `faceAuth.ts` lines 247, 394, 404

**JSON Schema:** `"string (display name)"`

**Migration Recommendation:** → Derived from `user_profiles.name` — **DELETE after migration**

---

### 19. `face_enabled`

| Field | Value |
|---|---|
| **Storage Key** | `face_enabled` |
| **Operations** | Read, Write, Delete |
| **Category** | Authentication Settings |

**Files:** `faceAuth.ts` lines 248, 385, 395

**JSON Schema:** `"true" | "false"`

**Migration Recommendation:** → **Supabase Database** `user_security.face_enabled` boolean

---

### 20. `face_registered_at`

| Field | Value |
|---|---|
| **Storage Key** | `face_registered_at` |
| **Operations** | Read, Write, Delete |
| **Category** | Authentication Metadata |

**Files:** `faceAuth.ts` lines 249, 396, 405

**JSON Schema:** `"2024-11-15T10:30:00.000Z"`

**Migration Recommendation:** → **Supabase Database** `user_security.face_registered_at` timestamp

---

### 21. `attendx_login_history`

| Field | Value |
|---|---|
| **Storage Key** | `attendx_login_history` |
| **Operations** | Read, Write, Update, Clear |
| **Category** | Authentication Data (Audit Log) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/loginHistory.ts` | 42, 49 | Read, Write |

**Functions involved:** `loadHistory()`, `saveHistory()`, `loginHistory.getAll()`, `loginHistory.record()`, `loginHistory.endSession()`, `loginHistory.clear()`, `useLoginHistory()` hook

**Data Structure:** Array of objects (max 30)

**JSON Schema:**
```json
[
  {
    "id": "string (timestamp)",
    "method": "'password' | 'pin' | 'pattern' | 'fingerprint' | 'face'",
    "device": "'mobile' | 'tablet' | 'desktop'",
    "browser": "string",
    "appVersion": "string",
    "timestamp": "string (ISO)",
    "sessionEndAt": "string? (ISO)",
    "isActive": "boolean"
  }
]
```

**Dependent Components/Pages:** Profile (security tab — login history display), SecurityScoreWidget

**Migration Recommendation:** → **Supabase Database** `login_history` table

**Dependencies:** `attendx_current_session`

---

### 22. `attendx_current_session`

| Field | Value |
|---|---|
| **Storage Key** | `attendx_current_session` |
| **Operations** | Read, Write, Delete |
| **Category** | Temporary Authentication State |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/loginHistory.ts` | 58, 76, 90, 95 | Read, Write, Delete |

**Functions involved:** `loginHistory.getCurrentSessionId()`, `loginHistory.record()`, `loginHistory.endSession()`, `loginHistory.clear()`

**Data Structure:** String (session ID)

**JSON Schema:** `"1731680000000" (timestamp string)`

**Migration Recommendation:** → **Supabase Auth** session ID (from `supabase.auth.getSession()`) — **DELETE after migration**

**Dependencies:** `attendx_login_history`

---

### 23. `app-theme-mode`

| Field | Value |
|---|---|
| **Storage Key** | `app-theme-mode` |
| **Operations** | Read, Write |
| **Category** | User Settings |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/themeSystem.ts` | 36, 51 | Read, Write |
| `src/app/components/LiquidEther.tsx` | 16 | Read |

**Functions involved:** `ThemeSystemManager.loadTheme()`, `ThemeSystemManager.saveTheme()`, `themeSystem.setTheme()`

**Data Structure:** String

**JSON Schema:** `"light" | "dark" | "amoled"`

**Dependent Components/Pages:** Entire app (applied to DOM root), Profile (theme switcher), LiquidEther, GlobalBackground

**Migration Recommendation:** → **Supabase Database** `user_preferences.theme_mode` (sync on login) + **remain client-side** (local copy for instant apply before React renders)

---

### 24. `accentColor`

| Field | Value |
|---|---|
| **Storage Key** | `accentColor` |
| **Operations** | Read, Write |
| **Category** | User Settings |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/theme.ts` | 54, 58 | Read, Write |
| `src/app/components/LiquidEther.tsx` | 21 | Read |

**Functions involved:** `ThemeManager.getAccentColor()`, `ThemeManager.setAccentColor()`

**Data Structure:** String

**JSON Schema:** `"purple" | "blue" | "green" | "orange" | "pink" | "teal"`

**Dependent Components/Pages:** Profile (appearance settings), entire app (CSS variables)

**Migration Recommendation:** → **Supabase Database** `user_preferences.accent_color`

---

### 25. `animationSpeed`

| Field | Value |
|---|---|
| **Storage Key** | `animationSpeed` |
| **Operations** | Read, Write |
| **Category** | User Settings |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/theme.ts` | 70, 74 | Read, Write |

**Functions involved:** `ThemeManager.getAnimationSpeed()`, `ThemeManager.setAnimationSpeed()`

**Data Structure:** String

**JSON Schema:** `"slow" | "normal" | "fast" | "instant"`

**Migration Recommendation:** → **Supabase Database** `user_preferences.animation_speed`

---

### 26. `animationLevel`

| Field | Value |
|---|---|
| **Storage Key** | `animationLevel` |
| **Operations** | Read, Write |
| **Category** | User Settings |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/animationMode.ts` | constructor, `set()` | Read, Write |
| `src/app/pages/Login.tsx` | 55 | Read |

**Functions involved:** `AnimationModeManager` constructor, `animationMode.set()`

> [!NOTE]
> Migrates from legacy key `animationMode` automatically on first read.

**Data Structure:** String

**JSON Schema:** `"off" | "balanced" | "high"`

**Migration Recommendation:** → **Supabase Database** `user_preferences.animation_level`

**Dependencies:** Migrates from legacy `animationMode` key

---

### 27. `soundsEnabled`

| Field | Value |
|---|---|
| **Storage Key** | `soundsEnabled` |
| **Operations** | Read, Write |
| **Category** | User Settings |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/sounds.ts` | 34, 95 | Read (constructor), Write |

**Functions involved:** `SoundManager` constructor, `SoundManager.setEnabled()`

**Data Structure:** String

**JSON Schema:** `"true" | "false"`

**Migration Recommendation:** → **Supabase Database** `user_preferences.sounds_enabled`

---

### 28. `snd_masterVol` / `snd_uiVol` / `snd_sfxVol`

| Field | Value |
|---|---|
| **Storage Keys** | `snd_masterVol`, `snd_uiVol`, `snd_sfxVol` |
| **Operations** | Read, Write |
| **Category** | User Settings |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/sounds.ts` | 18, 97, 99, 101 | Read (constructor), Write |

**Functions involved:** `loadNum()`, `SoundManager.setMasterVolume()`, `SoundManager.setUIVolume()`, `SoundManager.setSFXVolume()`

**Data Structure:** String (float)

**JSON Schema:** `"0.6"` (number between 0.0 and 1.0)

**Migration Recommendation:** → **Supabase Database** `user_preferences.sound_volumes` (JSON column)

---

### 29. `ttsEnabled` / `ttsVolume` / `ttsRate` / `ttsVoiceType`

| Field | Value |
|---|---|
| **Storage Keys** | `ttsEnabled`, `ttsVolume`, `ttsRate`, `ttsVoiceType` |
| **Operations** | Read, Write |
| **Category** | User Settings (Accessibility) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/tts.ts` | 25, 34, 43, 52, 62, 73, 84, 95 | Read, Write |

**Functions involved:** `TTSManager` constructor, `setEnabled()`, `setVolume()`, `setRate()`, `setVoiceType()`

**Data Structure:** String (bool, float, float, string)

**JSON Schema:**
```json
{
  "ttsEnabled": "\"true\" | \"false\"",
  "ttsVolume": "\"0.8\"",
  "ttsRate": "\"1.0\"",
  "ttsVoiceType": "\"male\" | \"female\""
}
```

**Migration Recommendation:** → **Supabase Database** `user_preferences.tts_settings` (JSON column)

---

### 30. `voiceEnabled`

| Field | Value |
|---|---|
| **Storage Key** | `voiceEnabled` |
| **Operations** | Read, Write |
| **Category** | User Settings (Accessibility) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/voice.ts` | 11, 17 | Read, Write |

**Functions involved:** `VoiceManager` constructor, `VoiceManager.setEnabled()`

**Data Structure:** String

**JSON Schema:** `"true" | "false"`

**Migration Recommendation:** → **Supabase Database** `user_preferences.voice_enabled`

---

### 31. `attendx_shake_settings`

| Field | Value |
|---|---|
| **Storage Key** | `attendx_shake_settings` |
| **Operations** | Read, Write |
| **Category** | User Settings |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/shakeGestures.ts` | 71, 78 | Read, Write |

**Functions involved:** `loadShakeSettings()`, `saveShakeSettings()`, `useShakeSettings()` hook

**Data Structure:** Object

**JSON Schema:**
```json
{
  "enabled": "boolean",
  "action": "'refresh_dashboard' | 'open_ai_assistant' | 'quick_attendance' | 'backup_data' | 'undo_last' | 'open_notifications' | 'open_timetable' | 'toggle_theme' | 'mark_attendance' | 'none'",
  "sensitivity": "'low' | 'medium' | 'high'",
  "vibration": "boolean",
  "sound": "boolean",
  "cooldownMs": "number"
}
```

**Migration Recommendation:** → **Supabase Database** `user_preferences.shake_settings` (JSON column)

---

### 32. `notifications_enabled` / `fcm_token`

| Field | Value |
|---|---|
| **Storage Keys** | `notifications_enabled`, `fcm_token` |
| **Operations** | Read, Write, Delete |
| **Category** | User Settings / Cached Data |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/pushNotifications.ts` | 24, 28, 64, 65, 98, 99, 112, 113 | Read, Write, Delete |

**Functions involved:** `isNotificationsEnabled()`, `getStoredToken()`, `enableNotifications()`, `disableNotifications()`

**Data Structure:** String

**JSON Schema:**
```json
{
  "notifications_enabled": "\"true\" | \"false\"",
  "fcm_token": "\"firebase_cloud_messaging_token_string\""
}
```

**Migration Recommendation:**
- `notifications_enabled` → **Supabase Database** `user_preferences.notifications_enabled`
- `fcm_token` → **Supabase Database** `user_devices.fcm_token` (for server-side push targeting)

---

### 33. `notificationsEnabled` (Advanced Settings key)

| Field | Value |
|---|---|
| **Storage Key** | `notificationsEnabled` |
| **Operations** | Read, Write, Delete |
| **Category** | User Settings |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/components/AdvancedSettings.tsx` | 16, 48, 56 | Read, Write, Delete |

> [!WARNING]
> **Duplicate/conflicting key!** `notificationsEnabled` (AdvancedSettings) and `notifications_enabled` (pushNotifications) are DIFFERENT keys controlling the same feature. This must be resolved before migration.

**Migration Recommendation:** → Unify into one Supabase column `user_preferences.notifications_enabled`

---

### 34. `attendx_backup_history`

| Field | Value |
|---|---|
| **Storage Key** | `attendx_backup_history` |
| **Operations** | Read, Write, Update, Delete, Clear |
| **Category** | Application Data (Audit) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/backupHistory.ts` | 32, 39 | Read, Write |

**Functions involved:** `loadHistory()`, `saveHistory()`, `backupHistory.add()`, `backupHistory.rename()`, `backupHistory.delete()`, `backupHistory.clear()`, `useBackupHistory()` hook

**Data Structure:** Array of objects

**JSON Schema:**
```json
[
  {
    "id": "string",
    "name": "string",
    "createdAt": "string (ISO)",
    "sizeBytes": "number",
    "version": "string",
    "type": "'manual' | 'automatic'",
    "data": "string? (base64 backup — only last 5)"
  }
]
```

**Migration Recommendation:** → **Supabase Database** `backup_history` table + **Supabase Storage** `backups` bucket (for `data` field)

---

### 35. `attendx_backup_reminder`

| Field | Value |
|---|---|
| **Storage Key** | `attendx_backup_reminder` |
| **Operations** | Read, Write |
| **Category** | Application State |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/utils/backupHistory.ts` | 92, 100 | Read, Write |

**Functions involved:** `getBackupReminderSettings()`, `setBackupReminderSettings()`, `recordBackupDone()`, `snoozeBackupReminder()`, `dismissBackupReminder()`

**Data Structure:** Object

**JSON Schema:**
```json
{
  "interval": "'daily' | 'weekly' | 'monthly' | 'never'",
  "lastBackupAt": "string | null (ISO)",
  "snoozedUntil": "string | null (ISO)",
  "dismissed": "boolean"
}
```

**Migration Recommendation:** → **Supabase Database** `user_preferences.backup_reminder_settings` (JSON column)

---

### 36. `dismissedNotifications`

| Field | Value |
|---|---|
| **Storage Key** | `dismissedNotifications` |
| **Operations** | Read, Write |
| **Category** | Temporary UI State |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/pages/Home.tsx` | 204, 874, 888, 897 | Read, Write |

**Functions involved:** notification dismiss handlers in Home page

**Data Structure:** Array of strings (notification IDs)

**JSON Schema:** `["notif-id-1", "notif-id-2"]`

**Migration Recommendation:** → **Remain client-side** (pure UI state, no cross-device sync needed)

---

### 37. `attendx_birthday_dismissed`

| Field | Value |
|---|---|
| **Storage Key** | `attendx_birthday_dismissed` |
| **Operations** | Read, Write |
| **Category** | Cached UI State |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/components/BirthdayCelebrationWidget.tsx` | 103, 132, 141 | Read, Write |

**Data Structure:** Array of strings

**Migration Recommendation:** → **Remain client-side** (ephemeral UI state)

---

### 38. `legalAcceptedAt` / `legalAcceptedVersion`

| Field | Value |
|---|---|
| **Storage Keys** | `legalAcceptedAt`, `legalAcceptedVersion` |
| **Operations** | Write |
| **Category** | Application Data (Compliance) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/pages/SignUp.tsx` | 1265, 1266 | Write |

**Data Structure:** String (ISO date / version string)

**Migration Recommendation:** → **Supabase Database** `user_profiles.legal_accepted_at`, `user_profiles.legal_accepted_version`

---

### 39. `pinSkippedOnSetup`

| Field | Value |
|---|---|
| **Storage Key** | `pinSkippedOnSetup` |
| **Operations** | Read, Write |
| **Category** | Application State |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/pages/SignUp.tsx` | 1273 | Write |

**Data Structure:** String (`"true"`)

**Migration Recommendation:** → **Supabase Database** `user_security.pin_skipped` boolean

---

### 40. `gyroscopeDisabled`

| Field | Value |
|---|---|
| **Storage Key** | `gyroscopeDisabled` |
| **Operations** | Read |
| **Category** | User Settings |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/components/GyroscopeBackground.tsx` | 32 | Read |

**Data Structure:** String (`"true"`)

**Migration Recommendation:** → **Supabase Database** `user_preferences.gyroscope_disabled`

---

### 41. `attendx_mark_sort`

| Field | Value |
|---|---|
| **Storage Key** | `attendx_mark_sort` |
| **Operations** | Read, Write |
| **Category** | Temporary UI State |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/pages/Mark.tsx` | 147, 274 | Read, Write |

**Data Structure:** String

**JSON Schema:** `"rollNo" | "name" | "status"`

**Migration Recommendation:** → **Remain client-side** (ephemeral UI preference)

---

### 42. `semester_archive_{timestamp}`

| Field | Value |
|---|---|
| **Storage Key** | `semester_archive_<ISO-timestamp>` (dynamic) |
| **Operations** | Write |
| **Category** | Application Data (Archive) |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/pages/Profile.tsx` | 2203 | Write |

**Data Structure:** String (backup JSON)

**Migration Recommendation:** → **Supabase Storage** `semester-archives` bucket

> [!WARNING]
> Dynamic keys (one per archived semester) can pile up and exceed the 5MB localStorage quota.

---

### 43. `lastCacheClean`

| Field | Value |
|---|---|
| **Storage Key** | `lastCacheClean` |
| **Operations** | Read, Write |
| **Category** | Cached Data |

**Files & Line Numbers:**
| File | Lines | Operation |
|---|---|---|
| `src/app/components/StorageUsage.tsx` | 85, 105 | Read, Write |

**Data Structure:** String (ISO timestamp)

**Migration Recommendation:** → **Remain client-side** (local cache management)

---

## Section 2 — Summary Table

| Storage Key | Purpose | Key Files | Reads | Writes | Recommended Supabase Target | Migration Priority |
|---|---|---|---|---|---|---|
| `user` | User profile + auth data | SignUp, Login, Profile, Home | 10+ | 8+ | `user_profiles` table + Auth | 🔴 P1 — Critical |
| `session` | Auth session gate | RequireAuth, Splash, Login | 4 | 3 | Supabase Auth session | 🔴 P1 — Critical |
| `setupComplete` | First-run flag | routes, Splash, SignUp | 3 | 1 | `user_profiles.setup_complete` | 🔴 P1 — Critical |
| `userPin` | 4-digit PIN (PLAIN TEXT) | Login, Profile, SignUp | 5 | 2 | `user_security.pin_hash` | 🔴 P1 — Security |
| `attendx_pattern` | Pattern lock (unhashed) | PatternLock, Login, SignUp | 2 | 2 | `user_security.pattern_hash` | 🔴 P1 — Security |
| `webauthn_credential` | WebAuthn credential ID | webAuthn, Login | 4 | 1 | `user_security.webauthn_cred` | 🔴 P1 — Security |
| `students` | Student roster | storage, Students, Mark, Analytics | 10+ | 6+ | `students` table | 🔴 P1 — Core Data |
| `attendanceRecords` | All attendance data | storage, Mark, Analytics, AIChatbot | 6+ | 4+ | `attendance_records` table | 🔴 P1 — Core Data |
| `setupData` | Academic class config | SignUp, Profile, Students, Mark, Analytics | 7 | 3 | `class_setup` table | 🔴 P1 — Core Data |
| `timetable` | Weekly timetable | timetable.ts, Timetable | 3 | 2 | `timetable` table | 🟠 P2 — High |
| `attendx_faculty` | Faculty roster | facultyStorage, Faculty page | 10+ | 6+ | `faculty` table | 🟠 P2 — High |
| `app-theme-mode` | Light/Dark/AMOLED | themeSystem, LiquidEther | 2 | 1 | `user_preferences.theme_mode` | 🟡 P3 — Medium |
| `accentColor` | UI accent color | theme.ts, LiquidEther | 2 | 1 | `user_preferences.accent_color` | 🟡 P3 — Medium |
| `animationLevel` | Animation quality | animationMode.ts, Login | 2 | 2 | `user_preferences.animation_level` | 🟡 P3 — Medium |
| `animationSpeed` | Animation speed | theme.ts | 1 | 1 | `user_preferences.animation_speed` | 🟡 P3 — Medium |
| `soundsEnabled` | Sound on/off | sounds.ts | 1 | 1 | `user_preferences.sounds_enabled` | 🟡 P3 — Medium |
| `snd_masterVol` | Master volume | sounds.ts | 1 | 1 | `user_preferences.sound_volumes` | 🟡 P3 — Medium |
| `snd_uiVol` | UI sound volume | sounds.ts | 1 | 1 | `user_preferences.sound_volumes` | 🟡 P3 — Medium |
| `snd_sfxVol` | SFX volume | sounds.ts | 1 | 1 | `user_preferences.sound_volumes` | 🟡 P3 — Medium |
| `ttsEnabled` | TTS on/off | tts.ts | 1 | 1 | `user_preferences.tts_settings` | 🟡 P3 — Medium |
| `ttsVolume` | TTS volume | tts.ts | 1 | 1 | `user_preferences.tts_settings` | 🟡 P3 — Medium |
| `ttsRate` | TTS speech rate | tts.ts | 1 | 1 | `user_preferences.tts_settings` | 🟡 P3 — Medium |
| `ttsVoiceType` | TTS voice gender | tts.ts | 1 | 1 | `user_preferences.tts_settings` | 🟡 P3 — Medium |
| `voiceEnabled` | Voice alerts on/off | voice.ts | 1 | 1 | `user_preferences.voice_enabled` | 🟡 P3 — Medium |
| `attendx_shake_settings` | Shake gesture config | shakeGestures.ts | 2 | 1 | `user_preferences.shake_settings` | 🟡 P3 — Medium |
| `notifications_enabled` | Push notifications flag | pushNotifications.ts | 2 | 2 | `user_preferences.notifications_enabled` | 🟡 P3 — Medium |
| `notificationsEnabled` | Same flag (duplicate key!) | AdvancedSettings.tsx | 1 | 1 | *(unify with above)* | 🟡 P3 — Medium |
| `fcm_token` | FCM push token | pushNotifications.ts | 1 | 1 | `user_devices.fcm_token` | 🟡 P3 — Medium |
| `wa_credentials` | Full WebAuthn creds | webauthnStorage.ts | 4 | 2 | `webauthn_credentials` table | 🟠 P2 — High |
| `wa_challenges` | WebAuthn challenges | webauthnStorage.ts | 3 | 2 | Remain client-side | 🟢 Keep |
| `attendx_login_history` | Login audit log | loginHistory.ts | 3 | 2 | `login_history` table | 🟡 P3 — Medium |
| `attendx_current_session` | Current session ID | loginHistory.ts | 1 | 1 | Replace with Supabase Auth | 🔴 P1 — Critical |
| `face_descriptor` | Face biometric data | faceAuth.ts | 2 | 1 | Supabase Storage (private) | 🟠 P2 — Security |
| `face_user_id` | Face auth user ref | faceAuth.ts | 2 | 1 | Delete (use Auth user.id) | 🟠 P2 — Security |
| `face_user_name` | Face auth name | faceAuth.ts | 2 | 1 | Delete (use profiles.name) | 🟠 P2 — Security |
| `face_enabled` | Face auth flag | faceAuth.ts | 1 | 1 | `user_security.face_enabled` | 🟠 P2 — Security |
| `face_registered_at` | Face registration time | faceAuth.ts | 1 | 1 | `user_security.face_registered_at` | 🟠 P2 — Security |
| `attendx_backup_history` | Backup log | backupHistory.ts | 3 | 2 | `backup_history` table | 🟡 P3 — Medium |
| `attendx_backup_reminder` | Backup reminder config | backupHistory.ts | 1 | 1 | `user_preferences.backup_reminder` | 🟡 P3 — Medium |
| `legalAcceptedAt` | Legal acceptance time | SignUp.tsx | 0 | 1 | `user_profiles.legal_accepted_at` | 🟡 P3 — Medium |
| `legalAcceptedVersion` | Legal version accepted | SignUp.tsx | 0 | 1 | `user_profiles.legal_accepted_version` | 🟡 P3 — Medium |
| `pinSkippedOnSetup` | PIN was skipped | SignUp.tsx | 0 | 1 | `user_security.pin_skipped` | 🟡 P3 — Medium |
| `currentSet` | Active timetable set | timetable.ts | 1 | 1 | `user_preferences.current_timetable_set` | 🟡 P3 — Medium |
| `custom_timetable` | Custom timetable | SignUp, Profile | 2 | 2 | Merge into `timetable` table | 🟠 P2 — High |
| `gyroscopeDisabled` | Gyroscope background | GyroscopeBackground | 1 | 0 | `user_preferences.gyroscope_disabled` | 🟢 P4 — Low |
| `dismissedNotifications` | Dismissed notif IDs | Home.tsx | 2 | 2 | Remain client-side | 🟢 Keep |
| `attendx_birthday_dismissed` | Birthday widget state | BirthdayCelebrationWidget | 1 | 2 | Remain client-side | 🟢 Keep |
| `attendx_mark_sort` | Mark page sort order | Mark.tsx | 1 | 1 | Remain client-side | 🟢 Keep |
| `semester_archive_*` | Semester archive blobs | Profile.tsx | 0 | 1/semester | Supabase Storage | 🟠 P2 — High |
| `lastCacheClean` | Cache clean timestamp | StorageUsage.tsx | 1 | 1 | Remain client-side | 🟢 Keep |

---

## Section 3 — Proposed Supabase Database Schema

```sql
-- Auth: handled by Supabase Auth (replaces: session, attendx_current_session)

-- User profile (replaces: user, setupComplete, legalAcceptedAt, legalAcceptedVersion)
CREATE TABLE user_profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id),
  name            TEXT,
  phone           TEXT,
  profile_photo   TEXT,              -- Supabase Storage URL (not base64)
  companion       TEXT,
  setup_complete  BOOLEAN DEFAULT FALSE,
  legal_accepted_at      TIMESTAMPTZ,
  legal_accepted_version TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Academic class setup (replaces: setupData)
CREATE TABLE class_setup (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES user_profiles(id),
  college_name  TEXT,
  department    TEXT,
  branch        TEXT,
  semester      TEXT,
  year          TEXT,
  section       TEXT,
  class_name    TEXT,
  tutor_name    TEXT,
  tutor_phone   TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Security settings (replaces: userPin, attendx_pattern, webauthn_credential, face_*)
CREATE TABLE user_security (
  user_id              UUID PRIMARY KEY REFERENCES user_profiles(id),
  pin_hash             TEXT,              -- bcrypt hash, NOT plain text
  pin_skipped          BOOLEAN DEFAULT FALSE,
  pattern_hash         TEXT,             -- bcrypt hash, NOT plain text
  webauthn_cred_id     TEXT,
  face_enabled         BOOLEAN DEFAULT FALSE,
  face_registered_at   TIMESTAMPTZ,
  face_descriptor_path TEXT              -- Supabase Storage path
);

-- User preferences (replaces: app-theme-mode, accentColor, animationLevel, etc.)
CREATE TABLE user_preferences (
  user_id                    UUID PRIMARY KEY REFERENCES user_profiles(id),
  theme_mode                 TEXT DEFAULT 'dark',
  accent_color               TEXT DEFAULT 'purple',
  animation_level            TEXT DEFAULT 'balanced',
  animation_speed            TEXT DEFAULT 'normal',
  sounds_enabled             BOOLEAN DEFAULT TRUE,
  sound_volumes              JSONB,      -- { master, ui, sfx }
  tts_settings               JSONB,      -- { enabled, volume, rate, voiceType }
  voice_enabled              BOOLEAN DEFAULT TRUE,
  shake_settings             JSONB,
  notifications_enabled      BOOLEAN DEFAULT FALSE,
  backup_reminder_settings   JSONB,
  gyroscope_disabled         BOOLEAN DEFAULT FALSE,
  current_timetable_set      TEXT DEFAULT 'set1',
  updated_at                 TIMESTAMPTZ DEFAULT NOW()
);

-- Students (replaces: students)
CREATE TABLE students (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_setup_id  UUID REFERENCES class_setup(id),
  name            TEXT NOT NULL,
  roll_no         TEXT,
  reg_no          TEXT,
  phone           TEXT,
  email           TEXT,
  hostel_status   TEXT,
  profile_photo   TEXT,              -- Supabase Storage URL
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Attendance records (replaces: attendanceRecords)
CREATE TABLE attendance_records (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_setup_id  UUID REFERENCES class_setup(id),
  date            DATE NOT NULL,
  student_id      UUID REFERENCES students(id),
  status          TEXT NOT NULL,     -- 'present' | 'absent' | 'onduty'
  locked          BOOLEAN DEFAULT TRUE,
  saved_at        TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(class_setup_id, date, student_id)
);

-- Timetable (replaces: timetable, custom_timetable)
CREATE TABLE timetable (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_setup_id  UUID REFERENCES class_setup(id),
  semester_name   TEXT,
  academic_year   TEXT,
  data            JSONB,             -- full set1/set2 structure
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Faculty (replaces: attendx_faculty)
CREATE TABLE faculty (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_setup_id   UUID REFERENCES class_setup(id),
  name             TEXT NOT NULL,
  gender           TEXT,
  title            TEXT,
  department       TEXT,
  designation      TEXT,
  profile_photo    TEXT,
  phone            TEXT,
  email            TEXT,
  staff_code       TEXT,
  subjects         TEXT[],
  is_class_advisor BOOLEAN DEFAULT FALSE,
  assigned_classes TEXT[],
  notes            TEXT,
  status           TEXT DEFAULT 'Active',
  date_added       TIMESTAMPTZ DEFAULT NOW(),
  last_updated     TIMESTAMPTZ DEFAULT NOW()
);

-- WebAuthn credentials (replaces: wa_credentials)
CREATE TABLE webauthn_credentials (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID REFERENCES user_profiles(id),
  credential_id  TEXT UNIQUE NOT NULL,
  public_key     TEXT,
  counter        INTEGER DEFAULT 0,
  device_type    TEXT,
  backed_up      BOOLEAN,
  transports     TEXT[],
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  last_used_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Login history (replaces: attendx_login_history)
CREATE TABLE login_history (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES user_profiles(id),
  method          TEXT,
  device          TEXT,
  browser         TEXT,
  app_version     TEXT,
  logged_in_at    TIMESTAMPTZ DEFAULT NOW(),
  logged_out_at   TIMESTAMPTZ,
  is_active       BOOLEAN DEFAULT TRUE
);

-- Backup history (replaces: attendx_backup_history)
CREATE TABLE backup_history (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES user_profiles(id),
  name        TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  size_bytes  INTEGER,
  version     TEXT,
  type        TEXT,
  storage_path TEXT            -- Supabase Storage path for actual backup file
);
```

---

## Section 4 — Keys That Should REMAIN Client-Side

| Key | Reason |
|---|---|
| `wa_challenges` | Single-use, 5-min expiry; syncing defeats security purpose |
| `dismissedNotifications` | Pure ephemeral UI state |
| `attendx_birthday_dismissed` | Pure ephemeral UI state |
| `attendx_mark_sort` | Per-session UI preference, not worth a round-trip |
| `lastCacheClean` | Local cache maintenance |
| `app-theme-mode` | Must remain locally for instant pre-React DOM application (no flash) — sync to DB as backup |

---

## Section 5 — Full Migration Plan

### Phase 1 — Foundation (Week 1) 🔴 Critical Path

1. **Enable Supabase Auth** — Replace `session` + `attendx_current_session` with `supabase.auth.signIn()` / `supabase.auth.getSession()`
2. **Replace `RequireAuth`** — Use `supabase.auth.onAuthStateChange()` instead of `localStorage.getItem("session")`
3. **Create `user_profiles` table** — Migrate `user` object (excluding password) to Supabase
4. **Create `user_security` table** — Hash PIN and pattern before storing; migrate `webauthn_credential`
5. **Hash all credentials** — Implement bcrypt/argon2 hashing for PIN and pattern. Never store plain-text again
6. **Create `class_setup` table** — Migrate `setupData`

### Phase 2 — Core Data (Week 2) 🟠 High Priority

7. **Create `students` table** — Migrate all student records; update `storage.ts` methods
8. **Create `attendance_records` table** — Migrate all attendance; update `storage.saveAttendance()` etc.
9. **Create `timetable` table** — Merge `timetable` and `custom_timetable`; update `TimetableEngine`
10. **Create `faculty` table** — Migrate `attendx_faculty`; update `facultyStorage.ts`
11. **Migrate semester archives** — Move `semester_archive_*` to Supabase Storage bucket

### Phase 3 — User Preferences (Week 3) 🟡 Medium Priority

12. **Create `user_preferences` table** — Migrate all settings keys: theme, accent, animation, sound, TTS, voice, shake, notifications, backup reminder
13. **Fix notification key collision** — Unify `notifications_enabled` (AdvancedSettings) + `notifications_enabled` (pushNotifications)
14. **Migrate FCM tokens** — Move to `user_devices` table for server-side targeting

### Phase 4 — Security Biometrics (Week 4) 🟠 High Priority

15. **Migrate WebAuthn (`wa_credentials`)** — to `webauthn_credentials` table
16. **Migrate face auth** — Move face descriptors to Supabase Storage private bucket; update `faceAuth.ts`

### Phase 5 — Audit & Analytics (Week 5) 🟡 Medium Priority

17. **Migrate login history** — `attendx_login_history` → `login_history` table
18. **Migrate backup history** — `attendx_backup_history` → `backup_history` table + Supabase Storage
19. **Update AIChatbot** — Replace all `localStorage.getItem()` calls with Supabase queries

### Phase 6 — Cleanup (Week 6) 🟢 Low Priority

20. **Retain ephemeral keys** — Keep `wa_challenges`, `dismissedNotifications`, `attendx_birthday_dismissed`, `attendx_mark_sort`, `lastCacheClean` local
21. **Remove legacy keys** — Clean up `animationMode` (legacy), `face_user_id`, `face_user_name`
22. **Update `backupRestore.ts`** — Point backup/restore at Supabase instead of raw localStorage

---

## Section 6 — Migration Checklist

### 🔴 Priority 1 — Critical (Must migrate first)

- [ ] **`session`** — Replace with Supabase Auth session tokens — **Pending**
- [ ] **`attendx_current_session`** — Replace with Supabase Auth session ID — **Pending**
- [ ] **`setupComplete`** — Migrate to `user_profiles.setup_complete` — **Pending**
- [ ] **`user`** — Migrate to `user_profiles` + Supabase Auth (remove password field!) — **Pending**
- [ ] **`setupData`** — Migrate to `class_setup` table — **Pending**
- [ ] **`students`** — Migrate to `students` table — **Pending**
- [ ] **`attendanceRecords`** — Migrate to `attendance_records` table — **Pending**
- [ ] **`userPin`** — Hash with bcrypt then store in `user_security.pin_hash` — **Pending**
- [ ] **`attendx_pattern`** — Hash with bcrypt then store in `user_security.pattern_hash` — **Pending**
- [ ] **`webauthn_credential`** — Migrate to `user_security.webauthn_cred_id` — **Pending**

### 🟠 Priority 2 — High

- [ ] **`attendx_faculty`** — Migrate to `faculty` table — **Pending**
- [ ] **`timetable`** — Migrate to `timetable` table — **Pending**
- [ ] **`custom_timetable`** — Merge into `timetable` table — **Pending**
- [ ] **`wa_credentials`** — Migrate to `webauthn_credentials` table — **Pending**
- [ ] **`face_descriptor`** — Migrate to Supabase Storage private bucket — **Pending**
- [ ] **`face_enabled`** — Migrate to `user_security.face_enabled` — **Pending**
- [ ] **`face_registered_at`** — Migrate to `user_security.face_registered_at` — **Pending**
- [ ] **`face_user_id`** — Delete after migration (use Auth user.id) — **Pending**
- [ ] **`face_user_name`** — Delete after migration (use user_profiles.name) — **Pending**
- [ ] **`semester_archive_*`** — Move to Supabase Storage `semester-archives` bucket — **Pending**

### 🟡 Priority 3 — Medium

- [ ] **`app-theme-mode`** — Sync to `user_preferences.theme_mode` (keep local copy) — **Pending**
- [ ] **`accentColor`** — Migrate to `user_preferences.accent_color` — **Pending**
- [ ] **`animationLevel`** — Migrate to `user_preferences.animation_level` — **Pending**
- [ ] **`animationSpeed`** — Migrate to `user_preferences.animation_speed` — **Pending**
- [ ] **`soundsEnabled`** — Migrate to `user_preferences.sounds_enabled` — **Pending**
- [ ] **`snd_masterVol`** — Migrate to `user_preferences.sound_volumes` JSON — **Pending**
- [ ] **`snd_uiVol`** — Migrate to `user_preferences.sound_volumes` JSON — **Pending**
- [ ] **`snd_sfxVol`** — Migrate to `user_preferences.sound_volumes` JSON — **Pending**
- [ ] **`ttsEnabled`** — Migrate to `user_preferences.tts_settings` JSON — **Pending**
- [ ] **`ttsVolume`** — Migrate to `user_preferences.tts_settings` JSON — **Pending**
- [ ] **`ttsRate`** — Migrate to `user_preferences.tts_settings` JSON — **Pending**
- [ ] **`ttsVoiceType`** — Migrate to `user_preferences.tts_settings` JSON — **Pending**
- [ ] **`voiceEnabled`** — Migrate to `user_preferences.voice_enabled` — **Pending**
- [ ] **`attendx_shake_settings`** — Migrate to `user_preferences.shake_settings` JSON — **Pending**
- [ ] **`notifications_enabled`** (pushNotifications.ts) — Migrate to `user_preferences.notifications_enabled` — **Pending**
- [ ] **`notificationsEnabled`** (AdvancedSettings.tsx) — ⚠️ **Unify with above first**, then migrate — **Pending**
- [ ] **`fcm_token`** — Migrate to `user_devices.fcm_token` — **Pending**
- [ ] **`attendx_login_history`** — Migrate to `login_history` table — **Pending**
- [ ] **`attendx_backup_history`** — Migrate to `backup_history` table — **Pending**
- [ ] **`attendx_backup_reminder`** — Migrate to `user_preferences.backup_reminder_settings` — **Pending**
- [ ] **`legalAcceptedAt`** — Migrate to `user_profiles.legal_accepted_at` — **Pending**
- [ ] **`legalAcceptedVersion`** — Migrate to `user_profiles.legal_accepted_version` — **Pending**
- [ ] **`pinSkippedOnSetup`** — Migrate to `user_security.pin_skipped` — **Pending**
- [ ] **`currentSet`** — Migrate to `user_preferences.current_timetable_set` — **Pending**

### 🟢 Priority 4 — Low / Keep Client-Side

- [ ] **`gyroscopeDisabled`** — Migrate to `user_preferences.gyroscope_disabled` — **Pending**
- [ ] **`wa_challenges`** — ✅ **Keep client-side** — No action needed
- [ ] **`dismissedNotifications`** — ✅ **Keep client-side** — No action needed
- [ ] **`attendx_birthday_dismissed`** — ✅ **Keep client-side** — No action needed
- [ ] **`attendx_mark_sort`** — ✅ **Keep client-side** — No action needed
- [ ] **`lastCacheClean`** — ✅ **Keep client-side** — No action needed

### 🔧 Helper Functions / Indirect Dependencies

- [ ] **`useLocalStorage` hook** (`hooks/useLocalStorage.ts`) — Wrap with Supabase fallback pattern — **Pending**
- [ ] **`ls` object** (`utils/storage.ts`) — Replace with Supabase client calls — **Pending**
- [ ] **`storage.createBackup()`** — Update to pull from Supabase — **Pending**
- [ ] **`storage.restoreBackup()`** — Update to write to Supabase — **Pending**
- [ ] **`seedDemoData()`** (`utils/seedData.ts`) — Seed to Supabase in dev/demo mode — **Pending**
- [ ] **`backupRestore.ts`** full rewrite — Replace all `localStorage.*` calls — **Pending**
- [ ] **`AIChatbot.tsx`** — Replace all `localStorage.getItem()` with Supabase queries — **Pending**
- [ ] **`DevConsole.tsx`** — Update storage viewer to show Supabase data — **Pending**
- [ ] **`StorageUsage.tsx`** — Update metrics to reflect Supabase rather than localStorage — **Pending**
- [ ] **`loginHistory.ts`** `loadHistory()`/`saveHistory()` — Replace with Supabase calls — **Pending**
- [ ] **`facultyStorage.ts`** `load()`/`persist()` — Replace with Supabase calls — **Pending**
- [ ] **`backupHistory.ts`** `loadHistory()`/`saveHistory()` — Replace with Supabase calls — **Pending**

---

> [!NOTE]
> **No code has been modified.** This document is a read-only analysis report. All changes are Pending until explicitly approved.
