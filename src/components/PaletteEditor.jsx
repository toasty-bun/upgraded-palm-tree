import { useState } from "react";
import WatercolorDot from "./WatercolorDot.jsx";

function PaletteRow({ color, theme: t, onSave }) {
  const [label, setLabel] = useState(color.label);
  const [hex, setHex] = useState(color.hex);

  const commit = () => {
    if (label.trim() && (label !== color.label || hex !== color.hex)) {
      onSave({ color_key: color.key, label: label.trim(), hex, archived: false });
    }
  };

  const archive = () => onSave({ color_key: color.key, label: color.label, hex: color.hex, archived: true });

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0" }}>
      <input
        type="color"
        value={hex}
        onChange={(e) => setHex(e.target.value)}
        onBlur={commit}
        aria-label={`Swatch color for ${color.label}`}
        style={{ width: 32, height: 32, border: "none", borderRadius: 8, padding: 0, background: "none" }}
      />
      <WatercolorDot color={hex} size={18} />
      <input
        type="text"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        onBlur={commit}
        aria-label={`Name for this color (currently ${color.label})`}
        style={{
          flex: 1, minWidth: 0, padding: "8px 10px", borderRadius: 8, fontSize: 14,
          border: `1px solid ${t.line}`, background: t.surface, color: t.ink,
        }}
      />
      <button
        onClick={archive}
        aria-label={`Remove ${color.label} from your palette`}
        style={{ border: "none", background: "transparent", color: t.inkFaint, fontSize: 12.5, padding: "4px 6px" }}
      >
        Archive
      </button>
    </div>
  );
}

export default function PaletteEditor({ theme: t, mode, palette, onSave }) {
  const [newLabel, setNewLabel] = useState("");
  const [newHex, setNewHex] = useState("#9EB398");

  const addCustom = async () => {
    const label = newLabel.trim();
    if (!label) return;
    await onSave({ color_key: `custom-${crypto.randomUUID()}`, label, hex: newHex, archived: false });
    setNewLabel("");
  };

  return (
    <div>
      <p style={{ margin: "0 0 12px", fontSize: 12.5, fontWeight: 300, color: t.inkSoft, lineHeight: 1.5 }}>
        Rename, recolor, or archive any swatch — past check-ins keep the color and name they had when you recorded them.
      </p>

      {palette.map((c) => (
        <PaletteRow key={c.key} color={c} theme={t} onSave={onSave} />
      ))}

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, paddingTop: 12, borderTop: `1px solid ${t.line}` }}>
        <input
          type="color"
          value={newHex}
          onChange={(e) => setNewHex(e.target.value)}
          aria-label="Color for a new swatch"
          style={{ width: 32, height: 32, border: "none", borderRadius: 8, padding: 0, background: "none" }}
        />
        <WatercolorDot color={newHex} size={18} />
        <input
          type="text"
          id="new-palette-label"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addCustom()}
          placeholder="Name a new color…"
          aria-label="Name for a new swatch"
          style={{
            flex: 1, minWidth: 0, padding: "8px 10px", borderRadius: 8, fontSize: 14,
            border: `1px solid ${t.line}`, background: t.surface, color: t.ink,
          }}
        />
        <button
          onClick={addCustom}
          disabled={!newLabel.trim()}
          style={{
            border: "none", borderRadius: 8, background: t.accentText,
            color: mode === "light" ? "#FFFFFF" : "#16151C",
            padding: "8px 14px", fontSize: 13, fontWeight: 500, opacity: newLabel.trim() ? 1 : 0.5,
          }}
        >
          Add
        </button>
      </div>
    </div>
  );
}
