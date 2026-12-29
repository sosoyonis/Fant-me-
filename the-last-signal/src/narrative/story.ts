import type { Game } from '../core/game';
import { ch1 } from './ch1'; import { ch2 } from './ch2'; import { ch3 } from './ch3'; import { ch4 } from './ch4'; import { ch5 } from './ch5'; import { ch6 } from './ch6';
/** Un chapitre : mise en place unique, puis déroulé rejouable (chaque étape accomplie est sautée à la reprise). */
export interface Chapter { minutes: number; floor: number; setup: (g: Game) => void; run: (g: Game) => Promise<void> }
export const STORY: Record<number, Chapter> = { 1: ch1, 2: ch2, 3: ch3, 4: ch4, 5: ch5, 6: ch6 };
