// ---------- Journaling: pure data + functions, no React ----------

/** "9:14AM" from an ISO timestamp, in the viewer's local time. */
export function formatEntryTime(isoString) {
  const d = new Date(isoString);
  const m = String(d.getMinutes()).padStart(2, "0");
  const ampm = d.getHours() < 12 ? "AM" : "PM";
  const h = d.getHours() % 12 === 0 ? 12 : d.getHours() % 12;
  return `${h}:${m}${ampm}`;
}

/** Group entries by local_date into a Map, each day's list sorted oldest-first. */
export function groupEntriesByDate(entries) {
  const map = new Map();
  for (const e of entries) {
    if (!map.has(e.local_date)) map.set(e.local_date, []);
    map.get(e.local_date).push(e);
  }
  for (const list of map.values()) list.sort((a, b) => a.created_at.localeCompare(b.created_at));
  return map;
}

/** Plain-text export of every entry, oldest-first, grouped under a date header. */
export function exportJournalText(entries) {
  if (!entries.length) {
    return "Tideline journal export\n\nNothing written yet.\n";
  }
  const sorted = [...entries].sort((a, b) =>
    a.local_date === b.local_date
      ? a.created_at.localeCompare(b.created_at)
      : a.local_date.localeCompare(b.local_date)
  );
  const lines = [`Tideline journal export — ${sorted.length} ${sorted.length === 1 ? "entry" : "entries"}`, ""];
  let lastDate = null;
  for (const e of sorted) {
    if (e.local_date !== lastDate) {
      lines.push(e.local_date, "-".repeat(e.local_date.length));
      lastDate = e.local_date;
    }
    lines.push(`[${formatEntryTime(e.created_at)}]`, e.body, "");
  }
  return lines.join("\n");
}
