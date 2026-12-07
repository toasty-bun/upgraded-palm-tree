// Calm opening screen. Stays up until the app is ready (and at least `minMs`),
// then fades out and unmounts itself via onDone.
import { useEffect, useState } from "react";

// Brand-motif colors are fixed across both themes (same hexes the emotional
// color palette uses for sage/lavender/gold), independent of the functional
// UI theme in lib/theme.js.
const MOTIF = { sage: "#9EB398", lavender: "#9B97B8", gold: "#C5A578" };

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
        pointerEvents: leaving ? "none" : "auto", textAlign: "center",
        padding: "max(24px, env(safe-area-inset-top)) max(24px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left))",
      }}
    >
      <svg width="120" height="36" viewBox="0 0 120 36" fill="none" style={{ marginBottom: 22 }}>
        <path
          className="splash-wave"
          d="M2 20 C 18 4, 32 4, 46 18 S 74 32, 90 18 S 108 8, 118 16"
          stroke={MOTIF.sage} strokeWidth="2" strokeLinecap="round" fill="none"
        />
        <path
          className="splash-wave"
          style={{ animationDelay: "150ms" }}
          d="M2 14 C 18 26, 32 26, 46 12 S 74 2, 90 12 S 108 22, 118 18"
          stroke={MOTIF.lavender} strokeWidth="2" strokeLinecap="round" fill="none"
        />
        <path
          className="splash-wave"
          style={{ animationDelay: "300ms" }}
          d="M2 24 C 18 16, 32 16, 46 22 S 74 30, 90 22 S 108 14, 118 20"
          stroke={MOTIF.gold} strokeWidth="2" strokeLinecap="round" fill="none"
        />
      </svg>

      <div className="mono splash-in" style={{ fontSize: 13, letterSpacing: "0.32em", color: t.accentText, marginBottom: 14 }}>
        TIDELINE
      </div>
      <div className="display-heading splash-in" style={{ fontSize: 25, fontWeight: 500, color: t.ink, animationDelay: "150ms", marginBottom: 8, lineHeight: 1.3 }}>
        Life has a rhythm. Find yours.
      </div>
      <div className="splash-in" style={{ fontSize: 14, fontWeight: 300, color: t.inkSoft, animationDelay: "250ms", maxWidth: 320, lineHeight: 1.55, marginBottom: 14 }}>
        A quiet space to understand your energy, explore your emotions, and move through your days at your own pace.
      </div>
      <div className="mono splash-in" style={{ fontSize: 10, letterSpacing: "0.14em", color: t.inkFaint, animationDelay: "350ms" }}>
        ENERGY · EMOTION · INTENTION · REFLECTION
      </div>
    </div>
  );
}
