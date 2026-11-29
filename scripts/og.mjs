/**
 * Generates public/og.png (1200x630): the character at rest on porcelain
 * with the wordmark (COPY.md §7). Run with `node scripts/og.mjs`. Uses
 * the placeholder character; re-run when the real art lands.
 */
import { Resvg } from "@resvg/resvg-js";
import { writeFileSync } from "node:fs";

// Placeholder character geometry (viewBox 0 0 120 192), placed on the line.
const T = "translate(840 260) scale(1.57)";
const character = `
  <g transform="${T}" fill="none" stroke="#17171A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <g transform="rotate(9 60 108)"><path d="M60 108 L60 150"/><path d="M60 150 L60 191"/><path d="M60 191 L72 191"/></g>
    <g transform="rotate(-11 60 108)"><path d="M60 108 L60 150"/><path d="M60 150 L60 191"/><path d="M60 191 L72 191"/></g>
    <path d="M60 70 L60 108"/>
    <rect x="54" y="62" width="12" height="46" rx="4"/>
    <path d="M60 54 L60 62"/>
    <circle cx="60" cy="44" r="10"/>
    <path d="M50 40 Q60 30 70 39"/>
    <path d="M70 39 L84 42"/>
    <path d="M60 70 L60 108"/>
  </g>
  <path d="M73 47 L80 49 L73 52 Z" transform="${T}" fill="#D9502F"/>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#F2F0EB"/>
  <text x="84" y="300" font-family="Switzer" font-weight="500" font-size="112" letter-spacing="-4" fill="#17171A">Ammar</text>
  <text x="88" y="352" font-family="Martian Mono" font-size="22" letter-spacing="5" fill="#6E6E73">SENIOR PRODUCT DESIGNER · VILNIUS</text>
  <line x1="0" y1="560" x2="1200" y2="560" stroke="#17171A" stroke-width="2.6"/>
  ${character}
</svg>`;

const resvg = new Resvg(svg, {
  background: "#F2F0EB",
  font: {
    fontFiles: ["scripts/og-fonts/Switzer-Medium.ttf", "scripts/og-fonts/MartianMono.ttf"],
    loadSystemFonts: false,
    defaultFontFamily: "Switzer",
  },
});
const png = resvg.render().asPng();
writeFileSync("public/og.png", png);
console.log(`wrote public/og.png (${png.length} bytes)`);
