import { useState } from "react";
import { CHRONOTYPES, CURVES } from "../lib/model.js";
import MiniCurve from "./MiniCurve.jsx";
import WatercolorDot from "./WatercolorDot.jsx";

const PILLARS = [
  {
    key: "energy", label: "Energy", color: "#9EB398",
    text: "Check in on how you feel, or let finished tasks teach it — your curve adapts either way.",
  },
  {
    key: "emotion", label: "Emotion", color: "#BD929E",
    text: "Mark today's color in a tap. No writing required.",
  },
  {
    key: "intention", label: "Intention", color: "#C5A578",
    text: "Tasks are grouped by effort — deep, steady, or light — matched to your energy.",
  },
  {
    key: "reflection", label: "Reflection", color: "#9B97B8",
    text: "Write whenever you want. A line or a page, never required.",
  },
];

function Intro({ theme: t, mode, onContinue, onSkip }) {
  return (
    <div style={{ maxWidth: 480, width: "100%" }}>
      <div className="mono" style={{ fontSize: 11, letterSpacing: "0.22em", color: t.accentText, marginBottom: 16 }}>
        TIDELINE
      </div>
      <h1 style={{ fontSize: 26, fontWeight: 500, margin: "0 0 8px", lineHeight: 1.3 }}>
        Life has a rhythm. Find yours.
      </h1>
      <p style={{ fontWeight: 300, color: t.inkSoft, margin: "0 0 28px", fontSize: 15, lineHeight: 1.6 }}>
        A quick look at what's here — thirty seconds, then you're in.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
        {PILLARS.map((p) => (
          <div
            key={p.key}
            style={{
              display: "flex", gap: 14, padding: "14px 16px", borderRadius: 14,
              background: t.surface, border: `1px solid ${t.line}`, boxShadow: t.shadow,
            }}
          >
            <span style={{ flexShrink: 0 }}><WatercolorDot color={p.color} size={22} /></span>
            <div>
              <div className="display-heading" style={{ fontSize: 17, fontWeight: 500, marginBottom: 2 }}>{p.label}</div>
              <div style={{ fontSize: 13, fontWeight: 300, color: t.inkSoft, lineHeight: 1.5 }}>{p.text}</div>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={onContinue}
        style={{
          width: "100%", padding: "13px 0", borderRadius: 12, border: "none",
          fontSize: 15, fontWeight: 500, background: t.accentText, color: mode === "light" ? "#FFFFFF" : t.bg,
        }}
      >
        Continue
      </button>
      <div style={{ textAlign: "center", marginTop: 14 }}>
        <button
          onClick={onSkip}
          style={{ border: "none", background: "transparent", color: t.inkFaint, fontSize: 13 }}
        >
          Skip — everything here is optional, always
        </button>
      </div>
    </div>
  );
}

function ChronotypeStep({ theme: t, mode, onFinish }) {
  const [chronotype, setChronotype] = useState(null);

  return (
    <div style={{ maxWidth: 480, width: "100%" }}>
      <div className="mono" style={{ fontSize: 11, letterSpacing: "0.22em", color: t.accentText, marginBottom: 16 }}>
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
          <div style={{ flex: "0 1 120px", minWidth: 44 }}>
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
      <div style={{ textAlign: "center", marginTop: 14 }}>
        <button
          onClick={() => onFinish(null)}
          style={{ border: "none", background: "transparent", color: t.inkFaint, fontSize: 13 }}
        >
          Skip — I'll figure it out as I go
        </button>
      </div>
      <p className="mono" style={{ fontSize: 10.5, color: t.inkFaint, textAlign: "center", marginTop: 16, letterSpacing: "0.06em" }}>
        30 SECONDS · SAVED ON THIS DEVICE
      </p>
    </div>
  );
}

export default function Onboarding({ theme: t, mode, onFinish }) {
  const [step, setStep] = useState("intro");

  return (
    <div
      style={{
        minHeight: "100vh", background: t.bg, color: t.ink,
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "max(24px, env(safe-area-inset-top)) max(24px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left))",
      }}
    >
      {step === "intro" ? (
        <Intro
          theme={t}
          mode={mode}
          onContinue={() => setStep("chronotype")}
          onSkip={() => onFinish(null)}
        />
      ) : (
        <ChronotypeStep theme={t} mode={mode} onFinish={onFinish} />
      )}
    </div>
  );
}
