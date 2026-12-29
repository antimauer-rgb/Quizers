const dict = {
  pl: {
    play: "Graj", ranking: "Ranking", stats: "Moje wyniki", account: "Konto", logout: "Wyloguj",
    tagline: "Sprawdź, co naprawdę wiesz.", login: "Zaloguj się", register: "Załóż konto",
    email: "E-mail", password: "Hasło (min. 8 znaków)", nickname: "Nick w rankingu",
    google: "Kontynuuj z Google", forgot: "Nie pamiętasz hasła?", or: "albo",
    haveAccount: "Mam już konto", noAccount: "Nie mam konta",
    confirmMail: "Sprawdź skrzynkę i kliknij link potwierdzający.",
    resetSent: "Wysłaliśmy link do zmiany hasła.", needEmail: "Najpierw wpisz e-mail.",
    newPassword: "Nowe hasło", save: "Zapisz", saved: "Zapisano.",
    demo: "Tryb demo: brak kluczy Supabase, wyniki zostają tylko w tej przeglądarce.",
    pickCategory: "Wybierz kategorię", questions: "pytań", level: "Poziom trudności",
    l0: "Mieszany", l1: "Łatwy", l2: "Średni", l3: "Trudny", start: "Start",
    of: "z", points: "pkt", next: "Dalej", finish: "Zobacz wynik",
    correct: "Dobrze!", wrong: "Źle.", timeout: "Czas minął.", quit: "Przerwij",
    result: "Twój wynik", correctCount: "Poprawne odpowiedzi", again: "Jeszcze raz",
    others: "Inne kategorie", review: "Przegląd odpowiedzi",
    saveFail: "Nie udało się zapisać wyniku.", loadFail: "Nie udało się wczytać danych.",
    all: "Wszystkie", player: "Gracz", games: "Gry", empty: "Jeszcze nic tu nie ma.",
    best: "Najlepszy wynik", accuracy: "Skuteczność", category: "Kategoria", date: "Data",
    demoRank: "Ranking działa po podłączeniu Supabase.",
    ios: "Na iPhonie: Udostępnij → „Do ekranu początkowego”.",
    legal: "Nazwy i logotypy należą do ich właścicieli. Quizers nie jest z nimi powiązany.",
    badLogin: "Błędny e-mail lub hasło.", error: "Coś poszło nie tak.",
  },
  en: {
    play: "Play", ranking: "Leaderboard", stats: "My results", account: "Account", logout: "Sign out",
    tagline: "Find out what you really know.", login: "Sign in", register: "Create account",
    email: "E-mail", password: "Password (min. 8 characters)", nickname: "Leaderboard nickname",
    google: "Continue with Google", forgot: "Forgot your password?", or: "or",
    haveAccount: "I have an account", noAccount: "I need an account",
    confirmMail: "Check your inbox and click the confirmation link.",
    resetSent: "We sent you a password reset link.", needEmail: "Enter your e-mail first.",
    newPassword: "New password", save: "Save", saved: "Saved.",
    demo: "Demo mode: no Supabase keys, results stay in this browser only.",
    pickCategory: "Pick a category", questions: "questions", level: "Difficulty",
    l0: "Mixed", l1: "Easy", l2: "Medium", l3: "Hard", start: "Start",
    of: "of", points: "pts", next: "Next", finish: "See result",
    correct: "Correct!", wrong: "Wrong.", timeout: "Time is up.", quit: "Quit",
    result: "Your score", correctCount: "Correct answers", again: "Play again",
    others: "Other categories", review: "Answer review",
    saveFail: "Could not save the result.", loadFail: "Could not load data.",
    all: "All", player: "Player", games: "Games", empty: "Nothing here yet.",
    best: "Best score", accuracy: "Accuracy", category: "Category", date: "Date",
    demoRank: "The leaderboard works once Supabase is connected.",
    ios: "On iPhone: Share → “Add to Home Screen”.",
    legal: "Names and logos belong to their owners. Quizers is not affiliated with them.",
    badLogin: "Wrong e-mail or password.", error: "Something went wrong.",
  },
};

const stored = localStorage.getItem("quizers.lang");
export let lang = stored || (navigator.language?.startsWith("pl") ? "pl" : "en");
export function setLang(next) {
  lang = next;
  localStorage.setItem("quizers.lang", next);
  document.documentElement.lang = next;
}
export const t = (key) => dict[lang][key] ?? key;
