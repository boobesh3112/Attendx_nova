import { useState, useRef, useEffect, useCallback, lazy, Suspense, startTransition } from "react";
import { StrandsLoader } from "./StrandsLoader";
import { motion, AnimatePresence } from "motion/react";

const LiquidEther = lazy(() =>
  import("./LiquidEther").then((m) => ({ default: m.LiquidEther }))
);
import {
  MessageCircle, X, Send, Bot, Sparkles, TrendingUp,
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
  actions?: { label: string; path?: string; fn?: () => void }[];
  insights?: string[];
}

const SUGGESTED_PROMPTS = [
  "Show absentees today",
  "What's my next class?",
  "Who has low attendance?",
  "How many students are present?",
  "Top performers this week",
  "Attendance trends",
];

// ─── Build rich app context for Claude ───────────────────────────────────────

function buildAppContext(): string {
  try {
    const user       = JSON.parse(localStorage.getItem("user")      ?? "{}");
    const setupData  = JSON.parse(localStorage.getItem("setupData") ?? "{}");
    const students   = storage.getStudents();
    const records    = JSON.parse(localStorage.getItem("attendanceRecords") ?? "{}");
    const today      = format(new Date(), "yyyy-MM-dd");
    const todayName  = format(new Date(), "EEEE");

    // Today's attendance
    const todayRecord = records[today] ?? {};
    const presentToday = students.filter((s: any) => todayRecord[s.id] === "present").length;
    const absentToday  = students.filter((s: any) => todayRecord[s.id] === "absent").length;
    const absenteeNames = students
      .filter((s: any) => todayRecord[s.id] === "absent")
      .map((s: any) => s.name)
      .slice(0, 10)
      .join(", ");

    // Per-student attendance percentages
    const studentStats = students.map((s: any) => {
      const allDays  = Object.values(records) as Record<string, string>[];
      const total    = allDays.filter((d) => d[s.id] !== undefined).length;
      const present  = allDays.filter((d) => d[s.id] === "present").length;
      const pct      = total > 0 ? Math.round((present / total) * 100) : 0;
      return { name: s.name, rollNo: s.rollNo, pct, present, total };
    });

    const lowAttendance = studentStats.filter((s) => s.pct < 75)
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 10)
      .map((s) => `${s.name} (${s.pct}%)`)
      .join(", ");

    const topPerformers = studentStats
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 5)
      .map((s) => `${s.name} (${s.pct}%)`)
      .join(", ");

    // Timetable
    let timetableInfo = "Not configured";
    try {
      const tt      = timetableEngine.getTodaySchedule();
      const current = timetableEngine.getCurrentPeriod();
      const next    = timetableEngine.getNextPeriod();
      timetableInfo = `Today (${todayName}): ${JSON.stringify(tt)}. Current period: ${JSON.stringify(current)}. Next period: ${JSON.stringify(next)}`;
    } catch {}

    return `
=== AttendX App Context ===
Current date: ${format(new Date(), "EEEE, MMMM d, yyyy")}
Current time: ${format(new Date(), "hh:mm a")}

=== User / Class Info ===
Name: ${user.name || "Unknown"}
College: ${setupData.collegeName || "Unknown"}
Department: ${setupData.department || "Unknown"}
Class: ${setupData.className || "Unknown"}
Semester: ${setupData.semester || "Unknown"}
Tutor: ${setupData.tutorName || "Unknown"}

=== Student Summary ===
Total students: ${students.length}
Present today: ${presentToday}
Absent today: ${absentToday}
Today's absentees: ${absenteeNames || "None"}

=== Attendance Health ===
Students below 75% attendance: ${lowAttendance || "None"}
Top 5 performers: ${topPerformers || "No data"}

=== Timetable ===
${timetableInfo}

=== Navigation Paths ===
Dashboard: /app
Mark Attendance: /app/mark
Students: /app/students
Timetable: /app/timetable
Profile: /app/profile
Analytics: /app/analytics
Faculty: /app/faculty
    `.trim();
  } catch {
    return "App context unavailable.";
  }
}

// ─── Parse navigation actions from Claude response ───────────────────────────

function parseActions(text: string): { label: string; path: string }[] {
  const actions: { label: string; path: string }[] = [];
  const navMap: [RegExp, string, string][] = [
    [/mark.{0,20}attendance|attendance.{0,20}page/i, "Mark Attendance", "/app/mark"],
    [/student.{0,20}list|view.{0,20}student/i,       "View Students",   "/app/students"],
    [/timetable|schedule/i,                           "Timetable",       "/app/timetable"],
    [/analytics|report|chart/i,                       "Analytics",       "/app/analytics"],
    [/dashboard|home/i,                               "Dashboard",       "/app"],
    [/profile|settings/i,                             "Profile",         "/app/profile"],
    [/faculty/i,                                      "Faculty",         "/app/faculty"],
  ];
  for (const [regex, label, path] of navMap) {
    if (regex.test(text) && !actions.find((a) => a.path === path)) {
      actions.push({ label, path });
    }
  }
  return actions.slice(0, 3);
}

// ─── Call Claude API ──────────────────────────────────────────────────────────

async function askClaude(
  userMessage: string,
  history: Message[]
): Promise<{ text: string; actions: { label: string; path: string }[] }> {

  const appContext = buildAppContext();

  const systemPrompt = `You are Nova, an intelligent AI assistant built into AttendX — a classroom attendance management app for class representatives.

${appContext}

YOUR PERSONALITY:
- Helpful, friendly, concise
- Use emojis naturally but sparingly
- Give direct answers with numbers when available
- Suggest navigation actions when relevant
- If asked about something outside AttendX, briefly answer but stay focused on the app

YOUR CAPABILITIES:
- Answer questions about today's attendance, absentees, present count
- Identify students with low attendance (below 75%)
- Show top performers
- Provide timetable info (current period, next class)
- Help navigate to different sections of the app
- Give attendance insights and trends
- Answer general questions naturally

RESPONSE STYLE:
- Keep responses under 150 words unless a detailed report is needed
- Use bullet points for lists
- Bold important numbers or names using **text**
- Always be accurate — use the app context data provided above`;

  // Build conversation history for Claude
  const claudeMessages = history
    .slice(-8) // last 8 messages for context
    .map((m) => ({
      role: m.role === "user" ? "user" as const : "assistant" as const,
      content: m.text,
    }));

  claudeMessages.push({ role: "user", content: userMessage });

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system: systemPrompt,
        messages: claudeMessages,
      }),
    });

    const data = await response.json();
    const text = data.content
      ?.map((c: any) => (c.type === "text" ? c.text : ""))
      .join("") ?? "Sorry, I couldn't process that. Please try again.";

    const actions = parseActions(userMessage + " " + text);
    return { text, actions };

  } catch (err) {
    console.error("Claude API error:", err);
    return {
      text: "⚠️ I'm having trouble connecting right now. Please check your internet connection and try again.",
      actions: [],
    };
  }
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function AIChatbot() {
  const navigate = useNavigate();
  const [open, setOpen]       = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "bot",
      text: "Hi! I'm **Nova**, your AI attendance assistant ✨\n\nI understand natural language — just ask me anything about your class, attendance, students, or timetable!",
      timestamp: new Date(),
      insights: ["💡 Try: \"Who was absent today?\", \"Which students need attention?\", or \"What's my next class?\""],
    },
  ]);
  const [input, setInput]   = useState("");
  const [typing, setTyping] = useState(false);
  const bottomRef  = useRef<HTMLDivElement>(null);
  const inputRef   = useRef<HTMLInputElement>(null);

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

    // Add user message
    const userMsg: Message = {
      id: Math.random().toString(36).slice(2),
      role: "user",
      text: text.trim(),
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setTyping(true);

    try {
      // Get current messages for history context
      const currentMessages = await new Promise<Message[]>((resolve) => {
        setMessages((prev) => { resolve(prev); return prev; });
      });

      const { text: botText, actions: rawActions } = await askClaude(
        text.trim(),
        currentMessages
      );

      const actions = rawActions.map((a) => ({
        label: a.label,
        fn: () => navigate(a.path),
      }));

      setTyping(false);
      addMessage({ role: "bot", text: botText, actions });

      // Auto navigate if high-confidence single action
      if (
        rawActions.length === 1 &&
        /^(go to|navigate to|open|show me the)\s/i.test(text.trim())
      ) {
        setTimeout(() => navigate(rawActions[0].path), 1000);
      }
    } catch {
      setTyping(false);
      addMessage({
        role: "bot",
        text: "⚠️ Something went wrong. Please try again.",
        actions: [],
      });
    }
  }, [typing, navigate, addMessage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const clearChat = () => {
    setMessages([{
      id: "welcome",
      role: "bot",
      text: "Chat cleared! Ask me anything about your class attendance 😊",
      timestamp: new Date(),
    }]);
    haptics.light();
  };

  // Render bold markdown **text** in messages
  const renderText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) =>
      part.startsWith("**") && part.endsWith("**")
        ? <strong key={i} className="font-semibold text-white">{part.slice(2, -2)}</strong>
        : <span key={i}>{part}</span>
    );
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
                      <p className="text-green-400 text-xs">Powered by Claude</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <motion.button whileTap={{ scale: 0.9 }} onClick={clearChat}
                    className="glass p-2 rounded-lg text-white/50 hover:text-white transition-colors">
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
                  <motion.div key={msg.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} gap-2`}>
                    {msg.role === "bot" && (
                      <div className="w-7 h-7 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Bot size={12} className="text-white" />
                      </div>
                    )}
                    <div className={`max-w-[78%] ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col gap-1`}>
                      <div className={`px-3 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === "user"
                          ? "bg-gradient-to-br from-purple-600 to-pink-600 text-white rounded-br-sm"
                          : "bg-white/10 text-white rounded-bl-sm"
                      }`}>
                        {msg.role === "bot" ? renderText(msg.text) : msg.text}
                      </div>

                      {msg.insights && msg.insights.length > 0 && (
                        <div className="mt-2 space-y-1">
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
                        {format(msg.timestamp, "HH:mm")}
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
                  <p className="text-white/30 text-xs mb-2">Suggestions</p>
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
                  { icon: BarChart3,     label: "Report",  cmd: "Give me an attendance summary for today" },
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
                  placeholder="Ask Nova anything..."
                  className="flex-1 px-4 py-2.5 glass rounded-xl text-white text-sm placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400/50 transition-all"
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
