import { useState, useEffect, useCallback } from "react";
import { fetchProfile, saveProfile } from "../services/api";

export function useProfile(userId) {
  const [profile, setProfile]   = useState(null);
  const [loading, setLoading]   = useState(true);
  const [saving,  setSaving]    = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await fetchProfile(userId);
      setProfile(data);
    } catch (e) {
      console.error("Profile fetch error:", e.message);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const save = useCallback(async (updates) => {
    if (!userId) return;
    setSaving(true);
    try {
      const updated = await saveProfile(userId, updates);
      setProfile(updated);
      return updated;
    } finally {
      setSaving(false);
    }
  }, [userId]);

  return { profile, loading, saving, save, reload: load };
}