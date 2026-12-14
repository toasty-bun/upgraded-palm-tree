// Shown when the saved state couldn't be loaded (weak connection, timeout,
// brief Supabase outage). The app doesn't save anything while this is up, so
// the user's real data stays as it was until a load succeeds.
export default function LoadErrorScreen({ theme: t, mode, retrying, onRetry, onSignOut }) {
  return (
    <div style={{
      minHeight: "100vh", background: t.bg, color: t.ink,
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "max(24px, env(safe-area-inset-top)) max(24px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left))",
    }}>
      <div className="soft-in" role="alert" style={{ width: "100%", maxWidth: 400 }}>
        <div className="mono" style={{ fontSize: 11, letterSpacing: "0.22em", color: t.accentText, marginBottom: 16 }}>
          TIDELINE
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 500, letterSpacing: "-0.01em", margin: "0 0 12px", lineHeight: 1.3 }}>
          Couldn't load your rhythm.
        </h1>
        <p style={{ margin: "0 0 24px", fontSize: 15, lineHeight: 1.6, color: t.inkSoft }}>
          Your saved data hasn't been touched. Check your connection and try again.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            style={{
              borderRadius: 10, border: "none", background: mode === "light" ? t.accentText : t.accent,
              color: mode === "light" ? "#FFFFFF" : "#16151C",
              padding: "12px 20px", fontSize: 15, fontWeight: 500,
              opacity: retrying ? 0.6 : 1,
            }}
          >
            {retrying ? "Trying again…" : "Try again"}
          </button>
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              style={{ border: "none", background: "transparent", color: t.accentText, fontSize: 13, fontWeight: 500, padding: 0 }}
            >
              Sign out
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
