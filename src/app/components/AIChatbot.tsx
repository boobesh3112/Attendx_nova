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

    // Today's attendance
    const todayRecord   = records[today] ?? {};
    const presentToday  = students.filter((s: any) => todayRecord[s.id] === "present").length;
    const absentToday   = students.filter((s: any) => todayRecord[s.id] === "absent").length;
    const absenteeNames = students
      .filter((s: any) => todayRecord[s.id] === "absent")
      .map((s: any) => s.name)
      .slice(0, 15)
      .join(", ");
    const presentNames  = students
      .filter((s: any) => todayRecord[s.id] === "present")
      .map((s: any) => s.name)
      .slice(0, 15)
      .join(", ");

    // Per-student stats
    const studentStats = students.map((s: any) => {
      const allDays = Object.values(records) as Record<string, string>[];
      const total   = allDays.filter((d) => d[s.id] !== undefined).length;
      const present = allDays.filter((d) => d[s.id] === "present").length;
      const pct     = total > 0 ? Math.round((present / total) * 100) : 0;
      return { name: s.name, rollNo: s.rollNo, pct, present, total };
    });

    const lowAttendance = studentStats
      .filter((s) => s.pct < 75)
      .sort((a, b) => a.pct - b.pct)
      .map((s) => `${s.name} (${s.pct}%)`)
      .join(", ");

    const topPerformers = [...studentStats]
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 5)
      .map((s) => `${s.name} (${s.pct}%)`)
      .join(", ");

    const overallPct = studentStats.length > 0
      ? Math.round(studentStats.reduce((sum, s) => sum + s.pct, 0) / studentStats.length)
      : 0;

    // Timetable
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

    // Recent attendance history (last 7 days)
    const recentDates = Object.keys(records).sort().slice(-7);
    const recentSummary = recentDates.map((date) => {
      const rec     = records[date] ?? {};
      const present = students.filter((s: any) => rec[s.id] === "present").length;
      return `${date}: ${present}/${students.length} present`;
    }).join(", ");

    return `
=== AttendX Live Data ===
Date: ${format(new Date(), "EEEE, MMMM d, yyyy")}
Time: ${format(new Date(), "hh:mm a")}

=== Class Info ===
Teacher/CR Name: ${user.name ?? "Unknown"}
College: ${setupData.collegeName ?? "Unknown"}
Department: ${setupData.department ?? "Unknown"}
Branch: ${setupData.branch ?? "Unknown"}
Class: ${setupData.className ?? "Unknown"}
Semester: ${setupData.semester ?? "Unknown"}
Section: ${setupData.section ?? "Unknown"}
Tutor: ${setupData.tutorName ?? "Unknown"} ${setupData.tutorPhone ? `(${setupData.tutorPhone})` : ""}

=== Today's Attendance ===
Total students: ${students.length}
Present today: ${presentToday}
Absent today: ${absentToday}
Not marked: ${students.length - presentToday - absentToday}
Attendance rate today: ${students.length > 0 ? Math.round((presentToday / students.length) * 100) : 0}%
Present students: ${presentNames || "None marked yet"}
Absent students: ${absenteeNames || "None"}

=== Overall Statistics ===
Overall class attendance average: ${overallPct}%
Students below 75% (at risk): ${lowAttendance || "None — all doing well!"}
Top 5 performers: ${topPerformers || "No data yet"}

=== Recent History (last 7 days) ===
${recentSummary || "No history yet"}

=== Timetable ===
${timetableInfo}

=== App Navigation ===
Dashboard: /app
Mark Attendance: /app/mark
Students List: /app/students
Timetable: /app/timetable
Profile/Settings: /app/profile
Analytics: /app/analytics
Faculty: /app/faculty
    `.trim();
  } catch {
    return "App context temporarily unavailable.";
  }
}

// ─── Parse navigation actions from AI response ────────────────────────────────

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
    if (regex.test(combined) && !actions.find((a) => a.path === path)) {
      actions.push({ label, path });
    }
  }

  return actions.slice(0, 2);
}

// ─── Call Anthropic API ───────────────────────────────────────────────────────

async function askNova(
  userMessage: string,
  history: Message[]
): Promise<{ text: string; rawActions: { label: string; path: string }[] }> {

  const appContext = buildAppContext();

  const systemPrompt = `You are Nova, a smart AI assistant built into AttendX — an attendance management app for class representatives.

LIVE APP DATA:
${appContext}

YOUR ROLE:
- Answer questions about attendance, students, timetable, and class management
- Use the live data above to give accurate, specific answers
- Be conversational, friendly, and concise (under 120 words unless a detailed report is needed)
- Use emojis naturally
- Bold important numbers/names using **text**
- If asked something outside attendance/class management, briefly answer then offer to help with the app

IMPORTANT:
- Always use the actual numbers from the live data — never say "I don't know" if the data is above
- If today's attendance hasn't been marked yet, say so clearly
- Suggest navigation when relevant (e.g., "Go to Mark Attendance")
- You understand Tamil, Hindi, English and any language the user writes in`;

  // Build message history for context
  const claudeMessages = [
    ...history.slice(-6).map((m) => ({
      role: m.role === "user" ? "user" as const : "assistant" as const,
      content: m.text,
    })),
    { role: "user" as const, content: userMessage },
  ];

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      system: systemPrompt,
      messages: claudeMessages,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    console.error("API error:", err);
    throw new Error(`API returned ${response.status}`);
  }

  const data = await response.json();
  const text = data.content
    ?.filter((c: any) => c.type === "text")
    .map((c: any) => c.text)
    .join("") ?? "Sorry, I couldn't process that.";

  const rawActions = parseActions(userMessage, text);
  return { text, rawActions };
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

export function AIChatbot() {
  const navigate = useNavigate();
  const [open, setOpen]         = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "bot",
      text: "Hi! I'm **Nova** ✨, your AI attendance assistant.\n\nI have access to your live class data — just ask me anything naturally!\n\nTry: \"Who was absent today?\", \"Show low attendance students\", or \"What's my next class?\"",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput]   = useState("");
  const [typing, setTyping] = useState(false);
  const messagesRef = useRef<Message[]>([]);
  const bottomRef   = useRef<HTMLDivElement>(null);
  const inputRef    = useRef<HTMLInputElement>(null);

  // Keep ref in sync with state for use inside callbacks
  useEffect(() => { messagesRef.current = messages; }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const addMessage = useCallback((msg: Omit<Message, "id" | "timestamp">) => {
    setMessages((prev) => [
      ...prev,
      { ...msg, id: Math.random().toString(36).slice(2), timestamp: new Date() },
    ]);
  }, []);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || typing) return;
    sounds.playClick();
    haptics.light();

    // Snapshot history BEFORE adding new message
    const historySnapshot = [...messagesRef.current];

    // Add user message immediately
    setMessages((prev) => [
      ...prev,
      {
        id:        Math.random().toString(36).slice(2),
        role:      "user",
        text:      text.trim(),
        timestamp: new Date(),
      },
    ]);
    setInput("");
    setTyping(true);

    try {
      const { text: botText, rawActions } = await askNova(text.trim(), historySnapshot);

      const actions = rawActions.map((a) => ({
        label: a.label,
        fn:    () => { navigate(a.path); sounds.playClick(); },
      }));

      setTyping(false);
      addMessage({ role: "bot", text: botText, actions });

      // Auto navigate for explicit "go to X" commands
      if (
        rawActions.length === 1 &&
        /^(go to|open|navigate to|take me to)\s/i.test(text.trim())
      ) {
        setTimeout(() => navigate(rawActions[0].path), 1200);
      }

    } catch (err) {
      console.error("Nova error:", err);
      setTyping(false);

      // Fallback: use local data to give basic answers when API fails
      const q        = text.toLowerCase();
      const students = storage.getStudents();
      const records  = JSON.parse(localStorage.getItem("attendanceRecords") ?? "{}");
      const today    = format(new Date(), "yyyy-MM-dd");
      const rec      = records[today] ?? {};

      let fallback = "";
      if (q.includes("absent")) {
        const absentees = students
          .filter((s: any) => rec[s.id] === "absent")
          .map((s: any) => s.name);
        fallback = absentees.length > 0
          ? `📋 Absentees today (${absentees.length}):\n${absentees.join(", ")}`
          : "✅ No absentees marked today — or attendance hasn't been taken yet.";
      } else if (q.includes("present")) {
        const count = students.filter((s: any) => rec[s.id] === "present").length;
        fallback = `✅ ${count} students are present today out of ${students.length} total.`;
      } else if (q.includes("low")) {
        const low = students.filter((s: any) => {
          const allDays = Object.values(records) as Record<string, string>[];
          const total   = allDays.filter((d) => d[s.id] !== undefined).length;
          const present = allDays.filter((d) => d[s.id] === "present").length;
          return total > 0 && (present / total) * 100 < 75;
        }).map((s: any) => s.name);
        fallback = low.length > 0
          ? `⚠️ Students below 75%:\n${low.join(", ")}`
          : "✅ All students have attendance above 75%.";
      } else {
        fallback = "⚠️ I'm having trouble reaching the AI server right now.\n\nHere's what I can tell you locally:\n• Total students: " + students.length + "\n• Present today: " + students.filter((s: any) => rec[s.id] === "present").length;
      }

      addMessage({
        role: "bot",
        text: fallback,
        insights: ["💡 AI server unreachable — showing local data instead"],
      });
    }
  }, [typing, navigate, addMessage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const clearChat = () => {
    setMessages([{
      id:        "welcome",
      role:      "bot",
      text:      "Chat cleared! 😊 What would you like to know?",
      timestamp: new Date(),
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
        className="fixed bottom-28 left-4 z-40 w-14 h-14 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full shadow-2xl shadow-purple-500/50 flex items-center justify-center"
        style={{ display: open ? "none" : "flex" }}
        aria-label="Open AI Assistant"
      >
        <motion.div
          animate={{ rotate: [0, -10, 10, 0] }}
          transition={{ duration: 3, repeat: Infinity, repeatDelay: 4 }}
        >
          <AnimatedIcon icon={Bot} size={26} iconCls="text-white" anim="breathe" />
        </motion.div>
        <motion.div
          animate={{ scale: [1, 1.6, 1], opacity: [0.6, 0, 0.6] }}
          transition={{ duration: 2.5, repeat: Infinity }}
          className="absolute inset-0 rounded-full bg-purple-500/40"
        />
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
            {/* LiquidEther background */}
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
                        className="w-1.5 h-1.5 bg-green-400 rounded-full"
                      />
                      <p className="text-green-400 text-xs">
                        {typing ? "Thinking…" : "Powered by Claude"}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <motion.button whileTap={{ scale: 0.9 }} onClick={clearChat}
                    className="glass p-2 rounded-lg text-white/50 hover:text-white transition-colors"
                    title="Clear chat">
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
                        {msg.role === "bot"
                          ? <RenderText text={msg.text} />
                          : msg.text
                        }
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

              {/* Suggested prompts — show only at start */}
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
                  { icon: AlertTriangle, label: "Low %",   cmd: "Which students have low attendance?" },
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
              <form onSubmit={handleSubmit}
                className="p-3 border-t border-white/10 flex gap-2 flex-shrink-0">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Nova anything…"
                  className="flex-1 px-4 py-2.5 glass rounded-xl text-white text-sm placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400/50 transition-all"
                  disabled={typing}
                />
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
