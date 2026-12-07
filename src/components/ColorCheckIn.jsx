import { useEffect, useRef, useState } from "react";
import PaletteEditor from "./PaletteEditor.jsx";
import WatercolorDot from "./WatercolorDot.jsx";

export default function ColorCheckIn({ theme: t, mode, palette, todaysGroups, onAdd, onDelete, onSavePaletteEntry }) {
  const [selected, setSelected] = useState([]);
  const [customizing, setCustomizing] = useState(false);
  const [saveStatus, setSaveStatus] = useState("idle"); // idle | saving | saved | error
  const [previewKey, setPreviewKey] = useState(null);
  const saveTimer = useRef(null);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  const toggle = (key) =>
    setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));

  const submit = async () => {
    if (!selected.length || saveStatus === "saving") return;
    setSaveStatus("saving");
    const colors = selected.map((k) => palette.find((c) => c.key === k)).filter(Boolean);
    try {
      await onAdd(colors);
      setSelected([]);
      setSaveStatus("saved");
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => setSaveStatus("idle"), 2200);
    } catch {
      setSaveStatus("error");
    }
  };

  const selectedLabels = selected
    .map((k) => palette.find((c) => c.key === k)?.label)
    .filter(Boolean);
  const previewLabel = previewKey ? palette.find((c) => c.key === previewKey)?.label : null;

  return (
    <section
      className="soft-in"
      style={{
        marginBottom: 16, padding: "16px 18px", borderRadius: 14,
        background: t.surface, border: `1px solid ${t.line}`, boxShadow: t.shadow,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
        <span className="display-heading" style={{ fontSize: 20, fontWeight: 500, color: t.ink }}>What color is today?</span>
        <button
          onClick={() => setCustomizing((c) => !c)}
          style={{ border: "none", background: "transparent", color: t.accentText, fontSize: 13, fontWeight: 500 }}
        >
          {customizing ? "Done" : "Customize"}
        </button>
      </div>

      {todaysGroups.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
          {todaysGroups.map((group) => (
            <div key={group[0].checkin_group_id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div className="watercolor-group">
                {group.map((c) => (
                  <WatercolorDot key={c.id} color={c.hex_snapshot} />
                ))}
              </div>
              <span style={{ fontSize: 13, fontWeight: 400, color: t.inkSoft }}>
                {group.map((c) => c.label_snapshot).join(" + ")}
              </span>
              <button
                onClick={() => onDelete(group[0].checkin_group_id)}
                aria-label={`Remove this check-in (${group.map((c) => c.label_snapshot).join(" + ")})`}
                style={{ border: "none", background: "transparent", color: t.inkFaint, fontSize: 13, padding: "0 4px" }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {customizing ? (
        <PaletteEditor theme={t} mode={mode} palette={palette} onSave={onSavePaletteEntry} />
      ) : (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 10 }}>
            {palette.map((c) => {
              const isSel = selected.includes(c.key);
              return (
                <span key={c.key} style={{ position: "relative", display: "inline-block" }}>
                  <button
                    onClick={() => toggle(c.key)}
                    onMouseEnter={() => setPreviewKey(c.key)}
                    onMouseLeave={() => setPreviewKey((k) => (k === c.key ? null : k))}
                    onFocus={() => setPreviewKey(c.key)}
                    onBlur={() => setPreviewKey((k) => (k === c.key ? null : k))}
                    aria-pressed={isSel}
                    aria-label={`${c.label}${isSel ? ", selected" : ""}`}
                    title={c.label}
                    style={{
                      width: 44, height: 44, padding: 0, borderRadius: 999, background: "transparent",
                      display: "grid", placeItems: "center",
                      border: `3px solid ${isSel ? t.ink : "transparent"}`,
                      boxShadow: isSel ? `0 0 0 1px ${t.line}` : "none",
                      transform: isSel ? "scale(1.08)" : "none",
                      transition: "transform 140ms ease, border-color 140ms ease",
                    }}
                  >
                    <WatercolorDot color={c.hex} size={38} />
                  </button>
                  {isSel && (
                    <span
                      aria-hidden="true"
                      style={{
                        position: "absolute", bottom: -2, right: -2, width: 18, height: 18,
                        borderRadius: 999, background: t.ink, color: t.bg,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 11, lineHeight: 1, border: `1.5px solid ${t.surface}`,
                      }}
                    >
                      ✓
                    </span>
                  )}
                </span>
              );
            })}
          </div>

          <p
            aria-live="polite"
            style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 400, color: t.inkSoft, minHeight: 18 }}
          >
            {selectedLabels.length > 0 ? selectedLabels.join(" + ") : previewLabel || ""}
          </p>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              onClick={submit}
              disabled={!selected.length || saveStatus === "saving"}
              style={{
                border: "none", borderRadius: 10, background: mode === "light" ? t.accentText : t.accent,
                color: mode === "light" ? "#FFFFFF" : "#16151C",
                padding: "9px 18px", fontSize: 13.5, fontWeight: 500,
                opacity: selected.length ? 1 : 0.5,
              }}
            >
              {saveStatus === "saving" ? "Saving…" : "Save check-in"}
            </button>
            <span className="mono" aria-live="polite" style={{ fontSize: 11, letterSpacing: "0.04em", color: saveStatus === "error" ? t.danger : t.inkFaint }}>
              {saveStatus === "saved" ? "Saved ✓" : saveStatus === "error" ? "Couldn't save — try again" : ""}
            </span>
          </div>
        </>
      )}
    </section>
  );
}
