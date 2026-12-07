import WeekView from "./WeekView.jsx";

export default function YourRhythm({ theme: t, weekLog, onReset }) {
  return (
    <section>
      <WeekView theme={t} weekLog={weekLog} />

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
