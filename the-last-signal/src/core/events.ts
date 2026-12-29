/** Bus d'événements typé : découple gameplay, audio, UI et narration. */
export interface GameEvents {
  flag: { name: string; value: unknown };
  interact: { id: string };
  message: { from: string; id: string };
  objective: { text: string };
  chapter: { n: number };
  footstep: { surface: string; speed: number };
  door: { id: string; open: boolean };
  tension: { value: number };
  subtitle: { who: string; text: string; dur: number };
  clue: { id: string };
  toast: { text: string };
}
type Fn<T> = (e: T) => void;
export class EventBus {
  private m = new Map<string, Set<Fn<never>>>();
  on<K extends keyof GameEvents>(k: K, f: Fn<GameEvents[K]>) {
    if (!this.m.has(k)) this.m.set(k, new Set());
    this.m.get(k)!.add(f as Fn<never>);
    return () => { this.m.get(k)?.delete(f as Fn<never>); };
  }
  emit<K extends keyof GameEvents>(k: K, e: GameEvents[K]) {
    this.m.get(k)?.forEach((f) => (f as Fn<GameEvents[K]>)(e));
  }
}
