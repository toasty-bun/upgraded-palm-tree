import { useState } from "react";
import { EFFORT } from "../lib/model.js";

export default function TaskList({ theme: t, mode, tasks, selected, onSelect, onToggleDone, onAdd, leavingIds = [] }) {
  const [newTask, setNewTask] = useState("");
  const [newEffort, setNewEffort] = useState("steady");

  const add = () => {
    if (!newTask.trim()) return;
    onAdd(newTask.trim(), newEffort);
    setNewTask("");
  };

  return (
    <section className="task-panel" style={{ background: t.surface, border: `1px solid ${t.line}`, boxShadow: t.shadow }}>
      <h2 style={{ fontSize: 21, fontWeight: 500, color: t.ink, margin: "0 0 16px" }}>
        Today
      </h2>

      <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
        <input
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="Add a task…"
          style={{
            flex: "1 1 180px", minWidth: 0, padding: "10px 14px", borderRadius: 10,
            border: `1px solid ${t.line}`, background: t.bg, color: t.ink, fontSize: 14,
          }}
        />
        <select
          value={newEffort}
          onChange={(e) => setNewEffort(e.target.value)}
          style={{ borderRadius: 10, border: `1px solid ${t.line}`, background: t.surface, color: t.ink, padding: "0 12px", fontSize: 13 }}
        >
          {Object.entries(EFFORT).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <button
          onClick={add}
          style={{
            borderRadius: 10, border: "none", background: mode === "light" ? t.accentText : t.accent,
            color: mode === "light" ? "#FFFFFF" : "#16151C",
            padding: "10px 20px", fontSize: 14, fontWeight: 500,
          }}
        >
          Add
        </button>
      </div>

      <div>
        {tasks.map((task) => {
          const c = t.effortColors[task.effort];
          const isSel = selected === task.id;
          return (
            <div
              key={task.id}
              className={`task task-row${leavingIds.includes(task.id) ? " leaving" : ""}`}
              tabIndex={0}
              role="button"
              aria-pressed={isSel}
              onClick={() => onSelect(isSel ? null : task.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(isSel ? null : task.id);
                }
              }}
              style={{
                display: "flex", alignItems: "center", gap: 14,
                padding: "14px 8px", cursor: "pointer",
                borderBottom: `1px solid ${t.line}`,
                borderLeft: `2px solid ${isSel ? c : "transparent"}`,
                background: isSel ? t.accentSoft : "transparent",
                opacity: task.done ? 0.4 : 1,
              }}
            >
              <input
                type="checkbox"
                checked={task.done}
                aria-label={`Mark "${task.name}" done`}
                onClick={(e) => e.stopPropagation()}
                onChange={() => onToggleDone(task)}
                style={{ accentColor: t.accent }}
              />
              <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontSize: 15, fontWeight: 400, textDecoration: task.done ? "line-through" : "none" }}>
                {task.name}
              </span>
              <span className="mono" style={{ fontSize: 10, letterSpacing: "0.08em", color: c }}>
                {EFFORT[task.effort].label.toUpperCase()}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
