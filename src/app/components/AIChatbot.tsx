import { useState, useRef, useEffect, useCallback, lazy, Suspense, startTransition } from "react";
import { StrandsLoader, TypingDots } from "./StrandsLoader";
import { motion, AnimatePresence } from "motion/react";
import { useApp } from "../context/AppContext";

const MoltenMetal = lazy(() => import("./MoltenMetal"));
const LightPillar = lazy(() => import("./LightPillar"));
const LiquidEther = lazy(() => import("./LiquidEther"));
import {
  X, Send, Bot, Sparkles,
  Users, BarChart3, Clock, AlertTriangle, ChevronRight, Trash2, Lightbulb
} from "lucide-react";
import { AnimatedIcon } from "./AnimatedIcon";
import { useNavigate } from "react-router";
import { storage } from "../utils/storage";
import { facultyStorage } from "../utils/facultyStorage";
import { timetableEngine } from "../utils/timetable";
import { holidayManager, holidayService } from "../utils/holidays";
import { getDefaultHolidaysForYear } from "../data/defaultHolidays";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import { format } from "date-fns";
import { analyzeIntent, generateResponse } from "../utils/ai/nlp";

interface Message {
  id: string;
  role: "user" | "bot";
  text: string;
  timestamp: Date;
  actions?: { label: string; fn?: () => void }[];
  insights?: string[];
  isNew?: boolean;
}

const SUGGESTED_PROMPTS = [
  "Show absentees today",
  "Mark all present today",
  "Upcoming holidays",
  "Change college name",
  "How many classes to reach 75%?",
  "Rahul attendance percentage",
];

// ─── Build rich app context ───────────────────────────────────────────────────

function buildAppContext(): string {
  try {
    const user      = JSON.parse(localStorage.getItem("user")      ?? "{}");
    const setupData = JSON.parse(localStorage.getItem("setupData") ?? "{}");
    const students  = storage.getStudents();
    const facultyList = facultyStorage.getAll();
    const records   = JSON.parse(localStorage.getItem("attendanceRecords") ?? "{}");
    const today     = format(new Date(), "yyyy-MM-dd");
    const todayName = format(new Date(), "EEEE");

    const todayRecord   = records[today] ?? {};

    // Build exhaustive student roster with full contact details & attendance stats
    const studentRoster = students.map((s: any) => {
      const allDays = Object.values(records) as Record<string, string>[];
      const total   = allDays.filter((d) => d[s.id] !== undefined).length;
      const present = allDays.filter((d) => d[s.id] === "present").length;
      const pct     = total > 0 ? Math.round((present / total) * 100) : 0;
      const todayStatus = todayRecord[s.id] ? todayRecord[s.id] : "Not marked";

      return {
        id: s.id,
        name: s.name,
        rollNo: s.rollNo || "N/A",
        regNo: s.regNo || "N/A",
        phone: s.phone || "Not provided",
        email: s.email || "Not provided",
        parentPhone: s.parentPhone || s.parentContact || "N/A",
        parentName: s.parentName || "N/A",
        hostelStatus: s.hostelStatus || "Day Scholar",
        todayStatus,
        attendancePct: pct,
        presentDays: present,
        totalDays: total,
      };
    });

    const presentStudents = studentRoster.filter((s) => s.todayStatus === "present");
    const absentStudents  = studentRoster.filter((s) => s.todayStatus === "absent");
    const unmarkedCount   = studentRoster.filter((s) => s.todayStatus === "Not marked").length;

    const lowAttendance = studentRoster.filter((s) => s.attendancePct < 75);
    const topPerformers = [...studentRoster].sort((a, b) => b.attendancePct - a.attendancePct).slice(0, 5);

    const overallPct = studentRoster.length > 0
      ? Math.round(studentRoster.reduce((sum, s) => sum + s.attendancePct, 0) / studentRoster.length)
      : 0;

    const studentListFormatted = studentRoster.length > 0
      ? studentRoster.map((s) =>
          `• [Roll ${s.rollNo}] ${s.name} (Reg: ${s.regNo}) | Phone: ${s.phone} | Email: ${s.email} | Parent Contact: ${s.parentPhone} | Status: ${s.hostelStatus} | Today: ${s.todayStatus} | Overall: ${s.attendancePct}% (${s.presentDays}/${s.totalDays} days)`
        ).join("\n")
      : "No students enrolled yet.";

    const absenteesFormatted = absentStudents.length > 0
      ? absentStudents.map((s) =>
          `• ${s.name} (Roll: ${s.rollNo}) | Phone: ${s.phone} | Email: ${s.email} | Parent Contact: ${s.parentPhone}`
        ).join("\n")
      : "None today.";

    const facultyFormatted = facultyList.length > 0
      ? facultyList.map((f) =>
          `• ${f.title} ${f.name} (${f.designation}, ${f.department}) | Phone: ${f.phone || "N/A"} | Email: ${f.email || "N/A"} | Subjects: ${f.subjects.join(", ") || "None"}${f.isClassAdvisor ? " [Class Advisor]" : ""}`
        ).join("\n")
      : "No faculty members listed.";

    const recentDates   = Object.keys(records).sort().slice(-7);
    const recentSummary = recentDates.map((date) => {
      const rec     = records[date] ?? {};
      const present = students.filter((s: any) => rec[s.id] === "present").length;
      return `${date}: ${present}/${students.length} present`;
    }).join(", ");

    let timetableInfo = "Not configured";
    try {
      const tt      = timetableEngine.getTodaySchedule?.() ?? [];
      const current = timetableEngine.getCurrentPeriod?.();
      const next    = timetableEngine.getNextPeriod?.();
      if (tt.length > 0) {
        timetableInfo = `Today (${todayName}): ${tt.map((p: any) => `${p.startTime} ${p.subjectName}`).join(", ")}`;
        if (current) timetableInfo += `. Current: ${current.subjectName} (${current.startTime}-${current.endTime})`;
        if (next)    timetableInfo += `. Next: ${next.subjectName} at ${next.startTime}`;
      }
    } catch {}

    const currentYear = new Date().getFullYear();
    const todayDateStr = format(new Date(), "yyyy-MM-dd");
    const cachedHolidays = holidayManager.getAll();
    const defaultHolidays = getDefaultHolidaysForYear(currentYear);
    const hList = cachedHolidays.length > 0 ? cachedHolidays : defaultHolidays;
    const upcomingHolidays = hList
      .filter((h) => h.date && h.date >= todayDateStr && h.type !== "WEEKLY_OFF")
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 6)
      .map((h) => `${h.date} (${format(new Date(h.date), "EEE")}): ${h.name} [${h.state === "TN" ? "TN State" : "Public"}]`)
      .join(", ");

    return `
=== AttendX Live System Data ===
Date: ${format(new Date(), "EEEE, MMMM d, yyyy")}
Time: ${format(new Date(), "hh:mm a")}

=== Class & Contact Info ===
CR (Class Representative): ${user.name ?? "Unknown"} (${user.phone ?? "No phone"}, ${user.email ?? "No email"})
College: ${setupData.collegeName ?? "Unknown"}
Department: ${setupData.department ?? "Unknown"}
Branch: ${setupData.branch ?? "Unknown"}
Class: ${setupData.className ?? "Unknown"}
Semester: ${setupData.semester ?? "Unknown"}
Section: ${setupData.section ?? "Unknown"}
Tutor: ${setupData.tutorName ?? "Unknown"} (${setupData.tutorPhone ?? "No phone"}, ${setupData.tutorEmail ?? "No email"})

=== Today's Attendance Overview ===
Total Strength: ${studentRoster.length}
Present Today: ${presentStudents.length}
Absent Today: ${absentStudents.length}
Not Marked Today: ${unmarkedCount}
Today's Rate: ${studentRoster.length > 0 ? Math.round((presentStudents.length / studentRoster.length) * 100) : 0}%

=== Absentees Today with Phone Numbers ===
${absenteesFormatted}

=== Full Student Roster & Contact Directory (${studentRoster.length} Students) ===
${studentListFormatted}

=== Faculty Directory ===
${facultyFormatted}

=== Statistics & Performance ===
Class Average Attendance: ${overallPct}%
Students below 75%: ${lowAttendance.map((s) => `${s.name} (${s.attendancePct}%)`).join(", ") || "None"}
Top Performers: ${topPerformers.map((s) => `${s.name} (${s.attendancePct}%)`).join(", ") || "None"}

=== Upcoming Holidays ===
${upcomingHolidays || "No upcoming holidays scheduled."}

=== Recent History (Last 7 Days) ===
${recentSummary || "No history logged yet"}

=== Timetable Schedule ===
${timetableInfo}

=== Navigation Routes ===
Dashboard: /app | Mark Attendance: /app/mark | Students: /app/students | Timetable: /app/timetable | Profile: /app/profile | Analytics: /app/analytics | Faculty: /app/faculty | Holidays: /app/holidays
    `.trim();
  } catch {
    return "App context temporarily unavailable.";
  }
}

// ─── Modular Chatbot Handlers ──────────────────────────────────────────────────

function handleMarkAttendanceCommand(userMessage: string): { text: string; marked: boolean } {
  const q = userMessage.toLowerCase().trim();
  const isMarkIntent = q.match(/\b(mark|record|take|set|flag|put)\b.*(present|absent|attendance)/i);

  if (!isMarkIntent) return { text: "", marked: false };

  const students = storage.getStudents();
  if (students.length === 0) {
    return { text: "⚠️ No students enrolled in class yet to mark attendance.", marked: true };
  }

  const today = format(new Date(), "yyyy-MM-dd");
  const todayRecord = storage.getAttendance(today) || {};

  if (q.match(/mark\s+(?:all|everyone|whole class|all students)\s+present/i) || q.match(/mark\s+present\s+(?:all|everyone)/i)) {
    students.forEach((s: any) => { todayRecord[s.id] = "present"; });
    storage.saveAttendance(today, todayRecord);
    window.dispatchEvent(new CustomEvent("attendance-updated"));
    window.dispatchEvent(new Event("storage"));
    sounds.playSuccess?.();
    haptics.medium?.();

    return {
      text: `✅ **Attendance Marked for Entire Class!**\n\n• Date: **${format(new Date(), "EEEE, MMMM d, yyyy")}**\n• Status: **All ${students.length} students marked Present** 🎉\n• Present Count: **${students.length} / ${students.length} (100%)**`,
      marked: true,
    };
  }

  if (q.match(/mark\s+(?:all|everyone|whole class|all students)\s+absent/i) || q.match(/mark\s+absent\s+(?:all|everyone)/i)) {
    students.forEach((s: any) => { todayRecord[s.id] = "absent"; });
    storage.saveAttendance(today, todayRecord);
    window.dispatchEvent(new CustomEvent("attendance-updated"));
    window.dispatchEvent(new Event("storage"));
    sounds.playSuccess?.();
    haptics.medium?.();

    return {
      text: `❌ **Attendance Marked for Entire Class!**\n\n• Date: **${format(new Date(), "EEEE, MMMM d, yyyy")}**\n• Status: **All ${students.length} students marked Absent**`,
      marked: true,
    };
  }

  const isAbsentStatus = q.includes("absent") || q.includes("missing") || q.includes("bunk");
  const statusToSet = isAbsentStatus ? "absent" : "present";

  const matchedStudents = students.filter((s: any) => {
    const nameMatch = s.name.toLowerCase().split(" ").some((part: string) => part.length >= 2 && q.includes(part));
    const rollMatch = s.rollNo && q.match(new RegExp(`\\broll\\s*#?\\s*${s.rollNo}\\b`, "i"));
    const numMatch = s.rollNo && q.split(/\s+/).some((w) => w === String(s.rollNo));
    return nameMatch || rollMatch || numMatch;
  });

  if (matchedStudents.length > 0) {
    matchedStudents.forEach((s: any) => {
      todayRecord[s.id] = statusToSet;
    });

    storage.saveAttendance(today, todayRecord);
    window.dispatchEvent(new CustomEvent("attendance-updated"));
    window.dispatchEvent(new Event("storage"));
    sounds.playSuccess?.();
    haptics.medium?.();

    const presentCount = students.filter((s: any) => todayRecord[s.id] === "present").length;
    const namesFormatted = matchedStudents.map((s: any) => `**${s.name}** (Roll: ${s.rollNo || "N/A"})`).join(", ");

    return {
      text: `${statusToSet === "present" ? "✅" : "❌"} **Attendance Marked Successfully!**\n\n• Student(s): ${namesFormatted}\n• Status Today (${today}): **${statusToSet === "present" ? "Present ✅" : "Absent ❌"}**\n• Class Present Today: **${presentCount} / ${students.length}**`,
      marked: true,
    };
  }

  return { text: "", marked: false };
}

function handleSettingsUpdateCommand(userQuery: string): { text: string; updated: boolean } {
  const q = userQuery.toLowerCase().trim();
  const isSettingIntent = q.match(/\b(change|update|set|modify|switch|enable|toggle)\b.*(college|department|branch|class|semester|section|tutor|name|email|theme|dark|light)/i);

  if (!isSettingIntent) return { text: "", updated: false };

  const setupData = JSON.parse(localStorage.getItem("setupData") ?? "{}");
  const user = JSON.parse(localStorage.getItem("user") ?? "{}");

  const extractVal = (pattern: RegExp): string | null => {
    const match = userQuery.match(pattern);
    return match && match[1] ? match[1].trim() : null;
  };

  let fieldName = "";
  let newValue = "";

  if (q.includes("college")) {
    const val = extractVal(/(?:college|college name)\s+(?:to|as|=|is)\s+(.+)$/i);
    if (val) {
      setupData.collegeName = val;
      fieldName = "College Name";
      newValue = val;
    }
  } else if (q.includes("department") || q.includes("dept")) {
    const val = extractVal(/(?:department|dept)\s+(?:to|as|=|is)\s+(.+)$/i);
    if (val) {
      setupData.department = val;
      fieldName = "Department";
      newValue = val;
    }
  } else if (q.includes("branch")) {
    const val = extractVal(/branch\s+(?:to|as|=|is)\s+(.+)$/i);
    if (val) {
      setupData.branch = val;
      fieldName = "Branch";
      newValue = val;
    }
  } else if (q.includes("class name") || q.match(/\bclass\s+(?:to|as|=|is)\b/i)) {
    const val = extractVal(/class\s+(?:name\s+)?(?:to|as|=|is)\s+(.+)$/i);
    if (val) {
      setupData.className = val;
      fieldName = "Class Name";
      newValue = val;
    }
  } else if (q.includes("semester") || q.includes("sem")) {
    const val = extractVal(/(?:semester|sem)\s+(?:to|as|=|is)\s+(.+)$/i);
    if (val) {
      const num = parseInt(val.replace(/\D/g, ""), 10);
      setupData.semester = num ? String(num) : val;
      fieldName = "Semester";
      newValue = setupData.semester;
    }
  } else if (q.includes("section") || q.includes("sec")) {
    const val = extractVal(/(?:section|sec)\s+(?:to|as|=|is)\s+(.+)$/i);
    if (val) {
      setupData.section = val.toUpperCase();
      fieldName = "Section";
      newValue = setupData.section;
    }
  } else if (q.includes("tutor")) {
    if (q.includes("phone") || q.includes("number") || q.includes("contact")) {
      const val = extractVal(/tutor\s+(?:phone|number|contact)\s+(?:to|as|=|is)\s+(.+)$/i);
      if (val) {
        setupData.tutorPhone = val;
        fieldName = "Tutor Phone";
        newValue = val;
      }
    } else if (q.includes("email")) {
      const val = extractVal(/tutor\s+email\s+(?:to|as|=|is)\s+(.+)$/i);
      if (val) {
        setupData.tutorEmail = val;
        fieldName = "Tutor Email";
        newValue = val;
      }
    } else {
      const val = extractVal(/tutor\s+(?:name\s+)?(?:to|as|=|is)\s+(.+)$/i);
      if (val) {
        setupData.tutorName = val;
        fieldName = "Tutor Name";
        newValue = val;
      }
    }
  } else if (q.includes("my name") || q.includes("user name") || q.includes("cr name")) {
    const val = extractVal(/(?:my name|user name|cr name)\s+(?:to|as|=|is)\s+(.+)$/i);
    if (val) {
      user.name = val;
      setupData.name = val;
      fieldName = "Class Representative Name";
      newValue = val;
    }
  } else if (q.match(/\b(my email|user email|email)\s+(?:to|as|=|is)\b/i)) {
    const val = extractVal(/(?:email|my email)\s+(?:to|as|=|is)\s+(.+)$/i);
    if (val) {
      user.email = val;
      setupData.email = val;
      fieldName = "Email Address";
      newValue = val;
    }
  } else if (q.includes("theme") || q.includes("dark mode") || q.includes("light mode")) {
    const mode = (q.includes("dark") || q.includes("night")) ? "dark" : "light";
    localStorage.setItem("app-theme-mode", mode);
    window.dispatchEvent(new CustomEvent("theme-changed", { detail: mode }));
    window.dispatchEvent(new Event("storage"));
    sounds.playSuccess?.();
    haptics.medium?.();
    return {
      text: `🎨 **App Theme Changed!**\n\n• Theme set to **${mode === "dark" ? "Dark Mode 🌙" : "Light Mode ☀️"}**\n• All app views updated instantly.`,
      updated: true,
    };
  }

  if (fieldName && newValue) {
    localStorage.setItem("setupData", JSON.stringify(setupData));
    localStorage.setItem("user", JSON.stringify(user));
    window.dispatchEvent(new CustomEvent("setup-updated"));
    window.dispatchEvent(new CustomEvent("user-updated"));
    window.dispatchEvent(new Event("storage"));
    sounds.playSuccess?.();
    haptics.medium?.();

    return {
      text: `⚙️ **Setting Updated Successfully!**\n\n• Field: **${fieldName}**\n• New Value: **"${newValue}"**\n\nYour app profile, headers, and exports have been updated in real-time.`,
      updated: true,
    };
  }

  return { text: "", updated: false };
}

function handleAttendancePercentageAndTargets(userQuery: string): string | null {
  const q = userQuery.toLowerCase().trim();
  const isPctQuery = q.match(/attendance percentage|attendance %|percentage|percent|pct|target|reach|how many.*class|bunk|miss.*class|skip.*class|what if/i);

  if (!isPctQuery) return null;

  const students = storage.getStudents();
  const records = JSON.parse(localStorage.getItem("attendanceRecords") ?? "{}");
  const allDays = Object.values(records) as Record<string, string>[];

  if (students.length === 0) {
    return "⚠️ No students enrolled yet in class to analyze attendance percentage.";
  }

  const targetMatch = q.match(/\b(75|80|85|90|95|60|70)\b/);
  const targetPct = targetMatch ? parseInt(targetMatch[1], 10) : 75;

  const missMatch = q.match(/(?:miss|bunk|skip|absent for)\s+(\d+)\s+(?:class|period|day)s?/i) || q.match(/if i (?:miss|bunk|skip)\s+(\d+)/i);
  const missClasses = missMatch ? parseInt(missMatch[1], 10) : null;

  const attendMatch = q.match(/(?:attend|present for)\s+(\d+)\s+(?:class|period|day)s?/i);
  const attendClasses = attendMatch ? parseInt(attendMatch[1], 10) : null;

  const studentMatch = students.find((s: any) =>
    s.name.toLowerCase().split(" ").some((part: string) => part.length >= 2 && q.includes(part)) ||
    (s.rollNo && (q.includes(`roll ${s.rollNo}`) || q.includes(`roll #${s.rollNo}`) || q.replace(/\D/g, "") === String(s.rollNo)))
  );

  if (studentMatch) {
    const total = allDays.filter((d) => d[studentMatch.id] !== undefined).length;
    const present = allDays.filter((d) => d[studentMatch.id] === "present").length;
    const currentPct = total > 0 ? Math.round((present / total) * 100) : 0;

    let resText = `📊 **Attendance Percentage Analysis for ${studentMatch.name}**\n`;
    resText += `• Roll No: **${studentMatch.rollNo || "N/A"}**\n`;
    resText += `• Present Days: **${present} / ${total} days**\n`;
    resText += `• Current Rate: **${currentPct}%** ${currentPct >= 75 ? "✅ (Above 75%)" : "⚠️ (Below 75%)"}\n\n`;

    if (missClasses !== null) {
      const newTotal = total + missClasses;
      const newPct = newTotal > 0 ? Math.floor((present / newTotal) * 100) : 0;
      resText += `🔮 **What-If Calculation (Missing ${missClasses} classes)**:\n`;
      resText += `• Total Classes: ${total} → ${newTotal}\n`;
      resText += `• Attendance Rate: **${currentPct}% → ${newPct}%** ${newPct >= 75 ? "✅" : "⚠️ Warning!"}\n\n`;
    }

    if (attendClasses !== null) {
      const newTotal = total + attendClasses;
      const newPresent = present + attendClasses;
      const newPct = newTotal > 0 ? Math.floor((newPresent / newTotal) * 100) : 0;
      resText += `📈 **What-If Calculation (Attending next ${attendClasses} classes)**:\n`;
      resText += `• Total Classes: ${total} → ${newTotal}\n`;
      resText += `• Attendance Rate: **${currentPct}% → ${newPct}%** 🎉\n\n`;
    }

    if (currentPct < targetPct) {
      const needed = Math.ceil((targetPct * total - 100 * present) / (100 - targetPct));
      resText += `🎯 **Target ${targetPct}% Calculator**:\n`;
      resText += `• Must attend the next **${needed > 0 ? needed : 1} consecutive classes** without missing any to reach **${targetPct}%**.`;
    } else {
      const canMiss = Math.floor((100 * present - targetPct * total) / targetPct);
      resText += `🛡️ **Safety Margin for ${targetPct}%**:\n`;
      resText += `• Can safely miss **${canMiss >= 0 ? canMiss : 0} consecutive classes** and stay above **${targetPct}%**.`;
    }

    return resText;
  }

  const studentStats = students.map((s: any) => {
    const total = allDays.filter((d) => d[s.id] !== undefined).length;
    const present = allDays.filter((d) => d[s.id] === "present").length;
    const pct = total > 0 ? Math.round((present / total) * 100) : 0;
    return { name: s.name, rollNo: s.rollNo, total, present, pct };
  });

  const avgPct = studentStats.length > 0
    ? Math.round(studentStats.reduce((sum, s) => sum + s.pct, 0) / studentStats.length)
    : 0;

  let resText = `📊 **Class Overall Attendance Percentage & Target Calculator**\n\n`;
  resText += `• Class Average: **${avgPct}%**\n`;
  resText += `• Total Enrolled: **${students.length} students**\n`;
  resText += `• Total Recorded Days: **${allDays.length} sessions**\n`;
  resText += `• Below 75% Threshold: **${studentStats.filter((s) => s.pct < 75).length} students**\n\n`;

  resText += `💡 *Tip: Specify a student name or roll number (e.g. "Rahul attendance percentage" or "How many classes does roll 12 need for 80%?") for personalized what-if calculations.*`;
  return resText;
}

function handleHolidayQuery(userQuery: string): string | null {
  const q = userQuery.toLowerCase().trim();
  const isHolidayIntent = q.match(/\b(holiday|holidays|vacation|leave|festival|off day|off days)\b/i);

  if (!isHolidayIntent) return null;

  const currentYear = new Date().getFullYear();
  const todayDate = new Date();
  const todayStr = format(todayDate, "yyyy-MM-dd");

  const cachedList = holidayManager.getAll();
  const defaults = getDefaultHolidaysForYear(currentYear);
  const allHolidays = cachedList.length > 0 ? cachedList : defaults;

  const futureHolidays = allHolidays.filter((h) => h.date && h.date >= todayStr && h.type !== "WEEKLY_OFF");
  futureHolidays.sort((a, b) => a.date.localeCompare(b.date));

  if (q.includes("tomorrow")) {
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrowStr = format(tomorrowDate, "yyyy-MM-dd");

    const matched = holidayService.isHolidayDate(tomorrowStr, allHolidays);
    if (matched) {
      return `🎉 **Yes! Tomorrow (${format(tomorrowDate, "EEEE, MMM d")}) is a Holiday!**\n\n• Holiday Name: **${matched.name}**\n• Type: ${matched.note || matched.type}\n• Enjoy your day off! 🌴`;
    } else {
      return `📅 **Tomorrow (${format(tomorrowDate, "EEEE, MMM d")}) is a regular working day.**\n\nNext upcoming holiday: **${futureHolidays[0]?.name || "None scheduled"}** on **${futureHolidays[0]?.date || "N/A"}**.`;
    }
  }

  const matchedHoliday = allHolidays.find((h) =>
    q.includes(h.name.toLowerCase()) ||
    (h.localName && q.includes(h.localName.toLowerCase()))
  );

  if (matchedHoliday) {
    const hDate = new Date(matchedHoliday.date);
    const diffTime = hDate.getTime() - todayDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const countdown = diffDays === 0 ? "Today! 🎉" : diffDays === 1 ? "Tomorrow! ⚡" : diffDays > 0 ? `In ${diffDays} days ⏳` : "Passed this year";

    return `🗓️ **Holiday Details: ${matchedHoliday.name}**\n\n• Date: **${format(hDate, "EEEE, MMMM d, yyyy")}**\n• Type: **${matchedHoliday.note || matchedHoliday.type}**\n• Region: **${matchedHoliday.state === "TN" ? "Tamil Nadu Regional" : "National / All"}**\n• Countdown: **${countdown}**`;
  }

  if (futureHolidays.length === 0) {
    return `🌴 **No upcoming holidays remaining for ${currentYear}.**`;
  }

  const topUpcoming = futureHolidays.slice(0, 6);
  const formattedList = topUpcoming.map((h) => {
    const hDate = new Date(h.date);
    const diffTime = hDate.getTime() - todayDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const badge = diffDays === 0 ? "🔥 Today!" : diffDays === 1 ? "⚡ Tomorrow!" : `⏳ In ${diffDays} days`;
    const typeLabel = h.state === "TN" ? "📍 TN Regional" : "🇮🇳 National Public";

    return `• **${h.name}** — **${format(hDate, "MMM d, yyyy")}** (${format(hDate, "EEEE")})\n  ${typeLabel} | ${badge}`;
  }).join("\n\n");

  return `🎉 **Upcoming Holidays & Offs (${futureHolidays.length} Total)**:\n\n${formattedList}\n\n💡 *Navigate to /app/holidays for full holiday calendar.*`;
}

// ─── Smart local NLP fallback ─────────────────────────────────────────────────
// Answers directly from local storage & faculty data when offline or as instant fallback

function localAnswer(userMessage: string): string {
  const q        = userMessage.toLowerCase().trim();

  // 1. Mark Attendance Command
  const markRes = handleMarkAttendanceCommand(userMessage);
  if (markRes.marked) return markRes.text;

  // 2. Settings Update Command
  const settingsRes = handleSettingsUpdateCommand(userMessage);
  if (settingsRes.updated) return settingsRes.text;

  // 3. Attendance Percentage & Target Calculator
  const pctRes = handleAttendancePercentageAndTargets(userMessage);
  if (pctRes) return pctRes;

  // 4. Upcoming Holidays Query
  const holidayRes = handleHolidayQuery(userMessage);
  if (holidayRes) return holidayRes;

  const students = storage.getStudents();
  const facList  = facultyStorage.getAll();
  const records  = JSON.parse(localStorage.getItem("attendanceRecords") ?? "{}");
  const today    = format(new Date(), "yyyy-MM-dd");
  const rec      = records[today] ?? {};
  const user     = JSON.parse(localStorage.getItem("user") ?? "{}");
  const setup    = JSON.parse(localStorage.getItem("setupData") ?? "{}");

  const presentList  = students.filter((s: any) => rec[s.id] === "present");
  const absentList   = students.filter((s: any) => rec[s.id] === "absent");
  const unmarkedList = students.filter((s: any) => !rec[s.id]);

  // Absentees contact numbers
  if (q.match(/absent.*(phone|contact|number|mobile|detail)|call.*absent|phone.*absent/)) {
    if (absentList.length === 0)
      return "✅ No absentees recorded today" + (unmarkedList.length > 0 ? ` (${unmarkedList.length} students not yet marked).` : "!");
    return `📞 **Absentees Contact Details (${absentList.length})**:\n` + absentList.map((s: any) =>
      `• **${s.name}** (Roll: ${s.rollNo || "N/A"})\n  📱 Phone: **${s.phone || "Not provided"}**\n  📧 Email: ${s.email || "N/A"}${s.parentPhone ? `\n  👨‍👩‍👦 Parent: ${s.parentPhone}` : ""}`
    ).join("\n\n");
  }

  // Absentees
  if (q.match(/absent|who.*missing|didn.t come|bunk|bunked/)) {
    if (absentList.length === 0)
      return "✅ No absentees recorded today" + (unmarkedList.length > 0 ? ` — but ${unmarkedList.length} students haven't been marked yet.` : "!");
    return `📋 **Absentees today (${absentList.length})**:\n${absentList.map((s: any) => `• **${s.name}** (Roll: ${s.rollNo || "N/A"}) — 📱 ${s.phone || "No phone"}`).join("\n")}`;
  }

  // Student specific search / contact query (e.g. "Rahul phone number", "find student Priya", "contact of roll 12")
  if (q.match(/\b(phone|contact|mobile|number|email|detail|info|address|parent|hostel|roll|reg|find|search)\b/) &&
      !q.match(/faculty|teacher|tutor|class|attendance|summary/)) {
    const cleanQ = q.replace(/phone|contact|mobile|number|email|detail|info|show|give|me|what|is|the|for|of|student|find|search|tell|about/gi, "").trim();
    if (cleanQ.length >= 1) {
      const matched = students.filter((s: any) =>
        s.name.toLowerCase().includes(cleanQ) ||
        String(s.rollNo).toLowerCase() === cleanQ ||
        String(s.regNo).toLowerCase().includes(cleanQ) ||
        (s.phone && s.phone.replace(/\D/g, "").includes(cleanQ))
      );

      if (matched.length > 0) {
        return matched.map((s: any) => {
          const allDays = Object.values(records) as Record<string, string>[];
          const total   = allDays.filter((d) => d[s.id] !== undefined).length;
          const present = allDays.filter((d) => d[s.id] === "present").length;
          const pct     = total > 0 ? Math.round((present / total) * 100) : 0;
          const todayStatus = rec[s.id] ? (rec[s.id] === "present" ? "✅ Present today" : "❌ Absent today") : "⏳ Today not marked";

          return `👤 **Student Details: ${s.name}**\n• 🔢 Roll No: **${s.rollNo || "N/A"}**\n• 🪪 Reg No: **${s.regNo || "N/A"}**\n• 📱 Phone: **${s.phone || "Not provided"}**\n• 📧 Email: **${s.email || "Not provided"}**\n• 👨‍👩‍👦 Parent Contact: **${s.parentPhone || s.parentContact || "Not provided"}**\n• 🏠 Status: **${s.hostelStatus || "Day Scholar"}**\n• 📊 Overall Attendance: **${pct}%** (${present}/${total} days)\n• 📅 Status Today: **${todayStatus}**`;
        }).join("\n\n");
      }
    }
  }

  // Faculty / Teacher / Tutor contact queries
  if (q.match(/faculty|teacher|professor|sir|mam|advisor|tutor/)) {
    if (q.match(/tutor/)) {
      return `👨‍🏫 **Class Tutor**: ${setup.tutorName || "Not assigned"}\n📱 Phone: **${setup.tutorPhone || "Not set"}**\n📧 Email: **${setup.tutorEmail || "Not set"}**`;
    }
    const cleanQ = q.replace(/faculty|teacher|professor|sir|mam|advisor|tutor|phone|contact|number|email|who|is|for|of|show|give|me|what/gi, "").trim();
    if (cleanQ.length >= 2) {
      const matches = facList.filter((f) =>
        f.name.toLowerCase().includes(cleanQ) ||
        f.subjects.some((sub) => sub.toLowerCase().includes(cleanQ)) ||
        f.department.toLowerCase().includes(cleanQ)
      );
      if (matches.length > 0) {
        return matches.map((f) =>
          `👨‍🏫 **Faculty Details: ${f.title} ${f.name}**\n• 💼 Designation: ${f.designation} (${f.department})\n• 📱 Phone: **${f.phone || "Not provided"}**\n• 📧 Email: **${f.email || "Not provided"}**\n• 📚 Subjects: ${f.subjects.join(", ") || "N/A"}${f.isClassAdvisor ? "\n• ⭐ Class Advisor" : ""}`
        ).join("\n\n");
      }
    }
    if (facList.length > 0) {
      return `👨‍🏫 **Faculty Directory (${facList.length} Members)**:\n` + facList.map((f) => `• **${f.title} ${f.name}** (${f.subjects.join(", ") || f.department}) — 📱 **${f.phone || "No phone"}**`).join("\n");
    }
  }

  // Present count
  if (q.match(/present|how many.*here|who.*came|attendance count/)) {
    return `✅ **${presentList.length} students present** today out of ${students.length} total.\n${absentList.length > 0 ? `❌ ${absentList.length} absent` : ""}${unmarkedList.length > 0 ? `\n⏳ ${unmarkedList.length} not yet marked` : ""}`;
  }

  // Low attendance
  if (q.match(/low.*attendance|below.*75|75.*below|at risk|poor attendance|defaulter/)) {
    const low = students.filter((s: any) => {
      const allDays = Object.values(records) as Record<string, string>[];
      const total   = allDays.filter((d) => d[s.id] !== undefined).length;
      const present = allDays.filter((d) => d[s.id] === "present").length;
      return total > 0 && (present / total) * 100 < 75;
    });
    if (low.length === 0) return "✅ Great news! All students have attendance above 75%.";
    return `⚠️ **${low.length} students below 75%**:\n${low.map((s: any) => {
      const allDays = Object.values(records) as Record<string, string>[];
      const total   = allDays.filter((d: any) => d[s.id] !== undefined).length;
      const present = allDays.filter((d: any) => d[s.id] === "present").length;
      const pct     = total > 0 ? Math.round((present / total) * 100) : 0;
      return `• **${s.name}** (Roll: ${s.rollNo || "N/A"}) — **${pct}%** | 📱 ${s.phone || "No phone"}`;
    }).join("\n")}`;
  }

  // Top performers
  if (q.match(/top|best|highest|topper|performer|star student/)) {
    const stats = students.map((s: any) => {
      const allDays = Object.values(records) as Record<string, string>[];
      const total   = allDays.filter((d) => d[s.id] !== undefined).length;
      const present = allDays.filter((d) => d[s.id] === "present").length;
      return { name: s.name, rollNo: s.rollNo, pct: total > 0 ? Math.round((present / total) * 100) : 0 };
    }).sort((a, b) => b.pct - a.pct).slice(0, 5);
    return `🏆 **Top 5 Performers**:\n${stats.map((s, i) => `${i + 1}. **${s.name}** (Roll: ${s.rollNo || "N/A"}) — **${s.pct}%**`).join("\n")}`;
  }

  // Summary
  if (q.match(/summary|report|overview|statistics|stats/)) {
    const allStats = students.map((s: any) => {
      const allDays = Object.values(records) as Record<string, string>[];
      const total   = allDays.filter((d) => d[s.id] !== undefined).length;
      const present = allDays.filter((d) => d[s.id] === "present").length;
      return total > 0 ? Math.round((present / total) * 100) : 0;
    });
    const avg = allStats.length > 0 ? Math.round(allStats.reduce((a, b) => a + b, 0) / allStats.length) : 0;
    return `📊 **Attendance Summary**\n\n📅 Today: ${presentList.length}/${students.length} present (${students.length > 0 ? Math.round((presentList.length / students.length) * 100) : 0}%)\n📈 Overall average: ${avg}%\n⚠️ Below 75%: ${allStats.filter(p => p < 75).length} students\n👥 Total students: ${students.length}`;
  }

  // Total students
  if (q.match(/total.*student|how many.*student|class strength|strength/)) {
    return `👥 Your class has **${students.length} students** total.\nPresent today: **${presentList.length}** | Absent: **${absentList.length}**`;
  }

  // Timetable / next class
  if (q.match(/next.*class|upcoming.*class|after.*this|next.*period/)) {
    try {
      const next = timetableEngine.getNextPeriod?.();
      if (next) return `📚 **Next class**: ${next.subjectName}\n⏰ ${next.startTime} - ${next.endTime}\n👨‍🏫 ${next.facultyName || "TBD"}`;
    } catch {}
    return "📅 Timetable not configured. Go to Profile → Timetable to set it up.";
  }

  // Current class
  if (q.match(/current.*class|now.*class|ongoing|which.*class.*now|what.*class/)) {
    try {
      const current = timetableEngine.getCurrentPeriod?.();
      if (current) return `🎓 **Current class**: ${current.subjectName}\n⏰ ${current.startTime} - ${current.endTime}\n👨‍🏫 ${current.facultyName || "TBD"}`;
    } catch {}
    return "🕐 No class is ongoing right now or timetable isn't set up.";
  }

  // Today's schedule
  if (q.match(/today.*schedule|today.*class|schedule.*today|all.*class/)) {
    try {
      const tt = timetableEngine.getTodaySchedule?.() ?? [];
      if (tt.length > 0) return `📅 **Today's Schedule** (${tt.length} classes):\n${tt.slice(0, 6).map((p: any) => `• ${p.startTime} — ${p.subjectName}`).join("\n")}${tt.length > 6 ? `\n...+${tt.length - 6} more` : ""}`;
    } catch {}
    return "📅 No classes scheduled today or timetable not set up.";
  }

  // Navigation
  if (q.match(/go to|open|navigate|take me|show me the/)) {
    if (q.match(/student/))    return "👉 Opening Students page...";
    if (q.match(/attendance|mark/)) return "👉 Opening Mark Attendance...";
    if (q.match(/timetable|schedule/)) return "👉 Opening Timetable...";
    if (q.match(/analytics|report/))  return "👉 Opening Analytics...";
    if (q.match(/profile|setting/))   return "👉 Opening Profile...";
  }

  // Greeting
  if (q.match(/^(hi|hello|hey|good morning|good afternoon|good evening|namaste|vanakkam)/)) {
    const hour  = new Date().getHours();
    const greet = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
    const name  = user.name ? `, ${user.name.split(" ")[0]}` : "";
    return `${greet}${name}! 👋 I'm Nova, your AI assistant.\n\nI can analyze all your live class data in real-time:\n• 📊 Today's attendance & absentees\n• 📞 Student details & contact directory\n• 👨‍🏫 Faculty contacts & schedules\n• 📈 Analytics & attendance reports\n\nWhat would you like to know?`;
  }

  // Thanks
  if (q.match(/thank|thanks|thx|ty/)) return "You're welcome! 😊 Let me know if you need anything else.";

  // Date/time
  if (q.match(/what.*date|today.*date|current.*date/)) return `📅 Today is **${format(new Date(), "EEEE, MMMM d, yyyy")}**`;
  if (q.match(/what.*time|current.*time|time now/))    return `🕐 Current time is **${format(new Date(), "hh:mm a")}**`;

  // Help
  if (q.match(/help|what can you|features|capabilities/)) {
    return `💡 **What I can help with:**\n\n📊 **Attendance**\n• "Show absentees today"\n• "Absentees phone numbers"\n• "Who has low attendance?"\n• "Attendance summary"\n\n👥 **Student Details & Contact Info**\n• "Find student Rahul"\n• "Phone number of roll 12"\n• "Contact details for Priya"\n\n👨‍🏫 **Faculty & Timetable**\n• "Next class?"\n• "Faculty contact info"\n• "Today's schedule"`;
  }

  // Class info
  if (q.match(/class.*name|my class|which class|department|college|semester/)) {
    return `🏫 **Class Info**:\nCollege: ${setup.collegeName || "Not set"}\nDepartment: ${setup.department || "Not set"}\nClass: ${setup.className || "Not set"}\nSemester: ${setup.semester || "Not set"}\nTutor: ${setup.tutorName || "Not set"} (Phone: ${setup.tutorPhone || "N/A"})`;
  }

  // Fallback to nlp.ts Intent Analyzer
  try {
    const intent = analyzeIntent(userMessage);
    const res = generateResponse(userMessage, intent);
    if (res && res.text) {
      return res.text;
    }
  } catch {}

  // Default
  return "";
}

// ─── Call Gemini API via server endpoint ──────────────────────────────────────

async function askNova(
  userMessage: string,
  history: Message[]
): Promise<{ text: string; rawActions: { label: string; path: string }[] }> {
  const appContext = buildAppContext();

  const response = await fetch("/api/gemini/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: userMessage,
      history: history.slice(-6).map((m) => ({
        role: m.role,
        text: m.text,
      })),
      appContext,
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Server error ${response.status}`);
  }

  const data = await response.json();
  const text = data.text || "Sorry, I couldn't process that response.";
  const rawActions = parseActions(userMessage, text);
  return { text, rawActions };
}

// ─── Parse navigation actions ─────────────────────────────────────────────────

function parseActions(userText: string, botText: string): { label: string; path: string }[] {
  const combined = (userText + " " + botText).toLowerCase();
  const actions: { label: string; path: string }[] = [];
  const navMap: [RegExp, string, string][] = [
    [/mark.{0,25}attendance|attendance.{0,20}page|mark page/i, "Mark Attendance", "/app/mark"],
    [/student.{0,20}list|view.{0,20}student|students page/i,  "View Students",   "/app/students"],
    [/timetable|schedule|class timing/i,                       "Timetable",       "/app/timetable"],
    [/analytics|report|chart|statistics/i,                     "Analytics",       "/app/analytics"],
    [/dashboard|home page/i,                                   "Dashboard",       "/app"],
    [/profile|settings|account/i,                              "Profile & Settings", "/app/profile"],
    [/faculty/i,                                               "Faculty",            "/app/faculty"],
    [/holiday|vacation|leave|festival/i,                       "Holidays",           "/app/holidays"],
  ];
  for (const [regex, label, path] of navMap) {
    if (regex.test(combined) && !actions.find((a) => a.path === path))
      actions.push({ label, path });
  }
  return actions.slice(0, 2);
}

// ─── Render markdown bold & formatted text ───────────────────────────────────

function RenderText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, li) => {
        const parts: React.ReactNode[] = [];
        let remaining = line;
        let pIdx = 0;

        while (remaining.length > 0) {
          const boldMatch = remaining.match(/^(\*\*([^*]+)\*\*|\*\*([^*]*)$)/);
          if (boldMatch) {
            if (boldMatch[2] !== undefined) {
              parts.push(
                <strong key={`b-${pIdx++}`} className="font-semibold text-white">
                  {boldMatch[2]}
                </strong>
              );
              remaining = remaining.slice(boldMatch[0].length);
            } else {
              parts.push(
                <strong key={`b-open-${pIdx++}`} className="font-semibold text-white">
                  {boldMatch[3]}
                </strong>
              );
              remaining = "";
            }
          } else {
            const nextBold = remaining.indexOf("**");
            if (nextBold === -1) {
              parts.push(<span key={`t-${pIdx++}`}>{remaining}</span>);
              remaining = "";
            } else if (nextBold === 0) {
              parts.push(<span key={`t-${pIdx++}`}>*</span>);
              remaining = remaining.slice(1);
            } else {
              parts.push(<span key={`t-${pIdx++}`}>{remaining.slice(0, nextBold)}</span>);
              remaining = remaining.slice(nextBold);
            }
          }
        }

        return (
          <span key={li}>
            {parts}
            {li < lines.length - 1 && <br />}
          </span>
        );
      })}
    </>
  );
}

// ─── Typewriter Message Component ─────────────────────────────────────────────

function TypewriterMessage({
  text,
  isNew = false,
  onProgress,
  onComplete,
}: {
  text: string;
  isNew?: boolean;
  onProgress?: () => void;
  onComplete?: () => void;
}) {
  const [displayedLength, setDisplayedLength] = useState(isNew ? 0 : text.length);
  const [done, setDone] = useState(!isNew);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  });

  useEffect(() => {
    if (!isNew) {
      setDisplayedLength(text.length);
      setDone(true);
      return;
    }

    setDisplayedLength(0);
    setDone(false);

    const total = text.length;
    // Adapt typing speed based on response length for optimal pacing
    const step = total > 500 ? 5 : total > 250 ? 3 : total > 100 ? 2 : 1;
    const interval = total > 500 ? 10 : total > 250 ? 14 : 18;

    let current = 0;
    const timer = setInterval(() => {
      current += step;
      if (current >= total) {
        setDisplayedLength(total);
        setDone(true);
        clearInterval(timer);
        onCompleteRef.current?.();
      } else {
        setDisplayedLength(current);
        onProgressRef.current?.();
      }
    }, interval);

    return () => clearInterval(timer);
  }, [text, isNew]);

  const sliced = text.slice(0, displayedLength);

  return (
    <span className="relative">
      <RenderText text={sliced} />
      {!done && (
        <motion.span
          animate={{ opacity: [1, 0, 1] }}
          transition={{ duration: 0.5, repeat: Infinity, ease: "easeInOut" }}
          className="inline-block w-1.5 h-3.5 ml-1 bg-pink-400 align-middle rounded-sm shadow-sm shadow-pink-500/50"
        />
      )}
    </span>
  );
}

// ─── Main AIChatbot Component ─────────────────────────────────────────────────

export function AIChatbot({ hideFab = false }: { hideFab?: boolean } = {}) {
  const { theme } = useApp();
  const [currentTheme, setCurrentTheme] = useState<"light" | "dark" | "amoled">(theme);

  // Sync theme from AppContext and listen to external theme changes
  useEffect(() => {
    setCurrentTheme(theme);
  }, [theme]);

  useEffect(() => {
    const syncTheme = () => {
      const saved = localStorage.getItem("attendx_theme");
      if (saved === "light" || saved === "dark" || saved === "amoled") {
        setCurrentTheme(saved);
        return;
      }
      const root = document.documentElement;
      if (root.classList.contains("amoled")) {
        setCurrentTheme("amoled");
      } else if (root.classList.contains("light")) {
        setCurrentTheme("light");
      } else {
        setCurrentTheme("dark");
      }
    };

    window.addEventListener("themechange", syncTheme);
    window.addEventListener("storage", syncTheme);
    window.addEventListener("theme_update", syncTheme);
    syncTheme();

    return () => {
      window.removeEventListener("themechange", syncTheme);
      window.removeEventListener("storage", syncTheme);
      window.removeEventListener("theme_update", syncTheme);
    };
  }, []);

  const navigate    = useNavigate();
  const [open, setOpen]         = useState(false);
  const [messages, setMessages] = useState<Message[]>([{
    id: "welcome", role: "bot", timestamp: new Date(),
    text: "Hi! I'm **Nova** ✨, your AI attendance assistant.\n\nI have access to your live class data — just ask me anything naturally!\n\nTry: \"Who was absent today?\", \"Show low attendance students\", or \"What's my next class?\"",
  }]);
  const [input, setInput]   = useState("");
  const [typing, setTyping] = useState(false);
  const messagesRef = useRef<Message[]>([]);
  const bottomRef   = useRef<HTMLDivElement>(null);
  const inputRef    = useRef<HTMLInputElement>(null);

  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, typing]);

  useEffect(() => {
    const handleOpen = () => setOpen(true);
    window.addEventListener("attendx-open-chatbot", handleOpen);
    return () => window.removeEventListener("attendx-open-chatbot", handleOpen);
  }, []);

  const addMessage = useCallback((msg: Omit<Message, "id" | "timestamp">) => {
    setMessages((prev) => [...prev, {
      ...msg,
      isNew: msg.isNew !== undefined ? msg.isNew : (msg.role === "bot"),
      id: Math.random().toString(36).slice(2),
      timestamp: new Date(),
    }]);
  }, []);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || typing) return;
    sounds.playClick();
    haptics.light();

    const historySnapshot = [...messagesRef.current];

    setMessages((prev) => [...prev, {
      id: Math.random().toString(36).slice(2),
      role: "user", text: text.trim(), timestamp: new Date(),
    }]);
    setInput("");
    setTyping(true);

    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
    const local = localAnswer(text.trim());

    // If offline, answer instantly using local NLP logic
    if (isOffline) {
      setTyping(false);
      const answer = local || localAnswer("summary") || "Offline mode active: I can answer questions about absentees, present counts, low attendance, timetable, and student lists directly from your saved app data.";
      const rawActions = parseActions(text.trim(), answer);
      const actions = rawActions.map((a) => ({
        label: a.label,
        fn: () => { navigate(a.path); sounds.playClick(); },
      }));
      addMessage({
        role: "bot",
        text: answer,
        actions,
        insights: ["📡 Offline mode: Answering directly from app storage."],
      });
      return;
    }

    try {
      // Online: Call Gemini API via server endpoint /api/gemini/chat
      const { text: botText, rawActions } = await askNova(text.trim(), historySnapshot);
      const actions = rawActions.map((a) => ({
        label: a.label,
        fn: () => { navigate(a.path); sounds.playClick(); },
      }));
      setTyping(false);
      addMessage({ role: "bot", text: botText, actions });

      // Auto navigate for explicit commands
      if (rawActions.length === 1 && /^(go to|open|navigate to|take me to)\s/i.test(text.trim())) {
        setTimeout(() => navigate(rawActions[0].path), 1200);
      }

    } catch (err) {
      // Gemini API failed or unreachable -> seamless local fallback
      setTyping(false);
      console.warn("Gemini API call failed, falling back to local NLP engine:", err);

      if (local) {
        const rawActions = parseActions(text.trim(), local);
        const actions = rawActions.map((a) => ({
          label: a.label,
          fn: () => { navigate(a.path); sounds.playClick(); },
        }));
        addMessage({ role: "bot", text: local, actions });
      } else {
        const fallbackText = localAnswer("summary") || "Try asking: \"Who's absent today?\", \"Low attendance?\", or \"Today's summary\"";
        addMessage({
          role: "bot",
          text: "I couldn't reach the online AI service right now. Here is what I can tell you from your app data:\n\n" + fallbackText,
          insights: ["💡 Fixed answers for attendance, timetable, and students remain fully available offline."],
        });
      }
    }
  }, [typing, navigate, addMessage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const clearChat = () => {
    setMessages([{
      id: "welcome", role: "bot", timestamp: new Date(),
      text: "Chat cleared! 😊 What would you like to know?",
    }]);
    haptics.light();
  };

  return (
    <>
      {/* Floating button */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 1, type: "spring", stiffness: 300, damping: 20 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => { startTransition(() => setOpen(true)); sounds.playClick(); haptics.light(); }}
        className="fixed bottom-28 left-4 z-40 w-14 h-14 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full shadow-2xl shadow-purple-500/50 flex items-center justify-center lg:hidden"
        style={{ display: (open || hideFab) ? "none" : undefined }}
        aria-label="Open AI Assistant"
      >
        <motion.div
          animate={{ rotate: [0, -10, 10, 0] }}
          transition={{ duration: 3, repeat: Infinity, repeatDelay: 4 }}>
          <AnimatedIcon icon={Bot} size={26} iconCls="text-white" anim="breathe" />
        </motion.div>
        <motion.div
          animate={{ scale: [1, 1.6, 1], opacity: [0.6, 0, 0.6] }}
          transition={{ duration: 2.5, repeat: Infinity }}
          className="absolute inset-0 rounded-full bg-purple-500/40" />
      </motion.button>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 60, scale: 0.95 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className="fixed bottom-24 left-2 right-2 sm:left-auto sm:right-4 sm:w-[440px] z-50 glass-strong rounded-3xl overflow-hidden flex flex-col shadow-2xl shadow-black/40"
            style={{ maxHeight: "calc(100vh - 120px)", height: "min(680px, calc(100vh - 120px))" }}
          >
            {/* Dynamic Ambient Background based on active Theme */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl z-0">
              <Suspense fallback={null}>
                {currentTheme === "light" ? (
                  <div key="light-pillar-bg" className="w-full h-full opacity-40">
                    <LightPillar
                      topColor="#4F46E5"
                      bottomColor="#06B6D4"
                      intensity={0.85}
                      rotationSpeed={0.25}
                      glowAmount={0.005}
                      pillarWidth={2.8}
                      pillarHeight={0.35}
                      noiseIntensity={0.25}
                      pillarRotation={8}
                      interactive={false}
                      mixBlendMode="multiply"
                      quality="high"
                    />
                  </div>
                ) : currentTheme === "dark" ? (
                  <div key="molten-metal-bg" className="w-full h-full opacity-70">
                    <MoltenMetal
                      color1="#5227FF"
                      color2="#FF9FFC"
                      color3="#FFFFFF"
                      speed={0.32}
                      scale={4}
                      detail={3}
                      glow={1.5}
                      coreSize={0.09}
                      swirl={1}
                      fold={-0.2}
                      blackPoint={0.05}
                      brightness={1.25}
                      colorMode="molten"
                      grain={true}
                      grainIntensity={0.04}
                      mouseInteraction={true}
                      mouseStrength={0.25}
                      opacity={0.8}
                    />
                  </div>
                ) : (
                  <div key="liquid-ether-bg" className="w-full h-full opacity-80">
                    <LiquidEther
                      colors={["#6366F1", "#A855F7", "#EC4899"]}
                      mouseForce={20}
                      cursorSize={100}
                      isViscous={false}
                      viscous={30}
                      iterationsViscous={32}
                      iterationsPoisson={32}
                      resolution={0.5}
                      isBounce={false}
                      autoDemo={true}
                      autoSpeed={0.5}
                      autoIntensity={2.2}
                      takeoverDuration={0.25}
                      autoResumeDelay={3000}
                      autoRampDuration={0.6}
                    />
                  </div>
                )}
              </Suspense>
            </div>

            <div className="relative z-10 flex flex-col flex-1 min-h-0">

              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-white/10 flex-shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                    <AnimatedIcon icon={Sparkles} size={18} iconCls="text-white" anim="pulse" />
                  </div>
                  <div>
                    <p className="text-white font-semibold text-sm">Nova AI 🤖</p>
                    <div className="flex items-center gap-1.5">
                      <motion.div
                        animate={{ scale: [1, 1.3, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                      <p className="text-green-400 text-xs">
                        {typing ? "Thinking…" : "Always online"}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <motion.button whileTap={{ scale: 0.9 }} onClick={clearChat}
                    className="glass p-2 rounded-lg text-white/50 hover:text-white transition-colors" title="Clear chat">
                    <AnimatedIcon icon={Trash2} size={14} anim="shake" />
                  </motion.button>
                  <motion.button whileTap={{ scale: 0.9 }}
                    onClick={() => { setOpen(false); sounds.playClick(); }}
                    className="glass p-2 rounded-lg text-white/50 hover:text-white transition-colors">
                    <X size={16} />
                  </motion.button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide min-h-0"
                style={{ overscrollBehavior: "contain" }}>
                {messages.map((msg) => (
                  <motion.div key={msg.id}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} gap-2`}>

                    {msg.role === "bot" && (
                      <div className="w-7 h-7 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Bot size={12} className="text-white" />
                      </div>
                    )}

                    <div className={`max-w-[78%] flex flex-col gap-1 ${msg.role === "user" ? "items-end" : "items-start"}`}>
                      <div className={`px-3 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-gradient-to-br from-purple-600 to-pink-600 text-white rounded-br-sm"
                          : "bg-white/10 text-white rounded-bl-sm"
                      }`}>
                        {msg.role === "bot" ? (
                          <TypewriterMessage
                            text={msg.text}
                            isNew={msg.isNew}
                            onProgress={() => bottomRef.current?.scrollIntoView({ behavior: "smooth" })}
                            onComplete={() => bottomRef.current?.scrollIntoView({ behavior: "smooth" })}
                          />
                        ) : (
                          msg.text
                        )}
                      </div>

                      {msg.insights && msg.insights.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: msg.isNew ? 0.3 : 0 }}
                          className="mt-1 space-y-1 w-full"
                        >
                          {msg.insights.map((insight, i) => (
                            <div key={i} className="flex items-start gap-1.5 px-2 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                              <AnimatedIcon icon={Lightbulb} size={12} iconCls="text-blue-400 mt-0.5 flex-shrink-0" anim="pulse" />
                              <p className="text-blue-200 text-[11px] leading-relaxed">{insight}</p>
                            </div>
                          ))}
                        </motion.div>
                      )}

                      {msg.actions && msg.actions.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: msg.isNew ? 0.4 : 0 }}
                          className="flex flex-wrap gap-1.5 mt-1"
                        >
                          {msg.actions.map((action, i) => (
                            <motion.button key={i} whileTap={{ scale: 0.95 }}
                              onClick={() => { action.fn?.(); haptics.light(); }}
                              className="flex items-center gap-1 px-3 py-1.5 bg-purple-500/20 border border-purple-500/30 rounded-full text-purple-300 text-xs font-medium hover:bg-purple-500/30 transition-all">
                              {action.label}
                              <AnimatedIcon icon={ChevronRight} size={10} anim="bounce" />
                            </motion.button>
                          ))}
                        </motion.div>
                      )}

                      <p className="text-white/30 text-[10px] px-1">
                        {format(msg.timestamp, "hh:mm a")}
                      </p>
                    </div>
                  </motion.div>
                ))}

                {/* Typing indicator with Strands + Pulsing Dots */}
                <AnimatePresence>
                  {typing && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      className="flex items-center gap-2"
                    >
                      <div className="w-7 h-7 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0 shadow-md shadow-purple-500/20">
                        <Bot size={12} className="text-white" />
                      </div>
                      <div className="bg-white/10 backdrop-blur-md border border-white/15 px-4 py-2.5 rounded-2xl rounded-bl-sm flex items-center gap-3 shadow-lg shadow-black/10">
                        <StrandsLoader size={26} />
                        {/* Pulsing Dots typing animation effect after Strands */}
                        <div className="flex items-center gap-1.5 pl-1.5 border-l border-white/20">
                          <TypingDots color="#f472b6" />
                        </div>
                        <span className="text-white/70 text-xs font-medium tracking-wide">
                          Nova is thinking…
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div ref={bottomRef} />
              </div>

              {/* Suggested prompts */}
              {messages.length <= 2 && (
                <div className="px-4 pb-2 flex-shrink-0">
                  <p className="text-white/30 text-xs mb-2">Try asking…</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTED_PROMPTS.slice(0, 4).map((prompt) => (
                      <motion.button key={prompt} whileTap={{ scale: 0.95 }}
                        onClick={() => sendMessage(prompt)}
                        className="text-xs px-3 py-1.5 glass rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-all border border-white/10">
                        {prompt}
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick action row */}
              <div className="px-4 pb-2 flex gap-2 flex-shrink-0">
                {[
                  { icon: Users,         label: "Absent",  cmd: "Who was absent today?" },
                  { icon: AlertTriangle, label: "Low %",   cmd: "Who has low attendance?" },
                  { icon: Clock,         label: "Next",    cmd: "What is my next class?" },
                  { icon: BarChart3,     label: "Report",  cmd: "Give me today's attendance summary" },
                ].map(({ icon: Icon, label, cmd }) => (
                  <motion.button key={label} whileTap={{ scale: 0.9 }}
                    onClick={() => sendMessage(cmd)}
                    className="flex-1 flex flex-col items-center gap-1 py-2 glass rounded-xl hover:bg-white/10 transition-all">
                    <AnimatedIcon icon={Icon} size={14} iconCls="text-purple-400" anim="float" />
                    <span className="text-white/60 text-[10px]">{label}</span>
                  </motion.button>
                ))}
              </div>

              {/* Input */}
              <form onSubmit={handleSubmit} className="p-3 border-t border-white/10 flex gap-2 flex-shrink-0">
                <input ref={inputRef} type="text" value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Nova anything…"
                  className="flex-1 px-4 py-2.5 glass rounded-xl text-white text-sm placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400/50 transition-all"
                  disabled={typing} />
                <motion.button whileTap={{ scale: 0.9 }} type="submit"
                  disabled={!input.trim() || typing}
                  className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl flex items-center justify-center disabled:opacity-40 transition-all shadow-lg shadow-purple-500/30">
                  <AnimatedIcon icon={Send} size={16} iconCls="text-white" anim="bounce" />
                </motion.button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
