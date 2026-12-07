import { CHECKIN_LEVELS } from "../lib/model.js";

export default function CheckIn({ theme: t, onAnswer, onDismiss }) {
  return (
    <div
      className="soft-in"
      style={{
        marginBottom: 16, padding: "14px 18px", borderRadius: 14,
        background: t.surface, border: `1px solid ${t.line}`, boxShadow: t.shadow,
        display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
      }}
    >
      <span className="display-heading" style={{ fontSize: 17, fontWeight: 500, color: t.ink, flex: "1 1 180px" }}>
        Quick pulse — how's your energy right now?
      </span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {CHECKIN_LEVELS.map((lv) => (
          <button
            key={lv.label}
            onClick={() => onAnswer(lv)}
            style={{
              borderRadius: 999, border: `1px solid ${t.line}`, background: "transparent",
              color: t.ink, padding: "6px 16px", fontSize: 13, fontWeight: 500,
            }}
          >
            {lv.label}
          </button>
        ))}
        <button
          onClick={onDismiss}
          aria-label="Dismiss check-in"
          style={{ border: "none", background: "transparent", color: t.inkFaint, fontSize: 14, padding: "0 4px" }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
