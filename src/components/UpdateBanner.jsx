// Registers the service worker ourselves (injectRegister: null in
// vite.config.js) so a new version waits for an explicit "Refresh" from the
// user instead of silently swapping the app out from under an open session.
import { useRegisterSW } from "virtual:pwa-register/react";

export default function UpdateBanner({ theme: t }) {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div
      className="soft-in"
      style={{
        marginBottom: 16, padding: "12px 16px", borderRadius: 14,
        background: t.accentSoft, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
      }}
    >
      <span style={{ fontSize: 13, fontWeight: 300, color: t.ink, flex: "1 1 220px" }}>
        A new version of Tideline is ready.
      </span>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <button
          onClick={() => updateServiceWorker(true)}
          style={{ border: "none", background: "transparent", color: t.accentText, fontSize: 13, fontWeight: 500 }}
        >
          Refresh
        </button>
        <button
          onClick={() => setNeedRefresh(false)}
          aria-label="Dismiss update notice"
          style={{ border: "none", background: "transparent", color: t.inkFaint, fontSize: 14, padding: "0 4px" }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
