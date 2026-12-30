import type { Idea, ScriptContent, ScriptParams } from "./types";

export const SCRIPT_OPTIONS = {
  type: ["Voix off", "Face caméra", "Texte à l'écran", "Sans parole"],
  duration: [10, 20, 30, 45, 60, 90],
  tone: ["Intense", "Drôle", "Mystérieux", "Posé", "Complice"],
  style: ["Rapide et découpé", "Cinématique", "Brut, façon direct", "Documentaire"],
  goal: ["Garder l'attention", "Faire réagir", "Gagner des abonnés", "Être partagé"],
  hookType: ["Celui de l'idée", "Résultat d'abord", "Défi", "Erreur à éviter", "Détail caché", "Question directe"],
} as const;

const OPENERS: Record<string, string> = { Intense: "On n'a pas droit à l'erreur.", Drôle: "Spoiler : ça se passe mal.", Mystérieux: "Quelque chose ne colle pas.", Posé: "On prend le temps de regarder.", Complice: "Je te montre, mais ça reste entre nous." };
const LINKS: Record<string, string[]> = {
  Intense: ["On y est.", "Regarde bien.", "Maintenant.", "Plus le choix."], Drôle: ["Jusque-là, tout va bien.", "C'est là que ça dérape.", "Évidemment.", "Je ne commente même plus."],
  Mystérieux: ["Regarde derrière.", "Ce n'est pas un hasard.", "Écoute.", "Et là, plus rien."], Posé: ["On commence simplement.", "Le détail est ici.", "Prends une seconde.", "Tout est dit."], Complice: ["Suis-moi.", "Tu vas aimer la suite.", "Tu le vois ?", "Voilà, tu sais."],
};
const EDIT: Record<string, string> = { "Rapide et découpé": "Un plan toutes les 1 à 2 secondes, avec une respiration avant la chute.", Cinématique: "Des plans de 3 à 5 secondes, bandes noires et étalonnage cohérent.", "Brut, façon direct": "Peu de coupes : garde les hésitations, elles rendent la scène crédible.", Documentaire: "Zooms lents, texte sobre et voix régulière." };
const CTA: Record<string, string> = { "Garder l'attention": "Regarde encore une fois le début.", "Faire réagir": "Donne-moi ta version en commentaire.", "Gagner des abonnés": "La suite arrive : abonne-toi pour ne pas la rater.", "Être partagé": "Envoie ça à la personne qui doit le voir." };

/** Construction locale, sans IA : assemble l'idée et les réglages dans une structure éprouvée. */
export function templateScript(idea: Pick<Idea, "title" | "concept" | "hook" | "steps" | "editing" | "overlay" | "caption" | "hashtags">, p: ScriptParams): ScriptContent {
  const last = idea.steps.at(-1) ?? idea.title;
  const hook = {
    "Résultat d'abord": `Voilà comment ça finit. Maintenant, je te montre le début.`,
    Défi: `Une règle, un seul essai. ${idea.hook}`,
    "Erreur à éviter": "Presque tout le monde rate ce moment. Regarde pourquoi.",
    "Détail caché": "Il y a un détail dans cette vidéo. Tu as dix secondes pour le voir.",
    "Question directe": `Tu ferais quoi à ma place ?`,
  }[p.hookType] ?? idea.hook;
  const silent = p.type === "Sans parole" || p.type === "Texte à l'écran";
  const links = LINKS[p.tone] ?? LINKS.Posé;
  const count = p.duration <= 10 ? Math.min(2, idea.steps.length) : idea.steps.length;
  const steps = idea.steps.slice(0, count);
  const hookEnd = p.duration <= 10 ? 2 : 3;
  const ctaLen = p.duration <= 10 ? 1 : p.duration <= 30 ? 3 : 5;
  const slot = (p.duration - hookEnd - ctaLen) / steps.length;
  const f = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;
  const scenes = [
    { time: `0:00 – ${f(hookEnd)}`, visual: p.hookType === "Résultat d'abord" ? last : `Plan serré, une seconde : ${steps[0]}`, voice: silent ? "" : hook, onScreen: silent ? hook : idea.overlay },
    ...steps.map((s, i) => ({
      time: `${f(hookEnd + i * slot)} – ${f(hookEnd + (i + 1) * slot)}`,
      visual: s,
      voice: silent ? "" : i === 0 && p.duration >= 20 ? `${OPENERS[p.tone] ?? ""} ${links[0]}`.trim() : links[i % links.length],
      onScreen: silent ? s.split(/[:,]/)[0] : i === steps.length - 1 ? idea.overlay : "",
    })),
    { time: `${f(p.duration - ctaLen)} – ${f(p.duration)}`, visual: p.duration <= 10 ? "Retour exact sur la première image" : "Dernière image maintenue, puis raccord avec l'ouverture", voice: silent ? "" : CTA[p.goal], onScreen: silent ? CTA[p.goal] : "" },
  ];
  return {
    title: idea.title, hook, scenes,
    voiceover: silent ? "" : scenes.map((s) => s.voice).filter(Boolean).join("\n"),
    editing: [idea.editing, EDIT[p.style], "Garde les textes hors du bas de l'écran : l'interface de TikTok les cache."],
    caption: idea.caption, hashtags: idea.hashtags,
  };
}

export const scriptToText = (c: ScriptContent) => [
  c.title, `\nHOOK\n${c.hook}`, "\nDÉCOUPAGE",
  ...c.scenes.map((s) => [`[${s.time}] ${s.visual}`, s.voice && `  Voix : ${s.voice}`, s.onScreen && `  Écran : ${s.onScreen}`].filter(Boolean).join("\n")),
  c.voiceover && `\nVOIX OFF\n${c.voiceover}`, `\nMONTAGE\n${c.editing.map((e) => `- ${e}`).join("\n")}`,
  `\nDESCRIPTION\n${c.caption}\n${c.hashtags.join(" ")}`,
].filter(Boolean).join("\n");
