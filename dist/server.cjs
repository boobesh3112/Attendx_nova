var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server.ts
var server_exports = {};
__export(server_exports, {
  app: () => app,
  default: () => server_default
});
module.exports = __toCommonJS(server_exports);
var import_express = __toESM(require("express"), 1);
var import_node_http = require("node:http");
var import_path = __toESM(require("path"), 1);
var import_genai = require("@google/genai");
var app = (0, import_express.default)();
app.use(import_express.default.json({ limit: "10mb" }));
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});
var getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return null;
  }
  return new import_genai.GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
};
var apiRouter = import_express.default.Router();
apiRouter.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
});
apiRouter.get("/system/env-status", (_req, res) => {
  try {
    const geminiKey = process.env.GEMINI_API_KEY;
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const serverEnv = [
      { name: "GEMINI_API_KEY", defined: Boolean(geminiKey?.trim() && geminiKey !== "your_gemini_api_key_here"), required: true, value: geminiKey || "" },
      { name: "SMTP_HOST", defined: Boolean(smtpHost?.trim()), required: false, value: smtpHost || "" },
      { name: "SMTP_USER", defined: Boolean(smtpUser?.trim()), required: false, value: smtpUser || "" },
      { name: "SMTP_PASS", defined: Boolean(smtpPass?.trim()), required: false, value: smtpPass || "" },
      { name: "NODE_ENV", defined: Boolean(process.env.NODE_ENV), required: false, value: process.env.NODE_ENV || "development" },
      { name: "VERCEL", defined: Boolean(process.env.VERCEL), required: false, value: process.env.VERCEL || "0" }
    ];
    const missingRequired = serverEnv.filter((e) => e.required && !e.defined).map((e) => e.name);
    return res.json({
      healthy: missingRequired.length === 0,
      missingRequired,
      serverEnv,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch (err) {
    return res.json({
      healthy: false,
      missingRequired: ["GEMINI_API_KEY"],
      serverEnv: [],
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      error: err?.message || String(err)
    });
  }
});
apiRouter.get("/holidays", async (req, res) => {
  try {
    const rawYear = req.query.year ? String(req.query.year) : String((/* @__PURE__ */ new Date()).getFullYear());
    const year = parseInt(rawYear, 10) || (/* @__PURE__ */ new Date()).getFullYear();
    const country = (req.query.country ? String(req.query.country) : "IN").toUpperCase();
    const state = (req.query.state ? String(req.query.state) : "TN").toUpperCase();
    const normalizedHolidays = [];
    const seenKeys = /* @__PURE__ */ new Set();
    const tnKeywords = [
      "pongal",
      "thiruvalluvar",
      "uzhavar",
      "tamil",
      "puthandu",
      "ayudha",
      "deepavali",
      "diwali",
      "vinayakar",
      "karthigai",
      "boghi",
      "mattu"
    ];
    try {
      const gUrl = "https://calendar.google.com/calendar/ical/en.indian%23holiday%40group.v.calendar.google.com/public/basic.ics";
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6e3);
      const response = await fetch(gUrl, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AttendX/1.0"
        }
      });
      clearTimeout(timeoutId);
      if (response.ok) {
        const text = await response.text();
        if (text && text.length > 0) {
          const unfolded = text.replace(/\r?\n[ \t]/g, "");
          const blocks = unfolded.split("BEGIN:VEVENT");
          for (let i = 1; i < blocks.length; i++) {
            const block = blocks[i].split("END:VEVENT")[0];
            const summaryMatch = block.match(/SUMMARY:(.*)/);
            const dtstartMatch = block.match(/DTSTART(?:;VALUE=DATE)?:(\d{8})/);
            const descMatch = block.match(/DESCRIPTION:(.*)/);
            if (summaryMatch && dtstartMatch) {
              const summary = summaryMatch[1].trim().replace(/\\,/g, ",").replace(/\\;/g, ";");
              const rawDate = dtstartMatch[1];
              const y = parseInt(rawDate.substring(0, 4), 10);
              if (y === year) {
                const m = rawDate.substring(4, 6);
                const d = rawDate.substring(6, 8);
                const dateStr = `${y}-${m}-${d}`;
                const desc = descMatch ? descMatch[1].trim().replace(/\\n/g, " ").replace(/\\,/g, ",") : "";
                const key = `${dateStr}_${summary.toLowerCase().replace(/\W+/g, "")}`;
                if (!seenKeys.has(key)) {
                  seenKeys.add(key);
                  const descLower = desc.toLowerCase();
                  const sumLower = summary.toLowerCase();
                  const isPublic = descLower.includes("public holiday") || sumLower.includes("republic") || sumLower.includes("independence") || sumLower.includes("gandhi");
                  const isTn = tnKeywords.some((k) => sumLower.includes(k) || descLower.includes(k));
                  normalizedHolidays.push({
                    id: `gcal_${dateStr}_${summary.replace(/\W+/g, "_")}`,
                    date: dateStr,
                    name: summary,
                    localName: summary,
                    type: isTn ? "STATE_HOLIDAY" : isPublic ? "PUBLIC_HOLIDAY" : "FESTIVAL",
                    country,
                    state: isTn ? "TN" : "ALL",
                    isHoliday: true,
                    color: isTn ? "#f59e0b" : isPublic ? "#3b82f6" : "#ec4899",
                    note: isTn ? "Tamil Nadu Regional Holiday / Festival" : isPublic ? "National Public Holiday" : "Observance / Festival"
                  });
                }
              }
            }
          }
        }
      }
    } catch (err) {
      console.warn("[Holidays API] Google iCal feed query warning:", err);
    }
    try {
      const nagerUrl = `https://date.nager.at/api/v3/PublicHolidays/${year}/${country}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4e3);
      const response = await fetch(nagerUrl, {
        signal: controller.signal,
        headers: {
          "Accept": "application/json",
          "User-Agent": "AttendX-App/1.0"
        }
      });
      clearTimeout(timeoutId);
      if (response.ok && response.status !== 204) {
        const text = await response.text();
        if (text && text.trim().length > 0) {
          let rawList = [];
          try {
            rawList = JSON.parse(text);
          } catch {
            rawList = [];
          }
          if (Array.isArray(rawList)) {
            for (const item of rawList) {
              if (!item.date || !item.name) continue;
              const dateStr = String(item.date);
              const normName = String(item.name).trim();
              const key = `${dateStr}_${normName.toLowerCase().replace(/\W+/g, "")}`;
              if (seenKeys.has(key)) continue;
              seenKeys.add(key);
              const isTnState = Array.isArray(item.counties) && item.counties.some((c) => c.includes("TN"));
              const isGlobal = item.global || !item.counties || item.counties.length === 0;
              normalizedHolidays.push({
                id: `nager_${dateStr}_${normName.replace(/\W+/g, "_")}`,
                date: dateStr,
                name: normName,
                localName: item.localName || normName,
                type: isTnState ? "STATE_HOLIDAY" : "PUBLIC_HOLIDAY",
                country,
                state: isTnState ? "TN" : isGlobal ? "ALL" : item.counties[0] || "ALL",
                isHoliday: true,
                color: isTnState ? "#f59e0b" : "#3b82f6",
                note: isTnState ? "Tamil Nadu Regional Holiday" : "National Public Holiday"
              });
            }
          }
        }
      }
    } catch (err) {
      console.warn("[Holidays API] Nager.Date API query warning:", err);
    }
    if (state === "TN" || country === "IN") {
      const tnBaseList = [
        { m: "01", d: "14", name: "Pongal", note: "Tamil Nadu Harvest Festival" },
        { m: "01", d: "15", name: "Thiruvalluvar Day", note: "Tamil Nadu State Holiday" },
        { m: "01", d: "16", name: "Uzhavar Thirunal (Mattu Pongal)", note: "Tamil Nadu Farmers Festival" },
        { m: "01", d: "26", name: "Republic Day", note: "National Public Holiday", isPublic: true },
        { m: "04", d: "14", name: "Tamil New Year (Puthandu)", note: "Tamil Nadu State Holiday" },
        { m: "05", d: "01", name: "May Day / Labor Day", note: "Public Holiday", isPublic: true },
        { m: "08", d: "15", name: "Independence Day", note: "National Public Holiday", isPublic: true },
        { m: "10", d: "02", name: "Gandhi Jayanti", note: "National Public Holiday", isPublic: true },
        { m: "12", d: "25", name: "Christmas Day", note: "Public Holiday", isPublic: true }
      ];
      for (const item of tnBaseList) {
        const dateStr = `${year}-${item.m}-${item.d}`;
        const key = `${dateStr}_${item.name.toLowerCase().replace(/\W+/g, "")}`;
        if (!seenKeys.has(key)) {
          const existsOnDate = normalizedHolidays.some((h) => h.date === dateStr && h.name.toLowerCase().includes(item.name.split(" ")[0].toLowerCase()));
          if (!existsOnDate) {
            seenKeys.add(key);
            normalizedHolidays.push({
              id: `tn_regional_${dateStr}_${item.name.replace(/\W+/g, "_")}`,
              date: dateStr,
              name: item.name,
              localName: item.name,
              type: item.isPublic ? "PUBLIC_HOLIDAY" : "STATE_HOLIDAY",
              country: "IN",
              state: item.isPublic ? "ALL" : "TN",
              isHoliday: true,
              color: item.isPublic ? "#3b82f6" : "#f59e0b",
              note: item.note
            });
          }
        }
      }
    }
    normalizedHolidays.sort((a, b) => a.date.localeCompare(b.date));
    return res.json({
      success: true,
      year,
      country,
      state,
      fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
      total: normalizedHolidays.length,
      holidays: normalizedHolidays
    });
  } catch (err) {
    console.error("[Holidays API Fallback Caught]:", err);
    return res.json({
      success: true,
      year: (/* @__PURE__ */ new Date()).getFullYear(),
      country: "IN",
      state: "TN",
      fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
      total: 0,
      holidays: [],
      note: "Fallback mode active"
    });
  }
});
apiRouter.post("/attendance/send-email", async (req, res) => {
  try {
    const { recipientEmail, subject, htmlContent, textContent } = req.body || {};
    if (!recipientEmail || typeof recipientEmail !== "string") {
      return res.status(400).json({ error: "A valid recipientEmail is required." });
    }
    if (!subject || !htmlContent) {
      return res.status(400).json({ error: "subject and htmlContent are required." });
    }
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpPort = parseInt(process.env.SMTP_PORT || "587", 10);
    const smtpFrom = process.env.SMTP_FROM || smtpUser || "AttendX Nova <noreply@attendx.app>";
    if (smtpHost && smtpUser && smtpPass) {
      const nodemailer = await import("nodemailer");
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass
        }
      });
      await transporter.sendMail({
        from: smtpFrom,
        to: recipientEmail,
        subject,
        text: textContent || "Please view this email in an HTML-compatible client.",
        html: htmlContent
      });
      return res.json({
        success: true,
        mode: "smtp",
        message: `Email report dispatched to ${recipientEmail}`
      });
    } else {
      console.log(`
========================================`);
      console.log(`[AttendX Email Service - Simulated Mode]`);
      console.log(`To: ${recipientEmail}`);
      console.log(`Subject: ${subject}`);
      console.log(`(Configure SMTP_HOST, SMTP_USER, SMTP_PASS in Vercel to dispatch live SMTP emails)`);
      console.log(`========================================
`);
      return res.json({
        success: true,
        mode: "simulated",
        message: `Daily report generated for ${recipientEmail}. (Configure SMTP_HOST & SMTP_USER in Vercel settings for live emails)`
      });
    }
  } catch (err) {
    console.error("Email API Error:", err?.message || err);
    return res.status(500).json({
      error: "Failed to send email report.",
      details: err?.message || String(err)
    });
  }
});
apiRouter.post("/gemini/chat", async (req, res) => {
  try {
    const { message, history = [], appContext = "" } = req.body || {};
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "A valid message string is required." });
    }
    const ai = getGeminiClient();
    if (!ai) {
      return res.json({
        text: "\u26A0\uFE0F **Gemini API Key Missing on Vercel**\n\nThe `GEMINI_API_KEY` environment variable has not been configured in your Vercel Project Settings yet.\n\n**To enable Gemini AI on Vercel:**\n1. Go to **Vercel Dashboard** \u2192 **Project Settings** \u2192 **Environment Variables**.\n2. Add `GEMINI_API_KEY` with your API key from [Google AI Studio](https://aistudio.google.com/).\n3. Re-deploy your project on Vercel.",
        missingKey: true
      });
    }
    const systemInstruction = `You are Nova, an intelligent AI attendance assistant built into AttendX \u2014 an attendance management system for class representatives and educators in India.

LIVE APP DATA & CONTEXT STORED IN THE APP:
${appContext || "No live context provided."}

INSTRUCTIONS FOR ANSWERING:
1. Answer the user's natural language questions using the exact live app data provided above.
2. If asked about student details, contact information (phone numbers, email addresses, registration numbers, parent contacts, hostel status), absentees today with their phone numbers, present counts, attendance rates, low attendance students (<75%), top performers, class strength, timetable schedule, current/next class, or faculty details, retrieve or compute the exact figures and details directly from the provided live app data.
3. Be conversational, concise, friendly, and helpful. Format phone numbers, emails, roll numbers, and names clearly with markdown. Keep responses usually under 150 words unless detailed lists, rosters, or reports are requested.
4. Format output neatly with markdown (bold numbers/names, bullet points, emojis).
5. If live data indicates something hasn't been marked or is missing, inform the user gently and suggest navigating to the relevant section (e.g. Mark Attendance, Students, or Timetable).
6. Support multilingual input (English, Hindi, Tamil, Hinglish, Tanglish, etc.). Respond warmly and accurately in the same language or English as appropriate.`;
    const contents = [];
    if (Array.isArray(history)) {
      for (const item of history.slice(-10)) {
        if (item && item.text) {
          const role = item.role === "user" ? "user" : "model";
          contents.push({
            role,
            parts: [{ text: item.text }]
          });
        }
      }
    }
    contents.push({
      role: "user",
      parts: [{ text: message }]
    });
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.7
      }
    });
    const replyText = response.text || "I'm sorry, I couldn't generate a response.";
    return res.json({ text: replyText });
  } catch (err) {
    console.error("Gemini API Error:", err?.message || err);
    return res.json({
      text: `\u26A0\uFE0F **Gemini API Error**: ${err?.message || "Failed to contact Gemini model"}.

Please check that your \`GEMINI_API_KEY\` in Vercel Project Settings is valid.`,
      error: err?.message || String(err)
    });
  }
});
app.use("/api", apiRouter);
app.use("/", apiRouter);
async function startStandaloneServer() {
  const PORT = Number(process.env.PORT || 3e3);
  const httpServer = (0, import_node_http.createServer)(app);
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer }
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.use((_req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}
if (!process.env.VERCEL) {
  startStandaloneServer();
}
var server_default = app;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  app
});
//# sourceMappingURL=server.cjs.map
