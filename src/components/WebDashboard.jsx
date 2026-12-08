import { useEffect, useState } from "react";

const labels = {
  today: "Check-in",
  energy: "Energy",
  journal: "Journal",
  intentions: "Intentions",
  history: "Color calendar",
  week: "Weekly rhythm",
};
const defaultOrder = Object.keys(labels);
const storageKey = "tideline-web-dashboard-order-v1";

function loadOrder() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) {
      const cards = saved.flatMap((id) => {
        if (id === "rhythm") return ["energy", "intentions"];
        if (id === "records") return ["history", "week"];
        return [id];
      });
      const known = [...new Set(cards.filter((id) => defaultOrder.includes(id)))];
      return [...known, ...defaultOrder.filter((id) => !known.includes(id))];
    }
  } catch {
    // The dashboard still works when browser storage is unavailable.
  }
  return defaultOrder;
}

export default function WebDashboard({ greeting, blocks }) {
  const [order, setOrder] = useState(loadOrder);
  const [editing, setEditing] = useState(false);
  const [dragged, setDragged] = useState(null);
  const [target, setTarget] = useState(null);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(order));
    } catch {
      // Keep the current arrangement for this visit.
    }
  }, [order]);

  function move(id, position, button) {
    const from = order.indexOf(id);
    if (position < 0 || position >= order.length || from === position) return;
    const next = order.filter((block) => block !== id);
    next.splice(position, 0, id);
    setOrder(next);
    setAnnouncement(`${labels[id]} moved to position ${position + 1} of ${order.length}.`);
    if (button) requestAnimationFrame(() => button.focus());
  }

  function endDrag() {
    setDragged(null);
    setTarget(null);
  }

  return (
    <main className="journal-workspace" data-view="today" aria-label="Tideline journal">
      <div className="dashboard-header">
        {greeting}
        <div className="dashboard-layout-actions">
          {editing && (
            <button className="journal-text-button" onClick={() => {
              setOrder(defaultOrder);
              setAnnouncement("Default dashboard layout restored.");
            }}>Reset layout</button>
          )}
          <button className="journal-text-button" onClick={() => {
            setEditing(!editing);
            setAnnouncement("");
            endDrag();
          }}>{editing ? "Done arranging" : "Arrange dashboard"}</button>
        </div>
        <span className="visually-hidden" role="status">{announcement}</span>
      </div>
      {order.map((id, position) => (
        <div
          className="dashboard-panel"
          key={id}
          data-dashboard-block={id}
          data-arranging={editing ? "" : undefined}
          data-drop-target={editing && target === id && dragged !== id ? "" : undefined}
          onDragOver={(event) => {
            if (!dragged || dragged === id) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            setTarget(id);
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setTarget(null);
          }}
          onDrop={(event) => {
            if (!dragged) return;
            event.preventDefault();
            move(dragged, position);
            endDrag();
          }}
        >
          {editing && (
            <div className="dashboard-block-controls">
              <span className="dashboard-drag-handle" draggable="true" title={`Drag ${labels[id]}`} onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", labels[id]);
                setDragged(id);
              }} onDragEnd={endDrag}><span aria-hidden="true">⠿</span></span>
              <button type="button" aria-label={`Move ${labels[id]} earlier`} aria-disabled={position === 0}
                title="Move earlier" onClick={(event) => move(id, position - 1, event.currentTarget)}>←</button>
              <button type="button" aria-label={`Move ${labels[id]} later`} aria-disabled={position === order.length - 1}
                title="Move later" onClick={(event) => move(id, position + 1, event.currentTarget)}>→</button>
            </div>
          )}
          {blocks[id]}
        </div>
      ))}
    </main>
  );
}
