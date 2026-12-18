// Generates the placeholder mandala artworks in public/art (staging only — replace with original client photos).
// Run: node scripts/make-art.mjs
import fs from "node:fs";

const PALETTES = [
  ["#f3e4d2", "#7a2e17", "#c9a35a"],
  ["#7a2e17", "#f4e1c6", "#d9b26f"],
  ["#efe3d3", "#4a2a1c", "#b5562f"],
  ["#3d1f16", "#e9c98f", "#c46a3c"],
  ["#f6ede2", "#8e3d1d", "#6f7d4f"],
  ["#e9d9c6", "#3d1f16", "#a8442a"],
  ["#5a2412", "#f1d9b5", "#e0b46a"],
  ["#f4e9dc", "#6b2a14", "#bf8a3b"],
  ["#2f1a14", "#e6c08a", "#d07a4a"],
  ["#efe0cc", "#5c2a18", "#9c6b2f"],
];

const petal = (r, len, w) =>
  `M0 ${-r}C${w} ${-r - len * 0.35} ${w * 0.55} ${-r - len * 0.85} 0 ${-r - len}C${-w * 0.55} ${-r - len * 0.85} ${-w} ${-r - len * 0.35} 0 ${-r}Z`;

function ring(id, n, offset) {
  return Array.from({ length: n }, (_, k) => `<use href="#${id}" transform="rotate(${offset + (360 / n) * k})"/>`).join("");
}
function dots(n, r, size, fill) {
  return Array.from({ length: n }, (_, k) => {
    const a = (Math.PI * 2 * k) / n;
    return `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${size}" fill="${fill}"/>`;
  }).join("");
}

function svg(i) {
  const [bg, ink, gold] = PALETTES[i];
  const a = 8 + (i % 3) * 2, b = 12 + (i % 4) * 2, c = 20 + (i % 2) * 4;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-300 -375 600 750" role="img">
<defs>
<radialGradient id="g" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="${gold}" stop-opacity=".25"/><stop offset="1" stop-color="${bg}" stop-opacity="0"/></radialGradient>
<path id="p1" d="${petal(42, 58, 24)}" fill="none" stroke="${ink}" stroke-width="3"/>
<path id="p2" d="${petal(118, 78, 30)}" fill="${gold}" fill-opacity=".18" stroke="${ink}" stroke-width="2.4"/>
<path id="p3" d="${petal(206, 40, 12)}" fill="${ink}" fill-opacity=".85"/>
<path id="p4" d="${petal(262, 26, 9)}" fill="none" stroke="${gold}" stroke-width="2"/>
</defs>
<rect x="-300" y="-375" width="600" height="750" fill="${bg}"/>
<rect x="-300" y="-375" width="600" height="750" fill="url(#g)"/>
<g transform="rotate(${i * 7})">
<circle r="34" fill="${ink}"/><circle r="22" fill="${gold}"/><circle r="10" fill="${bg}"/>
${ring("p1", a, 0)}${dots(a * 2, 108, 4, gold)}${ring("p2", b, 180 / b)}
<circle r="200" fill="none" stroke="${ink}" stroke-width="1.5" stroke-dasharray="2 6"/>
${ring("p3", c, 0)}${dots(c * 2, 252, 3.2, ink)}${ring("p4", c, 180 / c)}
<circle r="296" fill="none" stroke="${gold}" stroke-width="1.2"/>
</g>
</svg>`;
}

fs.mkdirSync("public/art", { recursive: true });
PALETTES.forEach((_, i) => fs.writeFileSync(`public/art/art-${String(i + 1).padStart(2, "0")}.svg`, svg(i)));
console.log(`wrote ${PALETTES.length} artworks to public/art`);
