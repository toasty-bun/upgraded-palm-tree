import { useEffect, useRef, useState } from "react";
import { formatEntryTime } from "../lib/journal.js";
import WatercolorDot from "./WatercolorDot.jsx";

const SAVE_DELAY_MS = 700;

export default function JournalEntry({
  theme: t, entry, dayGroups = [],
  onCreate, onUpdate, onDelete, onDiscardDraft, onCreated, onDirtyChange, autoFocus,
}) {
  const [id, setId] = useState(entry?.id ?? null);
  const [body, setBody] = useState(entry?.body ?? "");
  const [linkedGroupId, setLinkedGroupId] = useState(entry?.color_checkin_group_id ?? null);
  const [status, setStatus] = useState("idle"); // idle | saving | saved | error
  const timer = useRef(null);
  const lastAttempt = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const performSave = async (nextBody, nextLinkedGroupId) => {
    lastAttempt.current = { body: nextBody, linkedGroupId: nextLinkedGroupId };
    try {
      if (id == null) {
        if (!nextBody.trim()) { onDirtyChange?.(false); return; }
        setStatus("saving");
        const row = await onCreate(nextBody, nextLinkedGroupId);
        setId(row.id);
        onCreated?.(row);
        setStatus("saved");
      } else {
        setStatus("saving");
        await onUpdate(id, { body: nextBody, color_checkin_group_id: nextLinkedGroupId });
        setStatus("saved");
      }
    } catch {
      setStatus("error");
    } finally {
      onDirtyChange?.(false);
    }
  };

  const scheduleSave = (nextBody, nextLinkedGroupId) => {
    clearTimeout(timer.current);
    onDirtyChange?.(true);
    timer.current = setTimeout(() => performSave(nextBody, nextLinkedGroupId), SAVE_DELAY_MS);
  };

  const retry = () => {
    if (!lastAttempt.current) return;
    onDirtyChange?.(true);
    performSave(lastAttempt.current.body, lastAttempt.current.linkedGroupId);
  };

  const handleChange = (e) => {
    const next = e.target.value;
    setBody(next);
    scheduleSave(next, linkedGroupId);
  };

  const toggleLink = (groupId) => {
    const next = linkedGroupId === groupId ? null : groupId;
    setLinkedGroupId(next);
    if (id != null) {
      setStatus("saving");
      onUpdate(id, { color_checkin_group_id: next })
        .then(() => setStatus("saved"))
        .catch(() => setStatus("error"));
    }
  };

  const remove = async () => {
    clearTimeout(timer.current);
    if (id != null) {
      await onDelete(id);
    } else {
      onDiscardDraft?.();
    }
  };

  const statusLabel =
    status === "saving" ? "Saving…"
    : status === "saved" ? "Saved"
    : status === "error" ? "Unable to save — retry"
    : entry?.created_at ? formatEntryTime(entry.created_at)
    : "";

  return (
    <div className="journal-card" style={{ background: t.surface, border: `1px solid ${t.line}`, boxShadow: t.shadow }}>
      {dayGroups.length > 0 && (
        <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
          {dayGroups.map((group) => {
            const gid = group[0].checkin_group_id;
            const active = linkedGroupId === gid;
            const label = group.map((c) => c.label_snapshot).join(" + ");
            return (
              <button
                key={gid}
                onClick={() => toggleLink(gid)}
                aria-pressed={active}
                aria-label={`${active ? "Linked to" : "Link entry to"} ${label}`}
                title={label}
                style={{
                  display: "flex", flexWrap: "wrap", gap: 2, maxWidth: "100%", borderRadius: 12, padding: 3, background: "transparent",
                  border: `2px solid ${active ? t.ink : "transparent"}`,
                  boxShadow: active ? `0 0 0 1px ${t.line}` : "none",
                }}
              >
                {group.map((c) => (
                  <WatercolorDot key={c.id} color={c.hex_snapshot} size={14} />
                ))}
              </button>
            );
          })}
        </div>
      )}

      <textarea
        className="journal-writing"
        value={body}
        onChange={handleChange}
        autoFocus={autoFocus}
        placeholder="Whatever is on your mind…"
        aria-label="Journal entry"
        rows={4}
        style={{
          width: "100%", resize: "vertical", padding: "12px 14px", borderRadius: 12,
          border: `1px solid ${t.line}`, background: t.bg, color: t.ink,
        }}
      />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
        {status === "error" ? (
          <button
            onClick={retry}
            className="mono"
            style={{
              border: "none", background: "transparent", color: t.danger,
              fontSize: 10, letterSpacing: "0.06em", padding: 0, textDecoration: "underline",
            }}
          >
            {statusLabel}
          </button>
        ) : (
          <span className="mono" style={{ fontSize: 10, letterSpacing: "0.06em", color: t.inkFaint }}>
            {statusLabel}
          </span>
        )}
        {id != null && (
          <button
            onClick={remove}
            aria-label="Delete this entry"
            style={{ border: "none", background: "transparent", color: t.inkFaint, fontSize: 12.5, padding: "2px 4px" }}
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}
