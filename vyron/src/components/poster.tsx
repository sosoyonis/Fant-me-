import type { IdeaCategory } from "@/lib/types";

const SKIES: [string, string, string, string][] = [
  ["#120b2c", "#6d1f86", "#f04d8d", "#ffb27a"], ["#070b24", "#1d3a9c", "#7a55f0", "#ff8fc0"], ["#160a24", "#8a1f63", "#ff6a7a", "#ffd39a"],
  ["#05101f", "#0f4a86", "#3f9ad6", "#ffc9a0"], ["#0b0718", "#3a1a78", "#a24be0", "#ff7fb0"], ["#04040a", "#16123c", "#43269a", "#7aa6ff"],
];
const ORDER: IdeaCategory[] = ["cinematique", "gameplay", "drole", "theorie", "secret", "challenge", "comparaison", "histoire", "scenario", "short", "serie", "educatif", "actualite", "communaute", "classement"];
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** Vignette 9:16 générée à partir de l'identifiant : chaque idée a son propre décor. */
export function Poster({ id, category, text, className = "" }: { id: string; category: IdeaCategory; text?: string; className?: string }) {
  const h = hash(id), r = (n: number, max: number) => (hash(id + n) % 1000) / 1000 * max;
  const [a, b, c, d] = SKIES[(ORDER.indexOf(category) * 5 + (h % 3)) % SKIES.length];
  const kind = (h >>> 4) % 4, sx = 18 + r(1, 54), sy = 74 + r(2, 26), g = `g${h.toString(36)}`;
  return (
    <div className={`relative overflow-hidden rounded-xl ${className}`} style={{ containerType: "inline-size" }}>
      <svg viewBox="0 0 90 160" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id={g} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={a} /><stop offset=".38" stopColor={b} /><stop offset=".62" stopColor={c} /><stop offset=".74" stopColor={d} /></linearGradient>
          <radialGradient id={`${g}s`}><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".3" stopColor={d} stopOpacity=".85" /><stop offset="1" stopColor={d} stopOpacity="0" /></radialGradient>
          <linearGradient id={`${g}v`} x1="0" x2="0" y1="0" y2="1"><stop offset=".25" stopColor="#07070b" stopOpacity="0" /><stop offset=".7" stopColor="#07070b" stopOpacity=".34" /></linearGradient>
        </defs>
        <rect width="90" height="160" fill={`url(#${g})`} />
        <circle cx={sx} cy={sy} r="30" fill={`url(#${g}s)`} />
        {[0, 1, 2].map((i) => <ellipse key={i} cx={r(i + 10, 90)} cy={34 + i * 17} rx={18 + r(i + 20, 20)} ry={1.6 + r(i + 30, 2)} fill={d} opacity=".28" />)}
        {kind === 0 && <g fill="#0b0616">{Array.from({ length: 13 }, (_, i) => { const bh = 12 + r(i + 40, 44); return <g key={i}><rect x={i * 7.4 - 2} y={120 - bh} width="7" height={bh + 40} />{[0, 1, 2].map((k) => r(i * 5 + k + 60, 1) > 0.5 && <rect key={k} x={i * 7.4 + r(k, 3)} y={124 - bh + k * 6} width="1.2" height="1.6" fill={d} />)}</g>; })}</g>}
        {kind === 1 && <g><rect y="112" width="90" height="48" fill="#0a0716" /><path d={`M${sx} 112 -22 160H112z`} fill="#17102a" />{[0, 1, 2, 3].map((i) => <path key={i} d={`M${sx + (45 - sx) * i * 0.3 - 0.4 - i * 0.4} ${116 + i * i * 4}h${0.8 + i * 0.8}l${i * 0.4} ${3 + i * 2}h${-0.8 - i * 1.6}z`} fill="#ffd9b8" />)}</g>}
        {kind === 2 && <g><rect y="114" width="90" height="46" fill="#0b0718" />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={sx - 5 - i * 1.7 + r(i, 3)} y={116 + i * 3.6} width={10 + i * 3} height=".9" fill={d} opacity={0.8 - i * 0.08} />)}</g>}
        {kind === 3 && <path d="M0 126q16-26 30-15t24-9 20 7 16-9v60H0z" fill="#0b0616" />}
        {(kind === 1 || kind === 2 || h % 5 === 0) && <g transform={`translate(${sx > 45 ? 14 : 72} 150) scale(${sx > 45 ? 1 : -1} 1)`} stroke="#07040d" fill="none" strokeLinecap="round"><path d="M0 12Q3-20 9-52" strokeWidth="3" />{[-160, -128, -96, -64, -32, -6].map((q) => { const t = (q * Math.PI) / 180, x = Math.cos(t) * 21, y = Math.sin(t) * 13; return <path key={q} d={`M9-52q${x * 0.6} ${y - 4} ${x} ${y + 13}`} strokeWidth="3.4" />; })}</g>}
        <rect width="90" height="160" fill={`url(#${g}v)`} />
      </svg>
      {text && <p className="title absolute inset-x-[8%] top-[34%] text-center text-white " style={{ fontSize: `min(${Math.min(text.length > 22 ? 9 : 11.5, 100 / Math.max(...text.split(/\s+/).map((w) => w.length))).toFixed(1)}cqw, 34px)`, textShadow: "0 2px 12px #000c" }}>{text}</p>}
    </div>
  );
}

export function Avatar({ name, hue, size = 48 }: { name: string; hue: number; size?: number }) {
  const h = hash(name);
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className="flex-none rounded-full" role="img" aria-label={`Avatar généré de ${name}`}>
      <defs><linearGradient id={`av${h}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={`hsl(${hue} 90% 68%)`} /><stop offset="1" stopColor={`hsl(${(hue + 300) % 360} 75% 34%)`} /></linearGradient></defs>
      <rect width="48" height="48" fill={`url(#av${h})`} />
      <circle cx={30 + (h % 8)} cy={12 + (h % 6)} r="7" fill="#fff" opacity=".35" />
      <path d="M6 50c1-13 9-17 18-17s17 4 18 17z" fill="#0c0716" /><circle cx="24" cy="22" r="9" fill="#0c0716" />
      <path d={["M14 21c-1-12 21-13 20 0-4-5-15-5-20 0z", "M14 32V20c1-11 19-11 20 0v12z", "M13 19c2-3 20-3 22 0-3 1-19 1-22 0zM17 18c0-8 14-8 14 0z"][h % 3]} fill="#0c0716" />
    </svg>
  );
}
