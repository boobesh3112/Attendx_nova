
Claude finished the response

Diagnosed sorting instability and stale time-tracking bugs
Diagnosed sorting instability and stale time-tracking bugs
Now let's fix the actual bugs. I'll go through them one at a time.

Bug 1 — dayScholar/hosteller/defaulters/above90/below75 don't sort within their groups, they just filter+concat, so order inside each partition is arbitrary (whatever order students happened to be in).

Bug 2 — recentlyMarked is mislabeled: it only checks marked-vs-unmarked, not recency, because there's no mark-order tracking. I'll add real order tracking.

Bug 3 — isBreakTime is frozen at mount (useMemo with empty deps never recomputes), so the break-time banner and current period go stale if the tab stays open past a period boundary.


Rewrite sortStudents with a stable rollNo comparator, real recency tracking, and properly sorted filter groups
Rewrite sortStudents with a stable rollNo comparator, real recency tracking, and properly sorted filter groups
Now wire up markOrder state in the component, and fix the frozen isBreakTime/currentPeriod:


Add markOrder state to track real marking sequence, and a periodic tick to keep isBreakTime/currentPeriod live
Add markOrder state to track real marking sequence, and a periodic tick to keep isBreakTime/currentPeriod live
Now update filteredSorted to pass markOrder through, and clear markOrder correctly on unlock (so a fresh edit session tracks its own order):


Scrutinized sorting logic and identified potential type conversion vulnerabilities
Scrutinized sorting logic and identified potential type conversion vulnerabilities
Let's also check for type-safety bugs in the search/sort comparisons — registerNo/rollNo could be numbers in the data model, and calling .toLowerCase()/.localeCompare() on a number throws at runtime.


Edited 3 files, ran a command
Edited 3 files, ran a command
Also fixing nameAZ/nameZA the same way for consistency:


Guard name comparators against non-string values
Guard name comparators against non-string values
Now let's do a final sanity check of the whole file for leftover issues (unused vars, syntax):


Ran a command
Ran a command
All wired correctly.


Ran a command
Ran a command
Balanced. Copying final version to outputs:


Ran a command, read a file
Ran a command, read a file
Bugs fixed:

dayScholar / hosteller / defaulters / above90 / below75 — these used filter().concat() with no sort inside each group, so ordering within a group was arbitrary. Now each group is sorted by roll number (or by attendance % for the percentage-based filters, worst/best first).
recentlyMarked was mislabeled — it only distinguished marked-vs-unmarked, it never tracked actual recency. Added a markOrder state that records the real sequence a student was tapped, so this sort now genuinely shows most-recently-marked first.
isBreakTime was frozen at mount — useMemo(() => ..., []) computed it once and never again, so the "☕ Break time" banner and current-period card would silently go stale if the page stayed open across a period boundary. Added a 30s ticking interval so both recompute periodically.
Type-unsafe string calls — rollNo, registerNo/regNo, and name comparisons called .toLowerCase() / .localeCompare() directly on the field. If any of those come back as a number from your data layer (e.g. a numeric roll number), this throws at runtime. Wrapped all of them in String(...) first.
presentFirst / absentFirst / odFirst / leaveFirst — previously relied on JS's stable-sort guarantee to keep secondary order, which works but is fragile/unclear. Rewrote as explicit filter+sort-by-rollNo groups to match the pattern used everywhere else, so it's deterministic and easy to follow.
I left the defaulters/below75 duplication as-is since it's intentional (two labeled entry points to the same filter), not a bug.


Mark
Code · TSX 
tapping on mail button does not redirect me to mail app


Analyzed URL routing differences between messaging and mail protocols
Analyzed URL routing differences between messaging and mail protocols
Good catch on comparing against the working WhatsApp button. The WhatsApp handler uses a plain window.open(url, "_blank") on an https:// URL, but the mail button builds a <a> tag and calls .click() — and critically, mailto: is a custom URI scheme, not http(s). In a Capacitor WebView, target="_blank" / window.open() popup-style navigation is handled differently from a genuine location change, and WebViews generally only hand off custom schemes (mailto:, tel:, whatsapp:) to the OS on an actual navigation, not a synthetic anchor click. That's almost certainly why it's silently doing nothing.

Fix: use window.location.href for the mailto: case (a real navigation, which the WebView's shouldOverrideUrlLoading picks up and hands to the OS), and keep the simpler window.open pattern — that already works — for the Gmail web link.


Orchestrated timing sequence for PDF export and navigation
Orchestrated timing sequence for PDF export and navigation
One more refinement — triggering the PDF export and then immediately navigating away (window.location.href) in the same tick can interrupt the download before it finishes in some WebViews. Adding a small delay so the download completes first:


Edited a file, ran a command
Edited a file, ran a command
Clean, no dangling refs.


Ran a command, read a file
Ran a command, read a file
Root cause: the mail button built a hidden <a target="_blank"> and called .click(). That pattern works for https:// links (like the WhatsApp button) because it's essentially a popup/new-window open, which Capacitor's WebView knows how to hand off. But mailto: is a custom URI scheme — WebViews only forward those to the OS on a genuine navigation, not a synthetic anchor click, so it was silently going nowhere.

Fixed by:

Using window.location.href = mailtoUrl for the Mail App button (real navigation → OS intercepts it and opens the mail app), with a 200ms delay so it doesn't race the PDF download.
Keeping window.open(gmailUrl, "_blank") for Gmail Web, same pattern as your working WhatsApp button.
Also stopped percent-encoding the recipient address in the mailto: string (only subject/body should be encoded — the to address isn't a query param, and some Android mail apps mis-parse the %40 in place of @).
Test it on-device now — this should open the native mail app with tutorEmail prefilled.


Mark
Code · TSX 





Capsule Hub
Claude is AI and can make mistakes. Please double-check responses.


Mark · TSX
import { useState, useEffect, useMemo, useCallback, useRef, forwardRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CircleCheck as CheckCircle, Circle as XCircle, Briefcase, Coffee, MoveHorizontal as MoreHorizontal, Save, Lock, Clock as Unlock, MessageCircle, CircleAlert as AlertCircle, BookOpen, Clock, SlidersHorizontal, X, ArrowUpDown, Mail, FileSpreadsheet, FileText, Download } from "lucide-react";
import { AnimatedIcon } from "../components/AnimatedIcon";
import { toast } from "sonner";
import { storage } from "../utils/storage";
import { haptics } from "../utils/haptics";
import { sounds } from "../utils/sounds";
import { timetableEngine } from "../utils/timetable";
import { format } from "date-fns";
import { pushNotifications } from "../utils/pushNotifications";
import { activityLog } from "../utils/activityLog";
import { SuccessCheckmark } from "../components/SuccessCheckmark";
import { timeRange12h } from "../utils/timeFormat";
import { generateAttendanceReportEmail } from "../utils/emailReportGenerator";
import { exportDailyAttendanceCSV, exportDailyAttendancePDF, getReportMetadata } from "../utils/dailyReportExporter";
 
type AttendanceStatus = "present" | "absent" | "onduty" | "leave" | "other";
 
interface StudentAttendance {
  studentId: string;
  status: AttendanceStatus;
}
 
// ─── Sort options ─────────────────────────────────────────────────────────────
 
type SortKey =
  | "rollNo"
  | "nameAZ"
  | "nameZA"
  | "highestPct"
  | "lowestPct"
  | "presentFirst"
  | "absentFirst"
  | "odFirst"
  | "leaveFirst"
  | "dayScholar"
  | "hosteller"
  | "registerNo"
  | "recentlyMarked"
  | "notYetMarked"
  | "defaulters"
  | "above90"
  | "below75";
 
interface SortOption {
  key: SortKey;
  label: string;
  group: string;
}
 
const SORT_OPTIONS: SortOption[] = [
  { key: "rollNo",         label: "Roll Number",           group: "Default"       },
  { key: "nameAZ",         label: "Name A → Z",            group: "Name"          },
  { key: "nameZA",         label: "Name Z → A",            group: "Name"          },
  { key: "highestPct",     label: "Highest Attendance %",  group: "Attendance %"  },
  { key: "lowestPct",      label: "Lowest Attendance %",   group: "Attendance %"  },
  { key: "presentFirst",   label: "Present First",         group: "Status"        },
  { key: "absentFirst",    label: "Absent First",          group: "Status"        },
  { key: "odFirst",        label: "On Duty First",         group: "Status"        },
  { key: "leaveFirst",     label: "Leave First",           group: "Status"        },
  { key: "dayScholar",     label: "Day Scholar",           group: "Category"      },
  { key: "hosteller",      label: "Hosteller",             group: "Category"      },
  { key: "registerNo",     label: "Register Number",       group: "Category"      },
  { key: "recentlyMarked", label: "Recently Marked",       group: "Marking"       },
  { key: "notYetMarked",   label: "Not Yet Marked",        group: "Marking"       },
  { key: "defaulters",     label: "Defaulters (< 75%)",    group: "Filters"       },
  { key: "above90",        label: "Above 90%",             group: "Filters"       },
  { key: "below75",        label: "Below 75%",             group: "Filters"       },
];
 
const SORT_GROUPS = Array.from(new Set(SORT_OPTIONS.map(o => o.group)));
 
const SORT_PERSIST_KEY = "attendx_mark_sort";
 
// ─── helpers ──────────────────────────────────────────────────────────────────
 
function getStudentAttendancePct(studentId: string, allAttendance: Record<string, any>): number {
  let total = 0, present = 0;
  Object.values(allAttendance).forEach((day: any) => {
    if (Array.isArray(day?.records)) {
      const rec = day.records.find((r: any) => r.studentId === studentId);
      if (rec) { total++; if (rec.status === "present" || rec.status === "onduty") present++; }
    }
  });
  return total === 0 ? 100 : Math.round((present / total) * 100);
}
 
function byRollNo(a: any, b: any): number {
  return String(a.rollNo ?? "").localeCompare(String(b.rollNo ?? ""), undefined, { numeric: true });
}
 
function sortStudents(
  students: any[],
  sortKey: SortKey,
  attendance: Record<string, AttendanceStatus>,
  allAttendance: Record<string, any>,
  markOrder: string[] = []
): any[] {
  const arr = [...students];
  switch (sortKey) {
    case "rollNo":
      return arr.sort(byRollNo);
    case "nameAZ":
      return arr.sort((a, b) => String(a.name ?? "").localeCompare(String(b.name ?? "")));
    case "nameZA":
      return arr.sort((a, b) => String(b.name ?? "").localeCompare(String(a.name ?? "")));
    case "highestPct":
      return arr.sort((a, b) => getStudentAttendancePct(b.id, allAttendance) - getStudentAttendancePct(a.id, allAttendance) || byRollNo(a, b));
    case "lowestPct":
      return arr.sort((a, b) => getStudentAttendancePct(a.id, allAttendance) - getStudentAttendancePct(b.id, allAttendance) || byRollNo(a, b));
    case "presentFirst":
      return arr.filter(s => attendance[s.id] === "present").sort(byRollNo).concat(
             arr.filter(s => attendance[s.id] !== "present").sort(byRollNo));
    case "absentFirst":
      return arr.filter(s => attendance[s.id] === "absent").sort(byRollNo).concat(
             arr.filter(s => attendance[s.id] !== "absent").sort(byRollNo));
    case "odFirst":
      return arr.filter(s => attendance[s.id] === "onduty").sort(byRollNo).concat(
             arr.filter(s => attendance[s.id] !== "onduty").sort(byRollNo));
    case "leaveFirst":
      return arr.filter(s => attendance[s.id] === "leave").sort(byRollNo).concat(
             arr.filter(s => attendance[s.id] !== "leave").sort(byRollNo));
    case "dayScholar":
      return arr.filter(s => s.category === "Day Scholar" || !s.hosteller).sort(byRollNo).concat(
             arr.filter(s => s.category !== "Day Scholar" && s.hosteller).sort(byRollNo));
    case "hosteller":
      return arr.filter(s => s.hosteller || s.category === "Hosteller").sort(byRollNo).concat(
             arr.filter(s => !s.hosteller && s.category !== "Hosteller").sort(byRollNo));
    case "registerNo":
      return arr.sort((a, b) => String(a.registerNo ?? a.regNo ?? "").localeCompare(String(b.registerNo ?? b.regNo ?? ""), undefined, { numeric: true }));
    case "recentlyMarked": {
      // markOrder holds studentIds in the order they were marked this session, oldest → newest.
      const rank = (id: string) => markOrder.indexOf(id);
      return arr.sort((a, b) => {
        const ra = rank(a.id), rb = rank(b.id);
        if (ra === -1 && rb === -1) return byRollNo(a, b);
        if (ra === -1) return 1;  // unmarked go last
        if (rb === -1) return -1;
        return rb - ra; // most recently marked first
      });
    }
    case "notYetMarked":
      return arr.filter(s => !attendance[s.id]).sort(byRollNo).concat(
             arr.filter(s => !!attendance[s.id]).sort(byRollNo));
    case "defaulters":
    case "below75":
      return arr.filter(s => getStudentAttendancePct(s.id, allAttendance) < 75)
                .sort((a, b) => getStudentAttendancePct(a.id, allAttendance) - getStudentAttendancePct(b.id, allAttendance) || byRollNo(a, b))
                .concat(
             arr.filter(s => getStudentAttendancePct(s.id, allAttendance) >= 75)
                .sort((a, b) => getStudentAttendancePct(a.id, allAttendance) - getStudentAttendancePct(b.id, allAttendance) || byRollNo(a, b)));
    case "above90":
      return arr.filter(s => getStudentAttendancePct(s.id, allAttendance) >= 90)
                .sort((a, b) => getStudentAttendancePct(b.id, allAttendance) - getStudentAttendancePct(a.id, allAttendance) || byRollNo(a, b))
                .concat(
             arr.filter(s => getStudentAttendancePct(s.id, allAttendance) < 90)
                .sort((a, b) => getStudentAttendancePct(b.id, allAttendance) - getStudentAttendancePct(a.id, allAttendance) || byRollNo(a, b)));
    default:
      return arr;
  }
}
 
// ─── Main component ───────────────────────────────────────────────────────────
 
export function Mark() {
  const [students, setStudents]           = useState<any[]>([]);
  const [attendance, setAttendance]       = useState<Record<string, AttendanceStatus>>({});
  const [allAttendance, setAllAttendance] = useState<Record<string, any>>({});
  const [isLocked, setIsLocked]           = useState(false);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [sortKey, setSortKey]             = useState<SortKey>(() => (localStorage.getItem(SORT_PERSIST_KEY) as SortKey) || "rollNo");
  const [showSortSheet, setShowSortSheet] = useState(false);
  const [search, setSearch]               = useState("");
  const [markOrder, setMarkOrder]         = useState<string[]>([]);
  const [nowTick, setNowTick]             = useState(0);
 
  const today = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);
 
  useEffect(() => {
    const loadedStudents = storage.getStudents();
    setStudents(loadedStudents);
    const todayAttendance = storage.getAttendance(today);
    if (Array.isArray(todayAttendance.records)) {
      const map: Record<string, AttendanceStatus> = {};
      todayAttendance.records.forEach((r: StudentAttendance) => { map[r.studentId] = r.status; });
      setAttendance(map);
      setIsLocked(todayAttendance.locked || false);
      // Approximate initial mark order from the saved record order.
      setMarkOrder(todayAttendance.records.map((r: StudentAttendance) => r.studentId));
    }
    setAllAttendance(storage.getAttendance());
  }, [today]);
 
  // Keep "current period" / break-time status live instead of frozen at mount.
  useEffect(() => {
    const id = setInterval(() => setNowTick(t => t + 1), 30000);
    return () => clearInterval(id);
  }, []);
 
  const isBreakTime = useMemo(() => {
    const status = timetableEngine.getClassStatus();
    return status === "break" || status === "lunch";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowTick]);
 
  const currentPeriod = useMemo(() => timetableEngine.getCurrentPeriod(), [nowTick]);
 
  const shouldShowWhatsAppReminder = Object.keys(attendance).length > 0;
 
  const handleMarkAll = (status: AttendanceStatus) => {
    if (isLocked) { toast.error("Attendance is locked. Unlock to edit."); haptics.error(); sounds.playError(); return; }
    const newAttendance: Record<string, AttendanceStatus> = {};
    students.forEach(s => { newAttendance[s.id] = status; });
    setAttendance(newAttendance);
    setMarkOrder(students.map(s => s.id));
    haptics.success(); sounds.playSuccess();
    toast.success(`Marked all as ${status}`);
  };
 
  const handleMarkStudent = (studentId: string, status: AttendanceStatus) => {
    if (isLocked) { toast.error("Attendance is locked. Unlock to edit."); haptics.error(); sounds.playError(); return; }
    setAttendance(prev => ({ ...prev, [studentId]: status }));
    setMarkOrder(prev => [...prev.filter(id => id !== studentId), studentId]);
    haptics.light(); sounds.playClick();
  };
 
  const handleSaveAttendance = () => {
    if (Object.keys(attendance).length === 0) { toast.error("Please mark attendance for at least one student"); haptics.error(); sounds.playError(); return; }
    const records: StudentAttendance[] = Object.entries(attendance).map(([studentId, status]) => ({ studentId, status }));
    storage.saveAttendance(today, { records });
    setIsLocked(true);
    haptics.success(); sounds.playSuccess();
    toast.success("Attendance saved and locked successfully!");
    setShowSaveSuccess(true);
    const presentCount = records.filter(r => r.status === "present" || r.status === "onduty").length;
    activityLog.add("attendance_marked", `${presentCount}/${records.length} present on ${today}`);
    pushNotifications.notifyDailySummary(presentCount, records.length);
    const allA = storage.getAttendance();
    setAllAttendance(allA);
    storage.getStudents().forEach((student: { id: string; name: string }) => {
      let total = 0, present = 0;
      Object.values(allA).forEach((day: any) => {
        if (day?.records) {
          const rec = day.records.find((r: any) => r.studentId === student.id);
          if (rec) { total++; if (rec.status === "present" || rec.status === "onduty") present++; }
        }
      });
      if (total >= 5 && Math.round((present / total) * 100) < 75)
        pushNotifications.notifyLowAttendance(student.name, Math.round((present / total) * 100));
    });
  };
 
  const handleUnlock = () => {
    toast.info("Biometric authentication not available on web. Unlocking...");
    storage.unlockAttendance(today);
    setIsLocked(false);
    haptics.medium(); sounds.playClick();
    toast.success("Attendance unlocked for editing");
  };
 
  const handleWhatsApp = (business = false) => {
    const setupData = JSON.parse(localStorage.getItem("setupData") || "{}");
    const tutorPhone = setupData.tutorPhone?.replace(/\D/g, "") || "";
    if (!tutorPhone) { toast.error("Tutor phone number not set"); return; }
 
    const now = new Date();
    const hours = now.getHours();
    let greeting = hours < 12 ? "Good Morning" : hours < 17 ? "Good Afternoon" : "Good Evening";
    const absentStudents = students.filter(s => attendance[s.id] === "absent");
    const onDutyStudents = students.filter(s => attendance[s.id] === "onduty");
    let message = `${greeting} Sir/Ma'am,\n\nToday's absentees:\n\n`;
    if (absentStudents.length > 0) absentStudents.forEach((s, i) => { message += `${i + 1}. ${s.name} (${s.rollNo})\n`; });
    else message += "None\n";
    if (onDutyStudents.length > 0) { message += `\nOn Duty:\n\n`; onDutyStudents.forEach((s, i) => { message += `${i + 1}. ${s.name} (${s.rollNo})\n`; }); }
    message += `\nThank You`;
 
    const url = business
      ? `https://api.whatsapp.com/send?phone=${tutorPhone}&text=${encodeURIComponent(message)}`
      : `https://wa.me/${tutorPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
    haptics.medium(); sounds.playNotification();
  };
 
  const handleEmailReport = (provider: "mailto" | "gmail" = "mailto") => {
    if (Object.keys(attendance).length === 0) {
      toast.error("Please mark attendance for at least one student first.");
      haptics.error(); sounds.playError();
      return;
    }
 
    const setupData = JSON.parse(localStorage.getItem("setupData") || "{}");
    const user = storage.getUser() || {};
    const tutorEmail = setupData.tutorEmail || user.email || "";
    if (!tutorEmail) { toast.error("Tutor email not set"); return; }
 
    const now = new Date();
    const hours = now.getHours();
    let greeting = hours < 12 ? "Good Morning" : hours < 17 ? "Good Afternoon" : "Good Evening";
    const absentStudents = students.filter(s => attendance[s.id] === "absent");
    const onDutyStudents = students.filter(s => attendance[s.id] === "onduty");
 
    const className = setupData.className || [setupData.department, setupData.semester ? `Sem ${setupData.semester}` : "", setupData.section ? `Sec ${setupData.section}` : ""].filter(Boolean).join(" - ") || "Class";
    const formattedDate = format(new Date(today), "dd MMMM yyyy");
 
    const subject = `Daily Attendance Report - ${className} (${formattedDate})`;
 
    // Same message shape as the WhatsApp report
    let message = `${greeting} Sir/Ma'am,\n\nToday's absentees:\n\n`;
    if (absentStudents.length > 0) absentStudents.forEach((s, i) => { message += `${i + 1}. ${s.name} (${s.rollNo})\n`; });
    else message += "None\n";
    if (onDutyStudents.length > 0) { message += `\nOn Duty:\n\n`; onDutyStudents.forEach((s, i) => { message += `${i + 1}. ${s.name} (${s.rollNo})\n`; }); }
    message += `\nThank You`;
 
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(tutorEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    // Note: the recipient in a mailto: URI is scheme-specific-part, not a query
    // param — leave it un-encoded. Some Android mail apps mis-parse "%40" here.
    const mailtoUrl = `mailto:${tutorEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
 
    // mailto/Gmail-web links can't carry a file attachment — download the PDF
    // alongside so it's ready in Downloads for the user to attach manually.
    try {
      const meta = getReportMetadata();
      exportDailyAttendancePDF({ dateStr: today, students, attendanceMap: attendance, ...meta });
    } catch {
      // non-fatal — email still opens even if PDF export fails
    }
 
    if (provider === "gmail") {
      // https:// link — a popup/new-window open works fine (same as WhatsApp).
      window.open(gmailUrl, "_blank");
    } else {
      // mailto: is a custom URI scheme — WebViews only hand these off to the OS
      // on a real navigation, not a synthetic <a>.click()/window.open() popup.
      // Small delay so the PDF download (triggered above) isn't cut off by the navigation.
      setTimeout(() => { window.location.href = mailtoUrl; }, 200);
    }
 
    toast.success("Opening Email app... PDF downloaded — attach it before sending");
    haptics.medium();
    sounds.playNotification();
    activityLog.add("email_report_sent", `Daily attendance report opened for email`);
  };
 
  const handleExportCSV = () => {
    if (Object.keys(attendance).length === 0) {
      toast.error("Please mark attendance for at least one student first.");
      haptics.error(); sounds.playError();
      return;
    }
    const meta = getReportMetadata();
    exportDailyAttendanceCSV({
      dateStr: today,
      students,
      attendanceMap: attendance,
      ...meta,
    });
  };
 
  const handleExportPDF = () => {
    if (Object.keys(attendance).length === 0) {
      toast.error("Please mark attendance for at least one student first.");
      haptics.error(); sounds.playError();
      return;
    }
    const meta = getReportMetadata();
    exportDailyAttendancePDF({
      dateStr: today,
      students,
      attendanceMap: attendance,
      ...meta,
    });
  };
 
  // ── Sorted + filtered list ──────────────────────────────────────────────────
 
  const filteredSorted = useMemo(() => {
    const q = search.toLowerCase().trim();
    const base = q
      ? students.filter(s =>
          String(s.name ?? "").toLowerCase().includes(q) ||
          String(s.rollNo ?? "").toLowerCase().includes(q) ||
          String(s.registerNo ?? s.regNo ?? "").toLowerCase().includes(q)
        )
      : students;
    return sortStudents(base, sortKey, attendance, allAttendance, markOrder);
  }, [students, sortKey, attendance, allAttendance, search, markOrder]);
 
  const stats = useMemo(() => ({
    total:   students.length,
    marked:  Object.keys(attendance).length,
    present: Object.values(attendance).filter(s => s === "present").length,
    absent:  Object.values(attendance).filter(s => s === "absent").length,
    onduty:  Object.values(attendance).filter(s => s === "onduty").length,
    leave:   Object.values(attendance).filter(s => s === "leave").length,
  }), [students, attendance]);
 
  const activeSortLabel = SORT_OPTIONS.find(o => o.key === sortKey)?.label || "Roll Number";
 
  const handleSort = (key: SortKey) => {
    setSortKey(key);
    localStorage.setItem(SORT_PERSIST_KEY, key);
    setShowSortSheet(false);
    haptics.light();
  };
 
  if (students.length === 0) {
    return (
      <div className="min-h-screen p-4 space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-bold text-white mb-2">Mark Attendance</h1>
          <p className="text-white/70">Track student attendance for today</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-strong rounded-2xl p-6 text-center">
          <AnimatedIcon icon={AlertCircle} size={64} iconCls="text-yellow-400 mx-auto mb-4" anim="shake" />
          <h2 className="text-xl font-semibold text-white mb-2">No Students Added</h2>
          <p className="text-white/70">Please add students from the Students page to start marking attendance.</p>
        </motion.div>
      </div>
    );
  }
 
  return (
    <div className="min-h-screen p-4 space-y-4 pb-32">
      <SuccessCheckmark show={showSaveSuccess} onDone={() => setShowSaveSuccess(false)} message="Attendance Saved!" />
 
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-2xl font-bold text-white">Mark Attendance</h1>
          <motion.button whileTap={{ scale: 0.9 }} onClick={isLocked ? handleUnlock : handleSaveAttendance}
            className={`glass px-4 py-2 rounded-xl flex items-center gap-2 ${isLocked ? "text-yellow-400" : "text-green-400"}`}>
            {isLocked
              ? <AnimatedIcon icon={Lock} size={18} anim="scan" />
              : <AnimatedIcon icon={Save} size={18} anim="bounce" />}
            <span className="text-sm font-medium">{isLocked ? "Unlock" : "Save"}</span>
          </motion.button>
        </div>
        <p className="text-white/70">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
      </motion.div>
 
      {/* Current Period Info */}
      {currentPeriod && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="glass-strong rounded-2xl p-4" style={{ borderLeft: `4px solid ${currentPeriod.color || "#8b5cf6"}` }}>
          <div className="flex items-center gap-2 mb-3">
            <AnimatedIcon icon={BookOpen} size={20} iconCls="text-purple-400" anim="float" />
            <h3 className="text-sm font-semibold text-white">CURRENT PERIOD</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-white/60 text-xs mb-1">Subject</p>
              <p className="text-white font-semibold">{currentPeriod.subjectName}</p>
              <p className="text-white/60 text-xs">{currentPeriod.subjectCode}</p>
            </div>
            <div>
              <p className="text-white/60 text-xs mb-1">Faculty</p>
              <p className="text-white font-semibold">{currentPeriod.facultyName} {currentPeriod.facultyGender}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/10 text-white/70 text-xs">
            <Clock size={14} />
            <span>{timeRange12h(currentPeriod.startTime, currentPeriod.endTime)}</span>
            <span className="ml-auto">{currentPeriod.periodNumber}</span>
          </div>
        </motion.div>
      )}
 
      {/* Stats */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-strong rounded-2xl p-4">
        <div className="grid grid-cols-4 gap-2 text-center">
          <div><p className="text-white text-2xl font-bold">{stats.present}</p><p className="text-green-400 text-xs">Present</p></div>
          <div><p className="text-white text-2xl font-bold">{stats.absent}</p><p className="text-red-400 text-xs">Absent</p></div>
          <div><p className="text-white text-2xl font-bold">{stats.onduty}</p><p className="text-blue-400 text-xs">On Duty</p></div>
          <div><p className="text-white text-2xl font-bold">{stats.marked}/{stats.total}</p><p className="text-white/70 text-xs">Marked</p></div>
        </div>
      </motion.div>
 
      {/* Quick Actions */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="grid grid-cols-2 gap-3">
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          onClick={() => handleMarkAll("present")} disabled={isLocked}
          className="py-4 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white rounded-2xl font-semibold flex items-center justify-center gap-2 ripple shadow-lg">
          <AnimatedIcon icon={CheckCircle} size={20} anim="pulse" /> All Present
        </motion.button>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          onClick={() => handleMarkAll("absent")} disabled={isLocked}
          className="py-4 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded-2xl font-semibold flex items-center justify-center gap-2 ripple shadow-lg">
          <AnimatedIcon icon={XCircle} size={20} anim="shake" /> All Absent
        </motion.button>
      </motion.div>
 
      {/* Export Daily Report Bar */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="glass-strong rounded-2xl p-3 border border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 pl-1">
          <AnimatedIcon icon={Download} size={18} iconCls="text-indigo-400" anim="bounce" />
          <div>
            <p className="text-xs font-bold text-white">Daily Report Export</p>
            <p className="text-[10px] text-white/50">Save or share official records</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleExportCSV}
            className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <FileSpreadsheet size={14} />
            <span>CSV</span>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={handleExportPDF}
            className="px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <FileText size={14} />
            <span>PDF</span>
          </motion.button>
        </div>
      </motion.div>
 
      {/* Search + Sort bar */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="space-y-2">
        <div className="flex gap-2">
          <input
            type="search" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search student…"
            className="flex-1 glass px-4 py-2.5 rounded-xl text-white placeholder-white/30 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400/50"
          />
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => setShowSortSheet(true)}
            className="glass px-3 py-2.5 rounded-xl flex items-center gap-2 text-white/80 text-sm">
            <SlidersHorizontal size={16} />
          </motion.button>
        </div>
        {/* Active sort chip */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-300 text-xs font-medium">
            <ArrowUpDown size={11} /> {activeSortLabel}
          </span>
          {search && (
            <span className="text-white/40 text-xs">{filteredSorted.length} of {students.length} students</span>
          )}
        </div>
      </motion.div>
 
      {/* Students list */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-white">
          Students
          {filteredSorted.length !== students.length && (
            <span className="text-white/40 text-sm font-normal ml-2">({filteredSorted.length})</span>
          )}
        </h2>
        <AnimatePresence mode="popLayout">
          {filteredSorted.map((student, index) => (
            <StudentAttendanceCard
              key={student.id}
              student={student}
              status={attendance[student.id]}
              onMarkAttendance={(status) => handleMarkStudent(student.id, status)}
              isLocked={isLocked}
              index={index}
              pct={getStudentAttendancePct(student.id, allAttendance)}
            />
          ))}
        </AnimatePresence>
        {filteredSorted.length === 0 && search && (
          <div className="text-center py-8 text-white/50 text-sm">No students match "{search}"</div>
        )}
      </div>
 
      {/* WhatsApp / Email FAB */}
      <AnimatePresence>
        {shouldShowWhatsAppReminder && (
          <motion.div initial={{ scale: 0, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0, opacity: 0, y: 20 }}
            className="fixed bottom-24 right-4 z-50 flex flex-col items-end gap-2">
            {isBreakTime && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                className="bg-orange-500/90 backdrop-blur-sm text-white text-xs font-medium px-3 py-1.5 rounded-full shadow-lg">
                ☕ Break time — Send report!
              </motion.div>
            )}
            <SendReportMenu
              onWhatsApp={() => handleWhatsApp(false)}
              onEmail={(provider) => handleEmailReport(provider)}
            />
          </motion.div>
        )}
      </AnimatePresence>
 
      {/* Sort Bottom Sheet */}
      <AnimatePresence>
        {showSortSheet && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end"
            onClick={() => setShowSortSheet(false)}>
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 36 }}
              className="w-full glass-strong rounded-t-3xl p-5 max-h-[80vh] overflow-y-auto pb-safe"
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-white">Sort Students</h3>
                <button onClick={() => setShowSortSheet(false)} className="p-2 glass rounded-xl">
                  <X size={18} className="text-white/70" />
                </button>
              </div>
              {SORT_GROUPS.map(group => (
                <div key={group} className="mb-4">
                  <p className="text-white/40 text-xs uppercase tracking-wider mb-2 px-1">{group}</p>
                  <div className="space-y-1">
                    {SORT_OPTIONS.filter(o => o.group === group).map(option => (
                      <motion.button key={option.key} whileTap={{ scale: 0.98 }}
                        onClick={() => handleSort(option.key)}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left transition-all ${
                          sortKey === option.key
                            ? "bg-purple-500/25 border border-purple-400/40 text-white"
                            : "glass text-white/70 hover:text-white"
                        }`}>
                        <span className="text-sm font-medium">{option.label}</span>
                        {sortKey === option.key && (
                          <motion.div layoutId="sort-check" className="w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center">
                            <CheckCircle size={12} className="text-white" />
                          </motion.div>
                        )}
                      </motion.button>
                    ))}
                  </div>
                </div>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
 
// ─── SendReportMenu ───────────────────────────────────────────────────────────
 
function SendReportMenu({
  onWhatsApp,
  onEmail,
}: {
  onWhatsApp: () => void;
  onEmail: (provider: "mailto" | "gmail") => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative flex flex-col items-end gap-2">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            className="flex flex-col items-end gap-2"
          >
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                onWhatsApp();
                setOpen(false);
              }}
              className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2.5 rounded-2xl shadow-xl font-medium text-sm transition-all"
            >
              <AnimatedIcon icon={MessageCircle} size={16} anim="signal" /> WhatsApp
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                onEmail("mailto");
                setOpen(false);
              }}
              className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white px-4 py-2.5 rounded-2xl shadow-xl shadow-indigo-500/30 font-medium text-sm transition-all border border-indigo-400/30"
            >
              <AnimatedIcon icon={Mail} size={16} anim="signal" /> Mail App
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(!open)}
        className="w-14 h-14 bg-gradient-to-br from-indigo-500 via-purple-600 to-green-500 text-white rounded-full shadow-2xl shadow-indigo-500/40 flex items-center justify-center relative border border-white/20"
      >
        <motion.div animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.2 }}>
          <AnimatedIcon icon={MessageCircle} size={24} anim={open ? "none" : "signal"} />
        </motion.div>
        {!open && (
          <motion.div
            animate={{ scale: [1, 1.4, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2.5, repeat: Infinity }}
            className="absolute inset-0 rounded-full bg-indigo-400/40"
          />
        )}
      </motion.button>
    </div>
  );
}
 
// ─── StudentAttendanceCard ────────────────────────────────────────────────────
 
const StudentAttendanceCard = forwardRef<HTMLDivElement, {
  student: any;
  status: AttendanceStatus;
  onMarkAttendance: (status: AttendanceStatus) => void;
  isLocked: boolean;
  index: number;
  pct: number;
}>(function StudentAttendanceCard({
  student, status, onMarkAttendance, isLocked, index, pct
}, ref) {
  const [dragX, setDragX] = useState(0);
  const [flash, setFlash] = useState<"present" | "absent" | null>(null);
 
  const statusButtons: { status: AttendanceStatus; label: string; color: string; icon: any }[] = [
    { status: "present", label: "P",  color: "bg-green-500",  icon: CheckCircle    },
    { status: "absent",  label: "A",  color: "bg-red-500",    icon: XCircle        },
    { status: "onduty",  label: "OD", color: "bg-blue-500",   icon: Briefcase      },
    { status: "leave",   label: "L",  color: "bg-yellow-500", icon: Coffee         },
    { status: "other",   label: "O",  color: "bg-gray-500",   icon: MoreHorizontal },
  ];
 
  const mark = useCallback((s: AttendanceStatus) => {
    if (isLocked) return;
    onMarkAttendance(s);
    setFlash(s === "present" ? "present" : s === "absent" ? "absent" : null);
    setTimeout(() => setFlash(null), 500);
    haptics.light();
  }, [isLocked, onMarkAttendance]);
 
  const handleDragEnd = useCallback((_: unknown, info: any) => {
    const vel = info.velocity.x, off = info.offset.x;
    if ((off > 80 || vel > 500) && !isLocked) mark("present");
    else if ((off < -80 || vel < -500) && !isLocked) mark("absent");
    setDragX(0);
  }, [isLocked, mark]);
 
  const swipeColor = dragX > 30 ? "rgba(34,197,94,0.25)" : dragX < -30 ? "rgba(239,68,68,0.25)" : "transparent";
 
  const pctColor = pct >= 90 ? "text-green-400" : pct >= 75 ? "text-yellow-400" : "text-red-400";
 
  return (
    <motion.div ref={ref} layout
      initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-30px" }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="relative">
      <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none z-0">
        <motion.span animate={{ opacity: dragX > 40 ? 1 : 0 }} className="text-green-400 text-xs font-bold">✓ Present</motion.span>
      </div>
      <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none z-0">
        <motion.span animate={{ opacity: dragX < -40 ? 1 : 0 }} className="text-red-400 text-xs font-bold">✗ Absent</motion.span>
      </div>
 
      <motion.div drag={isLocked ? false : "x"} dragConstraints={{ left: -120, right: 120 }} dragElastic={0.2}
        onDrag={(_, info) => setDragX(info.offset.x)} onDragEnd={handleDragEnd}
        animate={{ x: 0 }} whileTap={!isLocked ? { scale: 0.99 } : {}}
        className="glass-strong rounded-2xl p-4 relative overflow-hidden cursor-grab active:cursor-grabbing z-10"
        style={{
          background: flash === "present" ? "rgba(34,197,94,0.15)" : flash === "absent" ? "rgba(239,68,68,0.15)" : undefined,
          transition: flash ? "background 0.3s" : undefined,
        }}>
        <motion.div className="absolute inset-0 pointer-events-none rounded-2xl" animate={{ background: swipeColor }} transition={{ duration: 0.1 }} />
 
        <div className="flex items-center gap-3 mb-3 relative z-10">
          <motion.div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold"
            whileHover={{ scale: 1.08, rotate: 3 }}>
            {student.name?.charAt(0) || "?"}
          </motion.div>
          <div className="flex-1">
            <h3 className="text-white font-semibold">{student.name}</h3>
            <p className="text-white/60 text-sm">Roll No: {student.rollNo}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className={`text-xs font-bold ${pctColor}`}>{pct}%</span>
            {!isLocked && <span className="text-white/20 text-xs">⟵ swipe ⟶</span>}
          </div>
        </div>
 
        <div className="grid grid-cols-5 gap-2 relative z-10">
          {statusButtons.map(({ status: btnStatus, label, color, icon: Icon }) => (
            <motion.button key={btnStatus} whileHover={{ scale: isLocked ? 1 : 1.06 }} whileTap={{ scale: isLocked ? 1 : 0.9 }}
              onClick={() => mark(btnStatus)} disabled={isLocked}
              className={`py-3 rounded-xl font-bold text-white transition-all ${status === btnStatus ? color : "bg-white/10"} ${isLocked ? "opacity-50 cursor-not-allowed" : ""}`}>
              <div className="flex flex-col items-center gap-1">
                <AnimatedIcon icon={Icon} size={16} anim={status === btnStatus ? "pulse" : "breathe"} active={status === btnStatus} />
                <span className="text-xs">{label}</span>
              </div>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
});
 
