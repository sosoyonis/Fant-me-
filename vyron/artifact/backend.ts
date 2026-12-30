import { type Backend, emptyData, type Row, UserError } from "../src/lib/backend/index";
import { localBackend } from "../src/lib/backend/local";
import type { Collection, Profile, Subscription, UserData } from "@/lib/types";
import { storage } from "@/lib/storage";
import { use } from "./claude";

export { emptyData, UserError };
export type { Backend, Row };
export const usesSupabase = false;

/* Trois espaces possibles :
   - cloud : zone privée du visiteur dans la base de l'artefact ;
   - local : ce navigateur, si la base n'est pas disponible pour ce visiteur ;
   - demo  : le compte d'exemple, toujours dans ce navigateur. */
type Snap = { exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } };
type Doc = { get(): Promise<Snap>; set(d: object): Promise<void>; update(d: object): Promise<void>; delete(): Promise<void>; collection(p: string): { doc(id: string): Doc; get(): Promise<{ docs: Snap[] }> } };
type User = { id(): Promise<string | null>; can(n: string): Promise<boolean | null> };

const DEMO = "alex@demo.vyron", OWN = { email: "espace privé", password: "vyron-local" };
const LISTS: Collection[] = ["favorites", "ideas", "scripts", "posts", "completions", "xp", "messages"];
const K = "vyron:mode";
let flag: "demo" | "out" | null = null, isCloud = false;
try { flag = storage.getItem(K) as typeof flag; } catch { /* stockage bloqué */ }
const setFlag = (f: typeof flag) => { flag = f; try { if (f) storage.setItem(K, f); else storage.removeItem(K); } catch { /* idem */ } };
export const mode = () => (flag === "demo" ? "demo" : isCloud ? "cloud" : "local");

let root: Promise<Doc | null> | null = null;
const cloud = () => (root ??= (async () => {
  const [db, user] = await Promise.all([use<{ doc(p: string): Doc }>("db"), use<User>("user")]);
  const id = db && user && (await user.id());
  if (!id || (await user.can("data.write")) === false) return null;
  isCloud = true;
  return db.doc(`data/users/${id}/profile`);
})());

/** Une seule écriture à la fois par document. */
const queue = new Map<string, Promise<unknown>>();
function write(key: string, f: () => Promise<void>): Promise<void> {
  const p = (queue.get(key) ?? Promise.resolve()).catch(() => {}).then(f).catch((e: { code?: string }) => {
    console.error("[sauvegarde]", e);
    throw new UserError(e.code === "quota_exceeded" ? "L’espace de sauvegarde est plein. Supprime d’anciens scripts ou messages." : e.code === "invalid_argument" ? "L’enregistrement a été refusé pour ton accès à cette page." : "L’enregistrement n’a pas abouti. Réessaie dans un instant.");
  });
  queue.set(key, p);
  return p;
}
const plain = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
async function head(d: Doc) {
  const s = await d.get();
  if (!s.exists && s.metadata.fromCache) throw new Error("base injoignable");
  return s.exists ? (plain(s.data()) as { profile: Profile; subscription: Subscription | null }) : null;
}
/** L'espace en ligne, ou null s'il faut passer par ce navigateur. */
const target = async () => (flag === "demo" ? null : await cloud());

const artifactBackend: Backend = {
  kind: "local",
  async signUp(i) {
    if (i.email === DEMO) { await localBackend.signUp(i); setFlag("demo"); return { needsConfirmation: false }; }
    setFlag(null);
    const d = await cloud();
    if (!d) {
      try { await localBackend.signIn(OWN.email, OWN.password); await localBackend.saveProfile({ name: i.name, ...(i.answers && { answers: i.answers }) }); } catch { await localBackend.signUp({ ...i, ...OWN }); }
      return { needsConfirmation: false };
    }
    const old = await head(d); // un espace existe déjà : on le garde et on met seulement le profil à jour
    const { profile, subscription } = old ?? emptyData({ id: "moi", email: OWN.email, name: "", answers: null, createdAt: new Date().toISOString() });
    await write("profile", () => d.set(plain({ profile: { ...profile, name: i.name, answers: i.answers ?? profile.answers }, subscription })));
    return { needsConfirmation: false };
  },
  async signIn(email, password) {
    if (email === DEMO) { await localBackend.signIn(email, password); return setFlag("demo"); }
    const none = "Aucun espace enregistré pour toi. Réponds d’abord au questionnaire.";
    const d = await cloud();
    if (d) { if (!(await head(d))) throw new UserError(none); } else await localBackend.signIn(OWN.email, OWN.password).catch(() => { throw new UserError(none); });
    setFlag(null);
  },
  async signOut() { await localBackend.signOut(); setFlag("out"); },
  async resetPassword() {},
  async updatePassword() {},
  async deleteAccount() {
    const d = await target();
    if (!d) { await localBackend.deleteAccount(); return setFlag(null); }
    const data = await this.load();
    for (const c of LISTS) await this.remove(c, (data?.[c] ?? []).map((x) => x.id));
    await write("profile", () => d.delete());
  },
  async token() { return null; },
  async load() {
    if (flag === "out") return null;
    const d = await target();
    if (!d) return localBackend.load();
    const h = await head(d);
    if (!h) return null;
    const lists = await Promise.all(LISTS.map(async (c) => [c, (await d.collection(c).get()).docs.map((s) => plain(s.data()))]));
    return { ...emptyData(h.profile), subscription: h.subscription, ...Object.fromEntries(lists) } as UserData;
  },
  async saveProfile(patch) { const d = await target(); return d ? write("profile", () => d.update(plain({ profile: patch }))) : localBackend.saveProfile(patch); },
  async saveSubscription(s) { const d = await target(); return d ? write("profile", () => d.update({ subscription: s })) : localBackend.saveSubscription(s); },
  async put(c, rows) { const d = await target(); if (!d) return localBackend.put(c, rows); await Promise.all(rows.map((r) => write(`${c}/${r.id}`, () => d.collection(c).doc(r.id).set(plain(r))))); },
  async remove(c, ids) {
    const d = await target();
    if (!d) return localBackend.remove(c, ids);
    for (let i = 0; i < ids.length; i += 10) await Promise.all(ids.slice(i, i + 10).map((id) => write(`${c}/${id}`, () => d.collection(c).doc(id).delete())));
  },
};
export const backend = async () => artifactBackend;
