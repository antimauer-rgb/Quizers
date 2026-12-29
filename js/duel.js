import { t, lang } from "./i18n.js";
import * as db from "./db.js";
import { newGame, duelGame } from "./quiz.js";

const POLL = 1500;
const NEXT_AFTER = 2500;

const MODES = [["1v1", 2, false], ["1v1v1", 3, false], ["1v1v1v1", 4, false], ["2v2", 4, true]];
const me = (room) => room.players.find((p) => p.is_me);
const summary = (room) => JSON.stringify(room.players.map((p) => [p.nickname, p.team, p.answered]));

/** Online rooms for 2-4 players. `ui` is the small set of screen helpers owned by app.js. */
export function createDuel(ui) {
  const { h, show, toast, avatar } = ui;
  let room = null;
  let game = null;
  let session = 0; // grows whenever the room is left, so late replies are ignored
  let poll = 0;
  let countdown = 0;
  const rivalBar = h("div", { class: "rivals" });

  const fail = (e) => toast(t(["room_not_found", "room_full"].includes(e.message) ? e.message : "loadFail"));
  const open = (code) => { location.hash = `#/room/${code}`; };

  function leave() {
    session += 1;
    clearInterval(poll);
    clearInterval(countdown);
    room = game = null;
  }

  function lobby() {
    if (db.isLocal()) return show(h("section", { class: "card" }, h("h1", {}, t("duel")), h("p", { class: "muted" }, t("duelOnline"))));
    const cat = h("select", { "aria-label": t("category") },
      ui.categories().map((c) => h("option", { value: c.id }, c.name[lang])));
    const level = h("select", { "aria-label": t("level") }, [0, 1, 2, 3].map((l) => h("option", { value: l }, t(`l${l}`))));
    const mode = h("select", { "aria-label": t("mode") }, MODES.map(([name], i) => h("option", { value: i }, name)));
    const code = h("input", { required: true, minlength: 5, maxlength: 5, autocapitalize: "characters", autocomplete: "off", spellcheck: "false", placeholder: "ABC23", class: "code-input", "aria-label": t("roomCode") });
    const make = h("button", { class: "btn", onclick: async () => {
      make.disabled = true;
      const [, size, teams] = MODES[mode.value];
      try {
        const ids = newGame(await ui.bank(cat.value), cat.value, Number(level.value)).rounds.map((r) => r.q.id);
        open((await db.room("create_room", { p_category: cat.value, p_level: Number(level.value), p_questions: ids, p_size: size, p_teams: teams })).code);
      } catch (e) { make.disabled = false; fail(e); }
    } }, t("createRoom"));
    show(h("section", { class: "card" },
      h("h1", {}, t("duel")),
      h("p", { class: "muted" }, t("duelHow")),
      h("div", { class: "stack" }, mode, cat, level, make),
      h("p", { class: "or center" }, t("or")),
      h("form", { onsubmit: (e) => { e.preventDefault(); open(code.value.trim().toUpperCase()); } },
        code, h("button", { class: "btn ghost" }, t("joinRoom")))));
  }

  async function enter(code) {
    leave();
    if (db.isLocal()) return lobby();
    const mine = session;
    show(h("p", { class: "muted center" }, "…"));
    try {
      const state = await db.room("join_room", { p_code: code });
      if (mine !== session) return;
      apply(state);
      poll = setInterval(() => sync(mine), POLL);
    } catch (e) {
      if (mine !== session) return;
      fail(e);
      location.hash = "#/duel";
    }
  }

  /** Reports my progress if the server is behind, otherwise just reads the room. */
  async function sync(mine = session) {
    if (!room || sync.busy) return;
    sync.busy = true;
    try {
      const done = game ? game.index + (game.answers[game.index] ? 1 : 0) : 0;
      const state = game && room.status === "playing" && done > me(room).answered
        ? await db.room("report_progress", { p_code: room.code, p_answered: done, p_correct: game.correct, p_score: game.score })
        : await db.room("room_state", { p_code: room.code });
      if (mine === session) apply(state);
    } catch (e) {
      // Anything else is a moment offline: the next tick tries again.
      if (mine === session && e.message === "room_not_found") { toast(t("roomClosed")); location.hash = "#/duel"; }
    }
    finally { sync.busy = false; }
  }

  function apply(state) {
    const before = room;
    room = state;
    drawRival();
    if (state.status === "waiting") { if (!before || summary(before) !== summary(state)) waiting(); return; }
    if (state.status === "finished") {
      if (before?.status !== "finished" || before.next_code !== state.next_code) {
        clearInterval(countdown);
        if (game) game.finished = true;
        ui.stop();
        result();
      }
      return;
    }
    if (before?.status !== "playing") begin(state);
    // Redraw the waiting screen only when something changed, so the review does not jump while reading.
    else if (game?.finished && summary(before) !== summary(state)) result();
  }

  const badge = (p) => h("li", { class: p.is_me ? "me" : null }, avatar(p), h("span", {}, p.nickname));

  /** Players in the waiting room, with empty seats; two columns of teams in 2v2. */
  function seats() {
    const list = (players, size) => h("ul", { class: "seats" }, players.map(badge),
      Array.from({ length: size - players.length }, () => h("li", { class: "empty" }, avatar(null), h("span", {}, t("freeSeat")))));
    if (!room.teams) return list(room.players, room.size);
    return h("div", { class: "row" }, [1, 2].map((n) => h("div", {},
      h("h2", { class: `team${n}` }, `${t("team")} ${n}`), list(room.players.filter((p) => p.team === n), 2))));
  }

  function waiting() {
    const { code } = room;
    const link = `${location.origin}${location.pathname}#/room/${code}`;
    const share = async () => {
      try {
        if (navigator.share) await navigator.share({ title: "Quizers", text: `${t("shareText")} ${code}`, url: link });
        else { await navigator.clipboard.writeText(link); toast(t("copied")); }
      } catch { /* share sheet closed */ }
    };
    const mine = session;
    const swap = () => db.room("switch_team", { p_code: code }).then((s) => { if (mine === session) apply(s); }, fail);
    const otherFull = room.players.filter((p) => p.team !== me(room).team).length > 1;
    show(h("section", { class: "card center" },
      h("p", { class: "muted" }, t("roomCode")),
      h("p", { class: "code" }, code),
      h("p", {}, `${room.teams ? "2v2" : Array(room.size).fill(1).join("v")} · ${ui.catName(room.category)} · ${t(`l${room.level}`)}`),
      h("button", { class: "btn", onclick: share }, t("share")),
      seats(),
      room.teams && h("button", { class: "btn ghost", disabled: otherFull, onclick: swap }, t("switchTeam")),
      h("p", { class: "muted pulse" }, `${t("waiting")} ${room.players.length}/${room.size}`),
      h("button", { class: "link", onclick: () => {
        db.room("leave_room", { p_code: code }).catch(() => {});
        location.hash = "#/duel";
      } }, t("quit"))));
  }

  async function begin(state) {
    const mine = session;
    const startAt = Date.now() + state.starts_in_ms;
    try {
      const made = duelGame(await ui.bank(state.category), state, me(state));
      if (mine !== session) return;
      made.duel = api;
      const tick = () => {
        const left = Math.ceil((startAt - Date.now()) / 1000);
        if (left > 0) {
          return show(h("section", { class: "card center" },
            seats(),
            h("p", { class: "code" }, String(left))));
        }
        clearInterval(countdown);
        game = made;
        ui.play(game);
      };
      countdown = setInterval(tick, 250);
      tick();
    } catch (e) { if (mine === session) fail(e); }
  }

  function drawRival() {
    if (room.status === "waiting") return;
    rivalBar.replaceChildren(...room.players.filter((p) => !p.is_me).map((p) => {
      const fill = h("i");
      fill.style.width = `${p.answered * 10}%`;
      const ally = room.teams && p.team === me(room).team;
      return h("div", { class: ally ? "rival ally" : "rival" }, avatar(p),
        h("span", {}, `${ally ? "🤝" : "⚔"} ${p.nickname}`), h("b", {}, String(p.score)), h("div", { class: "timer" }, fill));
    }));
  }

  /** Sides (players, or teams in 2v2) from best to worst. */
  function standings() {
    // The server may be one request behind on my own last answer.
    const players = room.players.map((p) => p.is_me && game && game.score > p.score
      ? { ...p, score: game.score, correct: game.correct } : p);
    const sides = [...new Set(players.map((p) => p.team))].map((team) => {
      const list = players.filter((p) => p.team === team);
      return { team, players: list, mine: list.some((p) => p.is_me), score: list.reduce((sum, p) => sum + p.score, 0) };
    }).sort((a, b) => b.score - a.score);
    for (const side of sides) side.place = 1 + sides.filter((x) => x.score > side.score).length;
    return sides;
  }

  function result() {
    const over = room.status === "finished";
    const sides = standings();
    const winners = sides.filter((x) => x.place === 1);
    const verdict = !over ? "waitRival" : !winners.some((x) => x.mine) ? "lose" : winners.length > 1 ? "draw" : "win";
    const again = async (e) => {
      e.target.disabled = true;
      try {
        const ids = newGame(await ui.bank(room.category), room.category, room.level).rounds.map((r) => r.q.id);
        open((await db.room("rematch", { p_code: room.code, p_questions: ids })).code);
      } catch (err) { e.target.disabled = false; fail(err); }
    };
    show(h("section", { class: "card result" },
      h("h1", { class: over ? null : "pulse" }, t(verdict)),
      h("ol", { class: "places" }, sides.map((side) => h("li", { class: side.mine ? "me" : null },
        h("b", { class: "place" }, over ? ["🥇", "🥈", "🥉", "4."][side.place - 1] : "…"),
        h("div", {},
          room.teams && h("strong", { class: `team${side.team}` }, `${t("team")} ${side.team}`),
          side.players.map((p) => h("div", { class: "who" }, avatar(p),
            h("span", {}, p.nickname), h("small", {}, `${p.correct}/10${room.teams ? ` · ${p.score}` : ""}`)))),
        h("b", { class: "sum" }, String(side.score))))),
      over && h("div", { class: "row" },
        h("button", { class: "btn", onclick: again }, t(room.next_code ? "acceptRematch" : "rematch")),
        h("a", { class: "btn ghost", href: "#/duel" }, t("newRoom"))),
      game && ui.review(game)));
  }

  const api = {
    lobby, enter, leave, result,
    rivalBar,
    /** Called after each of my answers: report it, then move on without a click. */
    answered(g, next) {
      sync();
      setTimeout(() => { if (g === game && !g.finished) next(); }, NEXT_AFTER);
    },
  };
  return api;
}
