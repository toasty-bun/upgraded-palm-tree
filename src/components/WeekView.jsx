import { useMemo } from "react";
import { DAYS, EFFORT, fmtHour, summarizeWeek } from "../lib/model.js";

export default function WeekView({ theme: t, weekLog, onReset }) {
  const stats = useMemo(() => summarizeWeek(weekLog), [weekLog]);
  const max = Math.max(...stats.counts, 1);
  const hPct = (n) => `${(n / max) * 90}px`;

  const cards = stats.hasData
    ? [
        stats.avgDeepHour != null && {
          label: "DEEP WORK CENTER",
          value: fmtHour(stats.avgDeepHour),
          note: "when your deep focus tends to land",
        },
        { label: "FULLEST DAY", value: stats.bestDay, note: "most completions this week" },
        { label: "QUIETEST DAY", value: stats.quietDay, note: "lightest day — maybe by design" },
        { label: "DEEP SESSIONS", value: String(stats.totalDeep), note: "deep-focus tasks finished" },
      ].filter(Boolean)
    : [];

  return (
    <section className="soft-in">
      <div
        style={{
          background: t.surface, border: `1px solid ${t.line}`, borderRadius: 16,
          padding: "24px 24px 20px", boxShadow: t.shadow, marginBottom: 20,
        }}
      >
        <span className="mono" style={{ fontSize: 11, letterSpacing: "0.14em", color: t.inkSoft }}>
          YOUR RHYTHM · THIS WEEK
        </span>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginTop: 20, height: 110 }}>
          {DAYS.map((d, i) => {
            const day = stats.perDay[i];
            const total = stats.counts[i];
            return (
              <div key={d} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div
                  style={{ display: "flex", flexDirection: "column-reverse", width: "100%", maxWidth: 36, borderRadius: 6, overflow: "hidden" }}
                  title={`${d}: ${day.deep} deep, ${day.steady} steady, ${day.light} light`}
                >
                  <div style={{ height: hPct(day.deep), background: t.effortColors.deep, opacity: 0.9 }} />
                  <div style={{ height: hPct(day.steady), background: t.effortColors.steady, opacity: 0.9 }} />
                  <div style={{ height: hPct(day.light), background: t.effortColors.light, opacity: 0.9 }} />
                </div>
                <span className="mono" style={{ fontSize: 10, color: total ? t.inkSoft : t.inkFaint }}>{d}</span>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 14, flexWrap: "wrap" }}>
          {Object.entries(EFFORT).map(([k, v]) => (
            <span key={k} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: t.inkSoft }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: t.effortColors[k] }} />
              {v.label}
            </span>
          ))}
        </div>
      </div>

      {stats.hasData ? (
        <div className="week-cards" style={{ marginBottom: 20 }}>
          {cards.map((card) => (
            <div
              key={card.label}
              style={{
                background: t.surface, border: `1px solid ${t.line}`, borderRadius: 14,
                padding: "16px 18px", boxShadow: t.shadow,
              }}
            >
              <div className="mono" style={{ fontSize: 10, letterSpacing: "0.12em", color: t.inkFaint, marginBottom: 8 }}>
                {card.label}
              </div>
              <div style={{ fontSize: 22, fontWeight: 500, marginBottom: 4 }}>{card.value}</div>
              <div style={{ fontSize: 12, fontWeight: 300, color: t.inkSoft }}>{card.note}</div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{
          background: t.surface, border: `1px solid ${t.line}`, borderRadius: 14,
          padding: "18px 20px", marginBottom: 20, boxShadow: t.shadow,
        }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 300, color: t.inkSoft, lineHeight: 1.6 }}>
            Nothing logged yet this week. Check a task off from Today and your patterns will start showing up here.
          </p>
        </div>
      )}

      <p style={{ fontSize: 13, fontWeight: 300, color: t.inkSoft, lineHeight: 1.6, margin: "0 0 24px" }}>
        These are observations, not grades. A quiet day can be exactly what a week needs.
        Completions you log in the Today view land here automatically.
      </p>

      <button
        onClick={onReset}
        style={{
          border: `1px solid ${t.line}`, background: "transparent", color: t.inkFaint,
          borderRadius: 10, padding: "8px 16px", fontSize: 12,
        }}
      >
        Reset demo data
      </button>
    </section>
  );
}
