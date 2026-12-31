export type MapId = 'box' | 'build' | 'piece' | 'real';
export type AxisId = 'aim' | 'build' | 'edit' | 'piece' | 'box' | 'sense';
export type Side = 'strong' | 'weak';
export type Level = 0 | 1 | 2 | 3;
export type Weights = Partial<Record<MapId, number>>;

export interface SkillPick { side: Side; lvl: number }

export interface Profile {
  name: string;
  platform: string;
  level: Level;
  team: string;
  years: number;
  goals: string[];
  goalText: string;
  minutes: number;
  breaks: boolean;
  skills: Record<string, SkillPick>;
  strongText: string;
  weakText: string;
}

export interface Exercise {
  id: string;
  map: MapId;
  title: string;
  goal: string;
  steps: string[];
  mistake: string;
  /** Objectif mesurable ; {n} est remplacé par une valeur selon le niveau et la semaine. */
  target: string;
  scale: [number, number, number, number];
  difficulty: number;
  skills: string[];
  /** Bloc de duels complets, toujours placé en fin de bloc. */
  duel?: boolean;
}

export interface Step {
  kind: 'exercise' | 'break';
  min: number;
  /** Minute de début dans la session complète. */
  start: number;
  map?: MapId;
  ex?: Exercise;
  target?: string;
  note?: string;
}

export interface Factor { label: string; value: number }

export interface Plan {
  kind: 'solo' | 'team';
  day: number;
  phase: string;
  total: number;
  breakMin: number;
  alloc: Record<MapId, number>;
  steps: Step[];
  priority: string | null;
  reasons: string[];
  mapReasons: Record<MapId, string>;
  factors: Record<MapId, Factor[]>;
  advice: string[];
  pairs?: string[];
}

export interface MapResult { w: number; l: number }

export interface Session {
  id: string;
  ts: number;
  kind: 'solo' | 'team';
  day: number;
  planned: number;
  trained: number;
  alloc: Record<MapId, number>;
  results: Partial<Record<MapId, MapResult>>;
  accuracy: number;
  speed: number;
  consistency: number;
  feeling: number;
  struggles: string[];
  note: string;
  ratings: Record<string, number>;
  axes: Partial<Record<AxisId, number>>;
  xp: number;
}

export interface Player { id: string; name: string; role: string; axes: Record<AxisId, number> }
export interface MapCode { id: string; label: string; code: string }

export interface Run {
  plan: Plan;
  idx: number;
  /** ms accumulées sur l'étape en cours. */
  acc: number;
  /** horodatage de reprise, null si en pause. */
  since: number | null;
  /** ms réellement jouées (hors pauses et étape en cours). */
  trained: number;
  waitMap: boolean;
  finished: boolean;
}

export interface State {
  ready: boolean;
  profile: Profile;
  sessions: Session[];
  codes: Record<MapId, MapCode[]>;
  team: { name: string; players: Player[] };
  run: Run | null;
  seenRank: number;
  sound: boolean;
  autoChain: boolean;
}
