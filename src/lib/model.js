// ---------- Energy model: pure data + functions, no React ----------

export const HOURS = Array.from({ length: 19 }, (_, i) => i + 5); // 5..23

export const CURVES = {
  morning: [0.45, 0.7, 0.9, 0.98, 0.95, 0.85, 0.7, 0.55, 0.45, 0.5, 0.6, 0.6, 0.5, 0.4, 0.35, 0.3, 0.25, 0.2, 0.15],
  between: [0.25, 0.45, 0.65, 0.85, 0.95, 0.9, 0.75, 0.55, 0.45, 0.55, 0.7, 0.75, 0.65, 0.5, 0.4, 0.45, 0.5, 0.35, 0.2],
  night:   [0.15, 0.25, 0.35, 0.5, 0.6, 0.65, 0.6, 0.5, 0.45, 0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.95, 0.95, 0.85, 0.7],
};

export const CHRONOTYPES = [
  { key: "morning", title: "Morning person", desc: "Sharpest before lunch, fading by evening." },
  { key: "between", title: "Somewhere in between", desc: "A morning peak, an afternoon dip, a second wind." },
  { key: "night", title: "Night owl", desc: "Slow starts, but evenings are when it clicks." },
];

export const EFFORT = {
  deep:   { label: "Deep focus",  min: 0.7,  evidence: 0.95 },
  steady: { label: "Steady work", min: 0.45, evidence: 0.7 },
  light:  { label: "Light tasks", min: 0.0,  evidence: 0.45 },
};

export const LEARN_RATE = 0.2;
export const CHECKIN_RATE = 0.3;
export const NEIGHBOR_FALLOFF = [1, 0.5, 0.2];

export const CHECKIN_LEVELS = [
  { label: "Low", value: 0.25 },
  { label: "Okay", value: 0.55 },
  { label: "High", value: 0.9 },
];

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const SEED_TASKS = [
  { id: 1, name: "Write project proposal", effort: "deep", done: false },
  { id: 2, name: "Review pull requests", effort: "steady", done: false },
  { id: 3, name: "Answer emails", effort: "light", done: false },
  { id: 4, name: "Plan next sprint", effort: "steady", done: false },
  { id: 5, name: "Tidy desktop files", effort: "light", done: true },
];

// Simulated prior week of completions: [dayIndex, hourIndex, effort]
export const SEED_WEEK_LOG = [
  [0, 3, "deep"], [0, 4, "deep"], [0, 9, "light"],
  [1, 4, "deep"], [1, 10, "steady"], [1, 14, "light"],
  [2, 3, "deep"], [2, 11, "steady"],
  [3, 5, "steady"], [3, 12, "steady"], [3, 15, "light"],
  [4, 4, "deep"], [4, 9, "light"], [4, 10, "light"],
  [5, 8, "light"], [5, 13, "steady"],
  [6, 7, "light"],
];

export function fmtHour(h) {
  const ampm = h < 12 ? "AM" : "PM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}${ampm}`;
}

/**
 * EMA update around a target hour index. Returns { next, touched }.
 * Evidence spills onto neighboring hours per NEIGHBOR_FALLOFF.
 */
export function applyEvidence(curve, hourIdx, evidence, rateBase) {
  const touched = [];
  const next = curve.map((v, i) => {
    const dist = Math.abs(i - hourIdx);
    if (dist >= NEIGHBOR_FALLOFF.length) return v;
    touched.push(i);
    const rate = rateBase * NEIGHBOR_FALLOFF[dist];
    return Math.min(1, Math.max(0.05, v * (1 - rate) + evidence * rate));
  });
  return { next, touched };
}

/** Contiguous hour-index windows where curve >= minEnergy. */
export function findWindows(curve, minEnergy) {
  if (minEnergy == null) return [];
  const out = [];
  let start = null;
  curve.forEach((v, i) => {
    const ok = v >= minEnergy;
    if (ok && start === null) start = i;
    if ((!ok || i === curve.length - 1) && start !== null) {
      out.push([start, ok ? i : i - 1]);
      start = null;
    }
  });
  return out;
}

/** Aggregate the week log into per-day counts and headline insights. */
export function summarizeWeek(weekLog) {
  const perDay = DAYS.map(() => ({ deep: 0, steady: 0, light: 0 }));
  weekLog.forEach(([d, , e]) => {
    perDay[d][e] += 1;
  });
  const deepHours = weekLog.filter(([, , e]) => e === "deep").map(([, h]) => h);
  const avgDeepHour = deepHours.length
    ? HOURS[Math.round(deepHours.reduce((a, b) => a + b, 0) / deepHours.length)]
    : null;
  const counts = DAYS.map((_, i) => perDay[i].deep + perDay[i].steady + perDay[i].light);
  const totalCount = counts.reduce((a, b) => a + b, 0);
  const hasData = totalCount > 0;
  const bestDay = hasData ? DAYS[counts.indexOf(Math.max(...counts))] : null;
  const quietDay = hasData ? DAYS[counts.indexOf(Math.min(...counts))] : null;
  const totalDeep = perDay.reduce((a, d) => a + d.deep, 0);
  return { perDay, counts, avgDeepHour, bestDay, quietDay, totalDeep, hasData };
}

/**
 * One-sentence, plain-language description of the curve's shape (peak and
 * dip), for use as a visible caption and as the chart's accessible text
 * alternative. Pure and derived only — ties resolve to the first matching
 * hour, same as the rest of this module's summary helpers.
 */
export function describeCurve(curve, hours = HOURS) {
  const peakIdx = curve.indexOf(Math.max(...curve));
  const dipIdx = curve.indexOf(Math.min(...curve));
  if (peakIdx === dipIdx) return "Fairly even through the day so far.";
  return `Highest near ${fmtHour(hours[peakIdx])}, lowest near ${fmtHour(hours[dipIdx])}.`;
}
