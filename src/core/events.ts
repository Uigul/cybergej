type Handler<T> = (payload: T) => void;

/** Typowany nadawca zdarzeń (wzorzec Observer). Symulacja ogłasza fakty i nie wie, kto słucha. */
export class Emitter<Events> {
  private readonly handlers = new Map<keyof Events, Set<Handler<never>>>();

  /** Zwraca funkcję, która wypisuje słuchacza. */
  on<K extends keyof Events>(name: K, handler: Handler<Events[K]>): () => void {
    const set = this.handlers.get(name) ?? new Set();
    this.handlers.set(name, set);
    set.add(handler);
    return () => set.delete(handler);
  }

  emit<K extends keyof Events>(name: K, payload: Events[K]): void {
    this.handlers.get(name)?.forEach((handler) => (handler as Handler<Events[K]>)(payload));
  }
}
