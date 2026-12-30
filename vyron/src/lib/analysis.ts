import type { Answers, IdeaCategory } from "./types";

export type Scenario = {
  id: "prudent" | "intermediaire" | "ambitieux";
  name: string;
  perWeek: number;
  viewsPerVideo: number;
  /** Valeur cumulée en fin de chaque mois, de 0 à 12. */
  followers: number[];
  views: number[];
  /** Revenu mensuel hypothétique, de 0 à 12. */
  revenue: number[];
};
export type Analysis = {
  score: number;
  parts: { label: string; value: number; max: number; why: string }[];
  archetype: { name: string; text: string };
  categories: IdeaCategory[];
  strengths: string[];
  skills: { name: string; why: string }[];
  perWeek: number;
  scenarios: Scenario[];
  strategy: { title: string; text: string }[];
  reality: string;
  horizon: number;
};

const STYLE_CATS: Record<Answers["style"], IdeaCategory[]> = {
  clips: ["short", "cinematique", "drole"], gameplay: ["gameplay", "challenge", "educatif"], drole: ["drole", "short", "scenario"],
  theories: ["theorie", "secret", "actualite"], histoires: ["histoire", "scenario", "serie"], cinematiques: ["cinematique", "histoire", "short"],
  actus: ["actualite", "theorie", "classement"], comparaisons: ["comparaison", "classement", "educatif"],
  challenges: ["challenge", "communaute", "gameplay"], multi: ["gameplay", "drole", "theorie"],
};
const ARCHETYPES: Record<Answers["style"], Analysis["archetype"]> = {
  clips: { name: "Le chasseur de clips", text: "Tu repères la seconde qui compte. Ton terrain : des vidéos courtes, denses, faites pour être revues." },
  gameplay: { name: "Le pilote", text: "Tu montres au lieu de raconter. Ton terrain : des tentatives filmées en vrai, avec un enjeu clair dès la première seconde." },
  drole: { name: "Le chaos organisé", text: "Tu transformes un accident en chute. Ton terrain : le rythme, la surprise, et des vidéos qu'on envoie à un ami." },
  theories: { name: "L'enquêteur", text: "Tu regardes là où les autres passent. Ton terrain : des indices, un doute, et une question qui oblige à commenter." },
  histoires: { name: "Le conteur", text: "Tu donnes envie de connaître la suite. Ton terrain : des personnages, un secret et des épisodes attendus." },
  cinematiques: { name: "Le réalisateur", text: "Tu penses en cadres et en lumière. Ton terrain : des images que l'on reconnaît avant de lire ton nom." },
  actus: { name: "Le correspondant", text: "Tu tries le vrai du bruit. Ton terrain : la rapidité, mais surtout des sources toujours affichées." },
  comparaisons: { name: "L'arbitre", text: "Tu poses deux choses côte à côte et le débat commence. Ton terrain : des tests honnêtes et un verdict assumé." },
  challenges: { name: "Le compétiteur", text: "Tu fixes une règle et tu t'y tiens. Ton terrain : des défis simples à comprendre, difficiles à réussir." },
  multi: { name: "L'explorateur", text: "Tu aimes tout essayer. Ton terrain : tester trois formats, puis garder celui que ton public choisit." },
};

const LEVEL = { zero: 0, debut: 1, actif: 2, audience: 3 } as const;
const START_FOLLOWERS = { zero: 0, debut: 150, actif: 2000, audience: 15000 } as const;
const PER_WEEK = { "15": 2, "30": 3, "60": 4, "120": 5, "121": 7 } as const;
const HORIZON = { "30j": 1, "3m": 3, "6m": 6, "12m": 12, long: 12 } as const;

/**
 * Hypothèses de la simulation. Ce ne sont ni des moyennes mesurées, ni des données TikTok.
 * RPM : revenu hypothétique pour 1 000 vues. Le seuil évoque les 10 000 abonnés généralement demandés
 * par le programme de rémunération de TikTok (l'éligibilité réelle se vérifie dans TikTok Studio).
 */
export const HYPOTHESES = { rpm: 0.4, threshold: 10_000, eligibleShare: 0.4, side: { from: 5_000, perThousandViews: 0.25 } };

function simulate(a: Answers, s: { id: Scenario["id"]; name: string; rhythm: number; base: number; growth: number }): Scenario {
  const lvl = LEVEL[a.level];
  const perWeek = Math.max(1, Math.round(PER_WEEK[a.time] * s.rhythm));
  const videos = perWeek * 4.33;
  let vpv = s.base * [1, 1.6, 3.2, 8][lvl];
  const viewsPerVideo = Math.round(vpv);
  let followers: number = START_FOLLOWERS[a.level];
  let cumulated = 0;
  const out: Scenario = { id: s.id, name: s.name, perWeek, viewsPerVideo, followers: [followers], views: [0], revenue: [0] };
  for (let m = 1; m <= 12; m++) {
    const views = videos * vpv;
    cumulated += views;
    followers += views * 0.006;
    const tiktok = followers >= HYPOTHESES.threshold ? (views * HYPOTHESES.eligibleShare * HYPOTHESES.rpm) / 1000 : 0;
    const side = a.money !== "tiktok" && followers >= HYPOTHESES.side.from ? (views * HYPOTHESES.side.perThousandViews) / 1000 : 0;
    out.followers.push(Math.round(followers));
    out.views.push(Math.round(cumulated));
    out.revenue.push(Math.round(tiktok + side));
    vpv *= s.growth;
  }
  return out;
}

export function analyze(a: Answers): Analysis {
  const lvl = LEVEL[a.level];
  const horizon = HORIZON[a.delay];
  const scenarios = [
    simulate(a, { id: "prudent", name: "Progression prudente", rhythm: 0.7, base: 350, growth: 1.08 }),
    simulate(a, { id: "intermediaire", name: "Progression intermédiaire", rhythm: 1, base: 900, growth: 1.18 }),
    simulate(a, { id: "ambitieux", name: "Progression ambitieuse", rhythm: 1.4, base: 2200, growth: 1.28 }),
  ];
  const best = scenarios[2];
  // Part de chaque objectif atteinte par le scénario ambitieux, sur l'horizon choisi.
  const reach = [
    Math.min(1, best.followers[horizon] / a.followers),
    Math.min(1, best.views[horizon] / a.views),
    a.revenue === 0 ? 1 : Math.min(1, best.revenue[horizon] / a.revenue),
  ];
  const coherence = reach.reduce((x, y) => x + y, 0) / 3;

  const parts = [
    { label: "Expérience", max: 25, value: [8, 14, 20, 25][lvl], why: ["Tu pars de zéro : tout s'apprend, et le programme commence par là.", "Tu as déjà franchi l'étape la plus dure : publier.", "Ton compte tourne. Il faut maintenant de la régularité.", "Tu connais ton public. Le travail porte sur le format."][lvl] },
    { label: "Temps disponible", max: 25, value: { "15": 9, "30": 14, "60": 19, "120": 23, "121": 25 }[a.time], why: `Un rythme de ${PER_WEEK[a.time]} vidéos par semaine reste tenable avec ce temps.` },
    { label: "Équipement", max: 20, value: { phone: 13, console: 13, pc: 15, multi: 20 }[a.gear], why: { phone: "Suffisant pour filmer ta voix et monter. Il te faudra une source d'images du jeu.", console: "Tu captures directement le jeu. Le montage peut se faire sur téléphone.", pc: "Idéal pour monter. À ce jour, GTA VI se joue sur PS5 et Xbox Series : prévois une source de capture.", multi: "Capture d'un côté, montage de l'autre : la configuration la plus confortable." }[a.gear] },
    { label: "Clarté du format", max: 15, value: a.style === "multi" ? 9 : 15, why: a.style === "multi" ? "Plusieurs styles, c'est bien pour tester. Il faudra en choisir un." : "Un univers précis aide le public à savoir pourquoi te suivre." },
    { label: "Cohérence des objectifs", max: 15, value: Math.round(3 + 12 * coherence), why: coherence > 0.75 ? "Tes objectifs sont proches de ce que la simulation peut atteindre." : coherence > 0.35 ? "Tes objectifs sont élevés pour ce délai. Des paliers aideront." : "Tes objectifs dépassent largement la simulation. Garde-les, mais allonge le délai." },
  ];

  const strengths = [
    { zero: "Aucune mauvaise habitude à corriger", debut: "Tu as déjà osé publier", actif: "Tu tiens déjà un compte dans la durée", audience: "Une audience à qui poser des questions" }[a.level],
    a.style === "multi" ? "Une vraie curiosité pour les formats" : `Un univers clair : ${STYLE_WORDS[a.style]}`,
    { "15": "Un format court adapté à un planning chargé", "30": "Un créneau quotidien réaliste", "60": "Assez de temps pour tourner et monter chaque jour", "120": "Assez de temps pour tester deux formats en parallèle", "121": "Le temps de produire, et d'analyser" }[a.time],
    { phone: "Un matériel toujours sur toi", pc: "Un poste de montage confortable", console: "Des images du jeu en direct", multi: "Une chaîne de production complète" }[a.gear],
  ];
  const skills = [
    { name: "Le hook", why: "Les trois premières secondes décident du reste." },
    lvl <= 1 ? { name: "Le montage rythmé", why: "Couper ce qui ne sert pas, sans tout accélérer." } : { name: "Lire ses statistiques", why: "Comprendre à quelle seconde les gens partent." },
    { clips: { name: "La boucle parfaite", why: "Une fin qui ramène au début." }, gameplay: { name: "Créer un enjeu", why: "Une règle, un risque, un résultat." }, drole: { name: "Le timing de la chute", why: "Couper une demi-seconde plus tôt." }, theories: { name: "La preuve visuelle", why: "Montrer l'indice avant de l'interpréter." }, histoires: { name: "La voix off", why: "Une phrase courte par image." }, cinematiques: { name: "Le cadrage", why: "Une intention par plan." }, actus: { name: "La vérification", why: "Une source visible pour chaque information." }, comparaisons: { name: "Le protocole de test", why: "Une seule variable à la fois." }, challenges: { name: "La règle claire", why: "Le défi doit tenir en une phrase." }, multi: { name: "Le choix d'un format", why: "Comparer trois essais, puis trancher." } }[a.style],
  ];
  const perWeek = PER_WEEK[a.time];
  const cats = STYLE_CATS[a.style];
  const strategy = [
    { title: "Semaine 1 : poser le décor", text: "Un nom, une bio en une ligne, une promesse. Trois idées choisies avant de tourner." },
    { title: "Semaine 2 : tester trois angles", text: `${perWeek} vidéos, même longueur, trois hooks différents. On ne change qu'une chose à la fois.` },
    { title: "Semaine 3 : garder le meilleur", text: "Tu compares la rétention, tu abandonnes le plus faible, tu refais le plus fort en mieux." },
    { title: "Semaine 4 : lancer une série", text: { compte: "Un rendez-vous fixe, avec un nom et un habillage reconnaissables.", activite: "Un rendez-vous fixe, et une première page de présentation pour les marques.", communaute: "Un rendez-vous fixe où les commentaires choisissent l'épisode suivant.", pro: "Un rendez-vous fixe, et une journée de production groupée par semaine." }[a.why] },
  ];
  const gapRevenue = a.revenue > 0 && best.revenue[horizon] < a.revenue;
  const reality = gapRevenue
    ? `Même le scénario ambitieux n'atteint pas ton objectif financier dans ce délai. C'est fréquent : beaucoup de créateurs ne gagnent rien les premiers mois. Vise d'abord un public fidèle.`
    : a.revenue === 0 ? "Tu ne vises pas de revenus pour l'instant. Tu peux te concentrer sur ce que tu aimes filmer." : "Ton objectif financier reste compatible avec le scénario ambitieux de cette simulation. Rien ne le garantit pour autant.";

  return { score: parts.reduce((s, p) => s + p.value, 0), parts, archetype: ARCHETYPES[a.style], categories: cats, strengths, skills, perWeek, scenarios, strategy, reality, horizon };
}

const STYLE_WORDS: Record<Answers["style"], string> = {
  clips: "les clips", gameplay: "le gameplay", drole: "l'humour", theories: "les théories", histoires: "les histoires", cinematiques: "le cinéma",
  actus: "l'actualité", comparaisons: "les comparaisons", challenges: "les défis", multi: "plusieurs styles",
};
