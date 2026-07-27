import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(express.json({ limit: "10mb" }));

  // Initialize Gemini client lazily and securely
  const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required.");
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  };

  // API Health Check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Gemini Chat endpoint for NLP queries
  app.post("/api/gemini/chat", async (req, res) => {
    try {
      const { message, history = [], appContext = "" } = req.body;

      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "A valid message string is required." });
      }

      const ai = getGeminiClient();

      const systemInstruction = `You are Nova, an intelligent AI attendance assistant built into AttendX — an attendance management system for class representatives and educators in India.

LIVE APP DATA & CONTEXT STORED IN THE APP:
${appContext || "No live context provided."}

INSTRUCTIONS FOR ANSWERING:
1. Answer the user's natural language questions using the exact live app data provided above.
2. If asked about absentees, present counts, attendance rates, low attendance students (<75%), top performers, class strength, timetable schedule, current/next class, or faculty details, compute or retrieve the exact figures from the provided live data.
3. Be conversational, concise, friendly, and helpful. Keep responses usually under 120 words unless detailed lists or reports are requested.
4. Format output neatly with markdown (bold numbers/names, bullet points, emojis).
5. If live data indicates something hasn't been marked or is missing, inform the user gently and suggest navigating to the relevant section (e.g. Mark Attendance or Timetable).
6. Support multilingual input (English, Hindi, Tamil, Hinglish, Tanglish, etc.). Respond warmly and accurately in the same language or English as appropriate.`;

      // Build conversation contents for Gemini
      const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

      // Include previous history (up to last 10 messages)
      if (Array.isArray(history)) {
        for (const item of history.slice(-10)) {
          if (item && item.text) {
            const role = item.role === "user" ? "user" : "model";
            contents.push({
              role,
              parts: [{ text: item.text }],
            });
          }
        }
      }

      // Append current user message
      contents.push({
        role: "user",
        parts: [{ text: message }],
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      const replyText = response.text || "I'm sorry, I couldn't generate a response.";
      return res.json({ text: replyText });
    } catch (err: any) {
      console.error("Gemini API Error:", err?.message || err);
      return res.status(500).json({
        error: "Gemini API request failed.",
        details: err?.message || String(err),
      });
    }
  });

  // Vite middleware for development vs static build in production
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
