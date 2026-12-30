import type { Metadata } from "next";
import { Shell } from "@/components/app/shell";
export const metadata: Metadata = { title: { default: "Mon espace | VYRON", template: "%s | VYRON" }, robots: { index: false } };
export default function Layout({ children }: { children: React.ReactNode }) { return <Shell>{children}</Shell>; }
