import { nbAll } from "@/lib/typo";
import type { IdeaCategory } from "@/lib/types";

export type Trend = { id: string; kind: "format" | "hook" | "montage" | "concept"; title: string; why: string; how: string; category: IdeaCategory; source?: string; url?: string };

/** Suggestions éditoriales. Ce ne sont PAS des données TikTok en direct. */
export const SUGGESTED_TRENDS: Trend[] = nbAll<Trend[]>([
  { id: "f1", kind: "format", title: "La réponse à un commentaire", why: "Le sujet est déjà validé par quelqu'un qui te regarde.", how: "Affiche le commentaire, réponds en moins de 30 secondes, finis par une question.", category: "communaute" },
  { id: "f2", kind: "format", title: "Le feuilleton en cinq épisodes", why: "Une raison claire de s'abonner : connaître la suite.", how: "Coupe au moment où la décision doit être prise. Donne la date du prochain épisode.", category: "serie" },
  { id: "f3", kind: "format", title: "L'écran partagé A contre B", why: "On comprend l'enjeu sans le son et on choisit un camp.", how: "Même cadre, même durée, une seule différence. Garde le verdict pour la fin.", category: "comparaison" },
  { id: "f4", kind: "format", title: "Le journal de progression", why: "Voir quelqu'un s'améliorer attache davantage que la perfection.", how: "Numérote les jours et rappelle le jour 1 pendant deux secondes.", category: "gameplay" },
  { id: "h1", kind: "hook", title: "« Tu l'as vu dix fois. Tu ne l'as jamais remarqué. »", why: "Provoque une vérification immédiate.", how: "Ne montre la réponse qu'après six secondes, puis indique l'endroit exact.", category: "secret" },
  { id: "h2", kind: "hook", title: "« Il restait trois secondes. »", why: "On entre au pic de tension.", how: "Commence par la fin, reviens au début, puis rejoue la fin en entier.", category: "gameplay" },
  { id: "h3", kind: "hook", title: "« L'un des deux ment. »", why: "Le spectateur devient enquêteur.", how: "Présente deux versions, aucune conclusion. Laisse les commentaires trancher.", category: "histoire" },
  { id: "h4", kind: "hook", title: "« Le jeu ne te le dira pas. »", why: "Promet une information utile et rapide.", how: "Démontre en une seule prise. Pas d'effet : la preuve suffit.", category: "educatif" },
  { id: "m1", kind: "montage", title: "Le silence avant l'impact", why: "Une demi-seconde sans son rend le choc plus fort.", how: "Coupe tout, y compris la musique, 12 images avant l'événement.", category: "drole" },
  { id: "m2", kind: "montage", title: "La boucle invisible", why: "La vidéo recommence sans que l'on s'en aperçoive.", how: "Termine sur la même image et le même mouvement que l'ouverture.", category: "short" },
  { id: "m3", kind: "montage", title: "Le plan fixe assumé", why: "Contraste avec des fils très agités.", how: "Dix secondes sans coupe, un seul élément en mouvement, son naturel.", category: "cinematique" },
  { id: "m4", kind: "montage", title: "Le compteur permanent", why: "Un chiffre à l'écran donne un enjeu à chaque seconde.", how: "Essais, argent ou temps : un seul compteur, toujours au même endroit.", category: "challenge" },
  { id: "c1", kind: "concept", title: "Les gens qui vivent à Leonida", why: "Le jeu regorge d'inconnus que personne ne regarde.", how: "Un portrait par épisode, même cadre, un nom inventé.", category: "serie" },
  { id: "c2", kind: "concept", title: "Vice City sans jamais enfreindre la loi", why: "L'inverse de ce qu'on attend d'un GTA.", how: "Compteur d'infractions à zéro. À la première erreur, on recommence.", category: "challenge" },
  { id: "c3", kind: "concept", title: "Les bandes-annonces face au jeu", why: "Tout le monde a une opinion, peu ont comparé.", how: "Reproduis le plan à l'identique, puis affiche les deux côte à côte.", category: "comparaison" },
  { id: "c4", kind: "concept", title: "Le tribunal des théories", why: "Fait revenir les mêmes personnes d'une vidéo à l'autre.", how: "Une théorie, une preuve pour, une preuve contre, un vote.", category: "theorie" },
]);
