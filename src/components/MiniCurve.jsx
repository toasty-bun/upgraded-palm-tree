export default function MiniCurve({ data, color, w = 120, h = 36 }) {
  const p = 4;
  const x = (i) => p + (i / (data.length - 1)) * (w - p * 2);
  const y = (v) => h - p - v * (h - p * 2);
  let d = `M ${x(0)} ${y(data[0])}`;
  for (let i = 1; i < data.length; i++) d += ` L ${x(i)} ${y(data[i])}`;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      style={{ width: "100%", maxWidth: w, height: "auto", display: "block" }}
      aria-hidden="true"
    >
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
