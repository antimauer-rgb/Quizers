const cfg = window.QUIZERS_CONFIG || {};
export const demo = !(cfg.supabaseUrl && cfg.supabaseAnonKey);
export const sb = demo ? null : window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);

// A guest without an account keeps results in this browser only, but can play in rooms.
let guest = null; // { id: secret known only to this browser, nickname }
export function setLocalGuest(nickname) {
  if (!nickname) { guest = null; return; }
  const KEY = "quizers.guestId";
  const id = localStorage.getItem(KEY) || crypto.randomUUID();
  localStorage.setItem(KEY, id);
  guest = { id, nickname };
}
export const isLocal = () => demo || !!guest;

const DEMO_KEY = "quizers.demoResults";
const demoRows = () => {
  try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || []; } catch { return []; }
};

export async function saveResult(row) {
  if (isLocal()) {
    const rows = [{ ...row, created_at: new Date().toISOString() }, ...demoRows()].slice(0, 200);
    localStorage.setItem(DEMO_KEY, JSON.stringify(rows));
    return;
  }
  const { error } = await sb.from("game_results").insert(row);
  if (error) throw error;
}

export async function myResults() {
  if (isLocal()) return demoRows();
  const { data, error } = await sb.from("game_results")
    .select("category, level, score, correct, total, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return data;
}

export async function leaderboard(category) {
  if (isLocal()) return [];
  const { data, error } = await sb.rpc("leaderboard", { p_category: category || null });
  if (error) throw error;
  return data;
}

/** Calls one of the online room functions and returns the room state. */
export async function room(fn, args) {
  const who = guest && { p_guest: guest.id, ...(["create_room", "join_room"].includes(fn) && { p_nick: guest.nickname }) };
  const { data, error } = await sb.rpc(fn, { ...args, ...who });
  if (error) throw error;
  return data;
}

export async function getProfile(userId) {
  const { data, error } = await sb.from("profiles").select("nickname, avatar").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data || { nickname: "", avatar: null };
}

export async function setNickname(userId, nickname) {
  const { error } = await sb.from("profiles").update({ nickname }).eq("id", userId);
  if (error) throw error;
}

/** Public address of a stored avatar path. */
export const avatarUrl = (path) => sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;

/** Stores a new picture (or none), then deletes the previous file. Returns the new path. */
export async function setAvatar(userId, blob, oldPath) {
  const bucket = sb.storage.from("avatars");
  const path = blob ? `${userId}/${Date.now()}.jpg` : null;
  if (blob) {
    const { error } = await bucket.upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (error) throw error;
  }
  const { error } = await sb.from("profiles").update({ avatar: path }).eq("id", userId);
  if (error) {
    if (path) await bucket.remove([path]);
    throw error;
  }
  if (oldPath) await bucket.remove([oldPath]);
  return path;
}
