import { getTrends } from "@/lib/trends";
export const dynamic = "force-dynamic";
export const GET = async () => Response.json(await getTrends());
