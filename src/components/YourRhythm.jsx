import { useState } from "react";
import WeekView from "./WeekView.jsx";
import ColorCalendar from "./ColorCalendar.jsx";

export default function YourRhythm({
  theme: t, weekLog, checkins, calendarMonth,
  onPrevMonth, onNextMonth, onDeleteCheckinGroup, onReset,
}) {
  const [showColors, setShowColors] = useState(false);

  return (
    <section>
      <WeekView theme={t} weekLog={weekLog} />

      <div style={{ marginTop: 24, borderTop: `1px solid ${t.line}`, paddingTop: 20 }}>
        <button
          onClick={() => setShowColors((s) => !s)}
          aria-expanded={showColors}
          style={{
            display: "flex", alignItems: "center", gap: 8, border: "none", background: "transparent",
            color: t.accentText, fontSize: 13, fontWeight: 500, padding: 0, marginBottom: showColors ? 16 : 0,
          }}
        >
          <span aria-hidden="true" style={{ transform: showColors ? "rotate(90deg)" : "none", transition: "transform 160ms ease", display: "inline-block" }}>
            ›
          </span>
          {showColors ? "Hide monthly colors" : "Show monthly colors"}
        </button>

        {showColors && (
          <ColorCalendar
            theme={t}
            checkins={checkins}
            month={calendarMonth}
            onPrevMonth={onPrevMonth}
            onNextMonth={onNextMonth}
            onDeleteGroup={onDeleteCheckinGroup}
          />
        )}
      </div>

      {onReset && (
        <div style={{ marginTop: 28 }}>
          <button
            onClick={onReset}
            style={{
              border: `1px solid ${t.line}`, background: "transparent", color: t.inkFaint,
              borderRadius: 10, padding: "8px 16px", fontSize: 12,
            }}
          >
            Reset demo data
          </button>
        </div>
      )}
    </section>
  );
}
