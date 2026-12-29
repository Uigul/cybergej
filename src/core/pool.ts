/** Pula obiektów: używa ich ponownie, żeby odśmiecanie pamięci nie przycinało gry. */
export class ObjectPool<T> {
  private readonly free: T[] = [];
  private created = 0;
  private readonly create: () => T;
  private readonly limit: number;

  constructor(create: () => T, limit: number) {
    this.create = create;
    this.limit = limit;
  }

  /** Zwraca undefined po osiągnięciu limitu: lepiej zgubić iskrę niż klatkę. */
  acquire(): T | undefined {
    const reused = this.free.pop();
    if (reused !== undefined) return reused;
    if (this.created >= this.limit) return undefined;
    this.created += 1;
    return this.create();
  }

  release(item: T): void {
    this.free.push(item);
  }
}
