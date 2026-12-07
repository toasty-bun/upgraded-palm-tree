import { useState } from "react";
import { EFFORT } from "../lib/model.js";
import WatercolorDot from "./WatercolorDot.jsx";

export default function TaskList({ theme: t, mode, tasks, selected, onSelect, onToggleDone, onAdd, leavingIds = [] }) {
  const [newTask, setNewTask] = useState("");
  const [newEffort, setNewEffort] = useState("steady");

  const add = (event) => {
    event.preventDefault();
    if (!newTask.trim()) return;
    onAdd(newTask.trim(), newEffort);
    setNewTask("");
  };

  return (
    <section className="task-panel" style={{ background: t.surface, border: `1px solid ${t.line}`, boxShadow: t.shadow }}>
      <h2 style={{ fontSize: 21, fontWeight: 500, color: t.ink, margin: "0 0 16px" }}>
        Today's intentions
      </h2>

      <form className="intention-form" onSubmit={add}>
        <input
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          aria-label="Task name"
          placeholder="Add a task…"
          style={{
            flex: "1 1 180px", minWidth: 0, padding: "10px 14px", borderRadius: 10,
            border: `1px solid ${t.line}`, background: t.bg, color: t.ink, fontSize: 14,
          }}
        />
        <select
          aria-label="Task effort"
          value={newEffort}
          onChange={(e) => setNewEffort(e.target.value)}
          style={{ borderRadius: 10, border: `1px solid ${t.line}`, background: t.surface, color: t.ink, padding: "0 12px", fontSize: 13 }}
        >
          {Object.entries(EFFORT).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <button
          type="submit"
          style={{
            borderRadius: 10, border: "none", background: mode === "light" ? t.accentText : t.accent,
            color: mode === "light" ? "#FFFFFF" : "#16151C",
            padding: "10px 20px", fontSize: 14, fontWeight: 500,
          }}
        >
          Add
        </button>
      </form>

      <div>
        {tasks.map((task) => {
          const c = t.effortColors[task.effort];
          const isSel = selected === task.id;
          return (
            <div
              key={task.id}
              data-completed={task.done}
              className={`task task-row${leavingIds.includes(task.id) ? " leaving" : ""}`}
              style={{
                borderBottom: `1px solid ${t.line}`,
                borderLeft: `2px solid ${isSel ? c : "transparent"}`,
                background: isSel ? t.accentSoft : "transparent",
              }}
            >
              <div className="task-row-content">
                <label className="intention-complete">
                  <input
                    type="checkbox"
                    checked={task.done}
                    aria-label={`Mark "${task.name}" done`}
                    onChange={() => onToggleDone(task)}
                    style={{ accentColor: t.accent }}
                  />
                </label>
                <button className="intention-task" type="button" aria-pressed={isSel}
                  onClick={() => onSelect(isSel ? null : task.id)}>
                  <span className="intention-name" style={{ textDecoration: task.done ? "line-through" : "none" }}>
                    {task.name}
                  </span>
                  <span className="intention-effort" style={{ color: c }}>
                    <WatercolorDot color={c} size={13} />
                    {EFFORT[task.effort].label}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
