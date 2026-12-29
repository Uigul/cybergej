# Etap 0: projekt i narzędzia

> Lekcja opisuje kod z początku projektu (commit `2cd4fef`). Część plików wygląda dziś inaczej.

## Odpowiedniki z Pythona

| Tu | W Pythonie | Do czego |
|---|---|---|
| `package.json` | `pyproject.toml` | zależności i skrypty |
| `package-lock.json` | `poetry.lock` | dokładne wersje, commitujesz go |
| `node_modules/` | `.venv/` | zainstalowane paczki, nie commitujesz |
| `npm run typecheck` | `mypy` | sprawdza typy |
| Vitest | pytest | testy |
| Vite | brak | serwer z podmianą kodu na żywo i budowanie wersji produkcyjnej |

**Typy znikają przed uruchomieniem.** Vite usuwa je i nie sprawdza ich poprawności, więc gra może działać mimo błędu typów. Dlatego `typecheck` jest osobnym poleceniem.

## Co przeczytać, w tej kolejności

1. `index.html`: przeglądarka zaczyna tutaj, a nie w pliku TS.
2. `src/main.ts`: podpina kod do przycisku.
3. `src/ui/dom.ts`: `querySelector` może zwrócić `null`. Sprawdzamy to raz, a dalej TypeScript zna dokładny typ.
4. `src/core/viewport.ts`: boisko ma zawsze 1600×1000 jednostek. Tylko ten plik wie, jak przeliczyć je na ekran.
5. `tests/unit/viewport.test.ts`.

## Pułapki dla osoby z Pythona

- `const` blokuje ponowne przypisanie, ale nie zmianę zawartości obiektu. Drugie robi `as const` i tylko na poziomie typów.
- Są dwa „nic”: `null` i `undefined`.
- Używaj `===`. Operator `==` konwertuje typy: `0 == ''` to prawda.
- `{}` i `[]` są prawdziwe w `if`, odwrotnie niż w Pythonie.
- Typy porównywane są po kształcie, jak `Protocol`, a nie po nazwie.

## Pytania jak na rozmowie

1. Dlaczego kod przechodzi przez Vite, ale nie przechodzi `tsc`?
2. Co daje `strict: true`?
3. Po co grze logiczny rozmiar boiska zamiast pikseli?
4. Dlaczego pełny ekran włączamy dopiero po kliknięciu?

## Twoje zadanie

Dodaj na ekranie startowym krótką instrukcję: gracz cyjanowy broni lewej strony, a magentowy prawej.

1. Utwórz gałąź: `git switch -c zadanie-0`.
2. Zmień `index.html` i `src/style.css`. Użyj istniejących klas `cyan` i `magenta`.
3. W `tests/e2e/start.spec.ts` sprawdź, że instrukcja jest widoczna.
4. Zrób commit i wypchnij gałąź, a potem otwórz PR.

**Gotowe, gdy** wszystkie testy przechodzą, a tekst mieści się na ekranie 1280×800.
