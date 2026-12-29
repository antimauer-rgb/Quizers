const cfg = window.QUIZERS_CONFIG || {};
export const demo = !(cfg.supabaseUrl && cfg.supabaseAnonKey);
export const sb = demo ? null : window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);

const DEMO_KEY = "quizers.demoResults";
const demoRows = () => {
  try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || []; } catch { return []; }
};

export async function saveResult(row) {
  if (demo) {
    const rows = [{ ...row, created_at: new Date().toISOString() }, ...demoRows()].slice(0, 200);
    localStorage.setItem(DEMO_KEY, JSON.stringify(rows));
    return;
  }
  const { error } = await sb.from("game_results").insert(row);
  if (error) throw error;
}

export async function myResults() {
  if (demo) return demoRows();
  const { data, error } = await sb.from("game_results")
    .select("category, level, score, correct, total, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return data;
}

export async function leaderboard(category) {
  if (demo) return [];
  const { data, error } = await sb.rpc("leaderboard", { p_category: category || null });
  if (error) throw error;
  return data;
}

export async function getNickname(userId) {
  const { data, error } = await sb.from("profiles").select("nickname").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data?.nickname || "";
}

export async function setNickname(userId, nickname) {
  const { error } = await sb.from("profiles").update({ nickname }).eq("id", userId);
  if (error) throw error;
}
