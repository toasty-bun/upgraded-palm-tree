import { useState, useMemo, useEffect, useRef } from "react";
import {
  HOURS, CURVES, EFFORT, DAYS,
  LEARN_RATE, CHECKIN_RATE,
  SEED_TASKS, SEED_WEEK_LOG,
  fmtHour, applyEvidence, findWindows,
} from "./lib/model.js";
import { effectivePalette, groupByCheckinGroup, localDateKey } from "./lib/emotion.js";
import { THEMES, applyThemeVars } from "./lib/theme.js";
import { loadState, saveState, clearState } from "./lib/storage.js";
import {
  loadPaletteOverrides, savePaletteEntry,
  loadCheckins, addCheckin, deleteCheckinGroup, clearAllColorData,
} from "./lib/colorStorage.js";
import {
  loadEntries, createEntry, updateEntry, deleteEntry, clearAllEntries,
} from "./lib/journalStorage.js";
import { exportAllDataText } from "./lib/exportAll.js";
import { deleteAccount } from "./lib/accountDeletion.js";
import { supabase, supabaseReady } from "./lib/supabase.js";
import { isNative } from "./lib/platform.js";
import Onboarding from "./components/Onboarding.jsx";
import EnergyWave from "./components/EnergyWave.jsx";
import TaskList from "./components/TaskList.jsx";
import CheckIn from "./components/CheckIn.jsx";
import AuthScreen from "./components/AuthScreen.jsx";
import Splash from "./components/Splash.jsx";
import ColorCheckIn from "./components/ColorCheckIn.jsx";
import InstallPrompt from "./components/InstallPrompt.jsx";
import UpdateBanner from "./components/UpdateBanner.jsx";
import OfflineBanner from "./components/OfflineBanner.jsx";
import JournalView from "./components/JournalView.jsx";
import YourRhythm from "./components/YourRhythm.jsx";
import PrivacyPanel from "./components/PrivacyPanel.jsx";

// Real clock: HOURS runs 5..23, Mon = 0.
function clockNow() {
  const d = new Date();
  return {
    nowIdx: Math.min(Math.max(d.getHours() - HOURS[0], 0), HOURS.length - 1),
    dayIdx: (d.getDay() + 6) % 7,
  };
}

const FADE_AFTER_MS = 2500; // completed task starts fading
const REMOVE_AFTER_MS = 3200; // ...and is removed

export default function App() {
  // Android gets every Today section as its own tab (less scrolling, more
  // like a native app); the web app keeps the single scrolling Today page
  // unchanged. Same data and handlers either way, just different grouping.
  const native = isNative();
  const HOME_VIEW = native ? "energy" : "today";

  const [mode, setMode] = useState("light");
  const t = THEMES[mode];

  const [loaded, setLoaded] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [chronotype, setChronotype] = useState(null);
  const [curve, setCurve] = useState(CURVES.between);
  const [tasks, setTasks] = useState(SEED_TASKS);
  const [weekLog, setWeekLog] = useState(SEED_WEEK_LOG);
  const [{ nowIdx, dayIdx }, setClock] = useState(clockNow);

  // Auth: session === undefined while checking, null when signed out.
  const [session, setSession] = useState(supabaseReady ? undefined : null);
  const [splashDone, setSplashDone] = useState(false);
  const [leavingIds, setLeavingIds] = useState([]);
  const removeTimers = useRef({});

  const [view, setView] = useState(HOME_VIEW);
  const [prevCurve, setPrevCurve] = useState(null);
  const [learnNote, setLearnNote] = useState(null);
  const [learnSource, setLearnSource] = useState(null);
  const [recentHours, setRecentHours] = useState([]);
  const [selected, setSelected] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [checkinsDone, setCheckinsDone] = useState([]);
  const [checkinDismissed, setCheckinDismissed] = useState([]);
  const [saveStatus, setSaveStatus] = useState("idle");
  const [showPrivacy, setShowPrivacy] = useState(false);

  // ---------- Emotional color tracking (own tables, independent of `states`) ----------
  const [paletteOverrides, setPaletteOverrides] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // ---------- Journaling (own table too) ----------
  const [journalEntries, setJournalEntries] = useState([]);
  const [journalDate, setJournalDate] = useState(() => localDateKey());

  useEffect(() => applyThemeVars(t), [t]);

  // Keep the clock real: refresh every minute.
  useEffect(() => {
    const id = setInterval(() => setClock(clockNow()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  // ---------- Auth ----------
  const userId = session?.user?.id ?? null;
  useEffect(() => {
    if (!supabaseReady) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => sub.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setLoaded(false);
    setOnboarded(false);
    setSelected(null);
  };

  // ---------- Load (once per signed-in user) ----------
  useEffect(() => {
    if (supabaseReady && !userId) return;
    let cancelled = false;
    (async () => {
      const s = await loadState();
      if (cancelled) return;
      if (s) {
        if (s.curve) setCurve(s.curve);
        // Completed tasks are cleared out, so drop any that were saved done.
        if (s.tasks) setTasks(s.tasks.filter((x) => !x.done));
        if (s.weekLog) setWeekLog(s.weekLog);
        if (s.chronotype) setChronotype(s.chronotype);
        if (s.mode) setMode(s.mode);
        if (typeof s.onboarded === "boolean") setOnboarded(s.onboarded);
      } else if (supabaseReady) {
        // A brand-new real account, not local/demo dev — start with a clean
        // slate rather than the sample tasks and fabricated week of
        // completions, which are a local-dev convenience, not real data.
        setTasks([]);
        setWeekLog([]);
      }
      setLoaded(true);
    })();
    return () => { cancelled = true; };
  }, [userId]);

  // Color tracking and journaling have their own tables, so they load
  // independently of `states`.
  useEffect(() => {
    if (supabaseReady && !userId) return;
    let cancelled = false;
    (async () => {
      const [overrides, rows, entries] = await Promise.all([
        loadPaletteOverrides(), loadCheckins(), loadEntries(),
      ]);
      if (cancelled) return;
      setPaletteOverrides(overrides);
      setCheckins(rows);
      setJournalEntries(entries);
    })();
    return () => { cancelled = true; };
  }, [userId]);

  // ---------- Save (debounced) ----------
  const saveTimer = useRef(null);
  useEffect(() => {
    if (!loaded) return;
    setSaveStatus("saving");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await saveState({ curve, tasks, weekLog, chronotype, onboarded, mode });
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    }, 600);
    return () => clearTimeout(saveTimer.current);
  }, [curve, tasks, weekLog, chronotype, onboarded, mode, loaded]);

  // ---------- Derived ----------
  const hourNow = HOURS[nowIdx];
  const selTask = tasks.find((x) => x.id === selected);
  const minEnergy = selTask ? EFFORT[selTask.effort].min : null;
  const windows = useMemo(() => findWindows(curve, minEnergy), [curve, minEnergy]);
  const selColor = selTask ? t.effortColors[selTask.effort] : t.accent;

  const checkinSlot =
    hourNow >= 10 && hourNow < 12 ? "am" : hourNow >= 15 && hourNow < 17 ? "pm" : null;
  const showCheckin =
    onboarded && view === (native ? "checkin" : "today") && checkinSlot &&
    !checkinsDone.includes(checkinSlot) && !checkinDismissed.includes(checkinSlot);

  const palette = useMemo(() => effectivePalette(paletteOverrides), [paletteOverrides]);
  const todaysColorGroups = useMemo(() => {
    const todayKey = localDateKey();
    const rows = checkins.filter((c) => c.local_date === todayKey);
    return [...groupByCheckinGroup(rows).values()];
  }, [checkins]);

  // ---------- Actions ----------
  const learn = (evidence, rate, note, source) => {
    setPrevCurve(curve);
    const { next, touched } = applyEvidence(curve, nowIdx, evidence, rate);
    setCurve(next);
    setRecentHours(touched);
    setLearnNote(note);
    setLearnSource(source);
  };

  const learnFromTask = (effort) => {
    const ev = EFFORT[effort].evidence;
    const dir = ev > curve[nowIdx] ? "raised" : "eased";
    learn(ev, LEARN_RATE,
      `You finished ${EFFORT[effort].label.toLowerCase()} around ${fmtHour(hourNow)} — inferred your energy from that and ${dir} your curve there a touch.`,
      "task");
    setWeekLog((l) => [...l, [dayIdx, nowIdx, effort]]);
  };

  const learnFromCheckin = (level) => {
    const dir = level.value > curve[nowIdx] ? "raised" : "eased";
    learn(level.value, CHECKIN_RATE,
      `You said your energy felt ${level.label.toLowerCase()} around ${fmtHour(hourNow)} — ${dir} your curve there.`,
      "checkin");
    setCheckinsDone((c) => [...c, checkinSlot]);
  };

  const undoLearn = () => {
    if (prevCurve) setCurve(prevCurve);
    setPrevCurve(null);
    setLearnNote(null);
    setLearnSource(null);
    setRecentHours([]);
  };

  // Checking a task teaches the curve right away, then the task fades out and
  // is removed a few seconds later. Unchecking in time cancels the removal.
  const cancelRemoval = (id) => {
    (removeTimers.current[id] || []).forEach(clearTimeout);
    delete removeTimers.current[id];
    setLeavingIds((l) => l.filter((x) => x !== id));
  };

  const toggleDone = (task) => {
    const completing = !task.done;
    setTasks((ts) => ts.map((x) => (x.id === task.id ? { ...x, done: completing } : x)));
    if (!completing) {
      cancelRemoval(task.id);
      return;
    }
    learnFromTask(task.effort);
    const fade = setTimeout(() => setLeavingIds((l) => [...l, task.id]), FADE_AFTER_MS);
    const remove = setTimeout(() => {
      setTasks((ts) => ts.filter((x) => x.id !== task.id));
      setLeavingIds((l) => l.filter((x) => x !== task.id));
      setSelected((sel) => (sel === task.id ? null : sel));
      delete removeTimers.current[task.id];
    }, REMOVE_AFTER_MS);
    removeTimers.current[task.id] = [fade, remove];
  };

  useEffect(() => () => {
    Object.values(removeTimers.current).flat().forEach(clearTimeout);
  }, []);

  const addTask = (name, effort) =>
    setTasks((ts) => [...ts, { id: Date.now(), name, effort, done: false }]);

  const bumpCurve = (i, delta) =>
    setCurve((c) => c.map((v, j) => (j === i ? Math.min(1, Math.max(0.05, v + delta)) : v)));

  const handleAddCheckin = async (colors) => {
    const rows = await addCheckin({ localDate: localDateKey(), colors });
    setCheckins((cs) => [...cs, ...rows]);
  };

  const handleDeleteCheckin = async (groupId) => {
    setCheckins((cs) => cs.filter((c) => c.checkin_group_id !== groupId));
    await deleteCheckinGroup(groupId);
  };

  const handleSavePaletteEntry = async (entry) => {
    setPaletteOverrides((ov) => [...ov.filter((o) => o.color_key !== entry.color_key), entry]);
    await savePaletteEntry(entry);
  };

  const handleCreateJournalEntry = async (localDate, body, colorCheckinGroupId) => {
    const row = await createEntry({ localDate, body, colorCheckinGroupId });
    setJournalEntries((es) => [...es, row]);
    return row;
  };

  const handleUpdateJournalEntry = async (id, patch) => {
    setJournalEntries((es) => es.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    await updateEntry(id, patch);
  };

  const handleDeleteJournalEntry = async (id) => {
    setJournalEntries((es) => es.filter((e) => e.id !== id));
    await deleteEntry(id);
  };

  const handleExportAllData = () => {
    const text = exportAllDataText({ curve, chronotype, tasks, weekLog, checkins, journalEntries });
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tideline-data-export.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAllData = async () => {
    await Promise.all([clearState(), clearAllColorData(), clearAllEntries()]);
    setCurve(CURVES.between);
    setTasks([]);
    setWeekLog([]);
    setChronotype(null);
    setPaletteOverrides([]);
    setCheckins([]);
    setJournalEntries([]);
    setSelected(null);
    setLearnNote(null);
    setLearnSource(null);
    setPrevCurve(null);
    setView(HOME_VIEW);
  };

  const handleDeleteAccount = async () => {
    await deleteAccount();
    await signOut();
  };

  const finishOnboarding = (ct) => {
    setChronotype(ct);
    setCurve(ct ? CURVES[ct] : CURVES.between);
    setOnboarded(true);
  };

  const resetAll = async () => {
    await clearState();
    setCurve(CURVES.between); setTasks(SEED_TASKS); setWeekLog(SEED_WEEK_LOG);
    setChronotype(null); setOnboarded(false); setMode("light");
    setSelected(null); setLearnNote(null); setLearnSource(null); setPrevCurve(null);
    setCheckinsDone([]); setCheckinDismissed([]); setView(HOME_VIEW);
  };

  // ---------- Render ----------
  const splash = !splashDone && (
    <Splash
      theme={t}
      ready={session !== undefined && (supabaseReady ? !userId || loaded : loaded)}
      onDone={() => setSplashDone(true)}
    />
  );

  if (supabaseReady && session === null) {
    return <>{splash}<AuthScreen theme={t} mode={mode} /></>;
  }

  if (session === undefined || !loaded) {
    return <>{splash}<div style={{ minHeight: "100vh", background: t.bg }} /></>;
  }

  if (!onboarded) {
    return <>{splash}<Onboarding theme={t} mode={mode} onFinish={finishOnboarding} /></>;
  }

  return (
    <>
    {splash}
    <div style={{
      minHeight: "100vh", background: t.bg, color: t.ink, transition: "background 240ms ease, color 240ms ease",
      paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)",
    }}>
      <div style={{
        maxWidth: 720, margin: "0 auto", padding: "56px 24px 48px",
        paddingLeft: "max(24px, env(safe-area-inset-left))", paddingRight: "max(24px, env(safe-area-inset-right))",
      }}>

        <header style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 36 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <svg width="26" height="10" viewBox="0 0 26 10" fill="none" aria-hidden="true">
              <path d="M1 6 C 4 2, 7 2, 10 5 S 15 8, 17 5 S 22 3, 25 4" stroke="#9EB398" strokeWidth="1.3" strokeLinecap="round" fill="none" />
              <path d="M1 5 C 4 8, 7 8, 10 4 S 15 1, 17 4 S 22 6, 25 5" stroke="#9B97B8" strokeWidth="1.3" strokeLinecap="round" fill="none" />
              <path d="M1 7 C 4 4, 7 4, 10 6 S 15 9, 17 6 S 22 4.5, 25 6" stroke="#C5A578" strokeWidth="1.3" strokeLinecap="round" fill="none" />
            </svg>
            <span className="mono" style={{ fontSize: 11, letterSpacing: "0.22em", color: t.accentText }}>
              TIDELINE
            </span>
          </div>
          <h1 style={{ fontSize: "clamp(22px, 5.5vw, 28px)", fontWeight: 500, letterSpacing: "-0.01em", margin: 0, lineHeight: 1.3 }}>
            Life has a rhythm.<br /><span style={{ color: t.accentText }}>Find yours.</span>
          </h1>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, alignItems: "center", marginTop: 18 }}>
            <span className="mono" style={{ fontSize: 10, color: saveStatus === "error" ? t.danger : t.inkFaint, letterSpacing: "0.08em" }}>
              {saveStatus === "saving" ? "SAVING…" : saveStatus === "saved" ? (supabaseReady ? "SYNCED" : "SAVED") : saveStatus === "error" ? "SAVE FAILED" : ""}
            </span>
            <button
              onClick={() => setShowPrivacy(true)}
              style={{ border: "none", background: "transparent", color: t.inkFaint, fontSize: 12, padding: "0 6px" }}
            >
              Privacy & data
            </button>
            {supabaseReady && (
              <button
                onClick={signOut}
                style={{ border: "none", background: "transparent", color: t.inkFaint, fontSize: 12, padding: "0 6px" }}
              >
                Sign out
              </button>
            )}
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

        <UpdateBanner theme={t} />
        <OfflineBanner theme={t} />

        <div className="primary-nav" style={{
          display: "flex", gap: 4, marginBottom: 20, borderBottom: `1px solid ${t.line}`,
          overflowX: "auto", WebkitOverflowScrolling: "touch",
        }}>
          {(native
            ? [["energy", "Energy"], ["checkin", "Check-in"], ["tasks", "Tasks"], ["journal", "Journal"], ["rhythm", "Your rhythm"]]
            : [["today", "Today"], ["journal", "Journal"], ["rhythm", "Your rhythm"]]
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setView(k)}
              aria-current={view === k ? "page" : undefined}
              style={{
                border: "none", background: "transparent", whiteSpace: "nowrap",
                padding: native ? "10px 12px" : "10px 16px",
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

        {(() => {
          const checkinBlock = (
            <>
              <InstallPrompt theme={t} mode={mode} />

              <ColorCheckIn
                theme={t}
                mode={mode}
                palette={palette}
                todaysGroups={todaysColorGroups}
                onAdd={handleAddCheckin}
                onDelete={handleDeleteCheckin}
                onSavePaletteEntry={handleSavePaletteEntry}
              />

              <button
                onClick={() => { setJournalDate(localDateKey()); setView("journal"); }}
                style={{
                  display: "block", margin: "-8px 0 16px", border: "none", background: "transparent",
                  color: t.accentText, fontSize: 13, fontWeight: 500, padding: 0,
                }}
              >
                Write in your journal →
              </button>

              {showCheckin && (
                <CheckIn
                  theme={t}
                  onAnswer={learnFromCheckin}
                  onDismiss={() => setCheckinDismissed((d) => [...d, checkinSlot])}
                />
              )}
            </>
          );

          const energyBlock = (
            <>
              <p className="mono" style={{ fontSize: 10.5, letterSpacing: "0.1em", color: t.inkFaint, margin: "0 0 10px" }}>
                SCHEDULE WITH YOUR ENERGY, NOT THE CLOCK
              </p>

              <EnergyWave
                theme={t}
                curve={curve}
                nowIdx={nowIdx}
                dayLabel={DAYS[dayIdx]}
                windows={windows}
                minEnergy={minEnergy}
                selColor={selColor}
                recentHours={recentHours}
                lastSource={learnSource}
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
                    <span style={{ fontWeight: 500, color: t.accentText }}>Learned · </span>{learnNote}
                  </span>
                  <button
                    onClick={undoLearn}
                    style={{ border: "none", background: "transparent", color: t.accentText, fontSize: 13, fontWeight: 500, whiteSpace: "nowrap" }}
                  >
                    Undo
                  </button>
                </div>
              )}
            </>
          );

          const tasksBlock = (
            <>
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
                leavingIds={leavingIds}
              />
            </>
          );

          const journalBlock = (
            <JournalView
              theme={t}
              entries={journalEntries}
              checkins={checkins}
              selectedDate={journalDate}
              onChangeDate={setJournalDate}
              onCreateEntry={handleCreateJournalEntry}
              onUpdateEntry={handleUpdateJournalEntry}
              onDeleteEntry={handleDeleteJournalEntry}
            />
          );

          const rhythmBlock = (
            <YourRhythm
              theme={t}
              weekLog={weekLog}
              checkins={checkins}
              calendarMonth={calendarMonth}
              onPrevMonth={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
              onNextMonth={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
              onDeleteCheckinGroup={handleDeleteCheckin}
              onReset={supabaseReady ? null : resetAll}
            />
          );

          if (native) {
            if (view === "energy") return energyBlock;
            if (view === "checkin") return checkinBlock;
            if (view === "tasks") return tasksBlock;
            if (view === "journal") return journalBlock;
            return rhythmBlock;
          }

          if (view === "today") {
            return <>{checkinBlock}{energyBlock}{tasksBlock}</>;
          }
          if (view === "journal") return journalBlock;
          return rhythmBlock;
        })()}

        <footer className="mono" style={{ marginTop: 56, fontSize: 10.5, color: t.inkFaint, textAlign: "center", letterSpacing: "0.1em" }}>
          TIDELINE
        </footer>
      </div>
    </div>
    {showPrivacy && (
      <PrivacyPanel
        theme={t}
        mode={mode}
        onClose={() => setShowPrivacy(false)}
        onExport={handleExportAllData}
        onDeleteAll={handleDeleteAllData}
        onDeleteAccount={supabaseReady ? handleDeleteAccount : null}
      />
    )}
    </>
  );
}
