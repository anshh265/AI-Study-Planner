import { Router } from "express";
import { config } from "dotenv";
import Groq from "groq-sdk";

config();

const router = Router();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// ── Helper: Safe JSON extractor ──────────────────────────────────────────────
function extractJSON(raw) {
  try {
    raw = raw.replace(/```json\s*/gi, "").replace(/```\s*/gi, "").trim();

    const start = raw.indexOf("[");
    const end = raw.lastIndexOf("]");

    if (start === -1 || end === -1) {
      throw new Error("No JSON array found");
    }

    return JSON.parse(raw.slice(start, end + 1));
  } catch (err) {
    console.error("❌ JSON Parse Failed:", raw.substring(0, 300));
    throw new Error("Invalid AI JSON format");
  }
}

// ── Helper: Ask Groq ─────────────────────────────────────────────────────────
async function askGroq(messages, maxTokens = 1000, temperature = 0.7) {
  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages,
    temperature,
    max_tokens: maxTokens,
  });

  return completion.choices[0].message.content.trim();
}

// ── POST /api/ai-plan ────────────────────────────────────────────────────────
router.post("/ai-plan", async (req, res) => {
  const { subjects } = req.body;

  if (!subjects?.length) {
    return res.status(400).json({ error: "subjects must be a non-empty array" });
  }

  const messages = [
    {
      role: "user",
      content: `Generate a structured daily study plan for: ${subjects.join(", ")}.

Return ONLY JSON array.

Format:
[
  {
    "subject": "string",
    "task": "string"
  }
]

3-5 tasks per subject.`,
    },
  ];

  try {
    const raw = await askGroq(messages, 800);
    const tasks = extractJSON(raw);

    return res.json({ tasks });
  } catch (err) {
    console.error("ai-plan error:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

// ── POST /api/prioritize-tasks ───────────────────────────────────────────────
router.post("/prioritize-tasks", async (req, res) => {
  const { tasks, exams } = req.body;

  if (!tasks?.length) {
    return res.status(400).json({ error: "tasks required" });
  }

  const examsInfo = exams?.length
    ? exams.map(e => `${e.subject} on ${e.exam_date}`).join(", ")
    : "No exams";

  const messages = [
    {
      role: "user",
      content: `Reorder tasks based on urgency.

Exams: ${examsInfo}

Tasks:
${JSON.stringify(tasks)}

Return ONLY JSON array with:
id, title, subject, priority (High/Medium/Low), reason`,
    },
  ];

  try {
    const raw = await askGroq(messages, 1200);
    const prioritized = extractJSON(raw);

    return res.json({ tasks: prioritized });
  } catch (err) {
    console.error("prioritize error:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

// ── POST /api/generate-quiz ──────────────────────────────────────────────────
router.post("/generate-quiz", async (req, res) => {
  const { topic, count = 5, difficulty = "intermediate" } = req.body;

  if (!topic) {
    return res.status(400).json({ error: "topic required" });
  }

  const messages = [
    {
      role: "user",
      content: `Generate ${count} MCQs on "${topic}" (${difficulty}).

Return ONLY JSON array.

Format:
[
  {
    "question": "string",
    "options": ["A","B","C","D"],
    "answer": "string",
    "explanation": "string"
  }
]`,
    },
  ];

  try {
    const raw = await askGroq(messages, 3000, 0.5);
    const questions = extractJSON(raw);

    return res.json({ questions });
  } catch (err) {
    console.error("quiz error:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

// ── POST /api/generate-flashcards ────────────────────────────────────────────
router.post("/generate-flashcards", async (req, res) => {
  const { topic, count = 8 } = req.body;

  if (!topic) {
    return res.status(400).json({ error: "topic required" });
  }

  const messages = [
    {
      role: "user",
      content: `Generate ${count} flashcards for "${topic}".

Return ONLY JSON array.

Format:
[
  {
    "front": "string",
    "back": "string"
  }
]`,
    },
  ];

  try {
    const raw = await askGroq(messages, 2000, 0.5);
    const flashcards = extractJSON(raw);

    return res.json({ flashcards });
  } catch (err) {
    console.error("flashcard error:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

// ── POST /api/chat ───────────────────────────────────────────────────────────
router.post("/chat", async (req, res) => {
  const { messages, profile } = req.body;

  if (!messages?.length) {
    return res.status(400).json({ error: "messages required" });
  }

  const systemPrompt = `You are StudyAI, a helpful study assistant.
Explain clearly, step-by-step, and be concise.`;

  const fullMessages = [
    { role: "system", content: systemPrompt },
    ...messages,
  ];

  try {
    const reply = await askGroq(fullMessages, 1000);
    return res.json({ reply });
  } catch (err) {
    console.error("chat error:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

export default router;