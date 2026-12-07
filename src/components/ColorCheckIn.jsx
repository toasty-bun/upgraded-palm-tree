import { useEffect, useRef, useState } from "react";
import { DEFAULT_PALETTE } from "../lib/emotion.js";
import PaletteEditor from "./PaletteEditor.jsx";
import WatercolorDot from "./WatercolorDot.jsx";

const BUILT_IN_KEYS = new Set(DEFAULT_PALETTE.map(({ key }) => key));

export default function ColorCheckIn({
  theme: t, mode, palette, todaysGroups, onAdd, onDelete, onSavePaletteEntry,
  customizing, onToggleCustomize,
}) {
  const [selected, setSelected] = useState([]);
  const [saveStatus, setSaveStatus] = useState("idle");
  const saveTimer = useRef(null);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  const selectedColors = selected.map((key) => palette.find((color) => color.key === key)).filter(Boolean);

  const firstCustom = palette.findIndex(({ key }) => !BUILT_IN_KEYS.has(key));
  const choices = [...palette];
  choices.splice(firstCustom === -1 ? choices.length : firstCustom, 0, null);

  const toggle = (key) => {
    setSelected((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]);
  };

  const submit = async () => {
    if (!selectedColors.length || saveStatus === "saving") return;
    setSaveStatus("saving");
    try {
      await onAdd(selectedColors);
      setSelected([]);
      setSaveStatus("saved");
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => setSaveStatus("idle"), 2200);
    } catch {
      setSaveStatus("error");
    }
  };

  return (
    <section className="emotion-checkin" aria-labelledby="emotion-heading">
      <h1 id="emotion-heading">How are you <em>feeling today?</em></h1>
      <div className="emotion-intro">
        <p>You don't have to find the right words.</p>
        <button id="customize-palette" className="journal-text-button" aria-expanded={Boolean(customizing)} onClick={onToggleCustomize}>
          {customizing ? "Done" : "Customize"}
        </button>
      </div>

      {todaysGroups.length > 0 && (
        <div className="today-saved-colors">
          {todaysGroups.map((group) => {
            const label = group.map((color) => color.label_snapshot).join(" + ");
            return (
              <div key={group[0].checkin_group_id}>
                <div className="watercolor-group">
                  {group.map((color) => <WatercolorDot key={color.id} color={color.hex_snapshot} />)}
                </div>
                <span>{label}</span>
                <button className="journal-text-button" onClick={() => onDelete(group[0].checkin_group_id)} aria-label={`Remove this check-in (${label})`}>✕</button>
              </div>
            );
          })}
        </div>
      )}

      {customizing ? (
        <PaletteEditor theme={t} mode={mode} palette={palette} onSave={onSavePaletteEntry} />
      ) : (
        <>
          <div className="emotion-grid">
            {choices.map((color) => {
              if (!color) {
                return (
                  <button key="choose-color" className="emotion-choice" type="button" onClick={() => {
                    onToggleCustomize();
                    requestAnimationFrame(() => document.getElementById("new-palette-label")?.focus());
                  }}>
                    <span className="emotion-art emotion-add" aria-hidden="true">+</span>
                    <span>Choose your own color</span>
                  </button>
                );
              }
              const pressed = selected.includes(color.key);
              return (
                <button key={color.key} type="button" className="emotion-choice" onClick={() => toggle(color.key)}
                  aria-pressed={pressed} disabled={saveStatus === "saving"}>
                  <span className="emotion-art">
                    <WatercolorDot color={color.hex} size={88} />
                    {pressed && <span className="emotion-checkmark" aria-hidden="true">✓</span>}
                  </span>
                  <span>{color.label}</span>
                </button>
              );
            })}
          </div>

          <div className="save-actions">
            <button className="journal-button" type="button" onClick={submit} disabled={!selectedColors.length || saveStatus === "saving"}>
              {saveStatus === "saving" ? "Saving…" : "Save check-in"}
            </button>
            <span className="save-feedback" role="status" data-error={saveStatus === "error"}>
              {saveStatus === "saved" ? "Saved ✓" : saveStatus === "error" ? "Couldn't save — try again" : ""}
            </span>
          </div>
        </>
      )}
    </section>
  );
}
