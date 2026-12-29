# Etap 1: pętla gry, ruch i Canvas

> Lekcja opisuje kod z początku projektu (commit `2cd4fef`). Część plików wygląda dziś inaczej.

Krążek odbija się od ścian, a cyjanowa paletka idzie za palcem, myszą lub WASD. Krążek jeszcze przez nią przelatuje: zderzenia, gole i drugi gracz to etap 2.

## Jak płynie jedna klatka

```
palec → Controls.read() → stepWorld(świat, wejście, dt) → CanvasRenderer.render(świat)
```

Czytaj pliki w tej kolejności:

1. `src/main.ts`: łączy wszystkie części.
2. `src/core/loop.ts`: najważniejszy plik etapu.
3. `src/sim/world.ts`: ruch i odbicia.
4. `src/input/controls.ts`: dotyk i klawiatura.
5. `src/render/canvas/renderer.ts`: rysowanie.

## Dlaczego nie `while True`

W pygame piszesz `while True` i `clock.tick(60)`. W przeglądarce taka pętla zablokowałaby całą stronę, bo kod, dotyk i rysowanie dzielą jeden wątek. Zamiast tego `requestAnimationFrame` prosi: „wywołaj mnie przed następną klatką”.

## Stały krok

Klatki trwają różnie: około 8,3 ms przy 120 Hz, 16,7 ms przy 60 Hz, a czasem dłużej. Gdyby od nich zależała fizyka, gra zachowywałaby się inaczej na różnych ekranach.

`FixedTimestep` działa jak skarbonka. Wrzuca do niej czas klatki i wyjmuje równe porcje po 1/120 s, a każda porcja to jeden krok symulacji. Reszta zostaje na następną klatkę.

Ta reszta to `alpha`. Renderer rysuje obiekt pomiędzy `previous` a `position`, więc ruch jest płynny także wtedy, gdy kroki nie pokrywają się z klatkami. Ceną jest opóźnienie obrazu o najwyżej jeden krok, czyli około 8 ms.

## Wektory

JavaScript nie ma `__add__`, więc `a + b` na wektorach nie zadziała. Dlatego są zwykłe funkcje w `vec2.ts`. `Math.hypot(x, y)` to długość wektora, tak samo jak w Pythonie.

## `this` to nie `self`

W Pythonie `obj.metoda` pamięta swój obiekt. W JavaScript `this` zależy od *sposobu wywołania*, więc metoda przekazana do `addEventListener` zgubi swój obiekt. Funkcja strzałkowa go zachowuje: zobacz `release` w `controls.ts`.

## Pytania jak na rozmowie

1. Co się stanie, jeśli krok symulacji będzie trwał dłużej niż czas, który symuluje?
2. Po co jest `MAX_FRAME_SECONDS`?
3. Dlaczego przy odbiciu jest `Math.abs`, a nie `velocity.x *= -1`?
4. Co zepsuje brak `touch-action: none`?
5. Dlaczego `sim/` nie importuje niczego z `render/`?

## Eksperymenty

Zmień, uruchom i cofnij:

- `STEP_SECONDS = 1 / 10`. Potem dodatkowo `alpha = 1` w `drawBody`. Skąd ta różnica?
- `PADDLE_MAX_SPEED = 600`.

## Twoje zadanie: tarcie krążka

Krążek ma stopniowo zwalniać.

1. Utwórz gałąź `zadanie-1` od `etap-1-canvas`.
2. W `tests/unit/world.test.ts` zamień `it.todo` na prawdziwy test. Uruchom go i zobacz, że nie przechodzi.
3. Dodaj tarcie w `stepPuck` w `src/sim/world.ts`.

**Gotowe, gdy:**

- po 1 sekundzie bez uderzeń zostaje około 70% prędkości,
- kierunek ruchu zmienia tylko ściana,
- wynik po sekundzie jest taki sam dla `dt = 1/60` i `dt = 1/120`,
- wszystkie wcześniejsze testy nadal przechodzą.

<details>
<summary>Podpowiedź 1</summary>

`velocity.x *= 0.99` w każdym kroku nie spełni trzeciego warunku. Ile takich mnożeń wypada w ciągu sekundy przy każdym `dt`?
</details>

<details>
<summary>Podpowiedź 2</summary>

Jeśli po sekundzie zostaje 0,7 prędkości, to po dwóch 0,7², a po połowie sekundy 0,7^0,5. A po `dt` sekund? Potęgowanie to `**`, jak w Pythonie.
</details>
