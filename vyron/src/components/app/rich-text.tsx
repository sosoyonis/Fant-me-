import { Fragment, type ReactNode } from "react";

const inline = (s: string): ReactNode[] => s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) => (p.startsWith("**") && p.length > 4 ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith("`") && p.length > 2 ? <code key={i} className="rounded bg-white/10 px-1.5 py-0.5 text-[0.92em]">{p.slice(1, -1)}</code> : p));

/** Affiche titres, listes et gras. Aucun HTML n'est interprété. */
export function RichText({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let list: { ordered: boolean; items: ReactNode[] } | null = null;
  const flush = () => { if (!list) return; const L = list.ordered ? "ol" : "ul"; out.push(<L key={out.length} className={`my-3 space-y-1.5 pl-5 ${list.ordered ? "list-decimal" : "list-disc"} marker:text-pink`}>{list.items.map((x, i) => <li key={i}>{x}</li>)}</L>); list = null; };
  for (const raw of text.split("\n")) {
    const line = raw.trim(), m = line.match(/^(?:([-*•])|(\d+)[.)])\s+(.*)$/), h = line.match(/^#{1,4}\s+(.*)$/);
    if (m) { const ordered = Boolean(m[2]); if (list && list.ordered !== ordered) flush(); list ??= { ordered, items: [] }; list.items.push(inline(m[3])); }
    else if (line && list && /^\s{2,}/.test(raw)) { const k = list.items.length - 1; list.items[k] = <Fragment>{list.items[k]}<br />{inline(line)}</Fragment>; }
    else if (!line) flush();
    else { flush(); out.push(h ? <h3 key={out.length} className="title mt-4 text-lg">{inline(h[1])}</h3> : /^-{3,}$/.test(line) ? <hr key={out.length} className="my-4 border-line" /> : <p key={out.length} className="my-2.5 first:mt-0 last:mb-0">{inline(line)}</p>); }
  }
  flush();
  return <>{out}</>;
}
