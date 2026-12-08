import { useState } from "react";
import { supabase } from "../lib/supabase.js";
import { nativeAuthRedirectUrl } from "../lib/nativeAuth.js";

export default function AuthScreen({ theme: t, mode }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    const addr = email.trim();
    if (!addr) return;
    setStatus("sending");
    setError("");
    const { error } = await supabase.auth.signInWithOtp({
      email: addr,
      options: { emailRedirectTo: nativeAuthRedirectUrl() },
    });
    if (error) {
      setError(error.message);
      setStatus("error");
    } else {
      setStatus("sent");
    }
  };

  return (
    <div style={{
      minHeight: "100vh", background: t.bg, color: t.ink,
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "max(24px, env(safe-area-inset-top)) max(24px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left))",
    }}>
      <div className="soft-in" style={{ width: "100%", maxWidth: 400 }}>
        <div className="mono" style={{ fontSize: 11, letterSpacing: "0.22em", color: t.accentText, marginBottom: 16 }}>
          TIDELINE
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 500, letterSpacing: "-0.01em", margin: "0 0 10px", lineHeight: 1.3 }}>
          Sign in to keep your rhythm.
        </h1>
        <p style={{ margin: "0 0 28px", fontSize: 15, color: t.inkSoft, fontWeight: 300, lineHeight: 1.6 }}>
          Enter your email and we'll send a link. No password needed.
        </p>

        {status === "sent" ? (
          <div role="status" style={{ padding: "16px 18px", borderRadius: 12, background: t.accentSoft, fontSize: 14, lineHeight: 1.6 }}>
            <span style={{ fontWeight: 500, color: t.accentText }}>Check your inbox.</span>{" "}
            We sent a sign-in link to {email.trim()}. You can close this tab once you've clicked it.
            <div style={{ marginTop: 12 }}>
              <button
                onClick={() => setStatus("idle")}
                style={{ border: "none", background: "transparent", color: t.accentText, fontSize: 13, fontWeight: 500, padding: 0 }}
              >
                Use a different email
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label htmlFor="auth-email" style={{ fontSize: 14, color: t.ink }}>Email address</label>
            <input
              id="auth-email"
              type="email"
              required
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={{
                padding: "12px 14px", borderRadius: 10, fontSize: 15,
                border: `1px solid ${t.line}`, background: t.surface, color: t.ink,
              }}
            />
            <button
              type="submit"
              disabled={status === "sending"}
              style={{
                borderRadius: 10, border: "none", background: mode === "light" ? t.accentText : t.accent,
                color: mode === "light" ? "#FFFFFF" : "#16151C",
                padding: "12px 20px", fontSize: 15, fontWeight: 500,
                opacity: status === "sending" ? 0.6 : 1,
              }}
            >
              {status === "sending" ? "Sending…" : "Email me a sign-in link"}
            </button>
            {status === "error" && (
              <p role="alert" style={{ margin: 0, fontSize: 13, color: t.danger }}>{error}</p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
