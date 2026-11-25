import { useState, useMemo, useEffect, useRef } from "react";
import {
  HOURS, CURVES, EFFORT, DAYS,
  LEARN_RATE, CHECKIN_RATE,
  SEED_TASKS, SEED_WEEK_LOG,
  fmtHour, applyEvidence, findWindows,
} from "./lib/model.js";
import { THEMES, applyThemeVars } from "./lib/theme.js";
import { loadState, saveState, clearState } from "./lib/storage.js";
import Onboarding from "./components/Onboarding.jsx";
import EnergyWave from "./components/EnergyWave.jsx";
import TaskList from "./components/TaskList.jsx";
import CheckIn from "./components/CheckIn.jsx";
import WeekView from "./components/WeekView.jsx";
import DemoClock from "./components/DemoClock.jsx";

export default function App() {
  const [mode, setMode] = useState("light");
  const t = THEMES[mode];

  const [loaded, setLoaded] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [chronotype, setChronotype] = useState(null);
  const [curve, setCurve] = useState(CURVES.between);
  const [tasks, setTasks] = useState(SEED_TASKS);
  const [weekLog, setWeekLog] = useState(SEED_WEEK_LOG);
  const [dayIdx, setDayIdx] = useState(0);
  const [nowIdx, setNowIdx] = useState(5);

  const [view, setView] = useState("today");
  const [prevCurve, setPrevCurve] = useState(null);
  const [learnNote, setLearnNote] = useState(null);
  const [recentHours, setRecentHours] = useState([]);
  const [selected, setSelected] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [checkinsDone, setCheckinsDone] = useState([]);
  const [checkinDismissed, setCheckinDismissed] = useState([]);
  const [saveStatus, setSaveStatus] = useState("idle");

  useEffect(() => applyThemeVars(t), [t]);

  // ---------- Load once ----------
  useEffect(() => {
    (async () => {
      const s = await loadState();
      if (s) {
        if (s.curve) setCurve(s.curve);
        if (s.tasks) setTasks(s.tasks);
        if (s.weekLog) setWeekLog(s.weekLog);
        if (s.chronotype) setChronotype(s.chronotype);
        if (s.mode) setMode(s.mode);
        if (typeof s.onboarded === "boolean") setOnboarded(s.onboarded);
        if (typeof s.dayIdx === "number") setDayIdx(s.dayIdx);
      }
      setLoaded(true);
    })();
  }, []);

  // ---------- Save (debounced) ----------
  const saveTimer = useRef(null);
  useEffect(() => {
    if (!loaded) return;
    setSaveStatus("saving");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await saveState({ curve, tasks, weekLog, chronotype, onboarded, mode, dayIdx });
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    }, 600);
    return () => clearTimeout(saveTimer.current);
  }, [curve, tasks, weekLog, chronotype, onboarded, mode, dayIdx, loaded]);

  // ---------- Derived ----------
  const hourNow = HOURS[nowIdx];
  const selTask = tasks.find((x) => x.id === selected);
  const minEnergy = selTask ? EFFORT[selTask.effort].min : null;
  const windows = useMemo(() => findWindows(curve, minEnergy), [curve, minEnergy]);
  const selColor = selTask ? t.effortColors[selTask.effort] : t.accent;

  const checkinSlot =
    hourNow >= 10 && hourNow < 12 ? "am" : hourNow >= 15 && hourNow < 17 ? "pm" : null;
  const showCheckin =
    onboarded && view === "today" && checkinSlot &&
    !checkinsDone.includes(checkinSlot) && !checkinDismissed.includes(checkinSlot);

  // ---------- Actions ----------
  const learn = (evidence, rate, note) => {
    setPrevCurve(curve);
    const { next, touched } = applyEvidence(curve, nowIdx, evidence, rate);
    setCurve(next);
    setRecentHours(touched);
    setLearnNote(note);
  };

  const learnFromTask = (effort) => {
    const ev = EFFORT[effort].evidence;
    const dir = ev > curve[nowIdx] ? "raised" : "eased";
    learn(ev, LEARN_RATE,
      `You finished ${EFFORT[effort].label.toLowerCase()} around ${fmtHour(hourNow)} — ${dir} your curve there a touch.`);
    setWeekLog((l) => [...l, [dayIdx, nowIdx, effort]]);
  };

  const learnFromCheckin = (level) => {
    const dir = level.value > curve[nowIdx] ? "raised" : "eased";
    learn(level.value, CHECKIN_RATE,
      `You said your energy felt ${level.label.toLowerCase()} around ${fmtHour(hourNow)} — ${dir} your curve there.`);
    setCheckinsDone((c) => [...c, checkinSlot]);
  };

  const undoLearn = () => {
    if (prevCurve) setCurve(prevCurve);
    setPrevCurve(null);
    setLearnNote(null);
    setRecentHours([]);
  };

  const toggleDone = (task) => {
    const completing = !task.done;
    setTasks((ts) => ts.map((x) => (x.id === task.id ? { ...x, done: completing } : x)));
    if (completing) learnFromTask(task.effort);
  };

  const addTask = (name, effort) =>
    setTasks((ts) => [...ts, { id: Date.now(), name, effort, done: false }]);

  const bumpCurve = (i, delta) =>
    setCurve((c) => c.map((v, j) => (j === i ? Math.min(1, Math.max(0.05, v + delta)) : v)));

  const finishOnboarding = (ct) => {
    setChronotype(ct);
    setCurve(CURVES[ct]);
    setOnboarded(true);
  };

  const resetAll = async () => {
    await clearState();
    setCurve(CURVES.between); setTasks(SEED_TASKS); setWeekLog(SEED_WEEK_LOG);
    setChronotype(null); setOnboarded(false); setMode("light");
    setSelected(null); setLearnNote(null); setPrevCurve(null);
    setCheckinsDone([]); setCheckinDismissed([]); setView("today"); setDayIdx(0);
  };

  // ---------- Render ----------
  if (!loaded) {
    return (
      <div style={{ minHeight: "100vh", background: THEMES.light.bg, display: "flex", alignItems: "center", justifyContent: "center", color: THEMES.light.inkFaint, fontSize: 14 }}>
        Loading your rhythm…
      </div>
    );
  }

  if (!onboarded) {
    return <Onboarding theme={t} mode={mode} onFinish={finishOnboarding} />;
  }

  return (
    <div style={{ minHeight: "100vh", background: t.bg, color: t.ink, transition: "background 240ms ease, color 240ms ease" }}>
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "56px 24px 48px" }}>

        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 36 }}>
          <div>
            <div className="mono" style={{ fontSize: 11, letterSpacing: "0.22em", color: t.accent, marginBottom: 12 }}>
              TIDELINE
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 500, letterSpacing: "-0.01em", margin: 0, lineHeight: 1.3 }}>
              Schedule with your energy,<br />not the clock.
            </h1>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 10, color: saveStatus === "error" ? "#C0716B" : t.inkFaint, letterSpacing: "0.08em" }}>
              {saveStatus === "saving" ? "SAVING…" : saveStatus === "saved" ? "SAVED" : saveStatus === "error" ? "SAVE FAILED" : ""}
            </span>
            <button
              onClick={() => setMode(mode === "light" ? "dark" : "light")}
              aria-label={mode === "light" ? "Switch to dark mode" : "Switch to light mode"}
              style={{
                border: `1px solid ${t.line}`, background: t.surface, color: t.inkSoft,
                borderRadius: 999, width: 40, height: 40, fontSize: 16,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              {mode === "light" ? "☾" : "☀"}
            </button>
          </div>
        </header>

        <div style={{ display: "flex", gap: 4, marginBottom: 20, borderBottom: `1px solid ${t.line}` }}>
          {[["today", "Today"], ["week", "Your week"]].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setView(k)}
              style={{
                border: "none", background: "transparent", padding: "10px 16px",
                fontSize: 14, fontWeight: 500,
                color: view === k ? t.ink : t.inkFaint,
                borderBottom: `2px solid ${view === k ? t.accent : "transparent"}`,
                marginBottom: -1,
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {view === "today" ? (
          <>
            <DemoClock theme={t} nowIdx={nowIdx} dayIdx={dayIdx} onTime={setNowIdx} onDay={setDayIdx} />

            {showCheckin && (
              <CheckIn
                theme={t}
                onAnswer={learnFromCheckin}
                onDismiss={() => setCheckinDismissed((d) => [...d, checkinSlot])}
              />
            )}

            <EnergyWave
              theme={t}
              curve={curve}
              nowIdx={nowIdx}
              dayLabel={DAYS[dayIdx]}
              windows={windows}
              minEnergy={minEnergy}
              selColor={selColor}
              recentHours={recentHours}
              editMode={editMode}
              onToggleEdit={() => setEditMode((e) => !e)}
              onBump={bumpCurve}
            />

            {learnNote && (
              <div className="soft-in" style={{
                marginTop: 12, padding: "12px 16px", borderRadius: 12,
                background: t.accentSoft, display: "flex", alignItems: "center", gap: 12,
              }}>
                <span style={{ fontSize: 13, color: t.ink, fontWeight: 300, flex: 1 }}>
                  <span style={{ fontWeight: 500, color: t.accent }}>Learned · </span>{learnNote}
                </span>
                <button
                  onClick={undoLearn}
                  style={{ border: "none", background: "transparent", color: t.accent, fontSize: 13, fontWeight: 500, whiteSpace: "nowrap" }}
                >
                  Undo
                </button>
              </div>
            )}

            <div style={{ height: 56, display: "flex", alignItems: "center", margin: "4px 0 20px" }}>
              {selTask ? (
                <p style={{ margin: 0, fontSize: 14, color: t.inkSoft, fontWeight: 300 }}>
                  <span style={{ color: selColor, fontWeight: 500 }}>{EFFORT[selTask.effort].label}</span>
                  {" — "}
                  {windows.length ? (
                    <>best at <span className="mono" style={{ color: t.ink }}>
                      {windows.map(([a, b]) => `${fmtHour(HOURS[a])}–${fmtHour(HOURS[b])}`).join(", ")}
                    </span></>
                  ) : (
                    "no window today. Consider tomorrow morning, or lower the effort level."
                  )}
                </p>
              ) : (
                <p style={{ margin: 0, fontSize: 14, color: t.inkFaint, fontWeight: 300 }}>
                  Select a task to see when it fits your energy. Check one off to teach your curve.
                </p>
              )}
            </div>

            <TaskList
              theme={t}
              mode={mode}
              tasks={tasks}
              selected={selected}
              onSelect={setSelected}
              onToggleDone={toggleDone}
              onAdd={addTask}
            />
          </>
        ) : (
          <WeekView theme={t} weekLog={weekLog} onReset={resetAll} />
        )}

        <footer className="mono" style={{ marginTop: 56, fontSize: 10.5, color: t.inkFaint, textAlign: "center", letterSpacing: "0.1em" }}>
          TIDELINE · PROTOTYPE
        </footer>
      </div>
    </div>
  );
}
