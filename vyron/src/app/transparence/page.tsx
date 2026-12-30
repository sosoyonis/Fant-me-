import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { hosted } from "@/lib/platform";
import { DEMO_MODE } from "@/config/app";

export const metadata: Metadata = { title: "Transparence et données" };
const online = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
export default function Page() {
  const S = ({ t, children }: { t: string; children: React.ReactNode }) => <section><h2 className="title text-2xl">{t}</h2><div className="mt-3 space-y-3 text-text/85">{children}</div></section>;
  return (
    <div className="wrap py-6"><Link href="/" aria-label="Accueil"><Logo /></Link><main className="mx-auto max-w-[68ch] space-y-11 py-14"><h1 className="title text-4xl sm:text-5xl">Transparence et données</h1>
      {DEMO_MODE && <S t="Ce qui est fictif"><p>Cette version sert de démonstration. Les témoignages, les avatars, les études de cas et les statistiques « simulées » sont inventés. Aucune de ces personnes n’existe et aucun de ces résultats n’a été obtenu.</p><p>Le paiement est simulé : aucune carte n’est demandée, aucune somme n’est prélevée.</p></S>}
      <S t="Ce qui est réel"><p>La bibliothèque d’idées, le générateur de scripts, le calendrier, les missions et la sauvegarde fonctionnent vraiment. Les idées du catalogue combinent des formats de vidéos et des sujets écrits pour VYRON.</p></S>
      <S t="Projections financières"><p>Les scénarios de l’analyse sont des simulations hypothétiques. Ce ne sont ni des prévisions, ni des moyennes constatées. Gagner de l’argent avec des vidéos n’est jamais garanti.</p></S>
      <S t="Tendances et assistant"><p>L’onglet Tendances présente des suggestions, sauf si une source externe est connectée : elle est alors nommée et datée. L’assistant indique toujours si une réponse vient d’une IA ou d’une fiche préparée.</p><p>Lorsque l’IA est active, tes messages, ton profil et les chiffres de tes vidéos sont transmis à Anthropic, le fournisseur du modèle Claude, pour produire la réponse.</p></S>
      <S t="Tes données">{hosted ? <p>Ton espace est enregistré dans une zone privée liée à ton compte Claude : les autres visiteurs ne peuvent pas la lire. Si cette zone n’est pas disponible, tout reste dans ton navigateur, et la page Paramètres te le dit. Tu peux tout supprimer depuis les paramètres.</p> : online ? <p>Ton compte et tes contenus sont enregistrés dans une base Supabase. Chaque compte n’accède qu’à ses propres données. Tu peux tout supprimer depuis les paramètres.</p> : <p>Ton compte et tes contenus sont enregistrés uniquement dans ce navigateur. Vider ses données les efface. Tu peux aussi tout supprimer depuis les paramètres.</p>}</S>
      <S t="Indépendance"><p>VYRON n’est affilié ni à Rockstar Games, ni à Take-Two Interactive, ni à TikTok. Le décor du site est une création originale : aucune image du jeu n’est utilisée.</p></S>
      <Link href="/" className="btn">Retour à l’accueil</Link></main></div>
  );
}
