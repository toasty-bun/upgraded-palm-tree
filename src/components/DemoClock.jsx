import { DAYS, HOURS, fmtHour } from "../lib/model.js";

// DEMO ONLY. When you ship, delete this component and derive nowIdx/dayIdx
// from the real clock instead, e.g.:
//   const now = new Date();
//   const nowIdx = Math.min(Math.max(now.getHours() - 5, 0), HOURS.length - 1);
//   const dayIdx = (now.getDay() + 6) % 7; // Mon = 0

export default function DemoClock({ theme: t, nowIdx, dayIdx, onTime, onDay }) {
  return (
    <div
      style={{
        display: "flex", alignItems: "center", gap: 12, marginBottom: 16,
        padding: "10px 16px", borderRadius: 12, border: `1px dashed ${t.line}`, flexWrap: "wrap",
      }}
    >
      <span className="mono" style={{ fontSize: 11, letterSpacing: "0.1em", color: t.inkFaint }}>
        DEMO CLOCK
      </span>
      <select
        value={dayIdx}
        onChange={(e) => onDay(Number(e.target.value))}
        aria-label="Simulated day of week"
        style={{ borderRadius: 8, border: `1px solid ${t.line}`, background: t.surface, color: t.ink, padding: "3px 8px", fontSize: 12 }}
      >
        {DAYS.map((d, i) => (
          <option key={d} value={i}>{d}</option>
        ))}
      </select>
      <input
        type="range"
        min="0"
        max={HOURS.length - 1}
        value={nowIdx}
        onChange={(e) => onTime(Number(e.target.value))}
        style={{ flex: "1 1 140px" }}
        aria-label="Simulated time of day"
      />
      <span className="mono" style={{ fontSize: 13, color: t.ink, minWidth: 44, textAlign: "right" }}>
        {fmtHour(HOURS[nowIdx])}
      </span>
    </div>
  );
}
