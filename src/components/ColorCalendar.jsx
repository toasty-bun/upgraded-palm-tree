import { useMemo, useState } from "react";
import WatercolorDot from "./WatercolorDot.jsx";
import { MONTH_NAMES, groupByCheckinGroup, groupCheckinsByDate, localDateKey, monthGrid } from "../lib/emotion.js";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function ColorCalendar({ theme: t, checkins, month, onPrevMonth, onNextMonth, onDeleteGroup }) {
  const [selectedDate, setSelectedDate] = useState(null);

  const year = month.getFullYear();
  const monthIdx = month.getMonth();
  const cells = useMemo(() => monthGrid(year, monthIdx), [year, monthIdx]);
  const byDate = useMemo(() => groupCheckinsByDate(checkins), [checkins]);
  const todayKey = localDateKey();

  const selectedRows = selectedDate ? byDate.get(selectedDate) ?? [] : [];
  const selectedGroups = [...groupByCheckinGroup(selectedRows).values()];

  return (
    <section>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <button
          onClick={onPrevMonth}
          aria-label="Previous month"
          style={{ border: `1px solid ${t.line}`, background: t.surface, color: t.inkSoft, borderRadius: 999, width: 44, height: 44 }}
        >
          ‹
        </button>
        <span className="display-heading" style={{ fontSize: 17, color: t.ink }}>
          {MONTH_NAMES[monthIdx]} {year}
        </span>
        <button
          onClick={onNextMonth}
          aria-label="Next month"
          style={{ border: `1px solid ${t.line}`, background: t.surface, color: t.inkSoft, borderRadius: 999, width: 44, height: 44 }}
        >
          ›
        </button>
      </div>

      <div style={{
        background: t.surface, border: `1px solid ${t.line}`, borderRadius: 16, padding: "clamp(8px, 2vw, 16px)",
      }}>
        <div className="calendar-grid" style={{ marginBottom: 6 }}>
          {WEEKDAYS.map((w) => (
            <span key={w} className="mono" style={{ fontSize: 9.5, textAlign: "center", color: t.inkFaint }}>{w}</span>
          ))}
        </div>

        <div className="calendar-grid">
          {cells.map((date, i) => {
            if (!date) return <div key={i} />;
            const key = localDateKey(date);
            const dayRows = byDate.get(key) ?? [];
            const groups = [...groupByCheckinGroup(dayRows).values()];
            // Keep individual pigments legible in the grid. The day details
            // below still show every saved color, label and check-in group.
            const previewColors = [...new Set(dayRows.map((row) => row.hex_snapshot))].slice(0, 3);
            const isToday = key === todayKey;
            const isSelected = key === selectedDate;
            return (
              <button
                key={key}
                className="calendar-day"
                onClick={() => setSelectedDate(isSelected ? null : key)}
                aria-label={`${date.toDateString()}${groups.length ? `, ${groups.length} check-in${groups.length > 1 ? "s" : ""}` : ", no check-ins"}`}
                aria-pressed={isSelected}
                aria-current={isToday ? "date" : undefined}
                style={{
                  background: isSelected ? t.accentSoft : "transparent",
                  border: isToday ? `1.5px solid ${t.accent}` : "1.5px solid transparent",
                }}
              >
                <span className="calendar-pigments" aria-hidden="true">
                  {previewColors.length ? previewColors.map((color) => (
                    <WatercolorDot key={color} color={color} size={34} />
                  )) : (
                    <span style={{ width: 4, height: 4, borderRadius: "50%", background: t.line }} />
                  )}
                </span>
                <span className="calendar-day-number" data-recorded={dayRows.length > 0}>{date.getDate()}</span>
              </button>
            );
          })}
        </div>
      </div>

      {selectedDate && (
        <div className="soft-in" style={{
          marginTop: 12, padding: "14px 16px", borderRadius: 14,
          background: t.surface, border: `1px solid ${t.line}`, boxShadow: t.shadow,
        }}>
          <span className="mono" style={{ fontSize: 10.5, letterSpacing: "0.1em", color: t.inkFaint }}>
            {new Date(selectedDate + "T00:00:00").toDateString()}
          </span>
          {selectedGroups.length === 0 ? (
            <p style={{ margin: "10px 0 0", fontSize: 13, fontWeight: 400, color: t.inkSoft }}>
              No colors recorded this day.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
              {selectedGroups.map((group) => (
                <div key={group[0].checkin_group_id} className="calendar-record">
                  <div className="watercolor-group">
                    {group.map((c) => (
                      <WatercolorDot key={c.id} color={c.hex_snapshot} />
                    ))}
                  </div>
                  <span className="calendar-record-name">
                    {group.map((c) => c.label_snapshot).join(" + ")}
                  </span>
                  <button
                    onClick={() => onDeleteGroup(group[0].checkin_group_id)}
                    aria-label={`Remove this check-in (${group.map((c) => c.label_snapshot).join(" + ")})`}
                    className="journal-text-button calendar-remove"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
