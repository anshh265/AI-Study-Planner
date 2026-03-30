import { useState, useEffect, useRef, useReducer, useCallback } from "react";
import {
  LayoutDashboard, CalendarDays, Sparkles, BarChart2, User,
  Sun, Moon, Play, Pause, RotateCcw, Plus, Check,
  Flame, Clock, BookOpen, Target, ChevronRight, Trash2, LogOut,
  GraduationCap, Brain, Zap, ArrowRight, ArrowLeft, Calendar, X,
  MessageCircle, Send, RotateCw, Award, AlertTriangle
} from "lucide-react";
import {
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, AreaChart, Area
} from "recharts";
import { supabase } from "./services/supabaseClient";
import {
  generateAIPlan, prioritizeTasks,
  generateQuiz, generateFlashcards, sendChatMessage,
  fetchExams, saveExam, deleteExam,
  saveQuizAttempt, fetchQuizAttempts
} from "./services/api";
import { useTasks } from "./hooks/useTasks";
import { useProfile } from "./hooks/useProfile";

// ─── CSS ─────────────────────────────────────────────────────────────────────
const FontLoader = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&family=DM+Serif+Display:ital@0;1&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg:#F7F5F0; --surface:#FFFFFF; --border:#E8E4DC; --text:#1C1917;
      --muted:#78716C; --accent:#5B6AF0; --accent-lt:#EEF0FE; --accent-dk:#3B4BD4;
      --amber:#F59E0B; --green:#10B981; --red:#EF4444;
      --shadow:0 2px 16px rgba(0,0,0,0.07); --shadow-lg:0 8px 32px rgba(0,0,0,0.10);
      --radius:16px; --radius-sm:10px;
    }
    [data-theme="dark"] {
      --bg:#0F0E0C; --surface:#1C1A17; --border:#2E2B26; --text:#F5F0E8;
      --muted:#9E9891; --accent:#7B88F5; --accent-lt:#1E2044; --accent-dk:#9BAAF8;
      --shadow:0 2px 16px rgba(0,0,0,0.30); --shadow-lg:0 8px 32px rgba(0,0,0,0.40);
    }
    html,body,#root { height:100%; font-family:'Sora',sans-serif; background:var(--bg); color:var(--text); }
    .app { display:flex; min-height:100vh; background:var(--bg); transition:background 0.3s,color 0.3s; }
    .sidebar { width:240px; flex-shrink:0; padding:28px 16px; background:var(--surface); border-right:1px solid var(--border); display:flex; flex-direction:column; gap:4px; position:sticky; top:0; height:100vh; overflow-y:auto; transition:background 0.3s,border-color 0.3s; }
    .sidebar-brand { display:flex; align-items:center; gap:10px; padding:0 12px 24px; border-bottom:1px solid var(--border); margin-bottom:8px; }
    .brand-icon { width:36px; height:36px; border-radius:10px; background:var(--accent); display:flex; align-items:center; justify-content:center; }
    .brand-name { font-size:15px; font-weight:700; letter-spacing:-0.3px; }
    .brand-sub  { font-size:11px; color:var(--muted); }
    .nav-item { display:flex; align-items:center; gap:10px; padding:10px 14px; border-radius:var(--radius-sm); cursor:pointer; font-size:13.5px; font-weight:500; color:var(--muted); transition:background 0.15s,color 0.15s; user-select:none; }
    .nav-item:hover { background:var(--bg); color:var(--text); }
    .nav-item.active { background:var(--accent-lt); color:var(--accent); font-weight:600; }
    .nav-item svg { width:17px; height:17px; flex-shrink:0; }
    .nav-section { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:1px; color:var(--muted); padding:12px 14px 4px; }
    .sidebar-footer { margin-top:auto; padding-top:16px; border-top:1px solid var(--border); display:flex; flex-direction:column; gap:4px; }
    .theme-btn { width:100%; display:flex; align-items:center; gap:10px; padding:10px 14px; border-radius:var(--radius-sm); cursor:pointer; font-size:13.5px; font-weight:500; color:var(--muted); background:none; border:none; font-family:inherit; transition:background 0.15s,color 0.15s; }
    .theme-btn:hover { background:var(--bg); color:var(--text); }
    .logout-btn { width:100%; display:flex; align-items:center; gap:10px; padding:10px 14px; border-radius:var(--radius-sm); cursor:pointer; font-size:13.5px; font-weight:500; color:var(--red); background:none; border:none; font-family:inherit; transition:background 0.15s; }
    .logout-btn:hover { background:#FEE2E2; }
    .main { flex:1; display:flex; flex-direction:column; min-width:0; }
    .topbar { padding:18px 32px; background:var(--surface); border-bottom:1px solid var(--border); display:flex; align-items:center; justify-content:space-between; position:sticky; top:0; z-index:10; transition:background 0.3s,border-color 0.3s; }
    .topbar-title { font-family:'DM Serif Display',serif; font-size:22px; letter-spacing:-0.5px; }
    .topbar-date  { font-size:12.5px; color:var(--muted); }
    .avatar { width:36px; height:36px; border-radius:50%; background:linear-gradient(135deg,var(--accent),#A78BFA); display:flex; align-items:center; justify-content:center; color:#fff; font-weight:700; font-size:14px; overflow:hidden; cursor:pointer; }
    .avatar img { width:100%; height:100%; object-fit:cover; }
    .content { padding:28px 32px; flex:1; }
    @keyframes fadeSlide { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
    .page { animation:fadeSlide 0.25s ease; }
    .card { background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); padding:22px; box-shadow:var(--shadow); transition:background 0.3s,border-color 0.3s,transform 0.2s,box-shadow 0.2s; }
    .card:hover { transform:translateY(-2px); box-shadow:var(--shadow-lg); }
    .card-title { font-size:13px; font-weight:600; text-transform:uppercase; letter-spacing:0.8px; color:var(--muted); margin-bottom:14px; }
    .grid-3 { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:20px; }
    .grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:20px; }
    .stat-icon { width:42px; height:42px; border-radius:12px; display:flex; align-items:center; justify-content:center; margin-bottom:14px; }
    .stat-val   { font-family:'DM Serif Display',serif; font-size:30px; letter-spacing:-1px; }
    .stat-label { font-size:12.5px; color:var(--muted); margin-top:3px; }
    .timer-ring { position:relative; width:140px; height:140px; margin:0 auto 20px; }
    .timer-svg  { transform:rotate(-90deg); }
    .timer-track { fill:none; stroke:var(--border); stroke-width:6; }
    .timer-prog  { fill:none; stroke:var(--accent); stroke-width:6; stroke-linecap:round; transition:stroke-dashoffset 1s linear; }
    .timer-text  { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; }
    .timer-time  { font-family:'DM Serif Display',serif; font-size:30px; letter-spacing:-1px; line-height:1; }
    .timer-mode  { font-size:10px; color:var(--muted); text-transform:uppercase; letter-spacing:1px; margin-top:4px; }
    .timer-controls { display:flex; gap:10px; justify-content:center; }
    .timer-tabs { display:flex; gap:6px; margin-bottom:20px; }
    .timer-tab { padding:5px 14px; border-radius:20px; font-size:12px; font-weight:600; cursor:pointer; border:1px solid var(--border); background:none; color:var(--muted); font-family:inherit; transition:all 0.15s; }
    .timer-tab.active { background:var(--accent); color:#fff; border-color:var(--accent); }
    .btn-icon { width:40px; height:40px; border-radius:50%; border:none; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:background 0.15s,transform 0.1s; font-family:inherit; }
    .btn-icon:active { transform:scale(0.93); }
    .btn-primary { background:var(--accent); color:#fff; }
    .btn-primary:hover { background:var(--accent-dk); }
    .btn-ghost { background:var(--bg); color:var(--muted); border:1px solid var(--border); }
    .btn-ghost:hover { color:var(--text); }
    .btn { padding:10px 20px; border-radius:var(--radius-sm); border:none; cursor:pointer; font-size:13.5px; font-weight:600; font-family:inherit; display:inline-flex; align-items:center; gap:7px; transition:background 0.15s,transform 0.1s,box-shadow 0.15s; }
    .btn:active { transform:scale(0.97); }
    .btn:disabled { opacity:0.55; cursor:not-allowed; }
    .btn-solid { background:var(--accent); color:#fff; }
    .btn-solid:hover:not(:disabled) { background:var(--accent-dk); box-shadow:0 4px 12px rgba(91,106,240,0.35); }
    .btn-outline { background:none; color:var(--accent); border:1.5px solid var(--accent); }
    .btn-outline:hover:not(:disabled) { background:var(--accent-lt); }
    .task-item { display:flex; align-items:center; gap:12px; padding:10px 0; border-bottom:1px solid var(--border); transition:opacity 0.2s; }
    .task-item:last-child { border-bottom:none; }
    .task-check { width:20px; height:20px; border-radius:6px; border:2px solid var(--border); cursor:pointer; display:flex; align-items:center; justify-content:center; flex-shrink:0; transition:background 0.15s,border-color 0.15s; }
    .task-check.checked { background:var(--green); border-color:var(--green); }
    .task-label { font-size:13.5px; flex:1; }
    .task-label.done { text-decoration:line-through; color:var(--muted); }
    .task-del { background:none; border:none; cursor:pointer; color:var(--muted); padding:2px; border-radius:4px; }
    .task-del:hover { color:var(--red); }
    .task-empty { text-align:center; padding:24px 0; color:var(--muted); font-size:13px; }
    .input { width:100%; padding:10px 14px; border-radius:var(--radius-sm); border:1.5px solid var(--border); background:var(--bg); color:var(--text); font-size:13.5px; font-family:inherit; outline:none; transition:border-color 0.15s,box-shadow 0.15s; }
    .input:focus { border-color:var(--accent); box-shadow:0 0 0 3px rgba(91,106,240,0.12); }
    .input::placeholder { color:var(--muted); }
    .badge { display:inline-block; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:700; }
    .badge-amber { background:#FEF3C7; color:#B45309; }
    .badge-green { background:#D1FAE5; color:#065F46; }
    .badge-blue  { background:var(--accent-lt); color:var(--accent); }
    .badge-red   { background:#FEE2E2; color:#991B1B; }
    .prog-bar  { height:6px; border-radius:99px; background:var(--border); overflow:hidden; margin-top:6px; }
    .prog-fill { height:100%; border-radius:99px; background:var(--accent); transition:width 0.6s ease; }
    .chip-wrap { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }
    .chip { padding:6px 14px; border-radius:20px; font-size:12.5px; font-weight:600; background:var(--accent-lt); color:var(--accent); border:1.5px solid transparent; cursor:pointer; transition:all 0.15s; font-family:inherit; }
    .chip.selected { background:var(--accent); color:#fff; }
    .ai-plan-item { display:flex; align-items:flex-start; gap:12px; padding:14px; background:var(--bg); border-radius:var(--radius-sm); border:1px solid var(--border); margin-bottom:10px; animation:fadeSlide 0.3s ease both; }
    .ai-plan-num { width:26px; height:26px; border-radius:50%; background:var(--accent-lt); color:var(--accent); font-size:12px; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .toast-wrap { position:fixed; bottom:28px; right:28px; z-index:999; display:flex; flex-direction:column; gap:8px; }
    @keyframes toastIn  { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
    @keyframes toastOut { from{opacity:1} to{opacity:0;transform:translateY(10px)} }
    .toast { padding:12px 18px; border-radius:var(--radius-sm); font-size:13px; font-weight:500; background:var(--text); color:var(--bg); box-shadow:var(--shadow-lg); display:flex; align-items:center; gap:8px; min-width:220px; animation:toastIn 0.25s ease; }
    .toast.exiting { animation:toastOut 0.25s ease forwards; }
    .toast-dot { width:6px; height:6px; border-radius:50%; background:var(--accent); flex-shrink:0; }
    @keyframes spin { to{transform:rotate(360deg)} }
    .spinner { width:18px; height:18px; border:2.5px solid var(--accent); border-top-color:transparent; border-radius:50%; animation:spin 0.7s linear infinite; }
    .login-screen { min-height:100vh; display:flex; align-items:center; justify-content:center; background:var(--bg); }
    .login-card { background:var(--surface); border:1px solid var(--border); border-radius:24px; padding:48px 44px; text-align:center; box-shadow:var(--shadow-lg); max-width:420px; width:90%; }
    .login-logo { width:56px; height:56px; border-radius:16px; background:var(--accent); display:flex; align-items:center; justify-content:center; margin:0 auto 20px; }
    .login-title { font-family:'DM Serif Display',serif; font-size:28px; letter-spacing:-0.5px; margin-bottom:8px; }
    .login-sub { font-size:14px; color:var(--muted); margin-bottom:32px; line-height:1.5; }
    .google-btn { width:100%; padding:13px 20px; border-radius:var(--radius-sm); border:1.5px solid var(--border); background:var(--surface); color:var(--text); font-size:14px; font-weight:600; font-family:inherit; display:flex; align-items:center; justify-content:center; gap:10px; cursor:pointer; transition:background 0.15s,box-shadow 0.15s; }
    .google-btn:hover { background:var(--bg); box-shadow:var(--shadow); }
    .google-btn:disabled { opacity:0.6; cursor:not-allowed; }
    .login-divider { display:flex; align-items:center; gap:12px; margin:20px 0; color:var(--muted); font-size:12px; }
    .login-divider::before,.login-divider::after { content:''; flex:1; height:1px; background:var(--border); }
    .app-loading { min-height:100vh; display:flex; align-items:center; justify-content:center; flex-direction:column; gap:14px; background:var(--bg); }

    /* ONBOARDING */
    .onboarding-screen { min-height:100vh; display:flex; align-items:center; justify-content:center; background:var(--bg); padding:20px; }
    .onboarding-card { background:var(--surface); border:1px solid var(--border); border-radius:28px; padding:48px 44px; max-width:560px; width:100%; box-shadow:var(--shadow-lg); }
    .onboarding-step-dots { display:flex; gap:8px; margin-bottom:36px; }
    .step-dot { height:4px; border-radius:99px; background:var(--border); transition:all 0.3s; flex:1; }
    .step-dot.active { background:var(--accent); }
    .step-dot.done   { background:var(--green); }
    .onboarding-icon { width:56px; height:56px; border-radius:16px; background:var(--accent-lt); display:flex; align-items:center; justify-content:center; margin-bottom:20px; }
    .onboarding-title { font-family:'DM Serif Display',serif; font-size:26px; letter-spacing:-0.5px; margin-bottom:8px; }
    .onboarding-sub { font-size:14px; color:var(--muted); margin-bottom:28px; line-height:1.6; }
    .onboarding-nav { display:flex; justify-content:space-between; align-items:center; margin-top:32px; }
    .edu-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
    .edu-card { padding:16px; border-radius:var(--radius-sm); border:2px solid var(--border); cursor:pointer; transition:all 0.15s; text-align:left; background:none; font-family:inherit; color:var(--text); display:flex; flex-direction:column; gap:6px; }
    .edu-card:hover,.edu-card.selected { border-color:var(--accent); background:var(--accent-lt); }
    .edu-card-title { font-size:14px; font-weight:700; }
    .edu-card-sub   { font-size:12px; color:var(--muted); }
    .subject-row { display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:var(--bg); border-radius:var(--radius-sm); border:1px solid var(--border); margin-bottom:8px; }
    .subject-row-name { font-size:13.5px; font-weight:600; flex:1; }
    .prof-btns { display:flex; gap:6px; }
    .prof-btn { padding:4px 12px; border-radius:20px; font-size:11px; font-weight:700; border:1.5px solid var(--border); background:none; cursor:pointer; font-family:inherit; transition:all 0.15s; color:var(--muted); }
    .prof-btn.beg.sel { background:#D1FAE5; border-color:#10B981; color:#065F46; }
    .prof-btn.int.sel { background:#FEF3C7; border-color:#F59E0B; color:#B45309; }
    .prof-btn.adv.sel { background:var(--accent-lt); border-color:var(--accent); color:var(--accent); }
    .style-grid { display:grid; grid-template-columns:1fr 1fr 1fr; gap:12px; }
    .style-card { padding:18px 12px; border-radius:var(--radius-sm); border:2px solid var(--border); cursor:pointer; transition:all 0.15s; text-align:center; background:none; font-family:inherit; color:var(--text); display:flex; flex-direction:column; align-items:center; gap:8px; }
    .style-card:hover,.style-card.selected { border-color:var(--accent); background:var(--accent-lt); }
    .style-card-icon  { font-size:28px; }
    .style-card-title { font-size:13px; font-weight:700; }
    .style-card-sub   { font-size:11px; color:var(--muted); line-height:1.4; }

    /* EXAM CALENDAR */
    .exam-item { display:flex; align-items:center; gap:14px; padding:14px; background:var(--bg); border-radius:var(--radius-sm); border:1px solid var(--border); margin-bottom:10px; animation:fadeSlide 0.25s ease; }
    .exam-countdown { min-width:60px; text-align:center; padding:8px 10px; border-radius:var(--radius-sm); flex-shrink:0; }
    .exam-days { font-family:'DM Serif Display',serif; font-size:22px; line-height:1; }
    .exam-days-label { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:0.5px; margin-top:2px; }
    .exam-info { flex:1; }
    .exam-title { font-size:14px; font-weight:700; }
    .exam-sub   { font-size:12px; color:var(--muted); margin-top:3px; }
    .exam-date  { font-size:11px; color:var(--muted); margin-top:2px; }

    /* PROFILE */
    .profile-section { margin-bottom:24px; }
    .profile-section-title { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:1px; color:var(--muted); margin-bottom:12px; }

    /* QUIZ */
    .quiz-option { width:100%; text-align:left; padding:12px 16px; border-radius:var(--radius-sm); border:1.5px solid var(--border); background:var(--bg); color:var(--text); font-size:13.5px; font-family:inherit; cursor:pointer; transition:all 0.15s; margin-bottom:8px; display:block; }
    .quiz-option:hover:not(:disabled) { border-color:var(--accent); background:var(--accent-lt); }
    .quiz-option.correct  { border-color:var(--green); background:#D1FAE5; color:#065F46; }
    .quiz-option.wrong    { border-color:var(--red);   background:#FEE2E2; color:#991B1B; }
    .quiz-option.revealed { border-color:var(--green); background:#D1FAE5; color:#065F46; }

    /* FLASHCARD */
    .flashcard-scene { width:100%; height:220px; perspective:1000px; cursor:pointer; }
    .flashcard-inner { position:relative; width:100%; height:100%; transition:transform 0.55s cubic-bezier(.4,0,.2,1); transform-style:preserve-3d; }
    .flashcard-inner.flipped { transform:rotateY(180deg); }
    .flashcard-face { position:absolute; inset:0; backface-visibility:hidden; border-radius:var(--radius); display:flex; flex-direction:column; align-items:center; justify-content:center; padding:28px; text-align:center; border:1px solid var(--border); }
    .flashcard-front { background:var(--surface); }
    .flashcard-back  { background:var(--accent-lt); transform:rotateY(180deg); }

    /* CHAT */
    .chat-messages { display:flex; flex-direction:column; gap:12px; padding:20px; overflow-y:auto; flex:1; }
    .chat-bubble { max-width:80%; padding:12px 16px; border-radius:16px; font-size:13.5px; line-height:1.6; }
    .chat-bubble.user { background:var(--accent); color:#fff; align-self:flex-end; border-bottom-right-radius:4px; }
    .chat-bubble.assistant { background:var(--bg); border:1px solid var(--border); align-self:flex-start; border-bottom-left-radius:4px; }
    .chat-input-row { display:flex; gap:10px; padding:16px 20px; border-top:1px solid var(--border); background:var(--surface); }

    @media (max-width:768px) {
      .sidebar { display:none; }
      .content { padding:20px 16px; }
      .topbar  { padding:14px 16px; }
      .grid-3,.grid-2 { grid-template-columns:1fr; }
      .edu-grid { grid-template-columns:1fr; }
      .style-grid { grid-template-columns:1fr; }
      .onboarding-card { padding:32px 24px; }
    }
  `}</style>
);

// ─── Toast ────────────────────────────────────────────────────────────────────
const toastReducer = (state, action) => {
  switch (action.type) {
    case "ADD":    return [...state, { id: action.id, msg: action.msg, type: action.toastType, exiting: false }];
    case "EXIT":   return state.map(t => t.id === action.id ? { ...t, exiting: true } : t);
    case "REMOVE": return state.filter(t => t.id !== action.id);
    default: return state;
  }
};
const ToastContext = ({ children }) => {
  const [toasts, dispatch] = useReducer(toastReducer, []);
  const push = useCallback((msg, toastType = "info") => {
    const id = Date.now() + Math.random();
    dispatch({ type: "ADD", id, msg, toastType });
    setTimeout(() => dispatch({ type: "EXIT",   id }), 2700);
    setTimeout(() => dispatch({ type: "REMOVE", id }), 3050);
  }, []);
  const dotColor = { error: "#EF4444", success: "#10B981", info: "var(--accent)" };
  return (
    <>
      {children(push)}
      <div className="toast-wrap">
        {toasts.map(t => (
          <div key={t.id} className={`toast${t.exiting ? " exiting" : ""}`}>
            <div className="toast-dot" style={{ background: dotColor[t.type] || dotColor.info }} />
            {t.msg}
          </div>
        ))}
      </div>
    </>
  );
};

// ─── Constants ────────────────────────────────────────────────────────────────
const fmt   = (n) => String(n).padStart(2, "0");
const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
const TIMER_MODES = { Focus: 1500, "Short Break": 300, "Long Break": 900 };
const DEFAULT_SUBJECTS = ["Math", "Physics", "Chemistry", "Biology", "History", "CS", "English", "Economics"];
const PRIORITIES  = ["High", "Medium", "Low"];
const PRI_COLORS  = { High: "#EF4444", Medium: "#F59E0B", Low: "#10B981" };
const EDUCATION_LEVELS = [
  { id: "highschool",    label: "High School",   sub: "Grades 9–12" },
  { id: "undergraduate", label: "Undergraduate", sub: "Bachelor's degree" },
  { id: "postgraduate",  label: "Postgraduate",  sub: "Master's / PhD" },
  { id: "selflearning",  label: "Self-Learning", sub: "Independent study" },
];
const STUDY_STYLES = [
  { id: "visual",   icon: "👁️", label: "Visual",         sub: "Diagrams, charts, mind maps" },
  { id: "reading",  icon: "📖", label: "Reading",        sub: "Notes, textbooks, summaries" },
  { id: "practice", icon: "✏️", label: "Practice-Based", sub: "Problems, quizzes, flashcards" },
];
const TOTAL_STEPS = 5;

// ─── Google Icon ──────────────────────────────────────────────────────────────
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.6 20H24v8h11.3C33.6 33.1 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 20-9 20-20 0-1.3-.1-2.7-.4-4z"/>
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.5 16 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4 24 4c-7.7 0-14.4 4.4-17.7 10.7z"/>
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-1.9 13.5-5.1l-6.2-5.2C29.4 35.5 26.8 36 24 36c-5.2 0-9.6-3-11.3-7.2l-6.6 5.1C9.4 39.5 16.2 44 24 44z"/>
    <path fill="#1976D2" d="M43.6 20H24v8h11.3c-.8 2.3-2.3 4.3-4.3 5.7l6.2 5.2C41 35.4 44 30.1 44 24c0-1.3-.1-2.7-.4-4z"/>
  </svg>
);

// ─── Login ────────────────────────────────────────────────────────────────────
const LoginScreen = ({ push }) => {
  const [loading, setLoading] = useState(false);
  const handleGoogle = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) { push("Login failed: " + error.message, "error"); setLoading(false); }
  };
  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-logo"><BookOpen size={26} color="#fff" /></div>
        <h1 className="login-title">StudyAI</h1>
        <p className="login-sub">Your AI-powered study planner.<br />Sign in to save your progress across all devices.</p>
        <button className="google-btn" onClick={handleGoogle} disabled={loading}>
          {loading ? <div className="spinner" /> : <GoogleIcon />}
          {loading ? "Redirecting…" : "Continue with Google"}
        </button>
        <div className="login-divider">Secure login powered by Supabase</div>
        <p style={{ fontSize: 11, color: "var(--muted)" }}>By signing in you agree to our Terms of Service.</p>
      </div>
    </div>
  );
};

// ─── Onboarding ───────────────────────────────────────────────────────────────
const OnboardingFlow = ({ user, onComplete, push }) => {
  const [step, setStep]           = useState(1);
  const [saving, setSaving]       = useState(false);
  const [displayName, setDisplayName] = useState(user?.user_metadata?.full_name || "");
  const [education,   setEducation]   = useState("");
  const [selectedSubs, setSelectedSubs] = useState([]);
  const [customSub,   setCustomSub]   = useState("");
  const [proficiency, setProficiency] = useState({});
  const [studyStyle,  setStudyStyle]  = useState("");
  const [dailyGoal,   setDailyGoal]   = useState(6);

  const addCustomSubject = () => {
    const s = customSub.trim();
    if (!s) return;
    if (!selectedSubs.includes(s)) setSelectedSubs(prev => [...prev, s]);
    setCustomSub("");
  };
  const toggleSubject = (s) => setSelectedSubs(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  const setProfFor = (sub, level) => setProficiency(prev => ({ ...prev, [sub]: level }));

  const canNext = () => {
    if (step === 1) return displayName.trim().length > 0;
    if (step === 2) return education !== "";
    if (step === 3) return selectedSubs.length > 0;
    if (step === 4) return true;
    if (step === 5) return studyStyle !== "";
    return true;
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const { saveProfile } = await import("./services/api");
      await saveProfile(user.id, {
        display_name:    displayName.trim(),
        education,
        subjects:        selectedSubs.map(name => ({ name, proficiency: proficiency[name] || "beginner" })),
        custom_subjects: selectedSubs.filter(s => !DEFAULT_SUBJECTS.includes(s)),
        study_style:     studyStyle,
        daily_goal:      Number(dailyGoal),
        onboarded:       true,
      });
      push("Welcome to StudyAI! 🎉", "success");
      onComplete();
    } catch (e) { push("Failed to save profile: " + e.message, "error"); }
    setSaving(false);
  };

  const StepDots = () => (
    <div className="onboarding-step-dots">
      {Array.from({ length: TOTAL_STEPS }, (_, i) => (
        <div key={i} className={`step-dot ${i + 1 < step ? "done" : i + 1 === step ? "active" : ""}`} />
      ))}
    </div>
  );
  const NavRow = ({ hideBack = false }) => (
    <div className="onboarding-nav">
      {!hideBack
        ? <button className="btn btn-outline" onClick={() => setStep(s => s - 1)}><ArrowLeft size={15}/> Back</button>
        : <div />}
      {step < TOTAL_STEPS
        ? <button className="btn btn-solid" onClick={() => setStep(s => s + 1)} disabled={!canNext()}>Next <ArrowRight size={15}/></button>
        : <button className="btn btn-solid" onClick={handleFinish} disabled={saving || !canNext()}>
            {saving ? <div className="spinner"/> : null}{saving ? "Saving…" : "Get Started 🚀"}
          </button>}
    </div>
  );

  return (
    <div className="onboarding-screen">
      <div className="onboarding-card">
        <StepDots />
        {step === 1 && (
          <div className="page">
            <div className="onboarding-icon"><GraduationCap size={26} color="var(--accent)" /></div>
            <h2 className="onboarding-title">Welcome to StudyAI</h2>
            <p className="onboarding-sub">Let's set up your personal study space. What should we call you?</p>
            <input className="input" placeholder="Your name" value={displayName} onChange={e => setDisplayName(e.target.value)} onKeyDown={e => e.key === "Enter" && canNext() && setStep(2)} autoFocus />
            <div style={{ marginTop: 16 }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", display: "block", marginBottom: 8 }}>Daily Study Goal (hours)</label>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <input className="input" type="number" min="1" max="16" value={dailyGoal} onChange={e => setDailyGoal(e.target.value)} style={{ maxWidth: 100 }} />
                <span style={{ fontSize: 13, color: "var(--muted)" }}>hours per day</span>
              </div>
            </div>
            <NavRow hideBack />
          </div>
        )}
        {step === 2 && (
          <div className="page">
            <div className="onboarding-icon"><BookOpen size={26} color="var(--accent)" /></div>
            <h2 className="onboarding-title">Education Level</h2>
            <p className="onboarding-sub">This helps AI tailor task difficulty and study recommendations to you.</p>
            <div className="edu-grid">
              {EDUCATION_LEVELS.map(e => (
                <button key={e.id} className={`edu-card${education === e.id ? " selected" : ""}`} onClick={() => setEducation(e.id)}>
                  <span className="edu-card-title">{e.label}</span>
                  <span className="edu-card-sub">{e.sub}</span>
                </button>
              ))}
            </div>
            <NavRow />
          </div>
        )}
        {step === 3 && (
          <div className="page">
            <div className="onboarding-icon"><Brain size={26} color="var(--accent)" /></div>
            <h2 className="onboarding-title">Your Subjects</h2>
            <p className="onboarding-sub">Select subjects you're studying. Add your own too.</p>
            <div className="chip-wrap" style={{ marginTop: 0 }}>
              {DEFAULT_SUBJECTS.map(s => (
                <button key={s} className={`chip${selectedSubs.includes(s) ? " selected" : ""}`} onClick={() => toggleSubject(s)}>{s}</button>
              ))}
              {selectedSubs.filter(s => !DEFAULT_SUBJECTS.includes(s)).map(s => (
                <button key={s} className="chip selected" onClick={() => toggleSubject(s)} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {s} <X size={12} />
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <input className="input" placeholder="Add custom subject (e.g. Organic Chemistry)" value={customSub} onChange={e => setCustomSub(e.target.value)} onKeyDown={e => e.key === "Enter" && addCustomSubject()} />
              <button className="btn btn-outline" style={{ flexShrink: 0 }} onClick={addCustomSubject}><Plus size={14} /></button>
            </div>
            {selectedSubs.length > 0 && <p style={{ fontSize: 12, color: "var(--green)", marginTop: 10, fontWeight: 600 }}>✓ {selectedSubs.length} subject{selectedSubs.length > 1 ? "s" : ""} selected</p>}
            <NavRow />
          </div>
        )}
        {step === 4 && (
          <div className="page">
            <div className="onboarding-icon"><Zap size={26} color="var(--accent)" /></div>
            <h2 className="onboarding-title">Your Proficiency</h2>
            <p className="onboarding-sub">Rate yourself in each subject so AI adjusts difficulty accordingly.</p>
            <div style={{ maxHeight: 300, overflowY: "auto", paddingRight: 4 }}>
              {selectedSubs.map(sub => (
                <div className="subject-row" key={sub}>
                  <span className="subject-row-name">{sub}</span>
                  <div className="prof-btns">
                    {[{ id: "beginner", label: "Beg", cls: "beg" }, { id: "intermediate", label: "Int", cls: "int" }, { id: "advanced", label: "Adv", cls: "adv" }].map(p => (
                      <button key={p.id} className={`prof-btn ${p.cls}${proficiency[sub] === p.id ? " sel" : ""}`} onClick={() => setProfFor(sub, p.id)}>{p.label}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <NavRow />
          </div>
        )}
        {step === 5 && (
          <div className="page">
            <div className="onboarding-icon"><Sparkles size={26} color="var(--accent)" /></div>
            <h2 className="onboarding-title">Study Style</h2>
            <p className="onboarding-sub">How do you learn best? AI will adjust recommendations based on your style.</p>
            <div className="style-grid">
              {STUDY_STYLES.map(s => (
                <button key={s.id} className={`style-card${studyStyle === s.id ? " selected" : ""}`} onClick={() => setStudyStyle(s.id)}>
                  <div className="style-card-icon">{s.icon}</div>
                  <div className="style-card-title">{s.label}</div>
                  <div className="style-card-sub">{s.sub}</div>
                </button>
              ))}
            </div>
            <NavRow />
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Timer ────────────────────────────────────────────────────────────────────
const Timer = ({ push }) => {
  const [mode, setMode]       = useState("Focus");
  const [time, setTime]       = useState(TIMER_MODES["Focus"]);
  const [running, setRunning] = useState(false);
  const ref = useRef(null);
  const total = TIMER_MODES[mode];
  useEffect(() => {
    if (!running) { clearInterval(ref.current); return; }
    ref.current = setInterval(() => {
      setTime(t => { if (t <= 1) { clearInterval(ref.current); setRunning(false); push("Session complete! 🎉", "success"); return 0; } return t - 1; });
    }, 1000);
    return () => clearInterval(ref.current);
  }, [running]);
  const switchMode = (m) => { setMode(m); setTime(TIMER_MODES[m]); setRunning(false); };
  const r = 54, circ = 2 * Math.PI * r;
  const offset = circ * (1 - time / total);
  return (
    <div className="card" style={{ textAlign: "center" }}>
      <p className="card-title" style={{ textAlign: "left" }}>Pomodoro Timer</p>
      <div className="timer-tabs" style={{ justifyContent: "center" }}>
        {Object.keys(TIMER_MODES).map(m => <button key={m} className={`timer-tab${mode === m ? " active" : ""}`} onClick={() => switchMode(m)}>{m}</button>)}
      </div>
      <div className="timer-ring">
        <svg className="timer-svg" width="140" height="140" viewBox="0 0 140 140">
          <circle className="timer-track" cx="70" cy="70" r={r} />
          <circle className="timer-prog" cx="70" cy="70" r={r} strokeDasharray={circ} strokeDashoffset={offset} />
        </svg>
        <div className="timer-text">
          <span className="timer-time">{fmt(Math.floor(time / 60))}:{fmt(time % 60)}</span>
          <span className="timer-mode">{mode}</span>
        </div>
      </div>
      <div className="timer-controls">
        <button className="btn-icon btn-ghost" onClick={() => { setTime(TIMER_MODES[mode]); setRunning(false); }}><RotateCcw size={15} /></button>
        <button className="btn-icon btn-primary" onClick={() => setRunning(r => !r)}>{running ? <Pause size={17} /> : <Play size={17} />}</button>
      </div>
    </div>
  );
};

// ─── Dashboard ────────────────────────────────────────────────────────────────
const Dashboard = ({ tasks, toggleTask, deleteTask, loading, push, profile, exams }) => {
  const done = tasks.filter(t => t.done).length;
  const pct  = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const name = profile?.display_name || "Student";
  const nextExam = exams?.[0] || null;
  const daysUntil = nextExam ? Math.ceil((new Date(nextExam.exam_date) - new Date()) / (1000 * 60 * 60 * 24)) : null;

  const handleToggle = async (id) => {
    try { await toggleTask(id); push(tasks.find(t => t.id === id)?.done ? "Marked incomplete" : "Task complete! ✓", "success"); }
    catch { push("Failed to update task", "error"); }
  };
  const handleDelete = async (id) => {
    try { await deleteTask(id); push("Task removed"); }
    catch { push("Failed to delete task", "error"); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ marginBottom: 4 }}>
        <h2 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 28, letterSpacing: -0.5 }}>
          Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, {name} 👋
        </h2>
        <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>
          {profile?.study_style ? `${profile.study_style.charAt(0).toUpperCase() + profile.study_style.slice(1)} learner` : ""}
          {profile?.education ? ` · ${EDUCATION_LEVELS.find(e => e.id === profile.education)?.label || ""}` : ""}
        </p>
      </div>
      <div className="grid-3">
        {[
          { icon: <Flame size={20} color="#F59E0B"/>, bg: "#FEF3C7",         val: "7",                  label: "Day Streak" },
          { icon: <Clock size={20} color="#5B6AF0"/>, bg: "var(--accent-lt)", val: "4.2h",               label: "Studied Today" },
          { icon: <BookOpen size={20} color="#10B981"/>, bg: "#D1FAE5",       val: `${done}/${tasks.length}`, label: "Tasks Done" },
        ].map(s => (
          <div className="card" key={s.label}>
            <div className="stat-icon" style={{ background: s.bg }}>{s.icon}</div>
            <div className="stat-val">{s.val}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>
      {nextExam && (
        <div className="card" style={{ background: daysUntil <= 3 ? "#FEF2F2" : daysUntil <= 7 ? "#FFFBEB" : "var(--accent-lt)", border: `1px solid ${daysUntil <= 3 ? "#FECACA" : daysUntil <= 7 ? "#FDE68A" : "var(--border)"}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ fontSize: 28 }}>{daysUntil <= 3 ? "🚨" : daysUntil <= 7 ? "⚠️" : "📅"}</div>
            <div>
              <p style={{ fontWeight: 700, fontSize: 14 }}>Next Exam: {nextExam.title}</p>
              <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                {nextExam.subject} · {daysUntil === 0 ? "Today!" : daysUntil === 1 ? "Tomorrow!" : `${daysUntil} days away`}
              </p>
            </div>
            <span className={`badge ${daysUntil <= 3 ? "badge-red" : daysUntil <= 7 ? "badge-amber" : "badge-blue"}`} style={{ marginLeft: "auto" }}>{daysUntil}d</span>
          </div>
        </div>
      )}
      <div className="grid-2">
        <div className="card">
          <p className="card-title">Today's Tasks</p>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>{pct}% complete</span>
            <span className={`badge ${pct === 100 ? "badge-green" : "badge-blue"}`}>{done}/{tasks.length}</span>
          </div>
          <div className="prog-bar"><div className="prog-fill" style={{ width: `${pct}%` }} /></div>
          <div style={{ marginTop: 16 }}>
            {loading && <div style={{ textAlign: "center", padding: "20px 0" }}><div className="spinner" style={{ margin: "0 auto" }} /></div>}
            {!loading && tasks.length === 0 && <div className="task-empty"><Target size={28} style={{ margin: "0 auto 8px", display: "block", opacity: 0.3 }} />No tasks yet — add some in Planner</div>}
            {tasks.slice(0, 5).map(t => (
              <div className="task-item" key={t.id}>
                <div className={`task-check${t.done ? " checked" : ""}`} onClick={() => handleToggle(t.id)}>{t.done && <Check size={12} color="#fff" />}</div>
                <span className={`task-label${t.done ? " done" : ""}`}>{t.title}</span>
                <button className="task-del" onClick={() => handleDelete(t.id)}><Trash2 size={13} /></button>
              </div>
            ))}
            {tasks.length > 5 && <p style={{ fontSize: 12, color: "var(--muted)", textAlign: "center", marginTop: 8 }}>+{tasks.length - 5} more in Planner</p>}
          </div>
        </div>
        <Timer push={push} />
      </div>
    </div>
  );
};

// ─── Planner ──────────────────────────────────────────────────────────────────
const Planner = ({ tasks, addTask, toggleTask, deleteTask, loading, push, profile, exams }) => {
  const [text, setText]         = useState("");
  const [subject, setSubject]   = useState("");
  const [priority, setPriority] = useState("Medium");
  const [saving, setSaving]     = useState(false);
  const [prioritizing, setPrioritizing] = useState(false);
  const [prioritizedTasks, setPrioritizedTasks] = useState(null);

  const subjectList = profile?.subjects?.length ? profile.subjects.map(s => s.name) : DEFAULT_SUBJECTS;

  const handleAdd = async () => {
    if (!text.trim()) { push("Please enter a task name", "error"); return; }
    setSaving(true);
    try { await addTask({ title: text.trim(), subject, priority }); setText(""); setSubject(""); push("Task added ✓", "success"); }
    catch (e) { push("Failed to add task: " + e.message, "error"); }
    setSaving(false);
  };

  const handlePrioritize = async () => {
    if (!tasks.length) { push("No tasks to prioritize", "error"); return; }
    setPrioritizing(true);
    try {
      const result = await prioritizeTasks(tasks, exams || []);
      setPrioritizedTasks(result);
      push("Tasks prioritized by AI ✨", "success");
    } catch (e) { push("Prioritization failed: " + e.message, "error"); }
    setPrioritizing(false);
  };

  const displayTasks = prioritizedTasks || tasks;

  const handleToggle = async (id) => {
    try { await toggleTask(id); push(tasks.find(t => t.id === id)?.done ? "Marked incomplete" : "Task complete! ✓", "success"); }
    catch { push("Failed to update task", "error"); }
  };
  const handleDelete = async (id) => {
    try { await deleteTask(id); setPrioritizedTasks(null); push("Task removed"); }
    catch { push("Failed to delete task", "error"); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="card">
        <p className="card-title">New Task</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input className="input" placeholder="e.g. Complete Chapter 5 exercises" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAdd()} />
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 160 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 6 }}>Subject</p>
              <div className="chip-wrap" style={{ marginTop: 0 }}>
                {subjectList.map(s => <button key={s} className={`chip${subject === s ? " selected" : ""}`} onClick={() => setSubject(s === subject ? "" : s)}>{s}</button>)}
              </div>
            </div>
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 6 }}>Priority</p>
              <div style={{ display: "flex", gap: 6 }}>
                {PRIORITIES.map(p => <button key={p} style={{ padding: "6px 14px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", border: `1.5px solid ${PRI_COLORS[p]}`, background: priority === p ? PRI_COLORS[p] : "transparent", color: priority === p ? "#fff" : PRI_COLORS[p], transition: "all 0.15s" }} onClick={() => setPriority(p)}>{p}</button>)}
              </div>
            </div>
          </div>
          <button className="btn btn-solid" style={{ alignSelf: "flex-start" }} onClick={handleAdd} disabled={saving}>
            {saving ? <div className="spinner" /> : <Plus size={15} />} Add Task
          </button>
        </div>
      </div>

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <p className="card-title" style={{ margin: 0 }}>All Tasks ({tasks.length})</p>
          <button className="btn btn-outline" style={{ padding: "6px 14px", fontSize: 12 }} onClick={handlePrioritize} disabled={prioritizing || !tasks.length}>
            {prioritizing ? <div className="spinner" /> : <Zap size={13} />}
            {prioritizing ? "Prioritizing…" : "AI Prioritize"}
          </button>
        </div>
        {prioritizedTasks && (
          <div style={{ padding: "8px 12px", background: "var(--accent-lt)", borderRadius: "var(--radius-sm)", marginBottom: 12, fontSize: 12, color: "var(--accent)", fontWeight: 600 }}>
            ✨ Tasks reordered by AI based on your exam dates
            <button onClick={() => setPrioritizedTasks(null)} style={{ marginLeft: 10, background: "none", border: "none", cursor: "pointer", color: "var(--accent)", fontSize: 11, textDecoration: "underline", fontFamily: "inherit" }}>Reset</button>
          </div>
        )}
        {loading && <div style={{ textAlign: "center", padding: "20px 0" }}><div className="spinner" style={{ margin: "0 auto" }} /></div>}
        {!loading && tasks.length === 0 && <div className="task-empty"><CalendarDays size={28} style={{ margin: "0 auto 8px", display: "block", opacity: 0.3 }} />No tasks yet. Add your first one above!</div>}
        {displayTasks.map(t => (
          <div className="task-item" key={t.id}>
            <div className={`task-check${t.done ? " checked" : ""}`} onClick={() => handleToggle(t.id)}>{t.done && <Check size={12} color="#fff" />}</div>
            <div style={{ flex: 1 }}>
              <span className={`task-label${t.done ? " done" : ""}`}>{t.title}</span>
              <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                {t.subject && <span className="badge badge-blue">{t.subject}</span>}
                {t.priority && <span style={{ padding: "2px 8px", borderRadius: 20, fontSize: 10, fontWeight: 700, background: `${PRI_COLORS[t.priority]}20`, color: PRI_COLORS[t.priority] }}>{t.priority}</span>}
                {t.reason && <span style={{ fontSize: 10, color: "var(--muted)", fontStyle: "italic" }}>{t.reason}</span>}
              </div>
            </div>
            <button className="task-del" onClick={() => handleDelete(t.id)}><Trash2 size={13} /></button>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── AI Tools (Quiz + Flashcards + Chat tabs) ─────────────────────────────────
const QuizGenerator = ({ user, profile, push }) => {
  const [topic,      setTopic]      = useState("");
  const [subject,    setSubject]    = useState("");
  const [count,      setCount]      = useState(5);
  const [difficulty, setDifficulty] = useState("intermediate");
  const [questions,  setQuestions]  = useState(null);
  const [current,    setCurrent]    = useState(0);
  const [selected,   setSelected]   = useState(null);
  const [revealed,   setRevealed]   = useState(false);
  const [score,      setScore]      = useState(0);
  const [finished,   setFinished]   = useState(false);
  const [loading,    setLoading]    = useState(false);

  const subjectList = profile?.subjects?.length ? profile.subjects.map(s => s.name) : DEFAULT_SUBJECTS;

  const handleGenerate = async () => {
    if (!topic.trim()) { push("Enter a topic first", "error"); return; }
    setLoading(true); setQuestions(null); setFinished(false); setScore(0); setCurrent(0);
    try {
      const qs = await generateQuiz(topic, subject, count, difficulty);
      setQuestions(qs);
      push(`${qs.length} questions ready!`, "success");
    } catch (e) { push("Quiz generation failed: " + e.message, "error"); }
    setLoading(false);
  };

  const getCorrectOption = (question) => {
  const index = question.answer.charCodeAt(0) - 65; // A=0, B=1, C=2, D=3
  return question.options[index];
};

const handleSelect = (option) => {
  if (revealed) return;

  const correctOption = getCorrectOption(questions[current]);

  setSelected(option);
  setRevealed(true);

  if (option === correctOption) {
    setScore(s => s + 1);
  }
};

  const handleNext = () => {
    if (current + 1 >= questions.length) {
      setFinished(true);
      if (user?.id) {
        saveQuizAttempt(user.id, { subject: subject || topic, topic, score: score + (selected === getCorrectOption(questions[current]) ? 1 : 0), total: questions.length, questions }).catch(() => {});
      }
    } else {
      setCurrent(c => c + 1); setSelected(null); setRevealed(false);
    }
  };

  const reset = () => { setQuestions(null); setFinished(false); setScore(0); setCurrent(0); setSelected(null); setRevealed(false); };

  const q = questions?.[current];
  const finalScore = finished ? score : score + (selected === q?.answer ? 1 : 0);
  const pct = questions ? Math.round((finalScore / questions.length) * 100) : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Config card */}
      <div className="card">
        <p className="card-title">Quiz Generator</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input className="input" placeholder="Topic (e.g. Photosynthesis, Newton's Laws, World War 2)" value={topic} onChange={e => setTopic(e.target.value)} onKeyDown={e => e.key === "Enter" && handleGenerate()} />
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 160 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 6 }}>Subject</p>
              <div className="chip-wrap" style={{ marginTop: 0 }}>
                {subjectList.slice(0, 6).map(s => <button key={s} className={`chip${subject === s ? " selected" : ""}`} onClick={() => setSubject(s === subject ? "" : s)}>{s}</button>)}
              </div>
            </div>
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 6 }}>Questions</p>
              <div style={{ display: "flex", gap: 6 }}>
                {[5, 7, 10].map(n => <button key={n} className={`chip${count === n ? " selected" : ""}`} onClick={() => setCount(n)}>{n}</button>)}
              </div>
            </div>
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 6 }}>Difficulty</p>
              <div style={{ display: "flex", gap: 6 }}>
                {["beginner", "intermediate", "advanced"].map(d => <button key={d} className={`chip${difficulty === d ? " selected" : ""}`} onClick={() => setDifficulty(d)}>{d}</button>)}
              </div>
            </div>
          </div>
          <button className="btn btn-solid" style={{ alignSelf: "flex-start" }} onClick={handleGenerate} disabled={loading}>
            {loading ? <div className="spinner" /> : <Brain size={15} />}
            {loading ? "Generating…" : "Generate Quiz"}
          </button>
        </div>
      </div>

      {/* Quiz in progress */}
      {questions && !finished && q && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>Question {current + 1} of {questions.length}</span>
            <span className="badge badge-blue">Score: {score}</span>
          </div>
          <div className="prog-bar" style={{ marginBottom: 20 }}><div className="prog-fill" style={{ width: `${((current) / questions.length) * 100}%` }} /></div>
          <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 20, lineHeight: 1.5 }}>{q.question}</p>
          {q.options.map(opt => {
            let cls = "";
          if (revealed) {
            const correctOption = getCorrectOption(q);

            if (opt === correctOption) cls = " correct";
            else if (opt === selected) cls = " wrong";
          }
            return (
              <button key={opt} className={`quiz-option${cls}`} onClick={() => handleSelect(opt)} disabled={revealed}>
                {opt}
              </button>
            );
          })}
          {revealed && (() => {
            const correctOption = getCorrectOption(q);
            const isCorrect = selected === correctOption;

            return (
              <div style={{ marginTop: 14, padding: "12px 16px", background: "var(--bg)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                <p style={{ fontSize: 12, fontWeight: 700, color: isCorrect ? "var(--green)" : "var(--red)", marginBottom: 4 }}>
                  {isCorrect ? "✓ Correct!" : `✗ Correct answer: ${correctOption}`}
                </p>
                <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5 }}>{q.explanation}</p>
              </div>
            );
          })()}
          {revealed && (
            <button className="btn btn-solid" style={{ marginTop: 16 }} onClick={handleNext}>
              {current + 1 >= questions.length ? "Finish Quiz" : "Next Question"} <ArrowRight size={14} />
            </button>
          )}
        </div>
      )}

      {/* Results */}
      {finished && questions && (
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>{pct >= 80 ? "🎉" : pct >= 50 ? "👍" : "📚"}</div>
          <h3 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 26, marginBottom: 8 }}>Quiz Complete!</h3>
          <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 20 }}>You scored {score} out of {questions.length}</p>
          <div style={{ width: 100, height: 100, borderRadius: "50%", background: pct >= 80 ? "#D1FAE5" : pct >= 50 ? "#FEF3C7" : "#FEE2E2", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", margin: "0 auto 24px" }}>
            <span style={{ fontFamily: "'DM Serif Display', serif", fontSize: 28, color: pct >= 80 ? "var(--green)" : pct >= 50 ? "var(--amber)" : "var(--red)" }}>{pct}%</span>
          </div>
          {pct < 70 && <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 20 }}>💡 Tip: This topic has been marked as a weak area. AI will focus on it in future plans.</p>}
          <button className="btn btn-solid" onClick={reset}><RotateCw size={14} /> Try Another Quiz</button>
        </div>
      )}
    </div>
  );
};

const FlashcardGenerator = ({ profile, push }) => {
  const [topic,     setTopic]     = useState("");
  const [subject,   setSubject]   = useState("");
  const [count,     setCount]     = useState(8);
  const [cards,     setCards]     = useState(null);
  const [current,   setCurrent]   = useState(0);
  const [flipped,   setFlipped]   = useState(false);
  const [loading,   setLoading]   = useState(false);

  const subjectList = profile?.subjects?.length ? profile.subjects.map(s => s.name) : DEFAULT_SUBJECTS;

  const handleGenerate = async () => {
    if (!topic.trim()) { push("Enter a topic first", "error"); return; }
    setLoading(true); setCards(null); setCurrent(0); setFlipped(false);
    try {
      const result = await generateFlashcards(topic, subject, count);
      setCards(result);
      push(`${result.length} flashcards ready!`, "success");
    } catch (e) { push("Flashcard generation failed: " + e.message, "error"); }
    setLoading(false);
  };

  const next = () => { setCurrent(c => Math.min(c + 1, cards.length - 1)); setFlipped(false); };
  const prev = () => { setCurrent(c => Math.max(c - 1, 0)); setFlipped(false); };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="card">
        <p className="card-title">Flashcard Generator</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input className="input" placeholder="Topic (e.g. Mitosis, Calculus Integration, French Revolution)" value={topic} onChange={e => setTopic(e.target.value)} onKeyDown={e => e.key === "Enter" && handleGenerate()} />
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 6 }}>Subject</p>
              <div className="chip-wrap" style={{ marginTop: 0 }}>
                {subjectList.slice(0, 6).map(s => <button key={s} className={`chip${subject === s ? " selected" : ""}`} onClick={() => setSubject(s === subject ? "" : s)}>{s}</button>)}
              </div>
            </div>
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 6 }}>Cards</p>
              <div style={{ display: "flex", gap: 6 }}>
                {[6, 8, 12].map(n => <button key={n} className={`chip${count === n ? " selected" : ""}`} onClick={() => setCount(n)}>{n}</button>)}
              </div>
            </div>
          </div>
          <button className="btn btn-solid" style={{ alignSelf: "flex-start" }} onClick={handleGenerate} disabled={loading}>
            {loading ? <div className="spinner" /> : <Sparkles size={15} />}
            {loading ? "Generating…" : "Generate Flashcards"}
          </button>
        </div>
      </div>

      {cards && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <p className="card-title" style={{ margin: 0 }}>Card {current + 1} of {cards.length}</p>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>Click card to flip</span>
          </div>
          <div className="prog-bar" style={{ marginBottom: 20 }}><div className="prog-fill" style={{ width: `${((current + 1) / cards.length) * 100}%` }} /></div>

          <div className="flashcard-scene" onClick={() => setFlipped(f => !f)}>
            <div className={`flashcard-inner${flipped ? " flipped" : ""}`}>
              <div className="flashcard-face flashcard-front">
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "var(--muted)", marginBottom: 16 }}>Question</div>
                <p style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.5 }}>{cards[current].front}</p>
                <div style={{ marginTop: 20, fontSize: 12, color: "var(--muted)" }}>👆 Tap to reveal answer</div>
              </div>
              <div className="flashcard-face flashcard-back">
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "var(--accent)", marginBottom: 16 }}>Answer</div>
                <p style={{ fontSize: 15, lineHeight: 1.6 }}>{cards[current].back}</p>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 20 }}>
            <button className="btn btn-outline" onClick={prev} disabled={current === 0}><ArrowLeft size={14} /> Prev</button>
            <button className="btn btn-outline" onClick={() => setFlipped(f => !f)}><RotateCw size={14} /> Flip</button>
            <button className="btn btn-solid" onClick={next} disabled={current === cards.length - 1}>Next <ArrowRight size={14} /></button>
          </div>

          {/* All cards list */}
          <div style={{ marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 16 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 12 }}>All Cards</p>
            {cards.map((c, i) => (
              <div key={i} onClick={() => { setCurrent(i); setFlipped(false); }}
                style={{ padding: "10px 14px", borderRadius: "var(--radius-sm)", border: `1px solid ${i === current ? "var(--accent)" : "var(--border)"}`, background: i === current ? "var(--accent-lt)" : "var(--bg)", marginBottom: 6, cursor: "pointer", transition: "all 0.15s" }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: i === current ? "var(--accent)" : "var(--text)" }}>{i + 1}. {c.front}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const StudyChat = ({ profile, push }) => {
  const [messages,  setMessages]  = useState([
    { role: "assistant", content: `Hi! I'm your StudyAI assistant 👋 Ask me anything — I can explain concepts, summarize topics, solve problems, or help you study smarter.` }
  ]);
  const [input,    setInput]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;
    const userMsg = { role: "user", content: text };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const reply = await sendChatMessage([...messages, userMsg], profile);
      setMessages(prev => [...prev, { role: "assistant", content: reply }]);
    } catch (e) { push("Chat failed: " + e.message, "error"); }
    setLoading(false);
  };

  return (
    <div className="card" style={{ display: "flex", flexDirection: "column", height: 600, padding: 0, overflow: "hidden" }}>
      <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: 10, background: "var(--accent-lt)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <MessageCircle size={16} color="var(--accent)" />
        </div>
        <div>
          <p style={{ fontWeight: 700, fontSize: 14 }}>AI Study Chat</p>
          <p style={{ fontSize: 11, color: "var(--muted)" }}>Ask anything about your subjects</p>
        </div>
        <button className="btn btn-outline" style={{ marginLeft: "auto", padding: "5px 12px", fontSize: 11 }} onClick={() => setMessages([{ role: "assistant", content: "Hi! I'm your StudyAI assistant 👋 Ask me anything!" }])}>
          Clear
        </button>
      </div>
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble ${m.role}`} style={{ whiteSpace: "pre-wrap" }}>{m.content}</div>
        ))}
        {loading && (
          <div className="chat-bubble assistant">
            <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
              <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
              <span style={{ fontSize: 12, color: "var(--muted)" }}>Thinking…</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="chat-input-row">
        <input className="input" placeholder="Ask anything… (e.g. explain recursion, summarize photosynthesis)" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSend()} style={{ flex: 1 }} />
        <button className="btn-icon btn-primary" onClick={handleSend} disabled={loading || !input.trim()}>
          <Send size={16} />
        </button>
      </div>
    </div>
  );
};

// ─── AI Tools Hub (tabs) ──────────────────────────────────────────────────────
const AITools = ({ user, profile, addManyTasks, push, exams }) => {
  const [tab, setTab] = useState("plan");
  const [subjects, setSubjects] = useState([]);
  const [plan, setPlan]         = useState(null);
  const [loading, setLoading]   = useState(false);

  const subjectList = profile?.subjects?.length ? profile.subjects.map(s => s.name) : DEFAULT_SUBJECTS;
  const toggle = (s) => setSubjects(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

  const generate = async () => {
    if (!subjects.length) { push("Select at least one subject", "error"); return; }
    setLoading(true); setPlan(null);
    try { const tasks = await generateAIPlan(subjects); setPlan(tasks); push("Study plan generated ✨", "success"); }
    catch (e) { push("AI generation failed: " + e.message, "error"); }
    setLoading(false);
  };

  const addAll = async () => {
    try { await addManyTasks(plan); push(`${plan.length} tasks added to Planner!`, "success"); }
    catch (e) { push("Failed to save tasks: " + e.message, "error"); }
  };

  const TABS = [
    { id: "plan",       label: "📋 Plan Generator" },
    { id: "quiz",       label: "🧠 Quiz" },
    { id: "flashcards", label: "🃏 Flashcards" },
    { id: "chat",       label: "💬 Study Chat" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{ padding: "8px 18px", borderRadius: 20, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", border: `1.5px solid ${tab === t.id ? "var(--accent)" : "var(--border)"}`, background: tab === t.id ? "var(--accent)" : "var(--surface)", color: tab === t.id ? "#fff" : "var(--muted)", transition: "all 0.15s" }}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "plan" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: "var(--accent-lt)", display: "flex", alignItems: "center", justifyContent: "center" }}><Sparkles size={18} color="var(--accent)" /></div>
              <div>
                <p style={{ fontWeight: 700, fontSize: 15 }}>AI Plan Generator</p>
                <p style={{ fontSize: 12, color: "var(--muted)" }}>Pick subjects — get a real AI-generated daily study plan</p>
              </div>
            </div>
            <div style={{ height: 1, background: "var(--border)", margin: "14px 0" }} />
            <p style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 10 }}>Select Subjects</p>
            <div className="chip-wrap">
              {subjectList.map(s => <button key={s} className={`chip${subjects.includes(s) ? " selected" : ""}`} onClick={() => toggle(s)}>{s}</button>)}
            </div>
            <div style={{ marginTop: 18 }}>
              <button className="btn btn-solid" onClick={generate} disabled={loading}>
                {loading ? <div className="spinner" /> : <Sparkles size={14} />}
                {loading ? "Generating…" : "Generate Plan"}
              </button>
            </div>
          </div>
          {plan && (
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <p className="card-title" style={{ margin: 0 }}>Your Study Plan ({plan.length} tasks)</p>
                <button className="btn btn-outline" style={{ padding: "6px 14px", fontSize: 12 }} onClick={addAll}><Plus size={13} /> Add All to Planner</button>
              </div>
              {plan.map((p, i) => (
                <div className="ai-plan-item" key={i} style={{ animationDelay: `${i * 0.04}s` }}>
                  <div className="ai-plan-num">{i + 1}</div>
                  <div>
                    <p style={{ fontSize: 13.5, fontWeight: 500 }}>{p.task}</p>
                    <span className="badge badge-blue" style={{ marginTop: 4 }}>{p.subject}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {tab === "quiz"       && <QuizGenerator      user={user} profile={profile} push={push} />}
      {tab === "flashcards" && <FlashcardGenerator profile={profile} push={push} />}
      {tab === "chat"       && <StudyChat          profile={profile} push={push} />}
    </div>
  );
};

// ─── Exam Calendar ────────────────────────────────────────────────────────────
const ExamCalendar = ({ user, push, profile }) => {
  const [exams, setExams]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [title,   setTitle]   = useState("");
  const [subject, setSubject] = useState("");
  const [date,    setDate]    = useState("");
  const [notes,   setNotes]   = useState("");

  const subjectList = profile?.subjects?.length ? profile.subjects.map(s => s.name) : DEFAULT_SUBJECTS;

  const loadExams = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try { const data = await fetchExams(user.id); setExams(data); }
    catch (e) { push("Failed to load exams: " + e.message, "error"); }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => { loadExams(); }, [loadExams]);

  const handleAdd = async () => {
    if (!title.trim() || !date) { push("Please fill in title and date", "error"); return; }
    setSaving(true);
    try {
      const saved = await saveExam(user.id, { title: title.trim(), subject: subject || "General", exam_date: date, notes: notes.trim() });
      setExams(prev => [...prev, saved].sort((a, b) => new Date(a.exam_date) - new Date(b.exam_date)));
      setTitle(""); setSubject(""); setDate(""); setNotes("");
      push("Exam added ✓", "success");
    } catch (e) { push("Failed to add exam: " + e.message, "error"); }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    try { await deleteExam(id, user.id); setExams(prev => prev.filter(e => e.id !== id)); push("Exam removed"); }
    catch (e) { push("Failed to delete: " + e.message, "error"); }
  };

  const getDaysUntil = (dateStr) => Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24));
  const getColors = (days) => {
    if (days < 0)  return { bg: "#F3F4F6", text: "#6B7280" };
    if (days <= 3) return { bg: "#FEE2E2", text: "#991B1B" };
    if (days <= 7) return { bg: "#FEF3C7", text: "#B45309" };
    return { bg: "var(--accent-lt)", text: "var(--accent)" };
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="card">
        <p className="card-title">Add Exam / Deadline</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input className="input" placeholder="Exam title (e.g. Final Exam, Assignment 3)" value={title} onChange={e => setTitle(e.target.value)} />
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 6 }}>Subject</p>
            <div className="chip-wrap" style={{ marginTop: 0 }}>
              {subjectList.map(s => <button key={s} className={`chip${subject === s ? " selected" : ""}`} onClick={() => setSubject(s === subject ? "" : s)}>{s}</button>)}
            </div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", display: "block", marginBottom: 6 }}>Date</label>
              <input className="input" type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.7px", display: "block", marginBottom: 6 }}>Notes (optional)</label>
              <input className="input" placeholder="e.g. Chapters 1–5" value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
          </div>
          <button className="btn btn-solid" style={{ alignSelf: "flex-start" }} onClick={handleAdd} disabled={saving}>
            {saving ? <div className="spinner" /> : <Plus size={15} />} Add Exam
          </button>
        </div>
      </div>
      <div className="card">
        <p className="card-title">Upcoming Exams & Deadlines ({exams.length})</p>
        {loading && <div style={{ textAlign: "center", padding: "20px 0" }}><div className="spinner" style={{ margin: "0 auto" }} /></div>}
        {!loading && exams.length === 0 && <div className="task-empty"><Calendar size={28} style={{ margin: "0 auto 8px", display: "block", opacity: 0.3 }} />No exams added yet.</div>}
        {exams.map(exam => {
          const days = getDaysUntil(exam.exam_date);
          const colors = getColors(days);
          return (
            <div className="exam-item" key={exam.id}>
              <div className="exam-countdown" style={{ background: colors.bg }}>
                <div className="exam-days" style={{ color: colors.text }}>{days < 0 ? "✓" : days}</div>
                <div className="exam-days-label" style={{ color: colors.text }}>{days < 0 ? "done" : "days"}</div>
              </div>
              <div className="exam-info">
                <div className="exam-title">{exam.title}</div>
                <div className="exam-sub"><span className="badge badge-blue">{exam.subject}</span></div>
                <div className="exam-date">{new Date(exam.exam_date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}{exam.notes && ` · ${exam.notes}`}</div>
              </div>
              <button className="task-del" onClick={() => handleDelete(exam.id)}><Trash2 size={14} /></button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Analytics ────────────────────────────────────────────────────────────────
const weekData = [
  { day: "Mon", hours: 2.5, tasks: 4 }, { day: "Tue", hours: 4.0, tasks: 7 },
  { day: "Wed", hours: 3.2, tasks: 5 }, { day: "Thu", hours: 5.1, tasks: 9 },
  { day: "Fri", hours: 4.8, tasks: 8 }, { day: "Sat", hours: 1.5, tasks: 2 }, { day: "Sun", hours: 3.0, tasks: 6 },
];
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 14px", fontSize: 12, fontFamily: "Sora,sans-serif" }}>
      <p style={{ fontWeight: 700, marginBottom: 4 }}>{label}</p>
      {payload.map(p => <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}{p.name === "hours" ? "h" : ""}</p>)}
    </div>
  );
};
const Analytics = ({ tasks, user }) => {
  const [attempts, setAttempts] = useState([]);
  useEffect(() => {
    if (user?.id) fetchQuizAttempts(user.id).then(setAttempts).catch(() => {});
  }, [user?.id]);

  const done = tasks.filter(t => t.done).length;
  const pct  = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  // Weak areas: subjects where avg score < 60%
  const weakAreas = Object.entries(
    attempts.reduce((acc, a) => {
      if (!acc[a.subject]) acc[a.subject] = { total: 0, score: 0 };
      acc[a.subject].total += a.total;
      acc[a.subject].score += a.score;
      return acc;
    }, {})
  ).filter(([, v]) => (v.score / v.total) < 0.6).map(([subject]) => subject);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="grid-3">
        {[
          { label: "Avg Daily Hours",   val: "3.7h",      icon: <Clock   size={18} color="#5B6AF0"/>, bg: "var(--accent-lt)" },
          { label: "Weekly Tasks Done", val: "41",        icon: <Check   size={18} color="#10B981"/>, bg: "#D1FAE5" },
          { label: "Completion Rate",   val: `${pct}%`,   icon: <Target  size={18} color="#F59E0B"/>, bg: "#FEF3C7" },
        ].map(s => (
          <div className="card" key={s.label}>
            <div className="stat-icon" style={{ background: s.bg }}>{s.icon}</div>
            <div className="stat-val">{s.val}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {weakAreas.length > 0 && (
        <div className="card" style={{ background: "#FEF2F2", border: "1px solid #FECACA" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <AlertTriangle size={18} color="var(--red)" />
            <p style={{ fontWeight: 700, fontSize: 14, color: "var(--red)" }}>Weak Areas Detected</p>
          </div>
          <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 10 }}>You're scoring below 60% in these subjects. AI will prioritize them in future plans.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {weakAreas.map(s => <span key={s} className="badge badge-red">{s}</span>)}
          </div>
        </div>
      )}

      {attempts.length > 0 && (
        <div className="card">
          <p className="card-title">Recent Quiz Scores</p>
          {attempts.slice(0, 5).map((a, i) => {
            const pct = Math.round((a.score / a.total) * 100);
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: pct >= 80 ? "#D1FAE5" : pct >= 50 ? "#FEF3C7" : "#FEE2E2", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Award size={16} color={pct >= 80 ? "var(--green)" : pct >= 50 ? "var(--amber)" : "var(--red)"} />
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 13, fontWeight: 600 }}>{a.topic}</p>
                  <p style={{ fontSize: 11, color: "var(--muted)" }}>{a.subject} · {new Date(a.created_at).toLocaleDateString()}</p>
                </div>
                <span className={`badge ${pct >= 80 ? "badge-green" : pct >= 50 ? "badge-amber" : "badge-red"}`}>{pct}%</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="card">
        <p className="card-title">Study Hours — This Week</p>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={weekData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorH" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#5B6AF0" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#5B6AF0" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="day" tick={{ fontSize: 12, fontFamily: "Sora", fill: "var(--muted)" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fontFamily: "Sora", fill: "var(--muted)" }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="hours" name="hours" stroke="#5B6AF0" strokeWidth={2.5} fill="url(#colorH)" dot={{ fill: "#5B6AF0", r: 3 }} activeDot={{ r: 5 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

// ─── Profile Page ─────────────────────────────────────────────────────────────
const ProfilePage = ({ user, profile, saveProfileFn, push }) => {
  const [name,       setName]       = useState(profile?.display_name || "");
  const [education,  setEducation]  = useState(profile?.education    || "");
  const [studyStyle, setStudyStyle] = useState(profile?.study_style  || "");
  const [dailyGoal,  setDailyGoal]  = useState(profile?.daily_goal   || 6);
  const [subjects,   setSubjects]   = useState(profile?.subjects     || []);
  const [customSub,  setCustomSub]  = useState("");
  const [saving,     setSaving]     = useState(false);

  const avatarName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "S";
  const avatarUrl  = user?.user_metadata?.avatar_url;

  const setProfFor = (subName, level) => setSubjects(prev => prev.map(s => s.name === subName ? { ...s, proficiency: level } : s));
  const addCustomSubject = () => {
    const s = customSub.trim();
    if (!s || subjects.find(x => x.name === s)) return;
    setSubjects(prev => [...prev, { name: s, proficiency: "beginner" }]);
    setCustomSub("");
  };
  const removeSubject = (name) => setSubjects(prev => prev.filter(s => s.name !== name));

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveProfileFn({ display_name: name.trim(), education, subjects, custom_subjects: subjects.filter(s => !DEFAULT_SUBJECTS.includes(s.name)).map(s => s.name), study_style: studyStyle, daily_goal: Number(dailyGoal), onboarded: true });
      push("Profile saved ✓", "success");
    } catch (e) { push("Save failed: " + e.message, "error"); }
    setSaving(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "linear-gradient(135deg,#5B6AF0,#A78BFA)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 26, fontWeight: 700, overflow: "hidden" }}>
            {avatarUrl ? <img src={avatarUrl} alt={avatarName} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : avatarName.charAt(0).toUpperCase()}
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: 17 }}>{profile?.display_name || avatarName}</p>
            <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{user?.email}</p>
            <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
              {profile?.education   && <span className="badge badge-blue">{EDUCATION_LEVELS.find(e => e.id === profile.education)?.label}</span>}
              {profile?.study_style && <span className="badge badge-amber">{STUDY_STYLES.find(s => s.id === profile.study_style)?.label} Learner</span>}
            </div>
          </div>
        </div>

        <div className="profile-section">
          <p className="profile-section-title">Basic Info</p>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 2 }}><label style={{ fontSize: 11, color: "var(--muted)", display: "block", marginBottom: 6 }}>Display Name</label><input className="input" value={name} onChange={e => setName(e.target.value)} /></div>
            <div style={{ flex: 1 }}><label style={{ fontSize: 11, color: "var(--muted)", display: "block", marginBottom: 6 }}>Daily Goal (hrs)</label><input className="input" type="number" min="1" max="16" value={dailyGoal} onChange={e => setDailyGoal(e.target.value)} /></div>
          </div>
        </div>

        <div className="profile-section">
          <p className="profile-section-title">Education Level</p>
          <div className="edu-grid">
            {EDUCATION_LEVELS.map(e => <button key={e.id} className={`edu-card${education === e.id ? " selected" : ""}`} onClick={() => setEducation(e.id)}><span className="edu-card-title">{e.label}</span><span className="edu-card-sub">{e.sub}</span></button>)}
          </div>
        </div>

        <div className="profile-section">
          <p className="profile-section-title">Study Style</p>
          <div className="style-grid">
            {STUDY_STYLES.map(s => <button key={s.id} className={`style-card${studyStyle === s.id ? " selected" : ""}`} onClick={() => setStudyStyle(s.id)}><div className="style-card-icon">{s.icon}</div><div className="style-card-title">{s.label}</div><div className="style-card-sub">{s.sub}</div></button>)}
          </div>
        </div>

        <div className="profile-section">
          <p className="profile-section-title">Subjects & Proficiency</p>
          {subjects.map(sub => (
            <div className="subject-row" key={sub.name}>
              <span className="subject-row-name">{sub.name}</span>
              <div className="prof-btns">
                {[{ id: "beginner", label: "Beg", cls: "beg" }, { id: "intermediate", label: "Int", cls: "int" }, { id: "advanced", label: "Adv", cls: "adv" }].map(p => (
                  <button key={p.id} className={`prof-btn ${p.cls}${sub.proficiency === p.id ? " sel" : ""}`} onClick={() => setProfFor(sub.name, p.id)}>{p.label}</button>
                ))}
              </div>
              <button className="task-del" style={{ marginLeft: 8 }} onClick={() => removeSubject(sub.name)}><X size={13} /></button>
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <input className="input" placeholder="Add subject…" value={customSub} onChange={e => setCustomSub(e.target.value)} onKeyDown={e => e.key === "Enter" && addCustomSubject()} />
            <button className="btn btn-outline" style={{ flexShrink: 0 }} onClick={addCustomSubject}><Plus size={14} /></button>
          </div>
        </div>

        <button className="btn btn-solid" onClick={handleSave} disabled={saving}>
          {saving ? <div className="spinner" /> : <Check size={15} />}{saving ? "Saving…" : "Save Profile"}
        </button>
      </div>

      <div className="card">
        <p className="card-title">Achievements</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 12 }}>
          {[{ emoji: "🔥", label: "Week Warrior", desc: "7-day streak" }, { emoji: "📚", label: "Bookworm", desc: "20 hrs studied" }, { emoji: "⚡", label: "Speed Demon", desc: "10 tasks in a day" }, { emoji: "🎯", label: "On Target", desc: "100% daily goal" }].map(a => (
            <div key={a.label} style={{ padding: "14px", background: "var(--bg)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", textAlign: "center" }}>
              <div style={{ fontSize: 26, marginBottom: 6 }}>{a.emoji}</div>
              <p style={{ fontWeight: 700, fontSize: 13 }}>{a.label}</p>
              <p style={{ fontSize: 11, color: "var(--muted)" }}>{a.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ─── Nav ──────────────────────────────────────────────────────────────────────
const NAV = [
  { id: "Dashboard",  label: "Dashboard",    icon: LayoutDashboard },
  { id: "Planner",    label: "Planner",       icon: CalendarDays },
  { id: "AI Tools",   label: "AI Tools",      icon: Sparkles },
  { id: "Exams",      label: "Exam Calendar", icon: Calendar },
  { id: "Analytics",  label: "Analytics",     icon: BarChart2 },
  { id: "Profile",    label: "Profile",       icon: User },
];
const PAGE_TITLES = {
  Dashboard: "Dashboard", Planner: "Study Planner", "AI Tools": "AI Tools",
  Exams: "Exam Calendar", Analytics: "Analytics", Profile: "My Profile",
};

// ─── App Root ─────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage]               = useState("Dashboard");
  const [dark, setDark]               = useState(false);
  const [user, setUser]               = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [exams, setExams]             = useState([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => { setUser(session?.user ?? null); setAuthLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => { setUser(session?.user ?? null); });
    return () => subscription.unsubscribe();
  }, []);

  const { tasks, loading: tasksLoading, addTask, toggleTask, deleteTask, addManyTasks } = useTasks(user?.id);
  const { profile, loading: profileLoading, save: saveProfileFn } = useProfile(user?.id);

  useEffect(() => {
    if (!user?.id || !profile?.onboarded) return;
    fetchExams(user.id).then(setExams).catch(() => {});
  }, [user?.id, profile?.onboarded]);

  const toggleTheme = () => { const next = !dark; setDark(next); document.documentElement.setAttribute("data-theme", next ? "dark" : "light"); };
  const handleLogout = async (push) => { await supabase.auth.signOut(); push("Logged out successfully"); setPage("Dashboard"); };

  const avatarLetter = (user?.user_metadata?.full_name || user?.email || "S").charAt(0).toUpperCase();
  const avatarUrl    = user?.user_metadata?.avatar_url;

  if (authLoading || (user && profileLoading)) {
    return (<><FontLoader /><div className="app-loading"><div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} /><p style={{ color: "var(--muted)", fontSize: 14 }}>Loading…</p></div></>);
  }

  return (
    <ToastContext>
      {(push) => (
        <>
          <FontLoader />
          {!user && <LoginScreen push={push} />}
          {user && !profile?.onboarded && <OnboardingFlow user={user} push={push} onComplete={() => window.location.reload()} />}
          {user && profile?.onboarded && (
            <div className="app">
              <div className="sidebar">
                <div className="sidebar-brand">
                  <div className="brand-icon"><BookOpen size={18} color="#fff" /></div>
                  <div><div className="brand-name">StudyAI</div><div className="brand-sub">Smart Learning</div></div>
                </div>
                <p className="nav-section">Menu</p>
                {NAV.slice(0, 4).map(n => { const Icon = n.icon; return (<div key={n.id} className={`nav-item${page === n.id ? " active" : ""}`} onClick={() => setPage(n.id)}><Icon /> {n.label}{page === n.id && <ChevronRight size={13} style={{ marginLeft: "auto" }} />}</div>); })}
                <p className="nav-section">Insights</p>
                {NAV.slice(4).map(n => { const Icon = n.icon; return (<div key={n.id} className={`nav-item${page === n.id ? " active" : ""}`} onClick={() => setPage(n.id)}><Icon /> {n.label}{page === n.id && <ChevronRight size={13} style={{ marginLeft: "auto" }} />}</div>); })}
                <div className="sidebar-footer">
                  <button className="theme-btn" onClick={toggleTheme}>{dark ? <Sun size={17} /> : <Moon size={17} />}{dark ? "Light Mode" : "Dark Mode"}</button>
                  <button className="logout-btn" onClick={() => handleLogout(push)}><LogOut size={17} /> Sign Out</button>
                </div>
              </div>
              <div className="main">
                <div className="topbar">
                  <div><div className="topbar-title">{PAGE_TITLES[page]}</div><div className="topbar-date">{today}</div></div>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <button className="btn-icon btn-ghost" onClick={toggleTheme} style={{ width: 36, height: 36 }}>{dark ? <Sun size={15} /> : <Moon size={15} />}</button>
                    <div className="avatar" title={user?.email} onClick={() => setPage("Profile")}>{avatarUrl ? <img src={avatarUrl} alt={avatarLetter} /> : avatarLetter}</div>
                  </div>
                </div>
                <div className="content">
                  <div className="page" key={page}>
                    {page === "Dashboard" && <Dashboard  tasks={tasks} toggleTask={toggleTask} deleteTask={deleteTask} loading={tasksLoading} push={push} profile={profile} exams={exams} />}
                    {page === "Planner"   && <Planner    tasks={tasks} addTask={addTask} toggleTask={toggleTask} deleteTask={deleteTask} loading={tasksLoading} push={push} profile={profile} exams={exams} />}
                    {page === "AI Tools"  && <AITools    user={user} profile={profile} addManyTasks={addManyTasks} push={push} exams={exams} />}
                    {page === "Exams"     && <ExamCalendar user={user} push={push} profile={profile} />}
                    {page === "Analytics" && <Analytics  tasks={tasks} user={user} />}
                    {page === "Profile"   && <ProfilePage user={user} profile={profile} saveProfileFn={saveProfileFn} push={push} />}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </ToastContext>
  );
}