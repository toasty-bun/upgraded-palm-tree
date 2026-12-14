import { useState, useMemo, useEffect, useRef, useCallback } from "react";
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
import ColorCalendar from "./components/ColorCalendar.jsx";
import JournalNavigation, { JournalIcon } from "./components/JournalNavigation.jsx";
import InstallPrompt from "./components/InstallPrompt.jsx";
import UpdateBanner from "./components/UpdateBanner.jsx";
import OfflineBanner from "./components/OfflineBanner.jsx";
import JournalView from "./components/JournalView.jsx";
import YourRhythm from "./components/YourRhythm.jsx";
import PrivacyPanel from "./components/PrivacyPanel.jsx";
import LoadErrorScreen from "./components/LoadErrorScreen.jsx";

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

const HOME_VIEW = "today";

export default function App() {
  const native = isNative();
  const [mode, setMode] = useState("light");
  const t = THEMES[mode];

  const [loaded, setLoaded] = useState(false);
  // Set when loading saved state failed. While it's set nothing is saved, so
  // a bad connection can't write empty data over the real row.
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loading, setLoading] = useState(false);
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
  const [customizing, setCustomizing] = useState(false);
  const settings = useRef(null);
  const closePrivacy = useCallback(() => setShowPrivacy(false), []);

  const navigate = (destination) => {
    if (settings.current) settings.current.open = false;
    if (destination === view) return;
    setView(destination);
    window.scrollTo(0, 0);
  };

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
    setLoadError(false);
    setOnboarded(false);
    setSelected(null);
    setView(HOME_VIEW);
    setCustomizing(false);
  };

  // ---------- Load (once per signed-in user, again on retry) ----------
  // Saving stays off (loaded === false) until this load has succeeded. A
  // failed load shows the retry screen; it is never treated as a new account.
  useEffect(() => {
    if (supabaseReady && !userId) return;
    let cancelled = false;
    setLoaded(false);
    setLoading(true);
    (async () => {
      let s;
      try {
        s = await loadState();
      } catch {
        if (!cancelled) {
          setLoadError(true);
          setLoading(false);
        }
        return;
      }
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
      setLoadError(false);
      setLoading(false);
      setLoaded(true);
    })();
    return () => { cancelled = true; };
  }, [userId, loadAttempt]);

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
    onboarded && checkinSlot &&
    !checkinsDone.includes(checkinSlot) && !checkinDismissed.includes(checkinSlot);

  const palette = useMemo(() => effectivePalette(paletteOverrides), [paletteOverrides]);
  const todayKey = localDateKey();
  const todaysColorGroups = useMemo(() => {
    const rows = checkins.filter((c) => c.local_date === todayKey);
    return [...groupByCheckinGroup(rows).values()];
  }, [checkins, todayKey]);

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
    const rows = await addCheckin({ localDate: todayKey, colors });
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
      web={!native}
      ready={session !== undefined && (loadError || (supabaseReady ? !userId || loaded : loaded))}
      onDone={() => setSplashDone(true)}
    />
  );

  if (supabaseReady && session === null) {
    return <>{splash}<AuthScreen theme={t} mode={mode} /></>;
  }

  if (loadError) {
    return (
      <>
        {splash}
        <LoadErrorScreen
          theme={t}
          mode={mode}
          retrying={loading}
          onRetry={() => setLoadAttempt((n) => n + 1)}
          onSignOut={supabaseReady ? signOut : null}
        />
      </>
    );
  }

  if (session === undefined || !loaded) {
    return <>{splash}<div style={{ minHeight: "100vh", background: t.bg }} /></>;
  }

  if (!onboarded) {
    return <>{splash}<Onboarding theme={t} mode={mode} onFinish={finishOnboarding} /></>;
  }

  const energyBlock = (
    <>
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
    <div className="workspace-intentions">
      {selTask && (
        <p style={{ margin: "0 0 16px", fontSize: 14, color: t.inkSoft, fontWeight: 300 }}>
          <span style={{ color: selColor, fontWeight: 500 }}>{EFFORT[selTask.effort].label}</span>
          {" — "}
          {windows.length ? (
            <>best at <span className="mono" style={{ color: t.ink }}>
              {windows.map(([a, b]) => `${fmtHour(HOURS[a])}–${fmtHour(HOURS[b])}`).join(", ")}
            </span></>
          ) : (
            "no matching window today"
          )}
        </p>
      )}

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
    </div>
  );

  const fullDate = new Date(`${todayKey}T12:00:00`).toLocaleDateString(undefined, {
    weekday: "long", month: "long", day: "numeric",
  });
  const statusLabel = saveStatus === "saving" ? "Saving…" : saveStatus === "error" ? "Save failed"
    : saveStatus === "saved" ? (supabaseReady ? "Synced" : "Saved") : "";

  return (
    <>
      {splash}
      <div className="journal-app" data-platform={native ? "native" : "web"} style={{
        "--page": t.bg, "--paper": t.surface, "--ink": t.ink, "--ink-soft": t.inkSoft,
        "--muted": t.inkFaint, "--line": t.line, "--accent-text": t.accentText,
        "--accent-wash": t.accentSoft, "--danger": t.danger,
      }}>
        <div className="journal-shell">
          <header className="journal-header">
            <button className="journal-wordmark" onClick={() => {
              if (native) navigate("today");
              else window.scrollTo(0, 0);
            }} aria-label="Tideline home">tideline</button>
            <div className="header-actions">
              <span className="header-status" role="status" data-error={saveStatus === "error"}>{statusLabel}</span>
              <button className="header-theme" onClick={() => setMode(mode === "light" ? "dark" : "light")}
                aria-label={mode === "light" ? "Switch to dark mode" : "Switch to light mode"}>
                {mode === "light" ? "☾" : "☀"}
              </button>
              <details className="settings-menu" ref={settings} onKeyDown={(event) => {
                if (event.key === "Escape" && settings.current.open && !showPrivacy) {
                  settings.current.open = false;
                  settings.current.querySelector("summary").focus();
                  event.stopPropagation();
                }
              }}>
                <summary aria-label="Settings">
                  <JournalIcon path="M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4" />
                </summary>
                <div className="settings-options">
                  <button onClick={() => setMode(mode === "light" ? "dark" : "light")}>
                    {mode === "light" ? "Use dark mode" : "Use light mode"}
                  </button>
                  <button onClick={() => {
                    setCustomizing(true);
                    navigate("today");
                    requestAnimationFrame(() => document.getElementById("customize-palette")?.focus());
                  }}>Customize colors</button>
                  <button onClick={() => setShowPrivacy(true)}>Privacy & data</button>
                  {supabaseReady && <button onClick={signOut}>Sign out</button>}
                </div>
              </details>
            </div>
          </header>

          {native && <JournalNavigation view={view} onNavigate={navigate} />}

          <UpdateBanner theme={t} />
          <OfflineBanner theme={t} />

          <main className="journal-workspace" data-view={view} aria-label="Tideline journal">
            {view === "today" && (
              <div className="workspace-greeting">
                <time dateTime={todayKey}>{fullDate}</time>
                <h1>A little space for today.</h1>
                <p>Life has a rhythm. Find yours.</p>
              </div>
            )}

            <div className="workspace-today">
              <InstallPrompt theme={t} mode={mode} />
              <time className="today-date" dateTime={todayKey}>{fullDate}</time>
              <ColorCheckIn
                theme={t} mode={mode} palette={palette} todaysGroups={todaysColorGroups}
                onAdd={handleAddCheckin} onDelete={handleDeleteCheckin} onSavePaletteEntry={handleSavePaletteEntry}
                customizing={customizing} onToggleCustomize={() => setCustomizing((open) => !open)}
              />
              <button className="journal-text-button" onClick={() => {
                setJournalDate(todayKey);
                if (native) {
                  navigate("journal");
                } else {
                  const heading = document.getElementById("journal-heading");
                  heading?.focus({ preventScroll: true });
                  heading?.scrollIntoView({ block: "start" });
                }
              }}>
                Write in your journal →
              </button>
              {showCheckin && (
                <CheckIn theme={t} onAnswer={learnFromCheckin}
                  onDismiss={() => setCheckinDismissed((d) => [...d, checkinSlot])} />
              )}
            </div>

            <section className="workspace-rhythm" aria-label="Energy and intentions">
              <h1 className="focused-heading">Your rhythm</h1>
              {energyBlock}
              {tasksBlock}
            </section>

            <div className="workspace-records">
              <section className="workspace-history" aria-labelledby="history-heading">
                <h2 id="history-heading">A month in color</h2>
                <ColorCalendar theme={t} checkins={checkins} month={calendarMonth}
                  onPrevMonth={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
                  onNextMonth={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
                  onDeleteGroup={handleDeleteCheckin} />
                <p className="history-note">Every color belongs here.</p>
              </section>
              <section className="workspace-week" aria-label="Weekly rhythm">
                <YourRhythm theme={t} weekLog={weekLog} onReset={supabaseReady ? null : resetAll} />
              </section>
            </div>

            <section className="workspace-journal" hidden={native && view !== "journal"} aria-labelledby="journal-heading">
              <h1 id="journal-heading" tabIndex={native ? undefined : -1}>Journal</h1>
              <JournalView theme={t} entries={journalEntries} checkins={checkins}
                selectedDate={journalDate} onChangeDate={setJournalDate}
                onCreateEntry={handleCreateJournalEntry} onUpdateEntry={handleUpdateJournalEntry}
                onDeleteEntry={handleDeleteJournalEntry} />
            </section>
          </main>
        </div>
      </div>
      {showPrivacy && (
        <PrivacyPanel theme={t} mode={mode}
          onClose={closePrivacy}
          onExport={handleExportAllData} onDeleteAll={handleDeleteAllData}
          onDeleteAccount={supabaseReady ? handleDeleteAccount : null} />
      )}
    </>
  );
}
