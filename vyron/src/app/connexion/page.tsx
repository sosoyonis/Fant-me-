"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AuthForm } from "@/components/auth-form";
import Scene from "@/components/scene";
import { Logo } from "@/components/ui";
import { isActive } from "@/lib/payments";
import { hosted } from "@/lib/platform";
import { readDraft, useStore } from "@/lib/store";

export default function Page() {
  const router = useRouter(), { status, data } = useStore();
  useEffect(() => { if (status === "ready") router.replace(isActive(data!.subscription) ? "/app" : !data!.profile.answers ? "/lancer" : readDraft().plan ? "/checkout" : "/abonnement"); }, [status, data, router]);
  return (
    <div className="grid min-h-dvh lg:grid-cols-2"><div className="relative hidden lg:block"><Scene sunX={0.5} /></div>
      <div className="flex flex-col px-5 py-6 sm:px-12"><Link href="/" aria-label="Accueil"><Logo /></Link><main className="m-auto w-full max-w-md py-12"><h1 className="title mb-7 text-4xl">Content de te revoir</h1><AuthForm mode="signin" onDone={() => {}} /><div className="mt-5 flex flex-wrap justify-between gap-3 text-[15px]">{!hosted && <Link href="/mot-de-passe" className="underline underline-offset-4">Mot de passe oublié</Link>}<Link href="/lancer" className="underline underline-offset-4">Je n’ai pas de compte</Link></div></main></div></div>
  );
}
