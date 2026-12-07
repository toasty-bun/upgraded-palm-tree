import { useEffect, useRef, useState } from "react";

export default function PrivacyPanel({ theme: t, mode, onClose, onExport, onDeleteAll, onDeleteAccount }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmingAccount, setConfirmingAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [accountError, setAccountError] = useState("");
  const dialogRef = useRef(null);
  const previouslyFocused = useRef(null);

  // Move focus into the dialog on open, trap Tab within it while open, and
  // restore focus to whatever triggered it on close — a modal dialog should
  // do all three, not just intercept Escape.
  useEffect(() => {
    previouslyFocused.current = document.activeElement;
    const focusables = () =>
      [...dialogRef.current.querySelectorAll("button, [href], input, select, textarea")]
        .filter((el) => !el.disabled && el.offsetParent !== null);

    focusables()[0]?.focus();

    const onKey = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previouslyFocused.current?.focus?.();
    };
  }, [onClose]);

  const handleDelete = async () => {
    setDeleting(true);
    await onDeleteAll();
    setDeleting(false);
    onClose();
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    setAccountError("");
    try {
      await onDeleteAccount();
      onClose();
    } catch (err) {
      setAccountError(err?.message || "Couldn't delete your account. Please try again.");
      setDeletingAccount(false);
    }
  };

  return (
    <div
      role="presentation"
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 200, background: "rgba(20,19,24,0.4)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "max(24px, env(safe-area-inset-top)) max(24px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left))",
      }}
    >
      <div
        ref={dialogRef}
        className="privacy-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Privacy and your data"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: t.surface, borderRadius: 16, padding: "28px 24px", maxWidth: 420,
          width: "100%", boxShadow: t.shadow, border: `1px solid ${t.line}`,
        }}
      >
        <h2 style={{ fontSize: 18, fontWeight: 500, margin: "0 0 12px", color: t.ink }}>
          Privacy & your data
        </h2>
        <p style={{ fontSize: 13.5, fontWeight: 300, color: t.inkSoft, lineHeight: 1.6, margin: "0 0 10px" }}>
          Your energy curve, tasks, color check-ins, and journal entries are private to your
          account and are never used for advertising or AI analysis. Your journal is never
          written to logs.
        </p>
        <a
          href="/privacy.html"
          target="_blank"
          rel="noreferrer"
          style={{ display: "inline-block", fontSize: 12.5, color: t.accentText, marginBottom: 24 }}
        >
          Read the full privacy policy →
        </a>

        <button
          onClick={onExport}
          style={{
            display: "block", width: "100%", marginBottom: 12, padding: "11px 0", borderRadius: 10,
            border: `1px solid ${t.line}`, background: "transparent", color: t.ink, fontSize: 14, fontWeight: 500,
          }}
        >
          Export everything
        </button>

        {!confirming ? (
          <button
            onClick={() => setConfirming(true)}
            style={{
              display: "block", width: "100%", padding: "11px 0", borderRadius: 10,
              border: "none", background: "transparent", color: t.danger, fontSize: 13.5,
            }}
          >
            Delete all my data
          </button>
        ) : (
          <div style={{ padding: "14px 16px", borderRadius: 10, background: t.accentSoft }}>
            <p style={{ margin: "0 0 12px", fontSize: 13, color: t.ink, lineHeight: 1.5 }}>
              This permanently deletes your energy curve, tasks, color check-ins, and journal
              entries. This can't be undone.
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={handleDelete}
                disabled={deleting}
                style={{
                  flex: 1, padding: "9px 0", borderRadius: 8, border: "none",
                  background: t.danger, color: mode === "light" ? "#FFFFFF" : "#16151C",
                  fontSize: 13, fontWeight: 500, opacity: deleting ? 0.7 : 1,
                }}
              >
                {deleting ? "Deleting…" : "Yes, delete everything"}
              </button>
              <button
                onClick={() => setConfirming(false)}
                style={{
                  flex: 1, padding: "9px 0", borderRadius: 8, border: `1px solid ${t.line}`,
                  background: "transparent", color: t.inkSoft, fontSize: 13,
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {onDeleteAccount && (
          <div style={{ marginTop: 20, paddingTop: 20, borderTop: `1px solid ${t.line}` }}>
            <p className="mono" style={{ fontSize: 10.5, letterSpacing: "0.12em", color: t.inkFaint, margin: "0 0 10px" }}>
              ACCOUNT
            </p>
            {!confirmingAccount ? (
              <button
                onClick={() => setConfirmingAccount(true)}
                style={{
                  display: "block", width: "100%", padding: "11px 0", borderRadius: 10,
                  border: `1px solid ${t.danger}`, background: "transparent", color: t.danger, fontSize: 13.5, fontWeight: 500,
                }}
              >
                Delete my account
              </button>
            ) : (
              <div style={{ padding: "14px 16px", borderRadius: 10, background: t.accentSoft }}>
                <p style={{ margin: "0 0 12px", fontSize: 13, color: t.ink, lineHeight: 1.5 }}>
                  This permanently deletes your account and everything in it — your energy
                  curve, tasks, color check-ins, and journal entries. Unlike "Delete all my
                  data," you won't be able to sign back in with this email afterward. This
                  can't be undone.
                </p>
                {accountError && (
                  <p style={{ margin: "0 0 12px", fontSize: 12.5, color: t.danger }}>{accountError}</p>
                )}
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={handleDeleteAccount}
                    disabled={deletingAccount}
                    style={{
                      flex: 1, padding: "9px 0", borderRadius: 8, border: "none",
                      background: t.danger, color: mode === "light" ? "#FFFFFF" : "#16151C",
                      fontSize: 13, fontWeight: 500, opacity: deletingAccount ? 0.7 : 1,
                    }}
                  >
                    {deletingAccount ? "Deleting…" : "Yes, delete my account"}
                  </button>
                  <button
                    onClick={() => { setConfirmingAccount(false); setAccountError(""); }}
                    disabled={deletingAccount}
                    style={{
                      flex: 1, padding: "9px 0", borderRadius: 8, border: `1px solid ${t.line}`,
                      background: "transparent", color: t.inkSoft, fontSize: 13,
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <button
          onClick={onClose}
          style={{ marginTop: 20, border: "none", background: "transparent", color: t.inkFaint, fontSize: 12.5 }}
        >
          Close
        </button>
      </div>
    </div>
  );
}
