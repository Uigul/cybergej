/** Znajduje element albo od razu zgłasza błąd, zamiast zwracać null. */
export function getElement<T extends Element>(selector: string, type: new () => T): T {
  const element = document.querySelector(selector);
  if (!(element instanceof type)) {
    throw new Error(`Brak elementu ${selector} typu ${type.name}`);
  }
  return element;
}
