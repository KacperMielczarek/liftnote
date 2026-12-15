# Liftnote – dziennik treningowy na telefon

Szybka aplikacja webowa do zapisywania treningów na siłowni. Otwierasz link, dodajesz ją do ekranu głównego i działa jak zwykła apka, także bez internetu. Bez konta, bez serwera, bez reklam.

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
| Dane | `localStorage` przeglądarki |
| Offline i instalacja | `vite-plugin-pwa` (manifest + service worker) |
| Testy | Vitest |
| Hosting | GitHub Pages, publikacja przez GitHub Actions |

### Jak to działa

```
src/
├── types.ts            # kształt danych: plan, trening, seria
├── store.tsx           # stan aplikacji + zapis do localStorage + motyw
├── lib/
│   ├── stats.ts        # podpowiedź "ostatnio", rekordy, 1RM, punkty wykresu
│   ├── workout.ts      # start i zakończenie treningu
│   ├── storage.ts      # odczyt, zapis, eksport i import JSON
│   ├── sampleData.ts   # przykładowy plan i fikcyjna historia demo
│   └── logic.test.ts   # testy logiki
├── components/         # Stepper (− / +), RestTimer, ikony, wspólne klocki UI
└── screens/            # 5 ekranów: Trening, Plan, Historia, Postępy, Ustawienia
```

Kilka decyzji, które podjąłem:

- **Brak backendu.** Dane zostają na telefonie, więc nie ma kont, haseł ani kosztów serwera. Ceną jest brak synchronizacji, dlatego jest eksport do JSON.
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
npm run dev        # wersja deweloperska: http://localhost:5173/liftnote/
```

Inne polecenia:

```bash
npm test           # testy logiki (Vitest)
npm run build      # wersja produkcyjna w katalogu dist/
npm run preview    # podgląd wersji produkcyjnej, tu działa też tryb offline
```

Aplikacja nie korzysta z żadnego API, więc nie potrzebuje kluczy ani pliku `.env`.

Zrzuty ekranu i GIF w `docs/` generuje skrypt `scripts/screenshots.mjs` (Playwright, widok iPhone'a). Ikony aplikacji tworzy `scripts/make-icons.mjs` z pliku `public/favicon.svg`.

## Testy

```
✓ src/lib/logic.test.ts (20 tests)
  Test Files  1 passed (1)
       Tests  20 passed (20)
```

Testy sprawdzają najważniejszą logikę:

- podpowiedź z ostatniego treningu i jej format („3×8, 70 kg”, „70 kg × 8/8/7”),
- szacowany 1RM (wzór Epleya) i wykrywanie nowych rekordów, w tym przypadki brzegowe: pierwszy trening to nie rekord, słabszy wynik to nie rekord,
- wypełnianie nowego treningu wartościami z poprzedniego,
- zapis tylko odhaczonych serii,
- eksport i import JSON oraz odrzucanie złych plików z czytelnym komunikatem.

Sprawdziłem też w Playwright (widok iPhone'a), że aplikacja uruchamia się bez internetu po pierwszym wejściu.

## Ograniczenia

- **Dane są tylko na jednym urządzeniu.** Po wyczyszczeniu danych przeglądarki znikną, jeśli nie ma kopii JSON. Nie ma synchronizacji między telefonem a komputerem.
- **Wibracja nie działa na iPhonie.** Safari nie obsługuje `navigator.vibrate`, więc zostaje sygnał dźwiękowy (o ile telefon nie jest wyciszony).
- **Timer nie wysyła powiadomienia, gdy aplikacja jest zamknięta.** Odlicza poprawnie w tle, ale sygnał pojawi się dopiero po powrocie do aplikacji.
- **Szacowany 1RM to przybliżenie.** Wzór Epleya jest najdokładniejszy dla serii do około 10 powtórzeń.
- **Import zastępuje wszystkie dane.** Nie ma scalania dwóch kopii.

## Co dalej

- kalkulator talerzy na sztangę,
- kalendarz z mapą aktywności jak na GitHubie,
- objętość tygodniowa na partię mięśni,
- przypomnienie o zrobieniu kopii zapasowej, np. raz w tygodniu,
- opcjonalna synchronizacja przez chmurę (np. Supabase), jeśli będę chciał korzystać z kilku urządzeń.

## O projekcie

Aplikację zbudowałem z pomocą Claude Code. Zaczynałem od prostego dziennika w jednym pliku HTML, z którego korzystałem na siłowni. Ta wersja to jego przepisanie na React i TypeScript z planami do edycji, wykresami, rekordami i trybem offline.

Licencja: MIT.
