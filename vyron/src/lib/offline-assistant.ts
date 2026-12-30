import { analyze } from "./analysis";
import { CATEGORIES } from "./labels";
import type { Answers, Idea, Post } from "./types";

/** Réponses préparées, sans IA. L'interface les signale toujours comme telles. */
export function offlineReply(q: string, answers: Answers | null, posts: Post[], ideas: Idea[]): string {
  const t = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const plan = answers && analyze(answers);
  const has = (...w: string[]) => w.some((x) => t.includes(x));
  const list = ideas.map((i) => `- **${i.title}** (${i.duration} s)\n  Hook : « ${i.hook} »`).join("\n");

  if (has("statist", "performance", "vues", "analyse", "retention")) {
    const done = posts.filter((p) => p.published && p.views);
    if (!done.length) return "Je n'ai aucun chiffre à lire. Ouvre le **Calendrier**, marque une vidéo comme publiée et entre ses résultats. Je pourrai ensuite comparer tes vidéos entre elles.";
    const avg = done.reduce((s, p) => s + p.views!, 0) / done.length;
    const best = done.reduce((a, b) => (b.views! > a.views! ? b : a));
    const eng = (p: Post) => (((p.likes ?? 0) + (p.comments ?? 0) + (p.shares ?? 0)) / p.views!) * 100;
    return `Voici ce que disent tes ${done.length} vidéos avec des chiffres :\n- Moyenne : ${Math.round(avg).toLocaleString("fr-FR")} vues\n- Meilleure : **${best.title}** (${best.views!.toLocaleString("fr-FR")} vues, ${eng(best).toFixed(1).replace(".", ",")} % d'interactions)\n- Catégorie à refaire : ${CATEGORIES[best.category]}\n\nReprends cette vidéo en ne changeant que le hook. Tu sauras ainsi ce qui a compté.`;
  }
  if (has("tendance", "trend")) return "Je n'ai pas accès à TikTok en direct, donc je ne peux pas te dire ce qui monte aujourd'hui. L'onglet **Tendances** réunit des formats durables à tester. Pour l'actualité, regarde l'onglet Inspiration de TikTok Studio.";
  if (has("hook", "accroche")) return `Quatre familles de hooks à essayer sur ta prochaine vidéo :\n- **Résultat d'abord** : « Voilà comment ça finit. »\n- **Défi** : « Une règle, un seul essai. »\n- **Erreur** : « Presque tout le monde rate ce moment. »\n- **Détail caché** : « Tu l'as vu dix fois sans le remarquer. »\n\nÉcris-en un de chaque, lis-les à voix haute et garde celui qui te fait accélérer.`;
  if (has("montage", "monter", "couper")) return "Trois réglages qui changent le plus un montage :\n- **Le début** : coupe tout jusqu'à la première action.\n- **Le texte** : six mots au maximum, dans le tiers central de l'écran.\n- **Le rythme** : trois plans courts, un plan long, puis on recommence.\n\nRegarde ensuite ta vidéo sans le son. Si l'histoire se comprend, c'est bon.";
  if (has("strateg", "plan", "semaine", "organis")) return plan ? `Ton profil : **${plan.archetype.name}**. Rythme conseillé : ${plan.perWeek} vidéos par semaine.\n${plan.strategy.map((s) => `- **${s.title}** : ${s.text}`).join("\n")}` : "Réponds d'abord au questionnaire dans les **Paramètres**. Je pourrai te donner un plan adapté à ton temps et à ton matériel.";
  if (has("serie", "episode")) return `Une bonne série a une règle fixe et un sujet qui change. Si tu trouves dix sujets en cinq minutes, elle est viable.\n\nTrois points de départ :\n${list}`;
  if (has("argent", "monetis", "revenu", "gagner")) return "Je ne peux pas te promettre de revenus. Les pistes habituelles :\n- **Programme TikTok** : en général 18 ans, 10 000 abonnés et des vidéos d'au moins une minute. Vérifie dans TikTok Studio.\n- **Partenariats** : dès que ton public est clair, même petit. Toujours signalés.\n- **Affiliation** : un produit que tu utilises vraiment.\n\nLa première étape reste la même : un format que les gens attendent.";
  if (has("script")) return "Le **Générateur de scripts** fait ça très bien : choisis une idée, règle la durée et le ton, et tu obtiens le découpage scène par scène, que tu peux ensuite modifier.";
  if (has("idee", "video", "filmer", "tourner")) return `Trois idées tirées de la bibliothèque, proches de ton univers :\n${list}\n\nChoisis la plus simple à tourner ce soir.`;
  return "Sans IA connectée, je réponds à partir de fiches préparées. Je peux t'aider sur : des **idées**, les **hooks**, le **montage**, une **série**, ta **stratégie**, tes **statistiques** ou la **monétisation**.";
}
