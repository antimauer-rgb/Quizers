import { sb, demo, setLocalGuest } from "./db.js";
import { guestNick } from "./nicks.js";

let user = demo ? { id: "demo", email: "demo" } : null;
let recovering = false;

export const currentUser = () => user;
export const isRecovering = () => recovering;

export async function initAuth(onChange) {
  if (demo) return;
  // Subscribe first: the recovery event fires while the client reads the link from the URL.
  sb.auth.onAuthStateChange((event, session) => {
    if (!session && user?.localGuest) return;
    if (session) { localStorage.removeItem(GUEST_KEY); setLocalGuest(null); }
    const before = user?.id;
    user = session?.user || null;
    if (event === "PASSWORD_RECOVERY") recovering = true;
    // Token refreshes must not redraw the screen in the middle of a game.
    if (event === "PASSWORD_RECOVERY" || before !== user?.id) onChange();
  });
  const { data } = await sb.auth.getSession();
  user = data.session?.user || null;
  const guest = localStorage.getItem(GUEST_KEY);
  if (!user && guest) useLocalGuest(guest);
}

const home = () => window.location.origin + window.location.pathname;
const check = ({ data, error }) => { if (error) throw error; return data; };

export const signIn = async (email, password) =>
  check(await sb.auth.signInWithPassword({ email, password }));

export const signUp = async (email, password, nickname) =>
  check(await sb.auth.signUp({ email, password, options: { data: { nickname }, emailRedirectTo: home() } }));

export const signInGoogle = async () =>
  check(await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: home() } }));

/** Asks Supabase which sign-in methods are on, so no button leads to an error page. */
let settings;
const enabled = () => (settings ??= (async () => {
  const { supabaseUrl, supabaseAnonKey } = window.QUIZERS_CONFIG;
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseAnonKey } });
    return res.ok ? (await res.json()).external || {} : {};
  } catch { return {}; }
})());
export const googleEnabled = async () => (await enabled()).google === true;

const GUEST_KEY = "quizers.guest";

/** Guest with a temporary account (ranking works) when Supabase allows it, otherwise a guest of this browser. Rooms work for both. */
export async function signInGuest(onChange) {
  const nickname = guestNick();
  if ((await enabled()).anonymous_users) {
    check(await sb.auth.signInAnonymously({ options: { data: { nickname } } }));
    return;
  }
  localStorage.setItem(GUEST_KEY, nickname);
  useLocalGuest(nickname);
  onChange();
}

function useLocalGuest(nickname) {
  user = { id: "guest", nickname, localGuest: true };
  setLocalGuest(nickname);
}

export const resetPassword = async (email) =>
  check(await sb.auth.resetPasswordForEmail(email, { redirectTo: home() }));

export const changePassword = async (password) => {
  check(await sb.auth.updateUser({ password }));
  recovering = false;
};

export async function signOut(onChange) {
  if (!user?.localGuest) return check(await sb.auth.signOut());
  localStorage.removeItem(GUEST_KEY);
  setLocalGuest(null);
  user = null;
  onChange();
}
