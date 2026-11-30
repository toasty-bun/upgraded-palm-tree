import { useMemo, useState } from "react";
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
          style={{ border: `1px solid ${t.line}`, background: t.surface, color: t.inkSoft, borderRadius: 999, width: 32, height: 32 }}
        >
          ‹
        </button>
        <span className="mono" style={{ fontSize: 12, letterSpacing: "0.12em", color: t.inkSoft }}>
          {MONTH_NAMES[monthIdx].toUpperCase()} {year}
        </span>
        <button
          onClick={onNextMonth}
          aria-label="Next month"
          style={{ border: `1px solid ${t.line}`, background: t.surface, color: t.inkSoft, borderRadius: 999, width: 32, height: 32 }}
        >
          ›
        </button>
      </div>

      <div style={{
        background: t.surface, border: `1px solid ${t.line}`, borderRadius: 16, padding: 16, boxShadow: t.shadow,
      }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginBottom: 6 }}>
          {WEEKDAYS.map((w) => (
            <span key={w} className="mono" style={{ fontSize: 9.5, textAlign: "center", color: t.inkFaint }}>{w}</span>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
          {cells.map((date, i) => {
            if (!date) return <div key={i} />;
            const key = localDateKey(date);
            const dayRows = byDate.get(key) ?? [];
            const groups = [...groupByCheckinGroup(dayRows).values()];
            const isToday = key === todayKey;
            const isSelected = key === selectedDate;
            return (
              <button
                key={key}
                onClick={() => setSelectedDate(isSelected ? null : key)}
                aria-label={`${date.toDateString()}${groups.length ? `, ${groups.length} check-in${groups.length > 1 ? "s" : ""}` : ", no check-ins"}`}
                aria-pressed={isSelected}
                style={{
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                  padding: "6px 2px", borderRadius: 8, minHeight: 44,
                  background: isSelected ? t.accentSoft : "transparent",
                  border: isToday ? `1.5px solid ${t.accent}` : "1.5px solid transparent",
                }}
              >
                <span className="mono" style={{ fontSize: 10, color: t.inkFaint }}>{date.getDate()}</span>
                <div style={{ display: "flex", width: "100%", height: 6, borderRadius: 3, overflow: "hidden", background: groups.length ? "none" : t.line }}>
                  {groups.flat().map((c) => (
                    <span key={c.id} style={{ flex: 1, background: c.hex_snapshot }} />
                  ))}
                </div>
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
            {new Date(selectedDate + "T00:00:00").toDateString().toUpperCase()}
          </span>
          {selectedGroups.length === 0 ? (
            <p style={{ margin: "10px 0 0", fontSize: 13, fontWeight: 300, color: t.inkSoft }}>
              No colors recorded this day.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
              {selectedGroups.map((group) => (
                <div key={group[0].checkin_group_id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ display: "flex", borderRadius: 999, overflow: "hidden", border: `1px solid ${t.line}` }}>
                    {group.map((c) => (
                      <span key={c.id} style={{ width: 16, height: 16, background: c.hex_snapshot }} />
                    ))}
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 300, color: t.inkSoft, flex: 1 }}>
                    {group.map((c) => c.label_snapshot).join(" + ")}
                  </span>
                  <button
                    onClick={() => onDeleteGroup(group[0].checkin_group_id)}
                    aria-label={`Remove this check-in (${group.map((c) => c.label_snapshot).join(" + ")})`}
                    style={{ border: "none", background: "transparent", color: t.inkFaint, fontSize: 13, padding: "0 4px" }}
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
