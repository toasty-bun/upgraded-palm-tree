import { useState } from "react";
import PaletteEditor from "./PaletteEditor.jsx";

export default function ColorCheckIn({ theme: t, mode, palette, todaysGroups, onAdd, onDelete, onSavePaletteEntry }) {
  const [selected, setSelected] = useState([]);
  const [customizing, setCustomizing] = useState(false);
  const [saving, setSaving] = useState(false);

  const toggle = (key) =>
    setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));

  const submit = async () => {
    if (!selected.length || saving) return;
    setSaving(true);
    const colors = selected.map((k) => palette.find((c) => c.key === k)).filter(Boolean);
    await onAdd(colors);
    setSelected([]);
    setSaving(false);
  };

  const selectedLabels = selected
    .map((k) => palette.find((c) => c.key === k)?.label)
    .filter(Boolean);

  return (
    <section
      className="soft-in"
      style={{
        marginBottom: 16, padding: "16px 18px", borderRadius: 14,
        background: t.surface, border: `1px solid ${t.line}`, boxShadow: t.shadow,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
        <span style={{ fontSize: 14, fontWeight: 500, color: t.ink }}>What color is today?</span>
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
              <div style={{ display: "flex", borderRadius: 999, overflow: "hidden", border: `1px solid ${t.line}` }}>
                {group.map((c) => (
                  <span key={c.id} style={{ width: 16, height: 16, background: c.hex_snapshot }} />
                ))}
              </div>
              <span style={{ fontSize: 13, fontWeight: 300, color: t.inkSoft }}>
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
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: selected.length ? 10 : 14 }}>
            {palette.map((c) => {
              const isSel = selected.includes(c.key);
              return (
                <button
                  key={c.key}
                  onClick={() => toggle(c.key)}
                  aria-pressed={isSel}
                  aria-label={`${c.label}${isSel ? ", selected" : ""}`}
                  title={c.label}
                  style={{
                    width: 38, height: 38, borderRadius: 999, background: c.hex,
                    border: `3px solid ${isSel ? t.ink : "transparent"}`,
                    boxShadow: isSel ? `0 0 0 1px ${t.line}` : "none",
                    transform: isSel ? "scale(1.08)" : "none",
                    transition: "transform 140ms ease, border-color 140ms ease",
                  }}
                />
              );
            })}
          </div>

          {selectedLabels.length > 0 && (
            <p style={{ margin: "0 0 12px", fontSize: 13, fontWeight: 300, color: t.inkSoft }}>
              {selectedLabels.join(" + ")}
            </p>
          )}

          <button
            onClick={submit}
            disabled={!selected.length || saving}
            style={{
              border: "none", borderRadius: 10, background: mode === "light" ? t.accentText : t.accent,
              color: mode === "light" ? "#FFFFFF" : "#16151C",
              padding: "9px 18px", fontSize: 13.5, fontWeight: 500,
              opacity: selected.length ? 1 : 0.5,
            }}
          >
            {saving ? "Saving…" : "Save check-in"}
          </button>
        </>
      )}
    </section>
  );
}
