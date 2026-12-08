// ---------- Themes ----------
// inkFaint, accentText, and effortColors are tuned to hit >=4.5:1 contrast
// against both bg and surface (WCAG AA for normal text). accent itself is
// kept at its original, slightly lower-contrast value for decorative/graphic
// uses only (chart strokes, focus rings, borders) where WCAG's 3:1 non-text
// threshold applies instead — use accentText wherever the color sits behind
// or in front of actual readable text.
export const THEMES = {
  light: {
    bg: "#F8F5EE", surface: "#EEE9E3", ink: "#393139", inkSoft: "#655D65",
    inkFaint: "#696169", line: "#D8CEC4", accent: "#718368", accentText: "#51674E",
    accentSoft: "rgba(126,140,122,0.12)",
    waveTop: "#C9A26B", waveBottom: "#7E8C7A",
    shadow: "0 1px 2px rgba(35,34,43,0.04)",
    effortColors: { deep: "#755A38", steady: "#51674E", light: "#625C79" },
    danger: "#8B4844",
  },
  dark: {
    bg: "#19191B", surface: "#242427", ink: "#F1EAE1", inkSoft: "#C5B8AC",
    inkFaint: "#A99B8F", line: "#39393E", accent: "#9EB398", accentText: "#9EB398",
    accentSoft: "rgba(158,179,152,0.14)",
    waveTop: "#D8B47E", waveBottom: "#9EB398",
    shadow: "0 1px 2px rgba(0,0,0,0.3)",
    effortColors: { deep: "#D8B47E", steady: "#9EB398", light: "#A3A1C7" },
    danger: "#C77B75",
  },
};

/** Push theme colors into CSS variables so the stylesheet can use them too. */
export function applyThemeVars(theme) {
  const root = document.documentElement;
  root.style.setProperty("--accent", theme.accent);
  root.style.setProperty("--ink-faint", theme.inkFaint);
  root.style.colorScheme = theme === THEMES.dark ? "dark" : "light";
  root.style.backgroundColor = theme.bg;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.content = theme.bg;
  }
}
