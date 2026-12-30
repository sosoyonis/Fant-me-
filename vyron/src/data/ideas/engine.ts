import { nbAll } from "@/lib/typo";
import type { Difficulty, Goal, Idea, IdeaCategory } from "@/lib/types";
import { POOLS, type PoolId, type Subject } from "./subjects";
import * as A from "./formats-a";
import * as B from "./formats-b";

export type Format = readonly [
  pool: PoolId, title: string, concept: string, hook: string, steps: string, editing: string,
  overlay: string, caption: string, duration: number, difficulty: Difficulty, goal: Goal,
];

const FORMATS: Record<IdeaCategory, Format[]> = {
  cinematique: A.cine, gameplay: A.gameplay, drole: A.drole, theorie: A.theorie, secret: A.secret,
  challenge: A.challenge, comparaison: A.compare, histoire: B.histoire, scenario: B.scenario, short: B.short,
  serie: B.serie, educatif: B.educatif, actualite: B.actu, communaute: B.communaute, classement: B.top,
};

const TAGS: Record<IdeaCategory, string[]> = {
  cinematique: ["#cinematic", "#gamingedit"], gameplay: ["#gameplay", "#gaming"], drole: ["#gaminghumour", "#fail"],
  theorie: ["#theorie", "#gamingtheory"], secret: ["#easteregg", "#secret"], challenge: ["#challenge", "#defi"],
  comparaison: ["#gta5", "#comparaison"], histoire: ["#storytime", "#histoire"], scenario: ["#scenario", "#pov"],
  short: ["#loop", "#gamingclip"], serie: ["#serie", "#episode"], educatif: ["#astuce", "#tuto"],
  actualite: ["#actugaming", "#rockstar"], communaute: ["#communaute", "#gamingfr"], classement: ["#top5", "#classement"],
};
const POOL_TAG: Record<PoolId, string> = {
  lieux: "#leonida", meca: "#gamedesign", pnj: "#npc", vehic: "#voiture", activ: "#openworld", action: "#action", heros: "#fiction", mystere: "#mystere",
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const contract = (prep: "de" | "à", s: string) => {
  const [masc, plur] = prep === "de" ? ["du ", "des "] : ["au ", "aux "];
  if (s.startsWith("le ")) return masc + s.slice(3);
  if (s.startsWith("les ")) return plur + s.slice(4);
  if (prep === "de" && /^[aeiouyhéèêâîôœ]/i.test(s)) return `d'${s}`;
  return `${prep} ${s}`;
};

function fill(t: string, [n, d, q]: Subject): string {
  return t
    .replace(/\b([Dd])e \{n\}/g, (_, c: string) => (c === "D" ? cap(contract("de", n)) : contract("de", n)))
    .replace(/\b([Dd])e \{d\}/g, (_, c: string) => (c === "D" ? cap(contract("de", d)) : contract("de", d)))
    .replace(/à \{d\}/g, contract("à", d))
    .replace(/\b([Qq])ue \{n\}/g, (_, c: string) => (/^[aeiouyhéèê]/i.test(n) ? `${c}u'${n}` : `${c}ue ${n}`))
    .replaceAll("{n}", n).replaceAll("{N}", cap(n))
    .replaceAll("{d}", d).replaceAll("{D}", cap(d))
    .replaceAll("{q}", q);
}

function build(): Idea[] {
  const perCategory = (Object.keys(FORMATS) as IdeaCategory[]).map((category) =>
    FORMATS[category].map((f, fi) =>
      POOLS[f[0]].map((s, si): Idea => ({
        id: `${category}-${fi + 1}-${si + 1}`,
        category,
        title: fill(f[1], s),
        concept: `${fill(f[2], s)} À filmer absolument : ${s[1]}.`,
        hook: fill(f[3], s),
        steps: f[4].split("|").map((x) => cap(fill(x, s))),
        editing: fill(f[5], s),
        overlay: fill(f[6], s),
        caption: fill(f[7], s),
        duration: f[8],
        difficulty: f[9],
        goal: f[10],
        hashtags: ["#gta6", "#gtavi", ...TAGS[category], POOL_TAG[f[0]]],
        source: "catalogue",
      })),
    ),
  );
  // Entrelacement : deux idées voisines ne partagent ni catégorie, ni format, ni sujet.
  const out: Idea[] = [];
  for (let round = 0; round < 31 * 12; round++) {
    for (const [ci, formats] of perCategory.entries()) {
      const f = formats[round % formats.length];
      const cycle = Math.floor(round / formats.length);
      if (cycle >= f.length) continue;
      const offset = (round % formats.length) * 7 + ci * 11;
      out.push(f[(cycle + offset) % f.length]);
    }
  }
  return out;
}

let cache: Idea[] | null = null;
export const allIdeas = (): Idea[] => (cache ??= nbAll(build()));

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-’']/g, " ");
let index: Map<string, string> | null = null;
const searchIndex = () => (index ??= new Map(allIdeas().map((i) => [i.id, norm(`${i.title} ${i.concept} ${i.steps.join(" ")} ${i.hashtags.join(" ")}`)])));

export type IdeaQuery = { q?: string; category?: string; difficulty?: number; goal?: string; maxDuration?: number; page?: number; perPage?: number; ids?: string[] };

export function queryIdeas(o: IdeaQuery) {
  const words = norm(o.q ?? "").split(/\s+/).filter(Boolean).map((w) => (w.length > 4 ? w.replace(/[sx]$/, "") : w));
  const ids = o.ids && new Set(o.ids);
  const idx = searchIndex();
  const pool = allIdeas().filter((i) =>
    (!ids || ids.has(i.id)) &&
    (!o.category || i.category === o.category) &&
    (!o.difficulty || i.difficulty === o.difficulty) &&
    (!o.goal || i.goal === o.goal) &&
    (!o.maxDuration || i.duration <= o.maxDuration),
  );
  const score = (i: Idea) => words.filter((w) => idx.get(i.id)!.includes(w)).length;
  let found = words.length ? pool.filter((i) => score(i) === words.length) : pool;
  // Aucune idée ne contient tous les mots : on propose les plus proches, et on le signale.
  const long = words.filter((w) => w.length > 3), approx = !found.length && words.length > 1 && long.length > 0;
  if (approx) found = pool.filter((i) => long.some((w) => idx.get(i.id)!.includes(w))).sort((a, b) => score(b) - score(a));
  const perPage = Math.min(Math.max(o.perPage ?? 18, 1), 60);
  const pages = Math.max(1, Math.ceil(found.length / perPage));
  const page = Math.min(Math.max(o.page ?? 1, 1), pages);
  return { approx: approx && found.length > 0, total: found.length, page, pages, items: found.slice((page - 1) * perPage, page * perPage) };
}
