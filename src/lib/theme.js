// ---------- Themes ----------
// inkFaint, accentText, and effortColors are tuned to hit >=4.5:1 contrast
// against both bg and surface (WCAG AA for normal text). accent itself is
// kept at its original, slightly lower-contrast value for decorative/graphic
// uses only (chart strokes, focus rings, borders) where WCAG's 3:1 non-text
// threshold applies instead — use accentText wherever the color sits behind
// or in front of actual readable text.
export const THEMES = {
  light: {
    bg: "#FAF9F6", surface: "#FFFFFF", ink: "#23222B", inkSoft: "#6E6B7A",
    inkFaint: "#72707A", line: "#E8E6E0", accent: "#7E8C7A", accentText: "#697566",
    accentSoft: "rgba(126,140,122,0.12)",
    waveTop: "#C9A26B", waveBottom: "#7E8C7A",
    shadow: "0 1px 2px rgba(35,34,43,0.04)",
    effortColors: { deep: "#896D46", steady: "#697566", light: "#707086" },
    danger: "#A25F5A",
  },
  dark: {
    bg: "#16151C", surface: "#1E1D26", ink: "#ECEAF2", inkSoft: "#A5A2B0",
    inkFaint: "#878591", line: "#2C2B36", accent: "#9DB096", accentText: "#9DB096",
    accentSoft: "rgba(157,176,150,0.14)",
    waveTop: "#D8B47E", waveBottom: "#9DB096",
    shadow: "0 1px 2px rgba(0,0,0,0.3)",
    effortColors: { deep: "#D8B47E", steady: "#9DB096", light: "#A3A1C7" },
    danger: "#C0716B",
  },
};

/** Push theme colors into CSS variables so the stylesheet can use them too. */
export function applyThemeVars(theme) {
  const root = document.documentElement;
  root.style.setProperty("--accent", theme.accent);
  root.style.setProperty("--ink-faint", theme.inkFaint);
}
