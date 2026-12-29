import { sb, demo } from "./db.js";

let user = demo ? { id: "demo", email: "demo" } : null;
let recovering = false;

export const currentUser = () => user;
export const isRecovering = () => recovering;

export async function initAuth(onChange) {
  if (demo) return;
  // Subscribe first: the recovery event fires while the client reads the link from the URL.
  sb.auth.onAuthStateChange((event, session) => {
    const before = user?.id;
    user = session?.user || null;
    if (event === "PASSWORD_RECOVERY") recovering = true;
    // Token refreshes must not redraw the screen in the middle of a game.
    if (event === "PASSWORD_RECOVERY" || before !== user?.id) onChange();
  });
  const { data } = await sb.auth.getSession();
  user = data.session?.user || null;
}

const home = () => window.location.origin + window.location.pathname;
const check = ({ data, error }) => { if (error) throw error; return data; };

export const signIn = async (email, password) =>
  check(await sb.auth.signInWithPassword({ email, password }));

export const signUp = async (email, password, nickname) =>
  check(await sb.auth.signUp({ email, password, options: { data: { nickname }, emailRedirectTo: home() } }));

export const signInGoogle = async () =>
  check(await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: home() } }));

/** Asks Supabase whether Google is switched on, so the button never leads to an error page. */
let google;
export const googleEnabled = () => (google ??= (async () => {
  const { supabaseUrl, supabaseAnonKey } = window.QUIZERS_CONFIG;
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseAnonKey } });
    return res.ok && (await res.json()).external?.google === true;
  } catch { return false; }
})());

export const resetPassword = async (email) =>
  check(await sb.auth.resetPasswordForEmail(email, { redirectTo: home() }));

export const changePassword = async (password) => {
  check(await sb.auth.updateUser({ password }));
  recovering = false;
};

export const signOut = async () => check(await sb.auth.signOut());
