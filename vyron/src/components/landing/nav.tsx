"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { isActive } from "@/lib/payments";
import { Logo } from "../ui";

const LINKS = [["#fonctionnalites", "Fonctionnalités"], ["#comment", "Comment ça marche"], ["#tarifs", "Tarifs"], ["#faq", "FAQ"]];

export function Nav() {
  const [solid, setSolid] = useState(false), [open, setOpen] = useState(false);
  const { status, data } = useStore(), member = status === "ready" && isActive(data!.subscription);
  useEffect(() => { const f = () => setSolid(scrollY > 40); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open]);
  const main = member ? { href: "/app", label: "MON ESPACE" } : { href: "/lancer", label: "SE LANCER" };
  return (
    <header className={`sticky top-0 z-50 -mb-[72px] transition-colors duration-300 ${solid || open ? "border-b border-line bg-ink/92 backdrop-blur-lg" : "border-b border-transparent"}`}>
      <div className="wrap flex h-[72px] items-center justify-between gap-4">
        <Link href="/" aria-label="VYRON, accueil"><Logo /></Link>
        <nav className="hidden items-center gap-8 lg:flex" aria-label="Principale">{LINKS.map(([h, l]) => <a key={h} href={h} className="text-[15px] font-medium text-text/80 transition-colors hover:text-text">{l}</a>)}</nav>
        <div className="flex items-center gap-2">
          {!member && <Link href="/connexion" className="hidden px-3 py-2 text-[15px] font-medium text-text/80 hover:text-text sm:block">Connexion</Link>}
          <Link href={main.href} className="btn solid">{main.label}</Link>
          <button className="btn ghost icon -mr-2 lg:hidden" aria-label={open ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
      {open && <nav className="wrap flex flex-col pb-6 lg:hidden" aria-label="Mobile">{[...LINKS, ...(member ? [] : [["/connexion", "Connexion"]])].map(([h, l]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="title border-t border-line py-4 text-2xl">{l}</Link>)}</nav>}
    </header>
  );
}
