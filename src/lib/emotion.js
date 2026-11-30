// ---------- Emotional color tracking: pure data + functions, no React ----------
// Mirrors lib/model.js's style: pure, dependency-free, easy to unit test.

// Suggestions, not universal emotional definitions — every one of these can
// be renamed, recolored, or archived per user (see effectivePalette below).
export const DEFAULT_PALETTE = [
  { key: "sage", label: "Grounded", hex: "#9EB398" },
  { key: "gold", label: "Hopeful", hex: "#C5A578" },
  { key: "lavender", label: "Reflective", hex: "#9B97B8" },
  { key: "dustyRose", label: "Tender", hex: "#BD929E" },
  { key: "softBlue", label: "Melancholy", hex: "#8CA8BD" },
  { key: "gray", label: "Drained", hex: "#9A9790" },
  { key: "terracotta", label: "Restless", hex: "#BE8B6E" },
  { key: "cream", label: "Content", hex: "#D9CBAE" },
];

/** YYYY-MM-DD in the viewer's own local timezone (never UTC). */
export function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Add (or subtract, with a negative delta) whole days to a YYYY-MM-DD key. */
export function addDays(dateKey, delta) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return localDateKey(new Date(y, m - 1, d + delta));
}

/**
 * Merge the built-in defaults with a user's stored overrides/additions.
 * An override whose color_key matches a default replaces its label/hex;
 * one with a new key is a custom color, appended after the defaults.
 * Archived entries (default or custom) are dropped from the result.
 * Order is stable: defaults first in their fixed order, then custom colors
 * in the order they were added.
 */
export function effectivePalette(overrides = []) {
  const byKey = new Map(DEFAULT_PALETTE.map((c) => [c.key, { ...c, archived: false }]));
  const customOrder = [];
  for (const o of overrides) {
    const base = byKey.get(o.color_key);
    if (base) {
      byKey.set(o.color_key, {
        ...base,
        label: o.label ?? base.label,
        hex: o.hex ?? base.hex,
        archived: !!o.archived,
      });
    } else {
      byKey.set(o.color_key, { key: o.color_key, label: o.label, hex: o.hex, archived: !!o.archived });
      customOrder.push(o.color_key);
    }
  }
  const ordered = [...DEFAULT_PALETTE.map((c) => c.key), ...customOrder].map((k) => byKey.get(k));
  return ordered.filter((c) => !c.archived);
}

/** Group check-in rows by their local_date (YYYY-MM-DD) into a Map. */
export function groupCheckinsByDate(checkins) {
  const map = new Map();
  for (const c of checkins) {
    if (!map.has(c.local_date)) map.set(c.local_date, []);
    map.get(c.local_date).push(c);
  }
  return map;
}

/** Group check-in rows by the check-in event they belong to (checkin_group_id). */
export function groupByCheckinGroup(checkins) {
  const map = new Map();
  for (const c of checkins) {
    if (!map.has(c.checkin_group_id)) map.set(c.checkin_group_id, []);
    map.get(c.checkin_group_id).push(c);
  }
  return map;
}

/**
 * Mon-start calendar grid for a given year and 0-indexed month: an array of
 * Date|null cells, padded to full weeks so the result always divides by 7.
 */
export function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7; // Mon = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
