import { useEffect, useState } from "react";
import blankSplash from "../assets/splash-watercolor.webp";
import logoSplash from "../assets/splash-watercolor-logo.webp";

export default function Splash({ theme: t, ready, minMs = 1400, onDone }) {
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
    <div className="splash-screen" aria-hidden={leaving} data-leaving={leaving} style={{ backgroundColor: t.bg }}>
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
