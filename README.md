<p align="center">
  <img src="public/icon-192.png" width="72" alt="">
</p>

<h1 align="center">Liftnote</h1>

<p align="center">
  Dziennik treningowy na telefon: zapisz serię jednym kciukiem i zobacz, jak rośnie Twój wynik.
</p>

<p align="center">
  <a href="https://liftnote-three.vercel.app"><b>Otwórz aplikację</b></a> ·
  <a href="https://kacpermielczarek.github.io/liftnote/">Demo bez konta</a> ·
  <a href="#jak-uruchomić">Uruchom lokalnie</a>
</p>

<p align="center">
  <a href="https://github.com/KacperMielczarek/liftnote/actions/workflows/deploy.yml"><img src="https://github.com/KacperMielczarek/liftnote/actions/workflows/deploy.yml/badge.svg" alt="Testy i deploy"></a>
  <img src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/PWA-offline-5a0fc8?logo=pwa&logoColor=white" alt="PWA">
  <img src="https://img.shields.io/badge/licencja-MIT-lightgrey" alt="Licencja MIT">
</p>

<p align="center">
  <img src="docs/demo.gif" width="300" alt="Zapis treningu: odhaczanie serii, timer przerwy i nowy rekord">
</p>

## Problem

Notatki w telefonie i arkusze nie sprawdzają się na siłowni. Między seriami nie chcę przewijać tabeli ani pisać na małej klawiaturze. Gotowe aplikacje często wymagają konta, mają reklamy albo dziesiątki funkcji, z których nie korzystam. Brakowało mi trzech rzeczy: szybkiego zapisu jedną ręką, informacji, ile zrobiłem ostatnio, i widocznego postępu.

## Rozwiązanie

Liftnote to aplikacja webowa (PWA), którą otwiera się z linku i dodaje do ekranu głównego jak zwykłą apkę. Działa bez internetu. Konto jest opcjonalne: z kontem treningi są na telefonie i komputerze, bez konta zostają na jednym urządzeniu.

**Na siłowni**
- **Szybki zapis serii** – duże przyciski − / + dla ciężaru i powtórzeń oraz duży przycisk ✓. Wygodne kciukiem.
- **Podpowiedź z poprzedniego treningu** – przy ćwiczeniu widać „Ostatnio: 3×8, 70 kg”, a pola są już wypełnione tymi wartościami. Zwykle wystarczy odhaczać.
- **Timer przerwy** – startuje sam po odhaczeniu serii, na koniec wibracja i dźwięk. Można dodać lub odjąć 15 s.

**Po treningu**
- **Rekordy osobiste** – podsumowanie pokazuje pobite rekordy, a przy ćwiczeniu widać aktualny rekord.
- **Wykres progresu** – najcięższa seria albo szacowany 1RM dla każdego ćwiczenia.
- **Historia i mapa aktywności** – lista treningów, kalendarz z 16 tygodni, liczba tygodni z rzędu i objętość tygodnia.

**Na co dzień**
- **Plany treningowe** – dni i ćwiczenia z celem i długością przerwy. Kolejność zmienia się przeciąganiem.
- **Konto i synchronizacja (opcjonalnie)** – logowanie e-mailem, dane w Supabase. Bez sieci aplikacja dalej działa i wysyła zmiany później.
- **Tryb jasny i ciemny, offline, instalacja na telefonie.**
- **Kopia zapasowa** – eksport i import danych do pliku JSON.

W aplikacji jest przykładowy plan na 3 dni i przycisk „Wczytaj demo” w Ustawieniach, który dodaje fikcyjną historię z 8 tygodni. Wszystkie dane w repozytorium i na zrzutach są fikcyjne.

## Demo

| Start | Trening | Postępy | Historia |
|---|---|---|---|
| ![Ekran startowy z mapą aktywności](docs/days-dark.png) | ![Zapis treningu](docs/workout-dark.png) | ![Wykres progresu](docs/progress-dark.png) | ![Historia treningów](docs/history-dark.png) |

| Plan | Start (jasny) | Trening (jasny) | Postępy (jasny) |
|---|---|---|---|
| ![Edycja planu](docs/plan-dark.png) | ![Ekran startowy, jasny motyw](docs/days-light.png) | ![Trening, jasny motyw](docs/workout-light.png) | ![Postępy, jasny motyw](docs/progress-light.png) |

Przykładowe podsumowanie po treningu (dane fikcyjne):

```
Trening zapisany – Dzień A
czas: 58 min · serii: 17 · objętość: 6,8 t
🏆 Nowy rekord! Wyciskanie sztangi leżąc: 65 kg
```

**Instalacja na telefonie:** Android (Chrome): menu ⋮ → „Zainstaluj aplikację”. iPhone (Safari): Udostępnij → „Do ekranu początkowego”.

## Technologie

| Obszar | Wybór |
|---|---|
| Interfejs | React 19, TypeScript, Vite |
| Wygląd i animacje | Tailwind CSS 4, Motion, fonty Barlow |
| Wykresy | Recharts |
| Dane | `localStorage` + Supabase (Postgres, jeden wiersz `jsonb` na użytkownika) |
| Logowanie | Supabase Auth (e-mail i hasło, opcjonalnie Google) |
| Offline i instalacja | `vite-plugin-pwa` (manifest + service worker) |
| Testy i CI | Vitest, GitHub Actions |
| Hosting | Vercel (wersja z kontami), GitHub Pages (demo bez konta) |

## Jak to działa

```
src/
├── types.ts            # kształt danych: plan, trening, seria
├── store.tsx           # stan aplikacji, zapis lokalny, logowanie, synchronizacja, motyw
├── lib/
│   ├── stats.ts        # podpowiedź "ostatnio", rekordy, 1RM, wykres, mapa aktywności
│   ├── workout.ts      # start i zakończenie treningu
│   ├── storage.ts      # odczyt, zapis, eksport i import JSON
│   ├── sync.ts         # pobieranie i wysyłanie danych konta, łączenie przy logowaniu
│   ├── supabase.ts     # klient Supabase (tylko gdy są ustawione klucze)
│   ├── sampleData.ts   # przykładowy plan i fikcyjna historia demo
│   └── *.test.ts       # testy logiki
├── components/         # Stepper (− / +), RestTimer, mapa aktywności, ikony, klocki UI
└── screens/            # Logowanie + 5 zakładek: Trening, Plan, Historia, Postępy, Ustawienia
supabase/schema.sql     # tabela i reguły dostępu (RLS)
scripts/                # zrzuty ekranu i GIF (Playwright), generowanie ikon
```

Najważniejsze decyzje:

- **Najpierw lokalnie, potem chmura.** Każda zmiana zapisuje się od razu w `localStorage`, więc aplikacja działa bez internetu. Po zalogowaniu zmiany idą do Supabase z opóźnieniem ok. 1 s, a po powrocie do aplikacji pobierana jest nowsza wersja z konta. Przy konflikcie wygrywa ostatni zapis, co przy jednej osobie na kilku urządzeniach wystarcza.
- **Bez własnego serwera.** Supabase daje logowanie i bazę, a Row Level Security pilnuje, żeby każdy widział tylko swój wiersz. Klucz `anon` może być publiczny w przeglądarce.
- **Konto jest opcjonalne.** Bez kluczy Supabase aplikacja działa tylko lokalnie. Przy pierwszym logowaniu treningi zrobione bez konta są dołączane do konta.
- **Logika oddzielona od widoków.** Obliczenia (rekordy, podpowiedzi, wykres, mapa aktywności) są w `lib/` jako zwykłe funkcje, więc da się je testować bez przeglądarki.
- **Timer liczy do godziny końca przerwy**, a nie odejmuje sekund. Dzięki temu nie spóźnia się, gdy telefon wygasi ekran.
- **Proste narzędzia.** Bez routera i biblioteki stanu: zakładki obsługuje `useState`, stan współdzieli React Context. Ekran z wykresami ładuje się dopiero po wejściu (`React.lazy`), bo Recharts to duża część rozmiaru aplikacji.

## Jak uruchomić

Potrzebny jest Node.js 20 lub nowszy.

```bash
git clone https://github.com/KacperMielczarek/liftnote.git
cd liftnote
npm install
npm run dev        # http://localhost:5173
```

| Polecenie | Co robi |
|---|---|
| `npm test` | testy logiki (Vitest) |
| `npm run build` | wersja produkcyjna w `dist/` |
| `npm run preview` | podgląd wersji produkcyjnej, z działającym trybem offline |
| `npm run screenshots` | nowe zrzuty i GIF do `docs/` (przy włączonym `preview`) |

Bez pliku `.env.local` aplikacja działa lokalnie, bez logowania. Żeby włączyć konta, skopiuj `.env.example` do `.env.local` i wpisz klucze z Supabase. Plik `.env.local` jest w `.gitignore`.

<details>
<summary><b>Publikacja z kontami: Supabase + Vercel</b></summary>

Oba serwisy mają darmowy plan, który tu wystarcza.

**Supabase (logowanie i baza)**

1. Utwórz projekt na [supabase.com](https://supabase.com) (region np. Frankfurt).
2. **SQL Editor** → wklej `supabase/schema.sql` → **Run**.
3. **Project Settings → API**: skopiuj *Project URL* i klucz *anon public*.
4. **Authentication → URL Configuration**: w *Site URL* i *Redirect URLs* wpisz adres aplikacji na Vercelu oraz `http://localhost:5173`.
5. (opcjonalnie) **Authentication → Providers → Google** i `VITE_AUTH_GOOGLE=true`.

**Vercel (hosting)**

1. **Add New → Project** → repozytorium `liftnote`. Vercel sam rozpozna Vite.
2. W **Environment Variables** dodaj `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY`.
3. **Deploy**. Każdy push na `main` publikuje nową wersję.

**GitHub Pages** buduje workflow `.github/workflows/deploy.yml` pod `/liftnote/`, bez kluczy Supabase, więc ta wersja działa jako demo bez konta.

</details>

## Testy

```
✓ src/lib/logic.test.ts (20 tests)
✓ src/lib/sync.test.ts (5 tests)
  Test Files  2 passed (2)
       Tests  25 passed (25)
```

Testy uruchamiają się automatycznie przy każdym pushu (GitHub Actions). Sprawdzają:

- podpowiedź z ostatniego treningu i jej format („3×8, 70 kg”, „70 kg × 8/8/7”),
- szacowany 1RM (wzór Epleya) i wykrywanie rekordów, z przypadkami brzegowymi: pierwszy trening to nie rekord, słabszy wynik to nie rekord,
- wypełnianie nowego treningu wartościami z poprzedniego i zapis tylko odhaczonych serii,
- eksport i import JSON oraz odrzucanie złych plików z czytelnym komunikatem,
- łączenie danych bez konta z danymi konta przy pierwszym logowaniu,
- serię tygodni i siatkę mapy aktywności.

Ekrany i tryb offline sprawdziłem w Playwright w widoku iPhone'a, w jasnym i ciemnym motywie.

## Ograniczenia

- **Bez konta dane są tylko na jednym urządzeniu.** Po wyczyszczeniu danych przeglądarki znikną, jeśli nie ma kopii JSON.
- **Synchronizacja to „ostatni zapis wygrywa”.** Przy edycji na dwóch urządzeniach naraz bez internetu zostanie wersja wysłana później.
- **Wibracja nie działa na iPhonie.** Safari nie obsługuje `navigator.vibrate`, zostaje sygnał dźwiękowy.
- **Timer nie wysyła powiadomień, gdy aplikacja jest zamknięta.** Odlicza poprawnie w tle, ale sygnał pojawi się po powrocie do aplikacji.
- **Szacowany 1RM to przybliżenie**, najdokładniejsze dla serii do około 10 powtórzeń.
- **Import zastępuje wszystkie dane**, bez scalania dwóch kopii.

## Co dalej

- kalkulator talerzy na sztangę,
- objętość tygodniowa na partię mięśni,
- synchronizacja pojedynczych treningów zamiast całego obiektu,
- testy end-to-end najważniejszych ekranów w Playwright.

## O projekcie

Aplikację zbudowałem z pomocą Claude Code. Zaczynałem od prostego dziennika w jednym pliku HTML, z którego korzystałem na siłowni. Liftnote to jego przepisanie na React i TypeScript, rozbudowane o plany, wykresy, rekordy, tryb offline i konta.

Licencja: [MIT](LICENSE).
