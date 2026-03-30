import { useState, useEffect, useCallback } from "react";
import { supabase } from "../services/supabaseClient";

export function useTasks(userId) {
  const [tasks, setTasks]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  // ── Fetch ────────────────────────────────────────────────────────────────
  const fetchTasks = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    if (error) setError(error.message);
    else setTasks(data);
    setLoading(false);
  }, [userId]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  // ── Add ──────────────────────────────────────────────────────────────────
  const addTask = useCallback(async ({ title, subject, priority }) => {
    const { data, error } = await supabase
      .from("tasks")
      .insert([{ user_id: userId, title, subject: subject || "", priority: priority || "Medium", done: false }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    setTasks(prev => [...prev, data]);
    return data;
  }, [userId]);

  // ── Toggle done ──────────────────────────────────────────────────────────
  const toggleTask = useCallback(async (id) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const { error } = await supabase
      .from("tasks")
      .update({ done: !task.done })
      .eq("id", id)
      .eq("user_id", userId);

    if (error) throw new Error(error.message);
    setTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t));
  }, [tasks, userId]);

  // ── Delete ───────────────────────────────────────────────────────────────
  const deleteTask = useCallback(async (id) => {
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) throw new Error(error.message);
    setTasks(prev => prev.filter(t => t.id !== id));
  }, [userId]);

  // ── Bulk insert (AI plan) ────────────────────────────────────────────────
  const addManyTasks = useCallback(async (items) => {
    const rows = items.map(({ subject, task }) => ({
      user_id: userId,
      title: task,
      subject: subject || "",
      priority: "Medium",
      done: false,
    }));

    const { data, error } = await supabase
      .from("tasks")
      .insert(rows)
      .select();

    if (error) throw new Error(error.message);
    setTasks(prev => [...prev, ...data]);
    return data;
  }, [userId]);

  return { tasks, loading, error, addTask, toggleTask, deleteTask, addManyTasks, refetch: fetchTasks };
}
