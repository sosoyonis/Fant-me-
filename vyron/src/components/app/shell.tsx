"use client";
import { AnimatePresence, motion } from "motion/react";
import { Bot, CalendarDays, Compass, Flame, GraduationCap, Home, LibraryBig, LogOut, Menu, PenLine, Settings, Shuffle } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { getPlan } from "@/config/app";
import { isoDay } from "@/lib/dates";
import { isActive } from "@/lib/payments";
import { BADGES, levelOf, QUEST_XP, questsOf, totalXp } from "@/lib/progress";
import { useStore } from "@/lib/store";
import { DemoTag, Logo, Modal } from "../ui";

const NAV = [
  { href: "/app", label: "Dashboard", short: "Accueil", icon: Home },
  { href: "/app/idees", label: "Générateur d’idées", short: "Idées", icon: Shuffle },
  { href: "/app/bibliotheque", label: "Bibliothèque", short: "Idées", icon: LibraryBig },
  { href: "/app/scripts", label: "Générateur de scripts", short: "Scripts", icon: PenLine },
  { href: "/app/tendances", label: "Tendances", short: "Tendances", icon: Flame },
  { href: "/app/strategie", label: "Stratégie", short: "Stratégie", icon: Compass },
  { href: "/app/calendrier", label: "Calendrier", short: "Calendrier", icon: CalendarDays },
  { href: "/app/formation", label: "Formation", short: "Formation", icon: GraduationCap },
  { href: "/app/assistant", label: "Assistant IA", short: "Assistant", icon: Bot },
  { href: "/app/parametres", label: "Paramètres", short: "Réglages", icon: Settings },
];
const BAR = [NAV[0], NAV[2], NAV[3], NAV[6]];
const isOn = (path: string, href: string) => (href === "/app" ? path === href : path.startsWith(href));

export function Shell({ children }: { children: ReactNode }) {
  const router = useRouter(), path = usePathname(), { status, data, init, signOut } = useStore(), [menu, setMenu] = useState(false);
  const allowed = status === "ready" && isActive(data!.subscription);
  useEffect(() => { if (status === "guest") router.replace("/connexion"); else if (status === "ready" && !allowed) router.replace("/abonnement"); }, [status, allowed, router]);
  useEffect(() => setMenu(false), [path]);
  useRewards(allowed);

  if (status === "error") return <div className="grid min-h-dvh place-items-center px-6 text-center"><div><Logo /><h1 className="title mt-8 text-3xl">Ton espace ne s’ouvre pas</h1><p className="mx-auto mt-3 max-w-md text-soft">La connexion aux données a échoué. Rien n’est perdu. Vérifie ta connexion, puis réessaie.</p><button className="btn solid mt-6" onClick={init}>Réessayer</button></div></div>;
  if (!allowed) return <div className="grid min-h-dvh place-items-center" role="status"><motion.div animate={{ opacity: [0.35, 1, 0.35] }} transition={{ repeat: Infinity, duration: 1.6 }}><Logo /><span className="sr-only">Ouverture de ton espace</span></motion.div></div>;

  const lv = levelOf(totalXp(data!)), sub = data!.subscription!;
  const item = (n: (typeof NAV)[number], layout: string) => { const on = isOn(path, n.href); return (
    <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors ${on ? "text-text" : "text-soft hover:text-text"}`}>
      {on && <motion.span layoutId={layout} className="absolute inset-0 rounded-xl bg-white/9" transition={{ type: "spring", stiffness: 420, damping: 36 }}><span className="dusk absolute inset-y-2.5 left-0 w-[3px] rounded-full [background:linear-gradient(#ff5aa2,#4c86ff)]" /></motion.span>}
      <n.icon size={19} className="relative" aria-hidden /><span className="relative">{n.label}</span></Link>); };
  const level = <Link href="/app/formation" className="block rounded-2xl border border-line bg-panel p-4 transition-colors hover:border-line-strong"><span className="flex justify-between text-sm"><strong>Niveau {lv.level}</strong><span className="text-soft">{lv.name}</span></span><span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-white/10"><motion.span className="dusk block h-full rounded-full" initial={false} animate={{ width: `${lv.ratio * 100}%` }} transition={{ type: "spring", stiffness: 90, damping: 20 }} /></span></Link>;

  return (
    <div className="lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <a href="#contenu" className="btn solid sr-only z-[80] focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Aller au contenu</a>
      <aside className="noscroll sticky top-0 hidden h-dvh flex-col gap-1 overflow-y-auto border-r border-line px-4 py-6 lg:flex">
        <Link href="/app" aria-label="VYRON, accueil" className="mb-6 px-3"><Logo /></Link>
        <nav aria-label="Navigation principale" className="space-y-0.5">{NAV.map((n) => item(n, "nav"))}</nav>
        <div className="mt-auto space-y-3 pt-6">{level}<div className="flex items-center justify-between gap-2 px-1"><div className="min-w-0"><p className="truncate text-sm font-semibold">{data!.profile.name || "Créateur"}</p><p className="text-xs text-soft">Offre {getPlan(sub.plan).name.toLowerCase()}</p></div>{sub.provider === "simulation" && <DemoTag>Simulée</DemoTag>}</div></div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-ink/90 px-5 py-3 backdrop-blur-lg lg:hidden"><Link href="/app" aria-label="VYRON, accueil"><Logo /></Link><Link href="/app/formation" className="text-sm font-semibold">Niveau {lv.level}</Link></header>
        <main id="contenu" className="mx-auto w-full max-w-[1240px] px-5 pb-32 pt-7 sm:px-8 lg:px-10 lg:pb-16 lg:pt-10">
          <AnimatePresence mode="popLayout" initial={false}><motion.div key={path} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}>{children}</motion.div></AnimatePresence>
        </main>
      </div>
      <nav aria-label="Navigation rapide" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-ink/95 px-2 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-lg lg:hidden">
        {BAR.map((n) => { const on = isOn(path, n.href); return <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`relative flex min-h-12 flex-col items-center justify-center gap-1 text-xs font-semibold ${on ? "text-text" : "text-soft"}`}>{on && <motion.span layoutId="bar" className="dusk absolute -top-1.5 h-0.5 w-8 rounded-full" />}<n.icon size={21} aria-hidden />{n.short}</Link>; })}
        <button onClick={() => setMenu(true)} className="flex min-h-12 flex-col items-center justify-center gap-1 text-xs font-semibold text-soft"><Menu size={21} aria-hidden />Plus</button>
      </nav>
      <Modal open={menu} onClose={() => setMenu(false)} title="Ton espace"><nav aria-label="Toutes les pages" className="mb-5 grid gap-0.5">{NAV.map((n) => item(n, "menu"))}</nav>{level}<button className="btn mt-3 w-full" onClick={signOut}><LogOut size={18} />Se déconnecter</button></Modal>
    </div>
  );
}

/** Valide les quêtes détectables et annonce les badges qui viennent d'être gagnés. */
function useRewards(active: boolean) {
  const { data, award, toast } = useStore(), seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!active || !data) { seen.current = null; return; }
    const today = isoDay();
    for (const q of questsOf(today)) if (q.auto?.(data, today)) award(`quete:${today}:${q.id}`, QUEST_XP, "Quête du jour");
    const earned = new Set(BADGES.filter((b) => b.earned(data)).map((b) => b.id));
    if (seen.current) for (const b of BADGES) if (earned.has(b.id) && !seen.current.has(b.id)) toast(`Badge débloqué : ${b.name}`, "reward");
    seen.current = earned;
  }, [active, data, award, toast]);
}

export function PageHead({ title, text, children }: { title: string; text?: ReactNode; children?: ReactNode }) {
  return <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4"><div className="max-w-[62ch]"><h1 className="title text-3xl sm:text-[2.6rem]">{title}</h1>{text && <p className="mt-2.5 text-[17px] text-soft">{text}</p>}</div>{children && <div className="flex flex-wrap gap-2.5">{children}</div>}</header>;
}
export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return <div className="rounded-3xl border border-dashed border-line-strong px-6 py-14 text-center"><h2 className="title text-xl">{title}</h2><p className="mx-auto mt-2 max-w-md text-soft">{text}</p>{children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}</div>;
}
