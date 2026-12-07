export default function WatercolorDot({ color, size = 16 }) {
  return (
    <span
      aria-hidden="true"
      className="watercolor-dot"
      style={{ "--pigment": color, "--dot-size": `${size}px` }}
    />
  );
}
