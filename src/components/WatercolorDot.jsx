const PATTERNS = ["", " watercolor-dot-bloom", " watercolor-dot-tide"];

export default function WatercolorDot({ color, size = 16 }) {
  // Keep the same texture for a pigment wherever its saved color appears.
  const pigment = Number.parseInt(color.slice(1), 16) || 0;
  const pattern = PATTERNS[pigment % PATTERNS.length];
  return (
    <span
      aria-hidden="true"
      className={`watercolor-dot${pattern}`}
      style={{ "--pigment": color, "--dot-size": `${size}px` }}
    />
  );
}
