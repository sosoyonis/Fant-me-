"use client";
import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { Toasts } from "./ui";

export function Providers({ children }: { children: React.ReactNode }) {
  const init = useStore((s) => s.init);
  useEffect(() => { init(); }, [init]);
  return <MotionConfig reducedMotion="user">{children}<Toasts /></MotionConfig>;
}
