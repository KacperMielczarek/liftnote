# Liftnote – dziennik treningowy na telefon

Szybka aplikacja webowa do zapisywania treningów na siłowni. Otwierasz link, dodajesz ją do ekranu głównego i działa jak zwykła apka, także bez internetu. Możesz założyć konto i mieć treningi na telefonie i komputerze, albo korzystać bez konta. Bez reklam.

**Działająca wersja:** https://kacpermielczarek.github.io/liftnote/

<p align="center">
  <img src="docs/demo.gif" width="300" alt="Zapis treningu: odhaczanie serii, timer przerwy i nowy rekord">
</p>

## Problem

Notatki w telefonie i arkusze nie sprawdzają się na siłowni. Między seriami nie chcę przewijać tabeli ani pisać na małej klawiaturze. Gotowe aplikacje często wymagają konta, mają reklamy albo dziesiątki funkcji, z których nie korzystam. Najbardziej brakowało mi trzech rzeczy: szybkiego zapisu jedną ręką, informacji, ile zrobiłem ostatnio, i widocznego postępu.

## Rozwiązanie

Aplikacja robi kilka rzeczy, ale porządnie:

1. **Plany treningowe** – dni i ćwiczenia z celem (serie × powtórzenia) i długością przerwy. Wszystko można edytować i przestawiać.
2. **Szybki zapis serii** – duże przyciski − / + dla ciężaru i powtórzeń oraz duży przycisk ✓ do odhaczenia serii. Wygodne kciukiem.
3. **Podpowiedź z poprzedniego treningu** – przy każdym ćwiczeniu widać „Ostatnio: 3×8, 70 kg”, a pola są od razu wypełnione tymi wartościami. Zwykle wystarczy tylko odhaczać.
4. **Timer przerwy** – startuje sam po odhaczeniu serii. Na koniec telefon wibruje i wydaje krótki dźwięk. Można dodać lub odjąć 15 s.
5. **Historia i wykres progresu** – lista treningów oraz wykres najcięższej serii albo szacowanego 1RM dla każdego ćwiczenia.
6. **Rekordy osobiste** – po treningu aplikacja pokazuje pobite rekordy, a przy ćwiczeniu widać aktualny rekord.
7. **Tryb jasny i ciemny, offline, instalacja na telefonie (PWA).**
8. **Eksport i import danych do pliku JSON** jako kopia zapasowa albo przeniesienie na inny telefon.
9. **Konto i synchronizacja w chmurze (opcjonalne)** – logowanie e-mailem i hasłem (opcjonalnie Google), dane zapisują się w Supabase i są dostępne na każdym urządzeniu. Bez internetu aplikacja dalej działa, a zmiany wysyła po odzyskaniu sieci.
10. **Mapa aktywności** – na ekranie startowym treningi z ostatnich 16 tygodni, liczba tygodni z rzędu i objętość w tym tygodniu.

W aplikacji jest przykładowy, ogólny plan na 3 dni i przycisk „Wczytaj demo”, który dodaje fikcyjną historię z 8 tygodni. Dzięki temu wykresy i rekordy widać od razu.

## Demo

| Trening | Postępy | Historia | Plan |
|---|---|---|---|
| ![Zapis treningu](docs/workout-dark.png) | ![Wykres progresu](docs/progress-dark.png) | ![Historia treningów](docs/history-dark.png) | ![Edycja planu](docs/plan-dark.png) |

| Wybór dnia | Trening (jasny motyw) | Postępy (jasny motyw) |
|---|---|---|
| ![Wybór dnia](docs/days-dark.png) | ![Trening w jasnym motywie](docs/workout-light.png) | ![Postępy w jasnym motywie](docs/progress-light.png) |

Przykładowe podsumowanie po treningu (dane fikcyjne):

```
Trening zapisany – Dzień A
czas: 58 min · serii: 17 · objętość: 6,8 t
🏆 Nowy rekord! Wyciskanie sztangi leżąc: 65 kg
```

### Jak zainstalować na telefonie

- **Android (Chrome):** otwórz link → menu ⋮ → „Zainstaluj aplikację”.
- **iPhone (Safari):** otwórz link → przycisk Udostępnij → „Do ekranu początkowego”.

## Technologie

| | |
|---|---|
| Interfejs | React 19 + TypeScript, Vite |
| Wygląd | Tailwind CSS 4 (własne kolory dla trybu jasnego i ciemnego) |
| Wykresy | Recharts |
| Dane | `localStorage` przeglądarki + Supabase (Postgres, jeden wiersz `jsonb` na użytkownika) |
| Logowanie | Supabase Auth (e-mail + hasło, opcjonalnie Google) |
| Offline i instalacja | `vite-plugin-pwa` (manifest + service worker) |
| Testy | Vitest |
| Hosting | Vercel (zalecany) albo GitHub Pages |

### Jak to działa

```
src/
├── types.ts            # kształt danych: plan, trening, seria
├── store.tsx           # stan aplikacji, zapis do localStorage, logowanie i synchronizacja, motyw
├── lib/
│   ├── stats.ts        # podpowiedź "ostatnio", rekordy, 1RM, punkty wykresu
│   ├── workout.ts      # start i zakończenie treningu
│   ├── storage.ts      # odczyt, zapis, eksport i import JSON
│   ├── supabase.ts     # klient Supabase (tylko gdy są ustawione klucze)
│   ├── sync.ts         # pobieranie/wysyłanie danych konta i łączenie przy pierwszym logowaniu
│   ├── sampleData.ts   # przykładowy plan i fikcyjna historia demo
│   └── logic.test.ts   # testy logiki
├── components/         # Stepper (− / +), RestTimer, ikony, wspólne klocki UI
└── screens/            # Logowanie + 5 ekranów: Trening, Plan, Historia, Postępy, Ustawienia
supabase/schema.sql     # tabela i reguły dostępu (RLS) do wklejenia w Supabase
```

Kilka decyzji, które podjąłem:

- **Najpierw lokalnie, potem chmura.** Każda zmiana zapisuje się od razu w `localStorage`, więc aplikacja działa bez internetu. Po zalogowaniu zmiany idą do Supabase z opóźnieniem ok. 1 s. Po powrocie do aplikacji (albo odzyskaniu sieci) pobierana jest nowsza wersja z konta. Przy konflikcie wygrywa ostatni zapis, co przy jednej osobie na kilku urządzeniach w zupełności wystarcza.
- **Bez własnego serwera.** Supabase daje logowanie i bazę, a Row Level Security pilnuje, żeby każdy widział tylko swój wiersz. Klucz `anon` może być publiczny w przeglądarce.
- **Konto jest opcjonalne.** Bez kluczy Supabase aplikacja działa jak wcześniej, tylko lokalnie. Przy pierwszym logowaniu treningi zrobione bez konta są dołączane do konta, nic nie ginie.
- **Cały stan w jednym obiekcie** (`AppData`) zapisywanym w `localStorage`. Treningi to małe dane, a jeden obiekt łatwo wyeksportować i wczytać z powrotem. IndexedDB miałoby sens dopiero przy dużo większej ilości danych.
- **Logika oddzielona od widoków.** Wszystkie obliczenia (rekordy, podpowiedzi, wykres) są w `lib/` jako zwykłe funkcje, więc da się je przetestować bez przeglądarki.
- **Timer liczy do znacznika czasu końca przerwy**, a nie odejmuje sekund co sekundę. Dzięki temu nie spóźnia się, gdy telefon wygasi ekran.
- **Bez routera i bez biblioteki stanu.** Pięć zakładek obsługuje zwykły `useState`, a stan współdzieli React Context.
- **Ekran z wykresami ładuje się dopiero po wejściu** (`React.lazy`), bo Recharts to większość rozmiaru aplikacji. Start aplikacji jest przez to szybszy.

## Jak uruchomić

Potrzebny jest Node.js 20 lub nowszy.

```bash
git clone https://github.com/KacperMielczarek/liftnote.git
cd liftnote
npm install
npm run dev        # wersja deweloperska: http://localhost:5173
```

Inne polecenia:

```bash
npm test           # testy logiki (Vitest)
npm run build      # wersja produkcyjna w katalogu dist/
npm run preview    # podgląd wersji produkcyjnej, tu działa też tryb offline
```

Bez pliku `.env.local` aplikacja działa tylko lokalnie (bez logowania). Żeby włączyć konta, skopiuj `.env.example` do `.env.local` i wpisz klucze z Supabase (patrz niżej).

## Publikacja: Vercel + Supabase

Oba serwisy mają darmowy plan, który dla takiej aplikacji w zupełności wystarczy.

### 1. Supabase (logowanie i baza)

1. Załóż konto na [supabase.com](https://supabase.com) i utwórz projekt (region np. Frankfurt).
2. **SQL Editor** → wklej zawartość `supabase/schema.sql` → **Run**.
3. **Project Settings → API**: skopiuj *Project URL* i klucz *anon public*.
4. **Authentication → URL Configuration**: w *Site URL* wpisz adres aplikacji na Vercelu (np. `https://liftnote.vercel.app`), a w *Redirect URLs* dodaj ten sam adres i `http://localhost:5173`.
5. (opcjonalnie) **Authentication → Providers → Google**, żeby włączyć logowanie przez Google. Potem ustaw `VITE_AUTH_GOOGLE=true`.

### 2. Vercel (hosting)

1. Załóż konto na [vercel.com](https://vercel.com) przez GitHuba.
2. **Add New → Project** → wybierz repozytorium `liftnote`. Vercel sam rozpozna Vite.
3. W **Environment Variables** dodaj `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY` (opcjonalnie `VITE_AUTH_GOOGLE`).
4. **Deploy**. Każdy push na `main` publikuje nową wersję, a każdy pull request dostaje własny adres podglądu.

Własną domenę (np. `liftnote.pl`) dodaje się w **Settings → Domains**.

### GitHub Pages (alternatywa)

Workflow `.github/workflows/deploy.yml` nadal działa i buduje aplikację pod `/liftnote/`. Żeby włączyć tam logowanie, dodaj sekrety `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY` w ustawieniach repozytorium i adres Pages w Redirect URLs Supabase. Jeśli przechodzisz na Vercel, ten workflow można wyłączyć.

Zrzuty ekranu i GIF w `docs/` generuje skrypt `scripts/screenshots.mjs` (Playwright, widok iPhone'a). Ikony aplikacji tworzy `scripts/make-icons.mjs` z pliku `public/favicon.svg`.

## Testy

```
✓ src/lib/logic.test.ts (20 tests)
✓ src/lib/sync.test.ts (5 tests)
  Test Files  2 passed (2)
       Tests  25 passed (25)
```

Testy sprawdzają najważniejszą logikę:

- podpowiedź z ostatniego treningu i jej format („3×8, 70 kg”, „70 kg × 8/8/7”),
- szacowany 1RM (wzór Epleya) i wykrywanie nowych rekordów, w tym przypadki brzegowe: pierwszy trening to nie rekord, słabszy wynik to nie rekord,
- wypełnianie nowego treningu wartościami z poprzedniego,
- zapis tylko odhaczonych serii,
- eksport i import JSON oraz odrzucanie złych plików z czytelnym komunikatem,
- łączenie danych bez konta z danymi konta przy pierwszym logowaniu,
- serię tygodni i siatkę mapy aktywności.

Sprawdziłem też w Playwright (widok iPhone'a), że aplikacja uruchamia się bez internetu po pierwszym wejściu.

## Ograniczenia

- **Bez konta dane są tylko na jednym urządzeniu.** Po wyczyszczeniu danych przeglądarki znikną, jeśli nie ma kopii JSON.
- **Synchronizacja to „ostatni zapis wygrywa”.** Jeśli edytujesz na dwóch urządzeniach jednocześnie bez internetu, zostanie wersja wysłana później.
- **Wibracja nie działa na iPhonie.** Safari nie obsługuje `navigator.vibrate`, więc zostaje sygnał dźwiękowy (o ile telefon nie jest wyciszony).
- **Timer nie wysyła powiadomienia, gdy aplikacja jest zamknięta.** Odlicza poprawnie w tle, ale sygnał pojawi się dopiero po powrocie do aplikacji.
- **Szacowany 1RM to przybliżenie.** Wzór Epleya jest najdokładniejszy dla serii do około 10 powtórzeń.
- **Import zastępuje wszystkie dane.** Nie ma scalania dwóch kopii.

## Co dalej

- kalkulator talerzy na sztangę,
- objętość tygodniowa na partię mięśni,
- przypomnienie o zrobieniu kopii zapasowej, np. raz w tygodniu,
- synchronizacja na poziomie pojedynczych treningów zamiast całego obiektu.

## O projekcie

Aplikację zbudowałem z pomocą Claude Code. Zaczynałem od prostego dziennika w jednym pliku HTML, z którego korzystałem na siłowni. Ta wersja to jego przepisanie na React i TypeScript z planami do edycji, wykresami, rekordami i trybem offline.

Licencja: MIT.
