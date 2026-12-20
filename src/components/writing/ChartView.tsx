import type { Task1Prompt } from "@/lib/content/writing-bank";

// Writing Task 1 uchun grafiklar: guruhlangan ustunlar, chiziqli grafik, doiraviy diagramma va jadval (SVG).
// Ranglar ikkala mavzuda (yorug'/qorong'i) o'qiladigan qilib tanlangan.
const COLORS = ["#c96442", "#3b82f6", "#16a34a", "#a855f7", "#eab308", "#0891b2"];

const W = 560;
const H = 300;
const PAD = { l: 44, r: 12, t: 12, b: 34 };

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

function Axes({ min, max, labels }: { min: number; max: number; labels: string[] }) {
  const ticks = 5;
  const innerH = H - PAD.t - PAD.b;
  return (
    <g fontSize="11" fill="currentColor">
      {Array.from({ length: ticks + 1 }, (_, i) => {
        const v = min + ((max - min) * i) / ticks;
        const y = PAD.t + innerH - (innerH * i) / ticks;
        return (
          <g key={i}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y} y2={y} stroke="currentColor" strokeOpacity={i === 0 && min === 0 ? 0.5 : 0.12} />
            <text x={PAD.l - 6} y={y + 4} textAnchor="end" opacity={0.7}>
              {Number.isInteger(v) ? v : v.toFixed(1)}
            </text>
          </g>
        );
      })}
      {labels.map((l, i) => {
        const step = (W - PAD.l - PAD.r) / labels.length;
        return (
          <text key={l} x={PAD.l + step * i + step / 2} y={H - 12} textAnchor="middle" opacity={0.8}>
            {l}
          </text>
        );
      })}
    </g>
  );
}

function Legend({ names }: { names: string[] }) {
  return (
    <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted">
      {names.map((n, i) => (
        <span key={n} className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-sm" style={{ background: COLORS[i % COLORS.length] }} />
          {n}
        </span>
      ))}
    </div>
  );
}

function BarChart({ p }: { p: Task1Prompt }) {
  const max = niceMax(Math.max(...p.series.flatMap((s) => s.values)));
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const group = innerW / p.labels.length;
  const barW = Math.min(28, (group * 0.75) / p.series.length);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full text-ink" role="img" aria-label={p.title}>
      <Axes min={0} max={max} labels={p.labels} />
      {p.labels.map((_, li) =>
        p.series.map((s, si) => {
          const h = ((s.values[li] ?? 0) / max) * innerH;
          const x = PAD.l + group * li + group / 2 - (barW * p.series.length) / 2 + barW * si;
          return (
            <rect key={`${li}-${si}`} x={x + 1} y={PAD.t + innerH - h} width={barW - 2} height={h} rx={2} fill={COLORS[si % COLORS.length]}>
              <title>{`${s.name}, ${p.labels[li]}: ${s.values[li]}${p.unit}`}</title>
            </rect>
          );
        }),
      )}
    </svg>
  );
}

function LineChart({ p }: { p: Task1Prompt }) {
  const all = p.series.flatMap((s) => s.values);
  const lo = Math.min(0, ...all);
  const min = lo < 0 ? -niceMax(-lo) : 0;
  const max = niceMax(Math.max(...all));
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const step = innerW / p.labels.length;
  const x = (i: number) => PAD.l + step * i + step / 2;
  const y = (v: number) => PAD.t + innerH - ((v - min) / (max - min)) * innerH;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full text-ink" role="img" aria-label={p.title}>
      <Axes min={min} max={max} labels={p.labels} />
      {p.series.map((s, si) => (
        <g key={s.name} stroke={COLORS[si % COLORS.length]} fill={COLORS[si % COLORS.length]}>
          <polyline points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" strokeWidth={2.5} strokeLinejoin="round" />
          {s.values.map((v, i) => (
            <circle key={i} cx={x(i)} cy={y(v)} r={3.5}>
              <title>{`${s.name}, ${p.labels[i]}: ${v}${p.unit ? " " + p.unit : ""}`}</title>
            </circle>
          ))}
        </g>
      ))}
    </svg>
  );
}

function PieChart({ p }: { p: Task1Prompt }) {
  const values = p.series[0]?.values ?? [];
  const total = values.reduce((a, b) => a + b, 0);
  const r = 110;
  const cx = 150;
  const cy = 140;
  let angle = -Math.PI / 2;
  return (
    <svg viewBox="0 0 300 280" className="mx-auto w-full max-w-xs" role="img" aria-label={p.title}>
      {values.map((v, i) => {
        const a0 = angle;
        const a1 = angle + (v / total) * Math.PI * 2;
        angle = a1;
        const large = a1 - a0 > Math.PI ? 1 : 0;
        const mid = (a0 + a1) / 2;
        const path = `M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z`;
        return (
          <g key={p.labels[i]}>
            <path d={path} fill={COLORS[i % COLORS.length]} stroke="var(--surface)" strokeWidth={2}>
              <title>{`${p.labels[i]}: ${v}${p.unit}`}</title>
            </path>
            {v / total > 0.06 && (
              <text x={cx + r * 0.65 * Math.cos(mid)} y={cy + r * 0.65 * Math.sin(mid) + 4} textAnchor="middle" fontSize="12" fontWeight={600} fill="#fff">
                {v}
                {p.unit}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function DataTable({ p }: { p: Task1Prompt }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="border border-line bg-surface-2 px-3 py-2 text-left font-medium" />
            {p.labels.map((l) => (
              <th key={l} className="border border-line bg-surface-2 px-3 py-2 text-right font-medium">
                {l}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {p.series.map((s) => (
            <tr key={s.name}>
              <td className="border border-line px-3 py-2 font-medium">{s.name}</td>
              {s.values.map((v, i) => (
                <td key={i} className="border border-line px-3 py-2 text-right tabular-nums">
                  {v.toLocaleString("en-GB")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {p.unit && <p className="mt-1 text-right text-xs text-muted">{p.unit}</p>}
    </div>
  );
}

export function ChartView({ prompt }: { prompt: Task1Prompt }) {
  return (
    <figure className="rounded-xl border border-line bg-surface p-3">
      <figcaption className="mb-2 text-center text-sm font-medium">{prompt.title}</figcaption>
      {prompt.type === "bar" && <BarChart p={prompt} />}
      {prompt.type === "line" && <LineChart p={prompt} />}
      {prompt.type === "pie" && <PieChart p={prompt} />}
      {prompt.type === "table" && <DataTable p={prompt} />}
      {prompt.type !== "table" && <Legend names={prompt.type === "pie" ? prompt.labels : prompt.series.map((s) => s.name)} />}
    </figure>
  );
}
