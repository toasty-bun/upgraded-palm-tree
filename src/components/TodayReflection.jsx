import { useState } from "react";

export default function TodayReflection({ onSave }) {
  const [body, setBody] = useState("");
  const [status, setStatus] = useState("idle");

  const save = async (event) => {
    event.preventDefault();
    if (!body.trim() || status === "saving") return;
    setStatus("saving");
    try {
      await onSave(body);
      setBody("");
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  };

  return (
    <form className="reflection-sheet" onSubmit={save} aria-labelledby="reflection-heading">
      <h2 id="reflection-heading">A little space for yourself</h2>
      <label htmlFor="today-reflection">What's taking up space in your mind today?</label>
      <textarea
        id="today-reflection"
        rows={3}
        value={body}
        onChange={(event) => {
          setBody(event.target.value);
          setStatus("idle");
        }}
        disabled={status === "saving"}
        placeholder="Write something, or simply be here…"
      />
      <div className="save-actions">
        <button className="journal-button" type="submit" disabled={!body.trim() || status === "saving"}>
          {status === "saving" ? "Saving reflection…" : "Save reflection"}
        </button>
        <span className="save-feedback" role="status" data-error={status === "error"}>
          {status === "saved" ? "Reflection saved to Journal." : status === "error" ? "Couldn't save the reflection. Try again." : ""}
        </span>
      </div>
    </form>
  );
}
