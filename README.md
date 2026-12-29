# Neon Hockey

Neonowy cymbergaj dla dwóch osób na jednym tablecie. Działa w przeglądarce, także bez internetu.

**[Zagraj](https://uigul.github.io/cybergej/)**

![Fragment meczu](docs/gameplay.gif)

## Zasady

- Połóżcie tablet poziomo między sobą. Każdy przesuwa paletkę palcem po swojej połowie.
- Wygrywa ten, kto pierwszy strzeli 7 goli.
- Moce zbiera krążek, a dostaje je gracz, który ostatni go dotknął:
  - **Wielka paletka:** większa paletka przez 6 sekund.
  - **Turbo:** następne uderzenie jest dużo szybsze.
  - **Tarcza:** zatrzymuje jeden strzał do własnej bramki.

Na komputerze: mysz albo WASD (lewy gracz) i strzałki (prawy), Escape to pauza.

## Technologie

TypeScript, PixiJS 8 (WebGL), GLSL, Web Audio, Vite, Vitest, Playwright. Grafika i dźwięki powstają w kodzie.

## Architektura

```
palce → input → game (stan meczu) → sim (fizyka i zasady) → zdarzenia → render, audio, ui
```

- **`src/sim`** nie zna przeglądarki ani PixiJS, więc całą grę testuje się bez okna.
- **`src/core/loop.ts`**: stały krok 1/120 s z interpolacją. Fizyka jest taka sama na ekranie 60 i 120 Hz.
- **`src/game/game.ts`**: menu, odliczanie, gra, gol, pauza i wynik jako maszyna stanów (wzorzec State).
- **`src/core/events.ts`**: symulacja ogłasza zdarzenia, a grafika i dźwięk ich słuchają (Observer).
- **`src/sim/powerups.ts`**: każda moc to osobny obiekt o wspólnym kształcie (Strategy).
- **`src/render/pixi/particles.ts`**: iskry z puli obiektów (Object Pool), bez przycięć od odśmiecania pamięci.
- **`src/render/pixi/background.frag.glsl`**: siatka tła, którą rozpychają krążek i fale uderzeniowe.
- **`src/core/quality.ts`**: obniża rozdzielczość, gdy urządzenie nie utrzymuje 50 FPS.

## Uruchomienie

```bash
npm install
npm run dev        # serwer deweloperski
npm run typecheck  # sprawdzenie typów
npm test           # testy jednostkowe
npm run e2e        # testy w przeglądarce (raz wcześniej: npx playwright install chromium)
npm run build      # wersja produkcyjna w dist/
```

Dopisz `?debug` do adresu, aby zobaczyć FPS i rozdzielczość oraz mieć stan gry w konsoli jako `neonHockey`.
