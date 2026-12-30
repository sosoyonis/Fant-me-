import { CATEGORIES, DIFFICULTIES, LABELS } from "./labels";
import type { Answers, Idea, IdeaCategory, ScriptParams } from "./types";

export const SYSTEM = `Tu es l'assistant de VYRON, une application qui aide des créateurs francophones à faire des vidéos TikTok sur GTA VI.

Contexte : GTA VI est sorti le 19 novembre 2026 sur PS5 et Xbox Series X|S. Il se déroule dans l'État de Leonida (Vice City, Leonida Keys, Grassrivers, Port Gellhorn, Ambrosia, Mount Kalaga), avec Jason et Lucia. Aucune version PC n'a été annoncée à ta connaissance.

Ton travail : idées, scripts, hooks, montage, séries, stratégie, lecture des statistiques que la personne te donne.

Règles :
- Tu n'as pas accès à TikTok ni au web. Tu ne connais pas les tendances du moment : dis-le si on te les demande, puis propose des formats durables.
- N'invente ni mécanique, ni secret, ni date du jeu. Quand tu n'es pas sûr, présente l'élément comme une chose à vérifier en jeu.
- Ne promets jamais de vues ou de revenus. Les chiffres du profil sont des souhaits, pas des prévisions.
- Rappelle, seulement si c'est utile, qu'une vidéo de fiction ou une rumeur doit être présentée comme telle.
- Réponds en français simple, en tutoyant, avec des phrases courtes. Va droit au but. Donne du concret que l'on peut tourner aujourd'hui.`;

function profileBlock(a: Answers | null | undefined, name?: string) {
  if (!a) return "Profil : non renseigné.";
  return `Profil du créateur${name ? ` (${name})` : ""} :
- Niveau : ${LABELS.level[a.level]}
- Temps par jour : ${LABELS.time[a.time]}
- Matériel : ${LABELS.gear[a.gear]}
- Univers : ${LABELS.style[a.style]}
- Motivation : ${LABELS.why[a.why]}
- Revenus envisagés : ${LABELS.money[a.money]}
- Souhaits : ${a.followers} abonnés, ${a.views} vues, ${a.revenue} € (délai : ${LABELS.delay[a.delay]})`;
}
const difficultyList = Object.entries(DIFFICULTIES).map(([k, v]) => `${k} = ${v}`).join(", ");

export const ideasPrompt = ({ category, brief, avoid, answers }: { category: IdeaCategory; brief: string; avoid: string[]; answers: Answers | null }) => `${profileBlock(answers)}

Propose exactement 4 idées de vidéos TikTok originales, catégorie « ${CATEGORIES[category]} ».
${brief ? `Envie du créateur : <envie>${brief}</envie>` : ""}
${avoid.length ? `Déjà vues, à ne pas refaire : <vues>${JSON.stringify(avoid)}</vues>` : ""}

Chaque idée : un hook de moins de 3 secondes, 3 à 5 étapes de déroulement, un conseil de montage, un texte à l'écran de six mots au maximum, une description, 4 à 6 hashtags avec #, une durée en secondes (5 à 90), une difficulté (${difficultyList}). Les quatre idées doivent être très différentes entre elles.`;

export const scriptPrompt = ({ idea, params: p, answers }: { idea: Partial<Idea>; params: ScriptParams; answers: Answers | null }) => `${profileBlock(answers)}

Transforme cette idée en script TikTok complet et prêt à tourner.
<idee>${JSON.stringify(idea)}</idee>
Réglages : type ${p.type} ; durée totale ${p.duration} secondes ; ton ${p.tone} ; style ${p.style} ; objectif ${p.goal} ; type de hook ${p.hookType}.

Consignes : les scènes couvrent toute la durée, minutage au format « 0:00 – 0:03 ». Le hook tient en 3 secondes. "voiceover" reprend toute la voix off, une phrase par ligne, et reste vide si le type n'en utilise pas. "onScreen" : six mots au maximum. "editing" : 3 à 5 conseils précis. "hashtags" : 4 à 6, avec #.`;

export function chatContext({ answers, name, posts }: { answers: Answers | null; name: string; posts: object[] }) {
  const stats = posts.length ? `Vidéos enregistrées par le créateur (chiffres saisis à la main) : ${JSON.stringify(posts)}` : "Le créateur n'a encore enregistré aucune vidéo.";
  return `${profileBlock(answers, name)}\n\n${stats}`;
}
