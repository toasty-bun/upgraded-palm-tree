import { useState } from "react";
import { CHRONOTYPES, CURVES } from "../lib/model.js";
import MiniCurve from "./MiniCurve.jsx";

export default function Onboarding({ theme: t, mode, onFinish }) {
  const [chronotype, setChronotype] = useState(null);

  return (
    <div
      style={{
        minHeight: "100vh", background: t.bg, color: t.ink,
        display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
      }}
    >
      <div style={{ maxWidth: 480, width: "100%" }}>
        <div className="mono" style={{ fontSize: 11, letterSpacing: "0.22em", color: t.accent, marginBottom: 16 }}>
          TIDELINE
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 500, margin: "0 0 8px", lineHeight: 1.3 }}>
          When do you feel most awake?
        </h1>
        <p style={{ fontWeight: 300, color: t.inkSoft, margin: "0 0 32px", fontSize: 15 }}>
          Your answer shapes your starting energy curve. Tideline refines it as you go — nothing here is permanent.
        </p>

        {CHRONOTYPES.map((c) => (
          <button
            key={c.key}
            onClick={() => setChronotype(c.key)}
            style={{
              display: "flex", alignItems: "center", gap: 16, width: "100%",
              textAlign: "left", marginBottom: 12, padding: "16px 18px",
              borderRadius: 14, background: t.surface, color: t.ink,
              border: `1.5px solid ${chronotype === c.key ? t.accent : t.line}`,
              boxShadow: t.shadow, transition: "border-color 140ms ease",
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 2 }}>{c.title}</div>
              <div style={{ fontSize: 13, fontWeight: 300, color: t.inkSoft }}>{c.desc}</div>
            </div>
            <div style={{ width: 120 }}>
              <MiniCurve data={CURVES[c.key]} color={chronotype === c.key ? t.accent : t.inkFaint} />
            </div>
          </button>
        ))}

        <button
          onClick={() => chronotype && onFinish(chronotype)}
          disabled={!chronotype}
          style={{
            width: "100%", marginTop: 20, padding: "13px 0", borderRadius: 12,
            border: "none", fontSize: 15, fontWeight: 500,
            background: chronotype ? (mode === "light" ? t.accentText : t.accent) : t.line,
            color: chronotype ? (mode === "light" ? "#FFF" : "#16151C") : t.inkFaint,
            cursor: chronotype ? "pointer" : "default", transition: "background 200ms ease",
          }}
        >
          Start with this curve
        </button>
        <p className="mono" style={{ fontSize: 10.5, color: t.inkFaint, textAlign: "center", marginTop: 16, letterSpacing: "0.06em" }}>
          30 SECONDS · SAVED ON THIS DEVICE
        </p>
      </div>
    </div>
  );
}
