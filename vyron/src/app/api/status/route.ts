import { aiEnabled, AI_MODEL } from "@/lib/server/ai";
export const dynamic = "force-dynamic";
export const GET = () => Response.json({ ai: aiEnabled(), model: aiEnabled() ? AI_MODEL : null });
