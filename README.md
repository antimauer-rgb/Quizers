# Quizers

Quiz PL/EN: 600 pytań w 12 kategoriach. Czysty HTML, CSS i JS, bez budowania. Logowanie, wyniki i ranking: Supabase. Hosting: Netlify.

## Uruchomienie lokalne

```bash
python3 -m http.server 8000
```

## Netlify

1. Add new project → Import an existing project → GitHub → `Quizers`.
2. Build command: puste. Publish directory: `.` (ustawia to `netlify.toml`).

## Supabase

1. Tabele i zabezpieczenia: `supabase/schema.sql` (w projekcie QUIZERS już założone).
2. Authentication → URL Configuration: w *Site URL* i *Redirect URLs* wpisz adres strony z Netlify.
3. Google: w Google Cloud Console utwórz *OAuth client ID* typu *Web application* z adresem zwrotnym
   `https://hepfsnxxtwgixhafrpaf.supabase.co/auth/v1/callback`, a potem wklej Client ID i Secret
   w Supabase → Authentication → Sign In / Providers → Google.

`js/config.js` zawiera tylko publiczny klucz `publishable`. Klucza `service_role` / `secret` nigdy tam nie wpisuj.

## iPhone

Safari → Udostępnij → „Do ekranu początkowego”. Aplikacja otwiera się na pełnym ekranie z własną ikoną.

## Pytania i grafiki

- Pytania edytuje się w `tools/questions/*.txt`, potem `python3 tools/build.py` sprawdza je i tworzy `data/`.
- Ilustracje: `python3 tools/art.py`. Ikony PNG z `logo.svg`: `node tools/icons.js` (wymaga Playwright).

## Dobrze wiedzieć

- Wynik liczy przeglądarka. Baza odrzuca niemożliwe wyniki, ale zdeterminowany gracz może oszukać ranking.
- Logotypy marek pochodzą z [Simple Icons](https://simpleicons.org) (pliki CC0). Logo Marvela, DC i Star Wars: Wikimedia Commons (`assets/franchises/`). Znaki towarowe należą do właścicieli.
