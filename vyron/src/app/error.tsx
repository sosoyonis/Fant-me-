"use client";
import { useEffect } from "react";
import Link from "next/link";
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return <div className="grid min-h-[70dvh] place-items-center px-6 text-center"><div><h1 className="title text-3xl">Cette page a eu un problème</h1><p className="mx-auto mt-3 max-w-md text-soft">Tes données enregistrées ne sont pas touchées. Réessaie, ou reviens à l’accueil.</p><div className="mt-6 flex justify-center gap-3"><button className="btn solid" onClick={reset}>Réessayer</button><Link href="/" className="btn">Accueil</Link></div></div></div>;
}
