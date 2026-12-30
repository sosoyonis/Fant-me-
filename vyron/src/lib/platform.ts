/** Ce qui dépend de l'hébergement. La version artefact remplace ce fichier par artifact/platform.ts. */
export const hosted = false;
export const currentSearch = () => location.search;
export const pushUrl = (url: string) => history.pushState(null, "", url);
export const replaceUrl = (url: string) => history.replaceState(null, "", url);
export const dataNote = () => "";
export async function saveFile(name: string, text: string): Promise<boolean> {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" })), l = document.createElement("a");
  l.href = url; l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
