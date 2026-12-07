import { useId, useMemo } from "react";
import { HOURS, fmtHour, describeCurve } from "../lib/model.js";

const W = 720, H = 200, PAD = 34;

export default function EnergyWave({
  theme: t, curve, nowIdx, dayLabel,
  windows, minEnergy, selColor, recentHours, lastSource,
  editMode, onToggleEdit, onBump,
}) {
  const gradientId = useId();
  const xFor = (i) => PAD + (i / (HOURS.length - 1)) * (W - PAD * 2);
  const yFor = (v) => H - PAD - v * (H - PAD * 2);
  const xPct = (i) => (xFor(i) / W) * 100;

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
  const summary = useMemo(() => describeCurve(curve), [curve]);
  const tickHours = HOURS.map((h, i) => [h, i]).filter(([h]) => h % 3 === 2 || h === 5);

  return (
    <section
      style={{
        background: t.surface, border: `1px solid ${t.line}`, borderRadius: 16,
        padding: "24px 16px 12px", boxShadow: t.shadow,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "0 16px", gap: 12, marginBottom: 8 }}>
        <span className="display-heading" style={{ fontSize: 16, letterSpacing: "0.04em", color: t.ink }}>
          Your energy today · {dayLabel}
        </span>
        <button
          onClick={onToggleEdit}
          aria-label={editMode ? "Finish adjusting the energy curve" : "Adjust the energy curve by hand"}
          style={{ border: "none", background: "transparent", color: t.accentText, fontSize: 13, fontWeight: 500, padding: "4px 0" }}
        >
          {editMode ? "Done" : "Adjust"}
        </button>
      </div>

      <p style={{ margin: "0 16px 2px", fontSize: 12.5, fontWeight: 300, color: t.inkSoft, lineHeight: 1.5 }}>
        A rough guide that nudges itself from what you check in and finish — not a verdict, and always adjustable.
      </p>
      <p className="mono" style={{ margin: "0 16px 14px", fontSize: 10.5, letterSpacing: "0.04em", color: t.inkFaint }}>
        {summary}
      </p>

      <div style={{ position: "relative", width: "100%", aspectRatio: `${W} / ${H}` }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: "100%", height: "100%", display: "block" }}
          role={editMode ? "group" : "img"}
          aria-label={`Energy curve for ${dayLabel}. ${summary}`}
        >
          <defs>
            <linearGradient id={`${gradientId}-stroke`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={t.waveTop} />
              <stop offset="100%" stopColor={t.waveBottom} />
            </linearGradient>
            <linearGradient id={`${gradientId}-wash`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={t.waveTop} stopOpacity="0.27" />
              <stop offset="55%" stopColor={t.waveBottom} stopOpacity="0.1" />
              <stop offset="100%" stopColor={t.waveBottom} stopOpacity="0" />
            </linearGradient>
          </defs>

          {recentHours.map((i) => (
            <circle key={`r${i}`} cx={xFor(i)} cy={yFor(curve[i])} r="6"
              fill="none" stroke={t.accentText} strokeWidth="1.5" opacity="0.8"
              strokeDasharray={lastSource === "task" ? "2 2" : undefined} />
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

          <path d={area} fill={`url(#${gradientId}-wash)`} pointerEvents="none" />
          <path d={path} fill="none" stroke={`url(#${gradientId}-stroke)`} strokeWidth="8" opacity="0.1" strokeLinecap="round" pointerEvents="none" />
          <path d={path} fill="none" stroke={`url(#${gradientId}-stroke)`} strokeWidth="2.5" strokeLinecap="round" pointerEvents="none" />

          {editMode && curve.map((v, i) => (
            <g key={i}>
              <circle cx={xFor(i)} cy={yFor(v)} r="5" fill={t.surface} stroke={t.accent} strokeWidth="1.5" />
              <circle
                className="energy-point-hit"
                cx={xFor(i)} cy={yFor(v)} r="18" fill="transparent"
                style={{ cursor: "ns-resize" }}
                tabIndex={0}
                role="slider"
                aria-orientation="vertical"
                aria-valuemin={5}
                aria-valuemax={100}
                aria-valuenow={Math.round(v * 100)}
                aria-label={`Energy around ${fmtHour(HOURS[i])}, ${Math.round(v * 100)} percent. Arrow keys to adjust.`}
                onClick={(e) => onBump(i, e.shiftKey ? -0.1 : 0.1)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowUp" || e.key === "ArrowRight") { e.preventDefault(); onBump(i, 0.1); }
                  if (e.key === "ArrowDown" || e.key === "ArrowLeft") { e.preventDefault(); onBump(i, -0.1); }
                }}
              />
            </g>
          ))}
        </svg>

        <span
          aria-hidden="true"
          className="mono"
          style={{
            position: "absolute", top: "2%", left: `${xPct(nowIdx)}%`, transform: "translateX(-50%)",
            fontSize: 9, color: t.inkFaint, whiteSpace: "nowrap",
          }}
        >
          NOW
        </span>

        {tickHours.map(([h, i]) => (
          <span
            key={h}
            aria-hidden="true"
            className={`mono energy-tick${h % 6 === 2 ? "" : " energy-tick-secondary"}`}
            style={{
              position: "absolute", top: "94%", left: `${xPct(i)}%`, transform: "translateX(-50%)",
              fontSize: 10, color: t.inkFaint, whiteSpace: "nowrap",
            }}
          >
            {fmtHour(h)}
          </span>
        ))}
      </div>

      {editMode && (
        <p className="mono" style={{ fontSize: 10.5, color: t.inkFaint, textAlign: "center", margin: "4px 0 8px" }}>
          click a point to raise, shift-click to lower · tab to a point and use arrow keys
        </p>
      )}
    </section>
  );
}
