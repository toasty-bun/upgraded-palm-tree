import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, localDateKey } from "../lib/emotion.js";
import { exportJournalText } from "../lib/journal.js";
import JournalEntry from "./JournalEntry.jsx";
import JournalReflection from "./JournalReflection.jsx";
import WatercolorDot from "./WatercolorDot.jsx";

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

  const [draftDate, setDraftDate] = useState(null);
  const showDraft = draftDate === selectedDate;

  // Keep one pending-save marker per editor, even when the user types several
  // times before the debounce expires.
  const dirtyEntries = useRef(new Set());
  useEffect(() => {
    const pending = dirtyEntries.current;
    return () => {
      pending.clear();
      window.removeEventListener("beforeunload", beforeUnloadHandler);
    };
  }, [selectedDate]);
  const handleDirtyChange = (key, isDirty) => {
    if (isDirty) dirtyEntries.current.add(key);
    else dirtyEntries.current.delete(key);
    if (dirtyEntries.current.size) window.addEventListener("beforeunload", beforeUnloadHandler);
    else window.removeEventListener("beforeunload", beforeUnloadHandler);
  };

  const todayKey = localDateKey();
  const isToday = selectedDate === todayKey;
  const dateLabel = new Date(`${selectedDate}T12:00:00`).toLocaleDateString(undefined, {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });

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
      <div className="journal-date-navigation">
        <button onClick={() => onChangeDate(addDays(selectedDate, -1))} aria-label="Previous day">‹</button>
        <time dateTime={selectedDate}>{dateLabel}</time>
        <button onClick={() => onChangeDate(addDays(selectedDate, 1))} aria-label="Next day">›</button>
      </div>
      {!isToday && (
        <button className="journal-text-button" onClick={() => onChangeDate(todayKey)}>Jump to today</button>
      )}

      <p className="journal-privacy-note">
        Your entries are private to your account and are never used for advertising or AI analysis.
      </p>

      {dayGroups.length > 0 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
          {dayGroups.map((group) => (
            <div
              key={group[0].checkin_group_id}
              title={group.map((c) => c.label_snapshot).join(" + ")}
              className="watercolor-group"
            >
              {group.map((c) => (
                <WatercolorDot key={c.id} color={c.hex_snapshot} />
              ))}
            </div>
          ))}
        </div>
      )}

      <JournalReflection key={selectedDate} onSave={(body) => onCreateEntry(selectedDate, body, null)} />

      {dayEntries.length > 0 && <h2 className="journal-entries-heading">Entries</h2>}
      {dayEntries.map((entry) => (
        <JournalEntry
          key={entry.id}
          theme={t}
          entry={entry}
          dayGroups={dayGroups}
          onCreate={onCreateEntry}
          onUpdate={onUpdateEntry}
          onDelete={async (id) => {
            await onDeleteEntry(id);
            handleDirtyChange(id, false);
          }}
          onDirtyChange={(isDirty) => handleDirtyChange(entry.id, isDirty)}
        />
      ))}

      {showDraft && (
        <JournalEntry
          key={`draft-${selectedDate}`}
          theme={t}
          entry={null}
          dayGroups={dayGroups}
          onCreate={(body, groupId) => onCreateEntry(selectedDate, body, groupId)}
          onCreated={() => setDraftDate((date) => date === selectedDate ? null : date)}
          onUpdate={onUpdateEntry}
          onDelete={onDeleteEntry}
          onDiscardDraft={() => setDraftDate(null)}
          onDirtyChange={(isDirty) => handleDirtyChange(`draft-${selectedDate}`, isDirty)}
        />
      )}

      {!showDraft && (
        <button
          onClick={() => setDraftDate(selectedDate)}
          style={{
            border: `1px solid ${t.line}`, background: "transparent", color: t.accentText,
            borderRadius: 10, padding: "8px 16px", fontSize: 13, fontWeight: 500,
          }}
        >
          {dayEntries.length ? "+ Write another entry" : "+ Write a journal entry"}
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
