import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, localDateKey } from "../lib/emotion.js";
import { exportJournalText } from "../lib/journal.js";
import JournalEntry from "./JournalEntry.jsx";

export default function JournalView({
  theme: t, entries, checkins, selectedDate, onChangeDate,
  onCreateEntry, onUpdateEntry, onDeleteEntry,
}) {
  const dayEntries = useMemo(
    () => entries
      .filter((e) => e.local_date === selectedDate)
      .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [entries, selectedDate]
  );

  const dayGroups = useMemo(() => {
    const rows = checkins.filter((c) => c.local_date === selectedDate);
    const map = new Map();
    for (const r of rows) {
      if (!map.has(r.checkin_group_id)) map.set(r.checkin_group_id, []);
      map.get(r.checkin_group_id).push(r);
    }
    return [...map.values()];
  }, [checkins, selectedDate]);

  const [showDraft, setShowDraft] = useState(dayEntries.length === 0);
  useEffect(() => {
    setShowDraft(entries.filter((e) => e.local_date === selectedDate).length === 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  // A saved draft becomes one of the regular entries below; deleting a day's
  // last remaining entry brings back a fresh blank one.
  const handleDraftSaved = () => setShowDraft(false);
  const handleDeleteEntry = async (id) => {
    await onDeleteEntry(id);
    if (dayEntries.length <= 1) setShowDraft(true);
  };

  // Protect against closing/reloading the tab while an autosave is pending.
  const dirtyCount = useRef(0);
  useEffect(() => () => window.removeEventListener("beforeunload", beforeUnloadHandler), []);
  const handleDirtyChange = (isDirty) => {
    dirtyCount.current += isDirty ? 1 : -1;
    if (dirtyCount.current > 0) window.addEventListener("beforeunload", beforeUnloadHandler);
    else window.removeEventListener("beforeunload", beforeUnloadHandler);
  };

  const todayKey = localDateKey();
  const isToday = selectedDate === todayKey;
  const dateLabel = new Date(`${selectedDate}T00:00:00`).toDateString();

  const exportAll = () => {
    const text = exportJournalText(entries);
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tideline-journal.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
        <button onClick={() => onChangeDate(addDays(selectedDate, -1))} aria-label="Previous day" style={navBtnStyle(t)}>‹</button>
        <div style={{ textAlign: "center" }}>
          <span className="mono" style={{ fontSize: 12, letterSpacing: "0.1em", color: t.inkSoft }}>
            {dateLabel.toUpperCase()}
          </span>
          <div style={{ height: 18 }}>
            {!isToday && (
              <button
                onClick={() => onChangeDate(todayKey)}
                style={{ border: "none", background: "transparent", color: t.accentText, fontSize: 12, fontWeight: 500 }}
              >
                Jump to today
              </button>
            )}
          </div>
        </div>
        <button onClick={() => onChangeDate(addDays(selectedDate, 1))} aria-label="Next day" style={navBtnStyle(t)}>›</button>
      </div>

      <p style={{ textAlign: "center", fontSize: 12.5, fontWeight: 300, color: t.inkFaint, margin: "0 0 20px" }}>
        A little space for yourself. Your entries are private to your account and are never used
        for advertising or AI analysis.
      </p>

      {dayGroups.length > 0 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
          {dayGroups.map((group) => (
            <div
              key={group[0].checkin_group_id}
              title={group.map((c) => c.label_snapshot).join(" + ")}
              style={{ display: "flex", borderRadius: 999, overflow: "hidden", border: `1px solid ${t.line}` }}
            >
              {group.map((c) => (
                <span key={c.id} style={{ width: 14, height: 14, background: c.hex_snapshot }} />
              ))}
            </div>
          ))}
        </div>
      )}

      {dayEntries.map((entry) => (
        <JournalEntry
          key={entry.id}
          theme={t}
          entry={entry}
          dayGroups={dayGroups}
          onCreate={onCreateEntry}
          onUpdate={onUpdateEntry}
          onDelete={handleDeleteEntry}
          onDirtyChange={handleDirtyChange}
        />
      ))}

      {showDraft && (
        <JournalEntry
          key={`draft-${selectedDate}-${dayEntries.length}`}
          theme={t}
          entry={null}
          dayGroups={dayGroups}
          onCreate={(body, groupId) => onCreateEntry(selectedDate, body, groupId)}
          onCreated={handleDraftSaved}
          onUpdate={onUpdateEntry}
          onDelete={handleDeleteEntry}
          onDiscardDraft={() => setShowDraft(false)}
          onDirtyChange={handleDirtyChange}
          autoFocus={dayEntries.length === 0}
        />
      )}

      {!showDraft && (
        <button
          onClick={() => setShowDraft(true)}
          style={{
            border: `1px solid ${t.line}`, background: "transparent", color: t.accentText,
            borderRadius: 10, padding: "8px 16px", fontSize: 13, fontWeight: 500,
          }}
        >
          + Write another entry
        </button>
      )}

      <div style={{ marginTop: 28, textAlign: "center" }}>
        <button onClick={exportAll} style={{ border: "none", background: "transparent", color: t.inkFaint, fontSize: 12 }}>
          Export your journal
        </button>
      </div>
    </section>
  );
}

function beforeUnloadHandler(e) {
  e.preventDefault();
  e.returnValue = "";
}

function navBtnStyle(t) {
  return {
    border: `1px solid ${t.line}`, background: t.surface, color: t.inkSoft,
    borderRadius: 999, width: 32, height: 32,
  };
}
