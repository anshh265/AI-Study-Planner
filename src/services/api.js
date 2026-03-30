import { supabase } from "./supabaseClient";

const BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

// ── helpers ───────────────────────────────────────────────────────────────────
async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const { error } = await res.json().catch(() => ({}));
    throw new Error(error || `Server error ${res.status}`);
  }
  return res.json();
}

// ── AI (server) ───────────────────────────────────────────────────────────────
export async function generateAIPlan(subjects) {
  const data = await post("/api/ai-plan", { subjects });
  return data.tasks;
}

export async function prioritizeTasks(tasks, exams) {
  const data = await post("/api/prioritize-tasks", { tasks, exams });
  return data.tasks;
}

export async function generateQuiz(topic, subject, count = 5, difficulty = "intermediate") {
  const data = await post("/api/generate-quiz", { topic, subject, count, difficulty });
  return data.questions;
}

export async function generateFlashcards(topic, subject, count = 8) {
  const data = await post("/api/generate-flashcards", { topic, subject, count });
  return data.flashcards;
}

export async function sendChatMessage(messages, profile) {
  const data = await post("/api/chat", { messages, profile });
  return data.reply;
}

// ── Profile (Supabase) ────────────────────────────────────────────────────────
export async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  if (error && error.code !== "PGRST116") throw new Error(error.message);
  return data || null;
}

export async function saveProfile(userId, profileData) {
  const payload = { id: userId, ...profileData, updated_at: new Date().toISOString() };
  const { data, error } = await supabase
    .from("profiles")
    .upsert(payload, { onConflict: "id" })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

// ── Exams (Supabase) ──────────────────────────────────────────────────────────
export async function fetchExams(userId) {
  const { data, error } = await supabase
    .from("exams")
    .select("*")
    .eq("user_id", userId)
    .order("exam_date", { ascending: true });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function saveExam(userId, exam) {
  const { data, error } = await supabase
    .from("exams")
    .insert([{ user_id: userId, ...exam }])
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteExam(examId, userId) {
  const { error } = await supabase
    .from("exams")
    .delete()
    .eq("id", examId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
}

// ── Quiz Attempts (Supabase) ──────────────────────────────────────────────────
export async function saveQuizAttempt(userId, { subject, topic, score, total, questions }) {
  const { data, error } = await supabase
    .from("quiz_attempts")
    .insert([{ user_id: userId, subject, topic, score, total, questions }])
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function fetchQuizAttempts(userId) {
  const { data, error } = await supabase
    .from("quiz_attempts")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}