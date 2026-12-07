import { DEFAULT_PALETTE } from "../lib/emotion.js";

const ATLAS_WIDTH = 1536;
const ATLAS_HEIGHT = 1024;

// Bounds of each painted circle in the supplied grid, in reading order.
const SWATCHES = [
  ["#635471", 58, 18, 354, 329],
  ["#aa92bf", 424, 20, 342, 328],
  ["#a3b68b", 777, 18, 348, 332],
  ["#e6a958", 1134, 20, 349, 335],
  ["#437f92", 60, 355, 346, 319],
  ["#819ecc", 416, 352, 339, 324],
  ["#c697c0", 768, 358, 351, 317],
  ["#dd8e84", 1129, 360, 350, 316],
  ["#607862", 56, 679, 348, 321],
  ["#91bdb0", 409, 678, 352, 329],
  ["#d4ad6b", 767, 681, 351, 323],
  ["#b69aad", 1122, 681, 351, 325],
];

const DEFAULT_ART = [2, 3, 1, 6, 5, 0, 7, 10];
const defaultSwatches = new Map(DEFAULT_PALETTE.map(({ hex }, i) => [hex.toLowerCase(), SWATCHES[DEFAULT_ART[i]]]));

function channels(hex) {
  const rgb = Number.parseInt(hex.slice(1), 16);
  return [rgb >> 16 & 255, rgb >> 8 & 255, rgb & 255];
}

const artColors = SWATCHES.map(([hex]) => channels(hex));

function closestSwatch(hex) {
  const [red, green, blue] = channels(hex);
  let best = 0;
  let smallestDistance = Infinity;
  artColors.forEach(([r, g, b], index) => {
    const distance = 2 * (red - r) ** 2 + 4 * (green - g) ** 2 + 3 * (blue - b) ** 2;
    if (distance < smallestDistance) {
      best = index;
      smallestDistance = distance;
    }
  });
  return SWATCHES[best];
}

export default function WatercolorDot({ color, size = 16 }) {
  const hex = color.toLowerCase();
  const original = defaultSwatches.get(hex);
  const [, x, y, width, height] = original ?? closestSwatch(hex);
  return (
    <span
      aria-hidden="true"
      className={original ? "watercolor-dot" : "watercolor-dot watercolor-dot-tinted"}
      style={{
        "--pigment": color,
        "--dot-size": `${size}px`,
        backgroundSize: `${ATLAS_WIDTH / width * 100}% ${ATLAS_HEIGHT / height * 100}%`,
        backgroundPosition: `${x / (ATLAS_WIDTH - width) * 100}% ${y / (ATLAS_HEIGHT - height) * 100}%`,
      }}
    />
  );
}
