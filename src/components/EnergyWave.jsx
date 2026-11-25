import { useMemo } from "react";
import { HOURS, fmtHour } from "../lib/model.js";

const W = 720, H = 200, PAD = 34;

export default function EnergyWave({
  theme: t, curve, nowIdx, dayLabel,
  windows, minEnergy, selColor, recentHours,
  editMode, onToggleEdit, onBump,
}) {
  const xFor = (i) => PAD + (i / (HOURS.length - 1)) * (W - PAD * 2);
  const yFor = (v) => H - PAD - v * (H - PAD * 2);

  const path = useMemo(() => {
    let d = `M ${xFor(0)} ${yFor(curve[0])}`;
    for (let i = 1; i < curve.length; i++) {
      const x0 = xFor(i - 1), x1 = xFor(i);
      const y0 = yFor(curve[i - 1]), y1 = yFor(curve[i]);
      const mx = (x0 + x1) / 2;
      d += ` C ${mx} ${y0}, ${mx} ${y1}, ${x1} ${y1}`;
    }
    return d;
  }, [curve]);

  const area = `${path} L ${xFor(curve.length - 1)} ${H - PAD} L ${xFor(0)} ${H - PAD} Z`;

  return (
    <section
      style={{
        background: t.surface, border: `1px solid ${t.line}`, borderRadius: 16,
        padding: "24px 16px 12px", boxShadow: t.shadow,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "0 16px", marginBottom: 8 }}>
        <span className="mono" style={{ fontSize: 11, letterSpacing: "0.14em", color: t.inkSoft }}>
          ENERGY · {dayLabel.toUpperCase()}
        </span>
        <button
          onClick={onToggleEdit}
          style={{ border: "none", background: "transparent", color: t.accent, fontSize: 13, fontWeight: 500, padding: "4px 0" }}
        >
          {editMode ? "Done" : "Adjust"}
        </button>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
        <defs>
          <linearGradient id="wave" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={t.waveTop} />
            <stop offset="100%" stopColor={t.waveBottom} />
          </linearGradient>
          <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={t.waveTop} stopOpacity="0.14" />
            <stop offset="100%" stopColor={t.waveBottom} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {recentHours.map((i) => (
          <circle key={`r${i}`} cx={xFor(i)} cy={yFor(curve[i])} r="6"
            fill="none" stroke={t.accent} strokeWidth="1.5" opacity="0.7" />
        ))}

        {windows.map(([a, b], k) => (
          <rect key={k} x={xFor(a)} y={PAD - 6} width={Math.max(xFor(b) - xFor(a), 6)}
            height={H - PAD * 2 + 6} rx="6" fill={selColor} opacity="0.1" />
        ))}

        {minEnergy != null && (
          <line x1={PAD} x2={W - PAD} y1={yFor(minEnergy)} y2={yFor(minEnergy)}
            stroke={selColor} strokeDasharray="2 6" strokeWidth="1" opacity="0.6" />
        )}

        <line x1={xFor(nowIdx)} x2={xFor(nowIdx)} y1={PAD - 10} y2={H - PAD}
          stroke={t.inkFaint} strokeWidth="1" strokeDasharray="3 4" />
        <text x={xFor(nowIdx)} y={PAD - 16} textAnchor="middle"
          style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, fill: t.inkFaint }}>
          NOW
        </text>

        <path d={area} fill="url(#fill)" />
        <path d={path} fill="none" stroke="url(#wave)" strokeWidth="2.5" strokeLinecap="round" />

        {editMode && curve.map((v, i) => (
          <g key={i}>
            <circle cx={xFor(i)} cy={yFor(v)} r="5" fill={t.surface} stroke={t.accent} strokeWidth="1.5" />
            <circle cx={xFor(i)} cy={yFor(v)} r="15" fill="transparent" style={{ cursor: "ns-resize" }}
              onClick={(e) => onBump(i, e.shiftKey ? -0.1 : 0.1)} />
          </g>
        ))}

        {HOURS.map((h, i) => (h % 3 === 2 || h === 5) && (
          <text key={h} x={xFor(i)} y={H - 8} textAnchor="middle"
            style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, fill: t.inkFaint }}>
            {fmtHour(h)}
          </text>
        ))}
      </svg>

      {editMode && (
        <p className="mono" style={{ fontSize: 10.5, color: t.inkFaint, textAlign: "center", margin: "4px 0 8px" }}>
          click a point to raise · shift-click to lower
        </p>
      )}
    </section>
  );
}
