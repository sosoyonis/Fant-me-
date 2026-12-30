import { lasting } from "@/lib/storage";
import { mode } from "./backend";
import { use } from "./claude";
import { push, replace, search } from "./router";

export const hosted = true;
export const currentSearch = search;
export const pushUrl = push;
export const replaceUrl = replace;
export const dataNote = () => (mode() !== "cloud" && !lasting ? "Ce navigateur bloque l’enregistrement : tout sera effacé quand tu fermeras la page. Télécharge tes données pour les garder." : ({
  demo: "Compte d’exemple : ses données restent dans ce navigateur.",
  local: "Elles restent dans ce navigateur. Vider ses données les efface.",
  cloud: "Elles sont liées à ton compte Claude. Les autres visiteurs ne peuvent pas les lire.",
})[mode()]);
export async function saveFile(filename: string, text: string): Promise<boolean> {
  const d = await use<{ save(f: { filename: string; data: string | Blob }): Promise<unknown> }>("downloads");
  try { await d!.save({ filename, data: new Blob([text], { type: "application/json" }) }); return true; } catch { return false; }
}
