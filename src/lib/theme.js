// ---------- Themes ----------
export const THEMES = {
  light: {
    bg: "#FAF9F6", surface: "#FFFFFF", ink: "#23222B", inkSoft: "#6E6B7A",
    inkFaint: "#A5A2B0", line: "#E8E6E0", accent: "#7E8C7A",
    accentSoft: "rgba(126,140,122,0.12)",
    waveTop: "#C9A26B", waveBottom: "#7E8C7A",
    shadow: "0 1px 2px rgba(35,34,43,0.04)",
    effortColors: { deep: "#9A7B4F", steady: "#7E8C7A", light: "#8B8AA6" },
  },
  dark: {
    bg: "#16151C", surface: "#1E1D26", ink: "#ECEAF2", inkSoft: "#A5A2B0",
    inkFaint: "#6E6B7A", line: "#2C2B36", accent: "#9DB096",
    accentSoft: "rgba(157,176,150,0.14)",
    waveTop: "#D8B47E", waveBottom: "#9DB096",
    shadow: "0 1px 2px rgba(0,0,0,0.3)",
    effortColors: { deep: "#D8B47E", steady: "#9DB096", light: "#A3A1C7" },
  },
};

/** Push theme colors into CSS variables so the stylesheet can use them too. */
export function applyThemeVars(theme) {
  const root = document.documentElement;
  root.style.setProperty("--accent", theme.accent);
  root.style.setProperty("--ink-faint", theme.inkFaint);
}
