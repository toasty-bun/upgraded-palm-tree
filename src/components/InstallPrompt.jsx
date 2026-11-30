import { useEffect, useState } from "react";

const DISMISS_KEY = "tideline-install-dismissed";

function isStandalone() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
}

export default function InstallPrompt({ theme: t, mode }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === "1");
  const [installed, setInstalled] = useState(isStandalone);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  const install = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  if (installed || dismissed) return null;
  if (!deferredPrompt && !isIos()) return null;

  return (
    <div
      className="soft-in"
      style={{
        marginBottom: 16, padding: "12px 16px", borderRadius: 14,
        background: t.surface, border: `1px solid ${t.line}`, boxShadow: t.shadow,
        display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
      }}
    >
      <span style={{ fontSize: 13, fontWeight: 300, color: t.ink, flex: "1 1 220px" }}>
        {deferredPrompt
          ? "Install Tideline for quicker, full-screen access."
          : "Install Tideline: tap Share, then \"Add to Home Screen.\""}
      </span>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {deferredPrompt && (
          <button
            onClick={install}
            style={{
              border: "none", borderRadius: 999, background: mode === "light" ? t.accentText : t.accent,
              color: mode === "light" ? "#FFFFFF" : "#16151C",
              padding: "6px 16px", fontSize: 13, fontWeight: 500,
            }}
          >
            Install
          </button>
        )}
        <button
          onClick={dismiss}
          aria-label="Dismiss install suggestion"
          style={{ border: "none", background: "transparent", color: t.inkFaint, fontSize: 14, padding: "0 4px" }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
