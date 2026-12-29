export const ROUND = 10;
export const SECONDS = 20;

export function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Picks a round and shuffles the answer order (same order for both languages). */
export function newGame(questions, category, level) {
  const pool = level ? questions.filter((q) => q.level === level) : questions;
  return {
    category, level, index: 0, score: 0, correct: 0, answers: [], saved: false,
    rounds: shuffle(pool).slice(0, ROUND).map((q) => ({ q, order: shuffle([0, 1, 2, 3]) })),
  };
}

/** Same questions for everyone in the room; resumes where the server says I stopped. */
export function duelGame(questions, state, me) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const rounds = state.questions.map((id) => ({ q: byId.get(id), order: shuffle([0, 1, 2, 3]) }));
  if (rounds.some((r) => !r.q)) throw new Error("questions_changed");
  const { answered, correct, score } = me;
  return {
    category: state.category, level: state.level, score, correct, answers: [], saved: true, rounds,
    index: Math.min(answered, rounds.length - 1), finished: answered >= rounds.length,
  };
}

/** choice = original answer index, or -1 when time ran out. 100 pts + up to 50 for speed. */
export function answer(game, choice, msLeft) {
  const round = game.rounds[game.index];
  const ok = choice === round.q.correct;
  if (ok) {
    game.correct += 1;
    game.score += 100 + Math.round(50 * Math.max(0, msLeft) / (SECONDS * 1000));
  }
  game.answers[game.index] = { choice, ok };
  return ok;
}
