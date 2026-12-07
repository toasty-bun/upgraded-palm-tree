export default function WatercolorDot({ color, size = 16 }) {
  // Keep the same texture for a pigment wherever its saved color appears.
  const bloom = Number.parseInt(color.slice(-2), 16) % 2 === 1;
  return (
    <span
      aria-hidden="true"
      className={bloom ? "watercolor-dot watercolor-dot-bloom" : "watercolor-dot"}
      style={{ "--pigment": color, "--dot-size": `${size}px` }}
    />
  );
}
