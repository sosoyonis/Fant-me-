import { DEMO_MODE } from "./app";

export type Testimonial = { name: string; hue: number; followers: number; growth: string; quote: string; result?: string };
export type Stat = { label: string; value: number; suffix?: string };
export type CaseStudy = {
  name: string; hue: number; goal: string; summary: string; revenue: string;
  timeline: { when: string; what: string }[];
  views: number[]; followers: number[];
};
type Proof = { testimonials: Testimonial[]; stats: Stat[]; cases: CaseStudy[] };

/** Remplace ce contenu par de vraies données vérifiables avant de passer DEMO_MODE à false. */
const REAL: Proof = { testimonials: [], stats: [], cases: [] };

/** DONNÉES FICTIVES. Aucune de ces personnes n'existe, aucun de ces chiffres n'a été mesuré. */
const DEMO: Proof = {
  testimonials: [
    { name: "Inès", hue: 330, followers: 4200, growth: "+4 180 en 9 semaines", quote: "Je n'avais jamais monté une vidéo. J'ai suivi les missions dans l'ordre, une par jour. La première était ratée, la sixième tenait debout, et maintenant je sais pourquoi." },
    { name: "Mehdi", hue: 220, followers: 38600, growth: "+21 000 en 4 mois", quote: "Mon problème, c'était les idées. Je passais une heure à chercher quoi filmer. Aujourd'hui, j'ouvre la bibliothèque, je filtre par durée et je tourne.", result: "310 € de partenariats sur un mois (fictif)" },
    { name: "Clara", hue: 280, followers: 12900, growth: "+9 400 en 3 mois", quote: "Je postais au hasard. Le calendrier m'a obligée à penser en séries. Mes théories du dimanche sont devenues un rendez-vous." },
    { name: "Yanis", hue: 200, followers: 71300, growth: "+52 000 en 7 mois", quote: "Le générateur de scripts découpe tout en scènes. Je garde la structure, je réécris avec mes mots, et je filme en une seule session.", result: "640 € cumulés sur trois mois (fictif)" },
    { name: "Léa", hue: 345, followers: 860, growth: "+860 en 5 semaines", quote: "J'ai peu de temps, une demi-heure le soir. Le plan en tient compte. Je publie deux vidéos par semaine et je ne me sens pas en retard." },
    { name: "Thomas", hue: 250, followers: 19400, growth: "+11 200 en 5 mois", quote: "J'ai compris que mes vidéos perdaient les gens à la quatrième seconde. J'ai changé mes hooks, pas mon montage. C'est ce qui m'a débloqué." },
    { name: "Nour", hue: 310, followers: 27800, growth: "+18 500 en 6 mois", quote: "Je raconte des histoires inventées à Vice City. La stratégie m'a conseillé un format en cinq épisodes. Les gens reviennent pour la suite.", result: "180 € d'affiliation sur un mois (fictif)" },
    { name: "Hugo", hue: 190, followers: 6100, growth: "+3 900 en 2 mois", quote: "Je filme sur console et je monte au téléphone. Je pensais que c'était impossible sans PC. Les fiches de montage m'ont montré le contraire." },
  ],
  stats: [
    { label: "vidéos générées", value: 48200 },
    { label: "vues simulées", value: 126, suffix: "\u00a0M" },
    { label: "revenus simulés", value: 214000, suffix: "\u00a0€" },
    { label: "créateurs fictifs", value: 3150 },
  ],
  cases: [
    { name: "Inès, 21 ans", hue: 330, goal: "Publier sa première vidéo et tenir un rythme", summary: "Partie de zéro, sur téléphone, avec 30 minutes par jour.", revenue: "0 € : l'objectif était d'apprendre",
      timeline: [{ when: "Semaine 1", what: "Choix d'un seul univers : les moments drôles" }, { when: "Semaine 3", what: "Première vidéo regardée jusqu'au bout par la moitié des gens" }, { when: "Semaine 9", what: "Trois publications par semaine, sans stress" }],
      views: [120, 340, 900, 1500, 4200, 3800, 7600, 9100, 14800], followers: [20, 60, 180, 420, 900, 1500, 2300, 3100, 4200] },
    { name: "Yanis, 26 ans", hue: 200, goal: "Transformer un compte actif en activité", summary: "Compte de gameplay existant, une heure par jour, console et PC.", revenue: "640 € cumulés sur trois mois",
      timeline: [{ when: "Mois 1", what: "Passage de clips isolés à deux séries" }, { when: "Mois 4", what: "Une série de défis choisie par les abonnés" }, { when: "Mois 7", what: "Premier partenariat, revenus variables d'un mois à l'autre" }],
      views: [42000, 51000, 88000, 160000, 240000, 310000, 420000], followers: [19300, 22000, 27500, 38000, 49000, 60200, 71300] },
    { name: "Nour, 24 ans", hue: 310, goal: "Créer une communauté autour d'histoires", summary: "Fictions en épisodes, voix off, deux heures le week-end.", revenue: "180 € sur le meilleur mois",
      timeline: [{ when: "Mois 1", what: "Trois formats testés, un seul conservé" }, { when: "Mois 3", what: "Premier feuilleton en cinq épisodes" }, { when: "Mois 6", what: "Les commentaires décident de la suite" }],
      views: [8000, 14000, 39000, 72000, 91000, 134000], followers: [9300, 10900, 14600, 19000, 23100, 27800] },
  ],
};

export const socialProof: Proof = DEMO_MODE ? DEMO : REAL;
