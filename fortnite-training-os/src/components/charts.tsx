import { useEffect, useRef, useState } from 'react';
import { AXES } from '../data/skills';
import type { AxisId } from '../types';

export interface RadarSet { name: string; v: Partial<Record<AxisId, number>> }
const DASH = ['', '7 5', '2 4', '12 4 2 4'];

export function Radar({ sets }: { sets: RadarSet[] }) {
  const pt = (i: number, r: number) => { const a = (-90 + i * 60) * (Math.PI / 180); return [170 + r * Math.cos(a), 135 + r * Math.sin(a)]; };
  const ring = (r: number) => AXES.map((_, i) => pt(i, r).join()).join(' ');
  return (
    <figure className="radar">
      <svg viewBox="-32 0 404 272" role="img" aria-label={sets.map((s) => `${s.name} : ${AXES.map((a) => `${a.name} ${s.v[a.id] ?? 'non évalué'}`).join(', ')}`).join('. ')}>
        {[2, 4, 6, 8, 10].map((n) => <polygon key={n} points={ring(n * 9.2)} fill="none" stroke="#fff" strokeOpacity={n === 10 ? 0.4 : 0.13} />)}
        {AXES.map((_, i) => { const [x, y] = pt(i, 92); return <line key={i} x1="170" y1="135" x2={x} y2={y} stroke="#fff" strokeOpacity=".13" />; })}
        {sets.map((s, k) => (
          <g key={s.name + k} className="shape">
            <polygon points={AXES.map((a, i) => pt(i, (s.v[a.id] ?? 0) * 9.2).join()).join(' ')} fill="#fff" fillOpacity={sets.length > 1 ? 0.05 : 0.2} stroke="#fff" strokeOpacity={1 - k * 0.12} strokeWidth="2" strokeDasharray={DASH[k % 4]} strokeLinejoin="round" />
            {sets.length === 1 && AXES.map((a, i) => { if (s.v[a.id] == null) return null; const [x, y] = pt(i, s.v[a.id]! * 9.2); return <circle key={a.id} cx={x} cy={y} r="4" fill="#fff" stroke="#0c0c0e" strokeWidth="2" />; })}
          </g>
        ))}
        {AXES.map((a, i) => {
          const [x, y] = pt(i, 106), anchor = i === 0 || i === 3 ? 'middle' : i < 3 ? 'start' : 'end';
          return <text key={a.id} x={i === 0 || i === 3 ? x : x + (i < 3 ? -6 : 6)} y={i === 0 ? y - 6 : i === 3 ? y + 14 : y + 2} textAnchor={anchor}>{a.name}{sets.length === 1 && <tspan className="v" dx="5">{sets[0].v[a.id] ?? '–'}</tspan>}</text>;
        })}
      </svg>
      {sets.length > 1 && <figcaption>{sets.map((s, k) => <span key={s.name + k}><svg width="30" height="8" aria-hidden><line x1="0" x2="30" y1="4" y2="4" stroke="#fff" strokeWidth="2" strokeDasharray={DASH[k % 4]} /></svg>{s.name}</span>)}</figcaption>}
    </figure>
  );
}

export interface Point { label: string; y: number }
export function LineChart({ data, max, unit, name }: { data: Point[]; max: number; unit: string; name: string }) {
  const box = useRef<HTMLDivElement>(null), [W, setW] = useState(600), [hi, setHi] = useState<number | null>(null);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(box.current!); return () => ro.disconnect(); }, []);
  const H = 220, L = 40, R = 18, T = 18, B = 30;
  const x = (i: number) => (data.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (data.length - 1));
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.y)}`).join('');
  const every = Math.ceil(data.length / Math.max(2, Math.floor((W - L) / 64)));
  const at = hi ?? data.length - 1;
  return (
    <div className="line" ref={box}>
      <svg width={W} height={H} role="img" aria-label={`${name} : ${data.map((d) => `${d.label} ${d.y}${unit}`).join(', ')}`} tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') setHi(Math.max(0, at - 1)); if (e.key === 'ArrowRight') setHi(Math.min(data.length - 1, at + 1)); }}
        onPointerLeave={() => setHi(null)} onBlur={() => setHi(null)}
        onPointerMove={(e) => { const px = e.clientX - e.currentTarget.getBoundingClientRect().left; setHi(data.reduce((b, _, i) => (Math.abs(x(i) - px) < Math.abs(x(b) - px) ? i : b), 0)); }}>
        {[0, 0.5, 1].map((k) => <g key={k}><line x1={L} x2={W - R} y1={y(max * k)} y2={y(max * k)} stroke="#fff" strokeOpacity=".12" /><text x={L - 8} y={y(max * k) + 4} textAnchor="end">{Math.round(max * k)}</text></g>)}
        {data.length > 1 && <path d={`${path}L${x(data.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill="#fff" fillOpacity=".08" />}
        <path key={name + data.length} className="draw" pathLength={1} d={path} fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        {data.map((d, i) => (i % every === 0 ? <text key={i} x={x(i)} y={H - 8} textAnchor="middle">{d.label}</text> : null))}
        {hi !== null && <line x1={x(at)} x2={x(at)} y1={T} y2={H - B} stroke="#fff" strokeOpacity=".4" />}
        <circle cx={x(at)} cy={y(data[at].y)} r="5" fill="#fff" stroke="#0c0c0e" strokeWidth="2" />
      </svg>
      <div className="tip" style={{ left: Math.min(Math.max(x(at), 60), W - 60), top: y(data[at].y) < 60 ? y(data[at].y) + 14 : y(data[at].y) - 50 }}><b>{data[at].y}{unit}</b> {data[at].label}</div>
    </div>
  );
}

export function Ring({ value, children }: { value: number; children: React.ReactNode }) {
  const c = 2 * Math.PI * 142;
  return (
    <div className="ring">
      <svg viewBox="0 0 320 320" aria-hidden>
        {Array.from({ length: 60 }, (_, i) => <line key={i} x1="160" y1="3" x2="160" y2={i % 5 ? 8 : 12} stroke="#fff" strokeOpacity={i / 60 < value ? 0.9 : 0.22} transform={`rotate(${i * 6} 160 160)`} />)}
        <circle cx="160" cy="160" r="142" fill="none" stroke="#fff" strokeOpacity=".1" strokeWidth="10" />
        <circle className="prog" cx="160" cy="160" r="142" fill="none" stroke="#fff" strokeWidth="10" strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform="rotate(-90 160 160)" />
      </svg>
      <div>{children}</div>
    </div>
  );
}
