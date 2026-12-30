import type { Metadata } from "next";
import { AnalysisFlow } from "@/components/funnel/report";
export const metadata: Metadata = { title: "Ton analyse" };
export default function Page() { return <AnalysisFlow />; }
