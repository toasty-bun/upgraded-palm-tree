import { useMemo } from "react";
import { DAYS, EFFORT, fmtHour, summarizeWeek } from "../lib/model.js";

export default function WeekView({ theme: t, weekLog }) {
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

  if (!stats.hasData) {
    return (
      <section className="soft-in">
        <div style={{
          background: t.surface, border: `1px solid ${t.line}`, borderRadius: 16,
          padding: "36px 24px", marginBottom: 20, boxShadow: t.shadow,
          textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center",
        }}>
          <svg width="96" height="26" viewBox="0 0 96 26" fill="none" style={{ marginBottom: 18 }} aria-hidden="true">
            <path
              d="M2 15 C 13 4, 22 4, 32 13 S 52 24, 62 13 S 84 5, 94 11"
              stroke={t.accent} strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.7"
            />
          </svg>
          <h3 style={{ fontSize: 16, fontWeight: 500, margin: "0 0 8px", color: t.ink }}>
            Your rhythm starts here.
          </h3>
          <p style={{ fontSize: 13, fontWeight: 300, color: t.inkSoft, lineHeight: 1.6, margin: 0, maxWidth: 320 }}>
            As you move through your days, your patterns will begin to take shape here.
          </p>
        </div>

        <p style={{ fontSize: 13, fontWeight: 300, color: t.inkSoft, lineHeight: 1.6, margin: 0 }}>
          These are observations, not grades. A quiet day can be exactly what a week needs.
          Completions you log in the Today view land here automatically.
        </p>
      </section>
    );
  }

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

      <p style={{ fontSize: 13, fontWeight: 300, color: t.inkSoft, lineHeight: 1.6, margin: 0 }}>
        These are observations, not grades. A quiet day can be exactly what a week needs.
        Completions you log in the Today view land here automatically.
      </p>
    </section>
  );
}
