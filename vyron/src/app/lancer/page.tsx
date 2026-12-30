import type { Metadata } from "next";
import { Quiz } from "@/components/funnel/quiz";
export const metadata: Metadata = { title: "Ton questionnaire" };
export default function Page() { return <Quiz />; }
