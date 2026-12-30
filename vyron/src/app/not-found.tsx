import Scene from "@/components/scene";
import { Cta, Logo } from "@/components/ui";
export default function NotFound() {
  return <div className="relative grid min-h-dvh place-items-center overflow-hidden px-6 text-center"><div className="absolute inset-0"><Scene speed={0.3} /></div><div className="absolute inset-0 bg-ink/55" /><div className="relative"><Logo /><h1 className="display mt-8 text-[clamp(2rem,8vw,5rem)]">Mauvaise sortie</h1><p className="mt-4 text-lg">Cette page n’existe pas, ou plus.</p><Cta href="/" className="mt-8">Revenir à l’accueil</Cta></div></div>;
}
