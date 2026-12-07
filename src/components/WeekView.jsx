import { useMemo } from "react";
import { DAYS, EFFORT, fmtHour, summarizeWeek } from "../lib/model.js";
import WatercolorDot from "./WatercolorDot.jsx";

export default function WeekView({ theme: t, weekLog }) {
  const stats = useMemo(() => summarizeWeek(weekLog), [weekLog]);
  const max = Math.max(...stats.counts, 1);
  const rhythmNote = (
    <p className="week-note">These are observations, not grades. A quiet day can be exactly what a week needs.
      Completions you log under Today's intentions land here automatically.</p>
  );

  if (!stats.hasData) {
    return (
      <section className="week-sheet week-landscape soft-in">
        <h2>Your rhythm starts here.</h2>
        <p className="week-note">As you move through your days, your patterns will begin to take shape here.</p>
        {rhythmNote}
      </section>
    );
  }

  const observations = [
    stats.avgDeepHour != null && ["Deep work center", fmtHour(stats.avgDeepHour), "When your deep focus tends to land."],
    ["Fullest day", stats.bestDay, "Most completions this week."],
    ["Quietest day", stats.quietDay, "Lightest day, maybe by design."],
    ["Deep sessions", stats.totalDeep, "Deep-focus tasks finished."],
  ].filter(Boolean);

  return (
    <section className="week-sheet soft-in" aria-label="Your rhythm this week">
      <h2>Your rhythm this week</h2>
      <ul className="week-chart" aria-label="Task completions by day">
        {DAYS.map((day, index) => {
          const details = stats.perDay[index];
          return (
            <li key={day}>
              <span className="visually-hidden">{day}: {details.deep} deep, {details.steady} steady, {details.light} light.</span>
              <span className="week-bar" aria-hidden="true">
                {Object.keys(EFFORT).map((effort) => (
                  <span key={effort} style={{ height: details[effort] / max * 84, background: t.effortColors[effort] }} />
                ))}
              </span>
              <span className="week-day" aria-hidden="true">{day}</span>
            </li>
          );
        })}
      </ul>
      <ul className="week-legend" aria-label="Effort categories">
        {Object.entries(EFFORT).map(([effort, { label }]) => (
          <li key={effort}><WatercolorDot color={t.effortColors[effort]} size={14} />{label}</li>
        ))}
      </ul>
      <dl className="week-observations">
        {observations.map(([label, value, note]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd><strong>{value}</strong><span>{note}</span></dd>
          </div>
        ))}
      </dl>
      {rhythmNote}
    </section>
  );
}
