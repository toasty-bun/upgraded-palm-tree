// ---------- Storage adapter ----------
// One tiny interface so the rest of the app never touches the backend directly.
// Today: localStorage. Later: swap these three functions for Supabase/Firebase
// calls and nothing else in the app changes.

const KEY = "tideline-state-v1";

export async function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export async function clearState() {
  localStorage.removeItem(KEY);
}
