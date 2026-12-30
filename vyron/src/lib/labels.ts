import type { Answers, Difficulty, Goal, IdeaCategory } from "./types";

export const CATEGORIES: Record<IdeaCategory, string> = {
  cinematique: "Clips cinématiques", gameplay: "Gameplay", drole: "Moments drôles", theorie: "Théories", secret: "Secrets",
  challenge: "Challenges", comparaison: "Comparaisons", histoire: "Histoires", scenario: "Scénarios", short: "Shorts rapides",
  serie: "Séries TikTok", educatif: "Vidéos éducatives", actualite: "Actualités", communaute: "Contenu communautaire", classement: "Tops et classements",
};
export const GOALS: Record<Goal, string> = {
  vues: "Toucher du monde", abonnes: "Gagner des abonnés", commentaires: "Faire réagir", partages: "Être partagé", retention: "Garder l'attention", communaute: "Créer du lien",
};
export const DIFFICULTIES: Record<Difficulty, string> = { 1: "Facile", 2: "Moyen", 3: "Avancé" };

export const LABELS = {
  delay: { "30j": "30 jours", "3m": "3 mois", "6m": "6 mois", "12m": "12 mois", long: "Sur le long terme" },
  level: { zero: "Je commence de zéro", debut: "J'ai déjà publié quelques vidéos", actif: "J'ai un compte actif", audience: "J'ai déjà une audience" },
  time: { "15": "15 minutes", "30": "30 minutes", "60": "1 heure", "120": "2 heures", "121": "Plus de 2 heures" },
  gear: { phone: "Téléphone", pc: "PC", console: "Console", multi: "Plusieurs appareils" },
  style: { clips: "Clips GTA VI", gameplay: "Gameplay", drole: "Moments drôles", theories: "Théories et secrets", histoires: "Histoires immersives", cinematiques: "Cinématiques", actus: "Actualités GTA VI", comparaisons: "Comparaisons GTA V / GTA VI", challenges: "Challenges", multi: "Plusieurs styles" },
  money: { tiktok: "Monétisation TikTok si éligible", partenariats: "Partenariats", affiliation: "Affiliation", marque: "Création d'une marque", multi: "Plusieurs sources" },
  why: { compte: "Construire un compte populaire", activite: "Développer une activité rentable", communaute: "Créer une communauté", pro: "Devenir créateur professionnel" },
} satisfies { [K in Exclude<keyof Answers, "revenue" | "views" | "followers">]: Record<Answers[K], string> };
