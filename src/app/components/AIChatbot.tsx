import { useState, useRef, useEffect, useCallback, lazy, Suspense, startTransition } from "react";
import { StrandsLoader } from "./StrandsLoader";
import { motion, AnimatePresence } from "motion/react";

const LiquidEther = lazy(() =>
  import("./LiquidEther").then((m) => ({ default: m.LiquidEther }))
);
import {
  X, Send, Bot, Sparkles,
  Users, BarChart3, Clock, AlertTriangle, ChevronRight, Trash2, Lightbulb
} from "lucide-react";
import { AnimatedIcon } from "./AnimatedIcon";
import { useNavigate } from "react-router";
import { storage } from "../utils/storage";
import { timetableEngine } from "../utils/timetable";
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
}

const SUGGESTED_PROMPTS = [
  "Show absentees today",
  "What's my next class?",
  "Who has low attendance?",
  "How many students are present?",
  "Top performers this week",
  "Give me attendance summary",
];

// ─── Build rich app context ───────────────────────────────────────────────────

function buildAppContext(): string {
  try {
    const user      = JSON.parse(localStorage.getItem("user")      ?? "{}");
    const setupData = JSON.parse(localStorage.getItem("setupData") ?? "{}");
    const students  = storage.getStudents();
    const records   = JSON.parse(localStorage.getItem("attendanceRecords") ?? "{}");
    const today     = format(new Date(), "yyyy-MM-dd");
    const todayName = format(new Date(), "EEEE");

    const todayRecord   = records[today] ?? {};
    const presentToday  = students.filter((s: any) => todayRecord[s.id] === "present").length;
    const absentToday   = students.filter((s: any) => todayRecord[s.id] === "absent").length;
    const absenteeNames = students
      .filter((s: any) => todayRecord[s.id] === "absent")
      .map((s: any) => s.name).slice(0, 15).join(", ");
    const presentNames = students
      .filter((s: any) => todayRecord[s.id] === "present")
      .map((s: any) => s.name).slice(0, 15).join(", ");

    const studentStats = students.map((s: any) => {
      const allDays = Object.values(records) as Record<string, string>[];
      const total   = allDays.filter((d) => d[s.id] !== undefined).length;
      const present = allDays.filter((d) => d[s.id] === "present").length;
      const pct     = total > 0 ? Math.round((present / total) * 100) : 0;
      return { name: s.name, rollNo: s.rollNo, pct, present, total };
    });

    const lowAttendance = studentStats
      .filter((s) => s.pct < 75).sort((a, b) => a.pct - b.pct)
      .map((s) => `${s.name} (${s.pct}%)`).join(", ");

    const topPerformers = [...studentStats]
      .sort((a, b) => b.pct - a.pct).slice(0, 5)
      .map((s) => `${s.name} (${s.pct}%)`).join(", ");

    const overallPct = studentStats.length > 0
      ? Math.round(studentStats.reduce((sum, s) => sum + s.pct, 0) / studentStats.length) : 0;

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

    return `
=== AttendX Live Data ===
Date: ${format(new Date(), "EEEE, MMMM d, yyyy")}
Time: ${format(new Date(), "hh:mm a")}

=== Class Info ===
CR Name: ${user.name ?? "Unknown"}
College: ${setupData.collegeName ?? "Unknown"}
Department: ${setupData.department ?? "Unknown"}
Branch: ${setupData.branch ?? "Unknown"}
Class: ${setupData.className ?? "Unknown"}
Semester: ${setupData.semester ?? "Unknown"}
Section: ${setupData.section ?? "Unknown"}
Tutor: ${setupData.tutorName ?? "Unknown"}

=== Today's Attendance ===
Total students: ${students.length}
Present today: ${presentToday}
Absent today: ${absentToday}
Not marked: ${students.length - presentToday - absentToday}
Rate: ${students.length > 0 ? Math.round((presentToday / students.length) * 100) : 0}%
Present: ${presentNames || "None marked yet"}
Absent: ${absenteeNames || "None"}

=== Overall Statistics ===
Class average: ${overallPct}%
Students below 75%: ${lowAttendance || "None"}
Top performers: ${topPerformers || "No data"}

=== Recent 7 Days ===
${recentSummary || "No history yet"}

=== Timetable ===
${timetableInfo}

=== Navigation ===
Dashboard: /app | Mark Attendance: /app/mark | Students: /app/students
Timetable: /app/timetable | Profile: /app/profile | Analytics: /app/analytics | Faculty: /app/faculty
    `.trim();
  } catch {
    return "App context temporarily unavailable.";
  }
}

// ─── Smart local NLP fallback ─────────────────────────────────────────────────
// This runs WITHOUT any API — answers directly from localStorage data

function localAnswer(userMessage: string): string {
  const q        = userMessage.toLowerCase().trim();
  const students = storage.getStudents();
  const records  = JSON.parse(localStorage.getItem("attendanceRecords") ?? "{}");
  const today    = format(new Date(), "yyyy-MM-dd");
  const rec      = records[today] ?? {};
  const user     = JSON.parse(localStorage.getItem("user") ?? "{}");
  const setup    = JSON.parse(localStorage.getItem("setupData") ?? "{}");

  const presentList  = students.filter((s: any) => rec[s.id] === "present");
  const absentList   = students.filter((s: any) => rec[s.id] === "absent");
  const unmarkedList = students.filter((s: any) => !rec[s.id]);

  // Absentees
  if (q.match(/absent|who.*missing|didn.t come|bunk|bunked/)) {
    if (absentList.length === 0)
      return "✅ No absentees recorded today" + (unmarkedList.length > 0 ? ` — but ${unmarkedList.length} students haven't been marked yet.` : "!");
    return `📋 **Absentees today (${absentList.length})**:\n${absentList.map((s: any) => `• ${s.name} (${s.rollNo})`).join("\n")}`;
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
      return `• ${s.name} — ${pct}%`;
    }).join("\n")}`;
  }

  // Top performers
  if (q.match(/top|best|highest|topper|performer|star student/)) {
    const stats = students.map((s: any) => {
      const allDays = Object.values(records) as Record<string, string>[];
      const total   = allDays.filter((d) => d[s.id] !== undefined).length;
      const present = allDays.filter((d) => d[s.id] === "present").length;
      return { name: s.name, pct: total > 0 ? Math.round((present / total) * 100) : 0 };
    }).sort((a, b) => b.pct - a.pct).slice(0, 5);
    return `🏆 **Top 5 Performers**:\n${stats.map((s, i) => `${i + 1}. ${s.name} — ${s.pct}%`).join("\n")}`;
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
    return `${greet}${name}! 👋 I'm Nova, your AI assistant.\n\nI can help you with:\n• 📊 Today's attendance\n• 👥 Student information\n• 📅 Timetable & schedule\n• 📈 Analytics & reports\n\nWhat would you like to know?`;
  }

  // Thanks
  if (q.match(/thank|thanks|thx|ty/)) return "You're welcome! 😊 Let me know if you need anything else.";

  // Date/time
  if (q.match(/what.*date|today.*date|current.*date/)) return `📅 Today is **${format(new Date(), "EEEE, MMMM d, yyyy")}**`;
  if (q.match(/what.*time|current.*time|time now/))    return `🕐 Current time is **${format(new Date(), "hh:mm a")}**`;

  // Help
  if (q.match(/help|what can you|features|capabilities/)) {
    return `💡 **What I can help with:**\n\n📊 **Attendance**\n• "Show absentees today"\n• "Who has low attendance?"\n• "How many present?"\n• "Attendance summary"\n\n📅 **Timetable**\n• "Next class?"\n• "Current class?"\n• "Today's schedule"\n\n👥 **Students**\n• "Top performers"\n• "Class strength"\n• "Find student [name]"\n\n📈 **Analytics**\n• "Generate report"\n• "Attendance trends"`;
  }

  // Class info
  if (q.match(/class.*name|my class|which class|department|college|semester/)) {
    return `🏫 **Class Info**:\nCollege: ${setup.collegeName || "Not set"}\nDepartment: ${setup.department || "Not set"}\nClass: ${setup.className || "Not set"}\nSemester: ${setup.semester || "Not set"}\nTutor: ${setup.tutorName || "Not set"}`;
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
    [/profile|settings|account/i,                              "Profile",         "/app/profile"],
    [/faculty/i,                                               "Faculty",         "/app/faculty"],
  ];
  for (const [regex, label, path] of navMap) {
    if (regex.test(combined) && !actions.find((a) => a.path === path))
      actions.push({ label, path });
  }
  return actions.slice(0, 2);
}

// ─── Render markdown bold ─────────────────────────────────────────────────────

function RenderText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, li) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <span key={li}>
            {parts.map((part, pi) =>
              part.startsWith("**") && part.endsWith("**")
                ? <strong key={pi} className="font-semibold text-white">{part.slice(2, -2)}</strong>
                : <span key={pi}>{part}</span>
            )}
            {li < lines.length - 1 && <br />}
          </span>
        );
      })}
    </>
  );
}

// ─── Main AIChatbot Component ─────────────────────────────────────────────────

export function AIChatbot({ hideFab = false }: { hideFab?: boolean } = {}) {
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
      ...msg, id: Math.random().toString(36).slice(2), timestamp: new Date(),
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
            <Suspense fallback={null}>
              <LiquidEther active={open} />
            </Suspense>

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
                        {msg.role === "bot" ? <RenderText text={msg.text} /> : msg.text}
                      </div>

                      {msg.insights && msg.insights.length > 0 && (
                        <div className="mt-1 space-y-1">
                          {msg.insights.map((insight, i) => (
                            <div key={i} className="flex items-start gap-1.5 px-2 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                              <AnimatedIcon icon={Lightbulb} size={12} iconCls="text-blue-400 mt-0.5 flex-shrink-0" anim="pulse" />
                              <p className="text-blue-200 text-[11px] leading-relaxed">{insight}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {msg.actions && msg.actions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {msg.actions.map((action, i) => (
                            <motion.button key={i} whileTap={{ scale: 0.95 }}
                              onClick={() => { action.fn?.(); haptics.light(); }}
                              className="flex items-center gap-1 px-3 py-1.5 bg-purple-500/20 border border-purple-500/30 rounded-full text-purple-300 text-xs font-medium hover:bg-purple-500/30 transition-all">
                              {action.label}
                              <AnimatedIcon icon={ChevronRight} size={10} anim="bounce" />
                            </motion.button>
                          ))}
                        </div>
                      )}

                      <p className="text-white/30 text-[10px] px-1">
                        {format(msg.timestamp, "hh:mm a")}
                      </p>
                    </div>
                  </motion.div>
                ))}

                {/* Typing indicator */}
                <AnimatePresence>
                  {typing && (
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
                      className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <Bot size={12} className="text-white" />
                      </div>
                      <div className="bg-white/10 px-4 py-3 rounded-2xl rounded-bl-sm flex items-center gap-2">
                        <StrandsLoader size={28} />
                        <span className="text-white/40 text-xs">Nova is thinking…</span>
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
