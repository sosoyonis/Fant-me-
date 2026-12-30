import { type Backend, emptyData, UserError } from "./index";
import { storage } from "@/lib/storage";
import type { UserData } from "@/lib/types";

/** Comptes de démonstration : tout reste dans ce navigateur. Aucune donnée n'est envoyée. */
type Account = { id: string; email: string; salt: string; hash: string };
const K = { accounts: "vyron:accounts", session: "vyron:session", data: (id: string) => `vyron:data:${id}` };

const read = <T>(k: string, fallback: T): T => { try { return JSON.parse(storage.getItem(k) ?? "null") ?? fallback; } catch { return fallback; } };
const write = (k: string, v: unknown) => {
  try { storage.setItem(k, JSON.stringify(v)); } catch { throw new UserError("Ce navigateur refuse d'enregistrer les données (mémoire pleine ou navigation privée)."); }
};
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function hash(password: string, salt: string) {
  if (!crypto.subtle) throw new UserError("Ouvre VYRON en HTTPS (ou sur localhost) pour créer un compte.");
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 210_000 }, k, 256));
}
const mail = (e: string) => e.trim().toLowerCase();
const accounts = () => read<Account[]>(K.accounts, []);
const current = () => {
  const id = read<string | null>(K.session, null);
  const data = id && read<UserData | null>(K.data(id), null);
  return data || null;
};
const mutate = (f: (d: UserData) => void) => {
  const d = current();
  if (!d) throw new UserError("Ta session est terminée. Reconnecte-toi.");
  f(d);
  write(K.data(d.profile.id), d);
};

export const localBackend: Backend = {
  kind: "local",
  async signUp({ name, email, password, answers }) {
    const all = accounts();
    if (all.some((a) => a.email === mail(email))) throw new UserError("Un compte existe déjà avec cet e-mail sur ce navigateur. Connecte-toi.");
    const id = crypto.randomUUID(), salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const account = { id, email: mail(email), salt, hash: await hash(password, salt) };
    write(K.data(id), emptyData({ id, email: mail(email), name: name.trim(), answers, createdAt: new Date().toISOString() }));
    write(K.accounts, [...all, account]);
    write(K.session, id);
    return { needsConfirmation: false };
  },
  async signIn(email, password) {
    const a = accounts().find((x) => x.email === mail(email));
    if (!a || a.hash !== (await hash(password, a.salt))) throw new UserError("E-mail ou mot de passe incorrect. Les comptes de démo n'existent que sur le navigateur où ils ont été créés.");
    write(K.session, a.id);
  },
  async signOut() { storage.removeItem(K.session); },
  async resetPassword(email, newPassword) {
    const all = accounts(), a = all.find((x) => x.email === mail(email));
    if (!a) throw new UserError("Aucun compte avec cet e-mail sur ce navigateur.");
    a.salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    a.hash = await hash(newPassword!, a.salt);
    write(K.accounts, all);
  },
  async updatePassword(password) { const d = current(); if (!d) throw new UserError("Reconnecte-toi."); await this.resetPassword(d.profile.email, password); },
  async deleteAccount() {
    const d = current();
    if (!d) return;
    write(K.accounts, accounts().filter((a) => a.id !== d.profile.id));
    storage.removeItem(K.data(d.profile.id));
    storage.removeItem(K.session);
  },
  async token() { return null; },
  async load() { return current(); },
  async saveProfile(patch) { mutate((d) => Object.assign(d.profile, patch)); },
  async saveSubscription(s) { mutate((d) => { d.subscription = s; }); },
  async put(c, rows) {
    mutate((d) => {
      const list = d[c] as { id: string }[];
      for (const r of rows) { const i = list.findIndex((x) => x.id === r.id); if (i < 0) list.push(r); else list[i] = r; }
    });
  },
  async remove(c, ids) { mutate((d) => { (d as Record<string, unknown>)[c] = (d[c] as { id: string }[]).filter((x) => !ids.includes(x.id)); }); },
};
