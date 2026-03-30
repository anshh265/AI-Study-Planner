import { createClient } from "@supabase/supabase-js";

const url = "https://fagmbqqswlnjluwczeqe.supabase.co";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhZ21icXFzd2xuamx1d2N6ZXFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ3ODA4NzEsImV4cCI6MjA5MDM1Njg3MX0._zZ5gYfcd0T9EoKR_d8xtoa1AZElpPXeaUL3YSaALZw";

export const supabase = createClient(url, key);