// Calm opening screen. Stays up until the app is ready (and at least `minMs`),
// then fades out and unmounts itself via onDone.
import { useEffect, useState } from "react";

export default function Splash({ theme: t, ready, minMs = 1400, onDone }) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setMinElapsed(true), minMs);
    return () => clearTimeout(id);
  }, [minMs]);

  useEffect(() => {
    if (!ready || !minElapsed) return;
    setLeaving(true);
    const id = setTimeout(onDone, 600);
    return () => clearTimeout(id);
  }, [ready, minElapsed, onDone]);

  return (
    <div
      aria-hidden={leaving}
      style={{
        position: "fixed", inset: 0, zIndex: 100, background: t.bg, color: t.ink,
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        opacity: leaving ? 0 : 1, transition: "opacity 560ms ease",
        pointerEvents: leaving ? "none" : "auto",
      }}
    >
      <svg width="120" height="32" viewBox="0 0 120 32" fill="none" style={{ marginBottom: 20 }}>
        <path
          className="splash-wave"
          d="M2 18 C 18 2, 32 2, 46 16 S 74 30, 90 16 S 108 6, 118 14"
          stroke={t.waveTop} strokeWidth="2" strokeLinecap="round" fill="none"
        />
      </svg>
      <div className="mono splash-in" style={{ fontSize: 13, letterSpacing: "0.32em", color: t.accentText, marginBottom: 12 }}>
        TIDELINE
      </div>
      <div className="splash-in" style={{ fontSize: 15, fontWeight: 300, color: t.inkSoft, animationDelay: "200ms" }}>
        Schedule with your energy, not the clock.
      </div>
    </div>
  );
}
