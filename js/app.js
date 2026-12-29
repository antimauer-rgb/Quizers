import { t, lang, setLang } from "./i18n.js";
import * as db from "./db.js";
import * as auth from "./auth.js";
import { newGame, answer, SECONDS } from "./quiz.js";

const view = document.getElementById("view");
const nav = document.getElementById("nav");
let categories = [];
const banks = new Map();
let game = null;
let timer = 0;

/* ---------- helpers ---------- */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === false || v == null) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat().filter((c) => c != null && c !== false));
  return el;
}
const show = (...nodes) => { view.replaceChildren(...nodes.flat().filter(Boolean)); window.scrollTo(0, 0); };
const toast = (msg) => {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("on");
  clearTimeout(toast.id);
  toast.id = setTimeout(() => el.classList.remove("on"), 4000);
};
const catById = (id) => categories.find((c) => c.id === id);
const art = (c) => `assets/categories/${c.image}`;
const stopTimer = () => { clearInterval(timer); timer = 0; };

async function json(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url);
  return res.json();
}
async function bank(id) {
  if (!banks.has(id)) banks.set(id, await json(`data/questions/${id}.json`));
  return banks.get(id);
}

function renderNav() {
  const langBtn = h("button", {
    class: "lang", "aria-label": "PL / EN",
    onclick: () => { setLang(lang === "pl" ? "en" : "pl"); renderNav(); route(true); },
  }, lang === "pl" ? "EN" : "PL");
  const links = auth.currentUser()
    ? [["#/", "play"], ["#/ranking", "ranking"], ["#/stats", "stats"], !db.demo && ["#/account", "account"]]
    : [];
  nav.replaceChildren(
    ...links.filter(Boolean).map(([href, key]) =>
      h("a", { href, "aria-current": (location.hash || "#/") === href ? "page" : null }, t(key))),
    langBtn,
  );
}

/* ---------- auth screens ---------- */
function authScreen(mode = "login") {
  const register = mode === "register";
  const email = h("input", { type: "email", required: true, autocomplete: "email", placeholder: t("email"), "aria-label": t("email") });
  const pass = h("input", { type: "password", required: true, minlength: register ? 8 : null, autocomplete: register ? "new-password" : "current-password", placeholder: t("password"), "aria-label": t("password") });
  const nick = register && h("input", { required: true, minlength: 2, maxlength: 24, autocomplete: "nickname", placeholder: t("nickname"), "aria-label": t("nickname") });
  const run = async (fn) => {
    try { await fn(); }
    catch (e) { toast(e.code === "invalid_credentials" ? t("badLogin") : e.message || t("error")); }
  };
  const google = h("div", { hidden: true },
    h("button", { class: "btn ghost", type: "button", onclick: () => run(auth.signInGoogle) }, t("google")),
    h("p", { class: "or" }, t("or")));
  auth.googleEnabled().then((on) => { google.hidden = !on; });
  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      if (!register) return auth.signIn(email.value, pass.value);
      const data = await auth.signUp(email.value, pass.value, nick.value.trim());
      if (!data.session) toast(t("confirmMail"));
    });
  };
  show(h("section", { class: "auth card" },
    h("img", { src: "assets/icons/icon-192.png", alt: "Quizers", width: 112, height: 112, class: "logo" }),
    h("h1", {}, "Quizers"),
    h("p", { class: "muted" }, t("tagline")),
    google,
    h("form", { onsubmit: submit }, nick, email, pass,
      h("button", { class: "btn" }, t(register ? "register" : "login"))),
    h("button", { class: "link", onclick: () => authScreen(register ? "login" : "register") }, t(register ? "haveAccount" : "noAccount")),
    !register && h("button", { class: "link", onclick: () => run(async () => {
      if (!email.value) return toast(t("needEmail"));
      await auth.resetPassword(email.value);
      toast(t("resetSent"));
    }) }, t("forgot")),
    h("p", { class: "muted small" }, t("ios")),
  ));
}

function passwordForm() {
  const pass = h("input", { type: "password", required: true, minlength: 8, autocomplete: "new-password", placeholder: t("newPassword"), "aria-label": t("newPassword") });
  return h("form", { onsubmit: async (e) => {
    e.preventDefault();
    try { await auth.changePassword(pass.value); toast(t("saved")); location.hash = "#/"; route(); }
    catch (err) { toast(err.message); }
  } }, pass, h("button", { class: "btn" }, t("save")));
}

async function accountScreen() {
  const id = auth.currentUser().id;
  const nick = h("input", { required: true, minlength: 2, maxlength: 24, "aria-label": t("nickname") });
  nick.value = await db.getNickname(id);
  if (location.hash !== "#/account") return;
  show(h("section", { class: "auth card" },
    h("h1", {}, t("account")),
    h("p", { class: "muted" }, auth.currentUser().email),
    h("form", { onsubmit: async (e) => {
      e.preventDefault();
      try { await db.setNickname(id, nick.value.trim()); toast(t("saved")); }
      catch (err) { toast(err.message); }
    } }, h("label", {}, t("nickname"), nick), h("button", { class: "btn" }, t("save"))),
    passwordForm(),
    h("button", { class: "btn ghost", onclick: () => auth.signOut() }, t("logout")),
  ));
}

/* ---------- game screens ---------- */
function home() {
  show(
    db.demo && h("p", { class: "banner" }, t("demo")),
    h("h1", {}, t("pickCategory")),
    h("div", { class: "grid" }, categories.map((c) =>
      h("a", { class: "tile", href: `#/cat/${c.id}` },
        h("img", { src: art(c), alt: "", loading: "lazy", width: 400, height: 300 }),
        h("span", {}, c.name[lang])))),
    h("p", { class: "muted small legal" }, t("legal")),
  );
}

function categoryScreen(c) {
  show(h("section", { class: "card setup" },
    h("img", { src: art(c), alt: "", width: 400, height: 300 }),
    h("h1", {}, c.name[lang]),
    h("p", { class: "muted" }, t("level")),
    h("div", { class: "levels" }, [0, 1, 2, 3].map((level) =>
      h("button", { class: "btn ghost", onclick: () => start(c, level) }, t(`l${level}`)))),
  ));
}

async function start(c, level) {
  const hash = location.hash;
  try {
    const questions = await bank(c.id);
    if (location.hash !== hash) return;
    game = newGame(questions, c.id, level);
    question();
  } catch { toast(t("loadFail")); }
}

/** Draws the current question; called again after a language switch without resetting the clock. */
function question() {
  stopTimer();
  const round = game.rounds[game.index];
  const text = round.q[lang];
  const done = game.answers[game.index];
  if (!done) game.deadline ??= Date.now() + SECONDS * 1000;

  const bar = h("i");
  const buttons = round.order.map((i) => h("button", {
    class: "answer" + (done ? (i === round.q.correct ? " good" : i === done.choice ? " bad" : "") : ""),
    disabled: !!done,
    onclick: () => choose(i),
  }, text.answers[i]));

  show(h("section", { class: "card play" },
    h("div", { class: "meta" },
      h("span", {}, `${catById(game.category).name[lang]} · ${game.index + 1} ${t("of")} ${game.rounds.length}`),
      h("strong", {}, `${game.score} ${t("points")}`)),
    h("div", { class: "timer" }, bar),
    round.q.image && h("img", { src: round.q.image, alt: "", class: "logo-q", width: 150, height: 150 }),
    h("h2", {}, text.q),
    h("div", { class: "answers" }, buttons),
    done && h("div", { class: "feedback", role: "status" },
      h("strong", {}, t(done.ok ? "correct" : done.choice < 0 ? "timeout" : "wrong")),
      h("p", {}, text.explain),
      h("button", { class: "btn", onclick: next }, t(game.index + 1 < game.rounds.length ? "next" : "finish"))),
    h("button", { class: "link", onclick: () => { game = null; location.hash = "#/"; route(); } }, t("quit")),
  ));

  if (done) { bar.style.width = "0"; return; }
  const tick = () => {
    const left = game.deadline - Date.now();
    bar.style.width = `${Math.max(0, left) / (SECONDS * 10)}%`;
    if (left <= 0) choose(-1);
  };
  tick();
  if (!game.answers[game.index]) timer = setInterval(tick, 100);
}

function choose(i) {
  if (game.answers[game.index]) return;
  stopTimer();
  answer(game, i, game.deadline - Date.now());
  question();
}

function next() {
  game.deadline = null;
  game.index += 1;
  if (game.index < game.rounds.length) return question();
  game.index -= 1;
  game.finished = true;
  result();
}

function result() {
  const c = catById(game.category);
  if (!game.saved) {
    game.saved = true;
    db.saveResult({ category: game.category, level: game.level, score: game.score, correct: game.correct, total: game.rounds.length })
      .catch(() => toast(t("saveFail")));
  }
  show(h("section", { class: "card result" },
    h("h1", {}, t("result")),
    h("p", { class: "big" }, `${game.score} ${t("points")}`),
    h("p", {}, `${t("correctCount")}: ${game.correct} ${t("of")} ${game.rounds.length}`),
    h("div", { class: "row" },
      h("button", { class: "btn", onclick: () => start(c, game.level) }, t("again")),
      h("button", { class: "btn ghost", onclick: () => { game = null; location.hash = "#/"; route(); } }, t("others"))),
    h("h2", {}, t("review")),
    h("ol", { class: "review" }, game.rounds.map((r, i) =>
      h("li", { class: game.answers[i].ok ? "good" : "bad" },
        r.q.image ? h("img", { src: r.q.image, alt: "", class: "logo-s", width: 44, height: 44 }) : h("strong", {}, r.q[lang].q),
        h("span", {}, r.q[lang].answers[r.q.correct]),
        h("small", {}, r.q[lang].explain)))),
  ));
}

/* ---------- ranking & stats ---------- */
const table = (head, rows) => h("div", { class: "scroll" }, h("table", {},
  h("thead", {}, h("tr", {}, head.map((x) => h("th", {}, x)))),
  h("tbody", {}, rows)));

async function rankingScreen(category = "") {
  const rows = await db.leaderboard(category);
  if (!location.hash.startsWith("#/ranking")) return;
  const select = h("select", { "aria-label": t("category"), onchange: (e) => rankingScreen(e.target.value).catch(() => toast(t("loadFail"))) },
    h("option", { value: "" }, t("all")),
    categories.map((c) => h("option", { value: c.id, selected: c.id === category }, c.name[lang])));
  show(h("section", { class: "card" },
    h("h1", {}, t("ranking")),
    select,
    rows.length
      ? table(["#", t("player"), t("points"), t("games")], rows.map((r, i) =>
          h("tr", { class: r.is_me ? "me" : null }, [i + 1, r.nickname, r.points, r.games].map((x) => h("td", {}, String(x))))))
      : h("p", { class: "muted" }, t(db.demo ? "demoRank" : "empty")),
  ));
}

async function statsScreen() {
  const rows = await db.myResults();
  if (location.hash !== "#/stats") return;
  const total = rows.reduce((s, r) => s + r.total, 0);
  const good = rows.reduce((s, r) => s + r.correct, 0);
  const stat = (label, value) => h("div", { class: "stat" }, h("b", {}, String(value)), h("span", {}, label));
  show(h("section", { class: "card" },
    h("h1", {}, t("stats")),
    rows.length ? [
      h("div", { class: "stats" },
        stat(t("games"), rows.length),
        stat(t("accuracy"), `${Math.round(100 * good / total)}%`),
        stat(t("best"), Math.max(...rows.map((r) => r.score)))),
      table([t("category"), t("level"), t("points"), t("date")], rows.slice(0, 50).map((r) =>
        h("tr", {}, [catById(r.category)?.name[lang] ?? r.category, t(`l${r.level}`), r.score, new Date(r.created_at).toLocaleDateString(lang)]
          .map((x) => h("td", {}, String(x)))))),
    ] : h("p", { class: "muted" }, t("empty")),
  ));
}

/* ---------- router ---------- */
async function route(keepGame = false) {
  stopTimer();
  renderNav();
  if (!auth.currentUser()) return authScreen();
  if (auth.isRecovering()) return show(h("section", { class: "auth card" }, h("h1", {}, t("newPassword")), passwordForm()));
  if (keepGame === true && game) return game.finished ? result() : question();
  game = null;
  const [, page, id] = (location.hash || "#/").split("/");
  try {
    if (page === "cat" && catById(id)) categoryScreen(catById(id));
    else if (page === "ranking") await rankingScreen();
    else if (page === "stats") await statsScreen();
    else if (page === "account" && !db.demo) await accountScreen();
    else home();
  } catch { show(h("p", { class: "banner" }, t("loadFail"))); }
}

async function boot() {
  setLang(lang);
  categories = await json("data/categories.json");
  window.addEventListener("hashchange", () => route());
  await auth.initAuth(() => route());
  route();
}
boot().catch(() => show(h("p", { class: "banner" }, t("loadFail"))));
