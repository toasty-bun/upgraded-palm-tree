// ---------- Combined data export: pure, no React ----------
// One human-readable document covering everything a user's account holds,
// for the "Export everything" privacy action. Reuses exportJournalText for
// the journal section rather than duplicating its formatting.

import { HOURS, fmtHour } from "./model.js";
import { groupCheckinsByDate, groupByCheckinGroup } from "./emotion.js";
import { exportJournalText } from "./journal.js";

function formatEnergySection({ curve, chronotype, tasks, weekLog }) {
  const lines = ["== Energy & tasks ==", "", `Chronotype: ${chronotype ?? "not set"}`, ""];

  lines.push("Energy curve (hour: level, 0-1):");
  curve.forEach((v, i) => lines.push(`  ${fmtHour(HOURS[i])}: ${v.toFixed(2)}`));

  lines.push("", "Current tasks:");
  if (!tasks.length) {
    lines.push("  (none)");
  } else {
    tasks.forEach((task) => lines.push(`  - ${task.name} (${task.effort}${task.done ? ", done" : ""})`));
  }

  lines.push("", `Completions logged this week: ${weekLog.length}`);
  return lines.join("\n");
}

function formatColorsSection(checkins) {
  const lines = ["== Color check-ins ==", ""];
  if (!checkins.length) {
    lines.push("(none)");
    return lines.join("\n");
  }
  const byDate = groupCheckinsByDate(checkins);
  for (const date of [...byDate.keys()].sort()) {
    const groups = [...groupByCheckinGroup(byDate.get(date)).values()];
    const parts = groups.map((g) => g.map((c) => c.label_snapshot).join(" + "));
    lines.push(`${date}: ${parts.join(", ")}`);
  }
  return lines.join("\n");
}

export function exportAllDataText({ curve, chronotype, tasks, weekLog, checkins, journalEntries }) {
  return [
    "Tideline data export",
    "",
    formatEnergySection({ curve, chronotype, tasks, weekLog }),
    "",
    formatColorsSection(checkins),
    "",
    "== Journal ==",
    "",
    exportJournalText(journalEntries),
  ].join("\n");
}
