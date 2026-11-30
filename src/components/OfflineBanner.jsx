import { useEffect, useState } from "react";

export default function OfflineBanner({ theme: t }) {
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  if (online) return null;

  return (
    <div
      role="status"
      className="soft-in"
      style={{
        marginBottom: 16, padding: "10px 16px", borderRadius: 14,
        background: t.surface, border: `1px solid ${t.line}`,
        fontSize: 13, fontWeight: 300, color: t.inkSoft,
      }}
    >
      You're offline. What you're typing stays right here, but it can't save until you're
      back online — best to keep this tab open rather than closing it in the meantime.
    </div>
  );
}
