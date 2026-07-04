
**PROMPT 1 — Dashboard Popup Fix**

Fix notification and network status icon popups on Dashboard:
```ts
// PROBLEM: Popups open at bottom of screen, user cant see them
// FIX: Auto scroll to the element before opening popup

// Create a reusable scroll helper at top of Dashboard.tsx:
const scrollToAndOpen = (
  ref: React.RefObject<HTMLElement>,
  openFn: () => void
) => {
  ref.current?.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
  setTimeout(() => openFn(), 400);
};

// Add refs to these elements:
const notificationRef = useRef<HTMLDivElement>(null)
const networkStatusRef = useRef<HTMLDivElement>(null)

// Wrap notification icon with ref:
// <div ref={notificationRef}>notification icon</div>

// Wrap network status icon with ref:
// <div ref={networkStatusRef}>network icon</div>

// On notification icon tap:
// scrollToAndOpen(notificationRef, () => setShowNotificationPopup(true))

// On network status icon tap:
// scrollToAndOpen(networkStatusRef, () => setShowNetworkPopup(true))

// RULES:
// Only add refs and scrollToAndOpen calls
// Do not change popup content or design
// Do not touch any other dashboard logic
// Do not modify auth or session
```

---

**PROMPT 2 — Timetable Add Period Popup Fix**

```ts
// PROBLEM: Add period popup opens at bottom, not visible
// FIX: Auto scroll to add period button before opening

// Add this helper inside Timetable.tsx:
const scrollToAndOpen = (
  ref: React.RefObject<HTMLElement>,
  openFn: () => void
) => {
  ref.current?.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
  setTimeout(() => openFn(), 400);
};

// Add refs:
const addPeriodRef = useRef<HTMLDivElement>(null)
const addPeriodBtnRef = useRef<HTMLButtonElement>(null)

// Wrap the Add Period button with ref:
// <button ref={addPeriodBtnRef}>Add Period</button>

// On Add Period button tap change to:
// scrollToAndOpen(addPeriodBtnRef, () => setShowAddPeriod(true))

// RULES:
// Only add ref and scrollToAndOpen to add period button
// Do not change popup content or timetable logic
// Do not modify any other timetable functionality
```

---

**PROMPT 3 — Students + Faculty Popup Fix**

```ts
// PROBLEM: Add Student and Add Faculty popups open at bottom
// FIX: Auto scroll to button before opening popup

// Add this helper inside Students.tsx and Faculty.tsx:
const scrollToAndOpen = (
  ref: React.RefObject<HTMLElement>,
  openFn: () => void
) => {
  ref.current?.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
  setTimeout(() => openFn(), 400);
};

// STUDENTS PAGE:
// Add ref to Add Student button:
const addStudentBtnRef = useRef<HTMLButtonElement>(null)
// Change Add Student tap to:
// scrollToAndOpen(addStudentBtnRef, () => setShowAddStudent(true))
// Wrap button: <button ref={addStudentBtnRef}>Add Student</button>

// FACULTY PAGE:
// Add ref to Add Faculty button:
const addFacultyBtnRef = useRef<HTMLButtonElement>(null)
// Change Add Faculty tap to:
// scrollToAndOpen(addFacultyBtnRef, () => setShowAddFaculty(true))
// Wrap button: <button ref={addFacultyBtnRef}>Add Faculty</button>

// RULES:
// Apply same fix to both Students.tsx and Faculty.tsx
// Only add refs and scrollToAndOpen calls
// Do not change popup content or student/faculty data logic
// Do not modify any other functionality
```

---

**PROMPT 4 — Profile Edit Popup Fix**

```ts
// PROBLEM: Edit profile and all setting popups open at bottom
// FIX: Auto scroll to each setting card before opening popup

// Add this helper inside Profile.tsx:
const scrollToAndOpen = (
  ref: React.RefObject<HTMLElement>,
  openFn: () => void
) => {
  ref.current?.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
  setTimeout(() => openFn(), 400);
};

// Add refs to these cards:
const editProfileRef = useRef<HTMLDivElement>(null)
const changePasswordRef = useRef<HTMLDivElement>(null)
const changePinRef = useRef<HTMLDivElement>(null)
const changePatternRef = useRef<HTMLDivElement>(null)
const notificationRef = useRef<HTMLDivElement>(null)
const backupRef = useRef<HTMLDivElement>(null)
const timetableRef = useRef<HTMLDivElement>(null)

// Wrap each setting card with its ref:
// <div ref={editProfileRef}>Edit Profile card</div>
// <div ref={changePasswordRef}>Change Password card</div>
// etc.

// Change every setting card tap to use scrollToAndOpen:
// Edit Profile: scrollToAndOpen(editProfileRef, () => setShowModal("editProfile"))
// Change Password: scrollToAndOpen(changePasswordRef, () => setShowModal("changePassword"))
// Change PIN: scrollToAndOpen(changePinRef, () => setShowModal("changePIN"))
// Change Pattern: scrollToAndOpen(changePatternRef, () => setShowModal("changePattern"))
// Notifications: scrollToAndOpen(notificationRef, () => setShowModal("notifications"))
// Backup: scrollToAndOpen(backupRef, () => setShowModal("backup"))
// Timetable: scrollToAndOpen(timetableRef, () => setShowModal("editTimetable"))

// RULES:
// Only add refs and replace existing onClick with scrollToAndOpen
// Do not change any modal content
// Do not modify logout, session, or auth logic
// Do not break any existing functionality
```