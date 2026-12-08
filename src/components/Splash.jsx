import { useEffect, useState } from "react";
import blankSplash from "../assets/splash-watercolor.webp";
import logoSplash from "../assets/splash-watercolor-logo.webp";

export default function Splash({ theme: t, web, ready, minMs = 1400, onDone }) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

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
    <div className="splash-screen" aria-hidden={leaving} data-leaving={leaving}
      data-layout={web ? "web" : "native"} style={{ "--splash-background": t.bg }}>
      {web && (
        <div className="splash-web-brand">
          <div className="splash-web-wordmark">Tideline</div>
          <svg viewBox="0 0 240 34" width="240" height="34" aria-hidden="true" fill="none">
            <path d="M2 12C49-8 65 23 119 13S183 7 202 12 224 17 238 10" stroke="#8a9c80" />
            <path d="M2 20C49 0 65 31 119 21S183 15 202 20 224 25 238 18" stroke="#a497b3" />
            <path d="M2 28C49 8 65 39 119 29S183 23 202 28 224 33 238 26" stroke="#c7a46e" />
          </svg>
          <p>Life has a rhythm. Find yours.</p>
        </div>
      )}
      <img className="splash-art" src={blankSplash} alt="" fetchPriority="high" />
      {logoFailed ? (
        <p className="display-heading splash-fallback" style={{ background: t.surface, color: t.ink }}>
          Tideline<br />Life has a rhythm. Find yours.
        </p>
      ) : (
        <img
          className={`splash-art splash-logo${logoLoaded ? " splash-logo-ready" : ""}`}
          src={logoSplash}
          alt="Tideline. Life has a rhythm. Find yours."
          fetchPriority="high"
          onLoad={() => setLogoLoaded(true)}
          onError={() => setLogoFailed(true)}
        />
      )}
    </div>
  );
}
