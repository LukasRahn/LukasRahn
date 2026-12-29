// Builds the pictures of the profile README:
//
//   name-{dark,light}.svg   my name as the page's heading
//   <project>.svg           one small object per project, the same file on both themes
//
// The lettering is converted to outlines, so it looks the same everywhere. trunkr.svg is the
// app's own icon, drawn once and kept. To rebuild after a change:
//
//   npm i --no-save opentype.js@1 @fontsource/funnel-display@5
//   node assets/build-assets.mjs
//
// Typeface: Funnel Display (SIL Open Font License 1.1).

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import opentype from 'opentype.js'

const here = dirname(fileURLToPath(import.meta.url))
const save = (name, svg) => writeFileSync(join(here, name), svg.trim().replace(/\n\s*/g, '\n') + '\n')

// ---------------------------------------------------------------- name

const buf = readFileSync('node_modules/@fontsource/funnel-display/files/funnel-display-latin-600-normal.woff')
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))

for (const [theme, color] of [['dark', '#f0f6fc'], ['light', '#1f2328']]) {
  const path = font.getPath('Lukas Rahn', 0, 0, 64, { kerning: true, letterSpacing: -0.025 })
  const b = path.getBoundingBox()
  const box = [b.x1, b.y1 - 1, b.x2 - b.x1 + 1, b.y2 - b.y1 + 2].map((v) => Math.round(v * 10) / 10)
  save(
    `name-${theme}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" width="${box[2]}" height="${box[3]}" role="img" aria-label="Lukas Rahn">
    <path d="${path.toPathData(1)}" fill="${color}"/>
    </svg>`,
  )
}

// ---------------------------------------------------------------- objects (48 x 48)

// The canvas is 8 taller than the object: on a narrow screen that keeps the third line of
// text beside the picture. Any taller than 58 and it reaches into the next project, as the
// profile page sets its text at 14 px.

const object = (name, body) =>
  save(`${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 56" width="48" height="56">\n${body.trim()}\n</svg>`)

// A laptop with a sleepy face in its notch.
object('notchlock', `
  <rect x="4" y="6" width="40" height="30" rx="5" fill="#5b7cfa"/>
  <path d="M11 6h26v9a6 6 0 0 1-6 6H17a6 6 0 0 1-6-6z" fill="#0b0d12"/>
  <g fill="none" stroke="#fff" stroke-linecap="round">
    <path d="M18 12.500h.01M30 12.500h.01" stroke-width="3.2"/>
    <path d="M21.5 13.500a2.5 2.5 0 0 0 5 0" stroke-width="1.8"/>
  </g>
  <rect x="1" y="38" width="46" height="4.5" rx="2.25" fill="#8d97a5"/>`)

// A status badge with a heartbeat.
object('claude-pulse', `
  <rect x="1" y="10" width="46" height="28" rx="14" fill="#8a63d2"/>
  <path d="M9 24h7l4-7 7 14 4-7h8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`)

// Three candles of a price chart.
object('traderepublicapi', `
  <g stroke-width="2.5" stroke-linecap="round">
    <path d="M9 17v26" stroke="#2da160"/><path d="M24 10v26" stroke="#e5484d"/><path d="M39 5v26" stroke="#2da160"/>
  </g>
  <rect x="3.5" y="23" width="11" height="14" rx="2.5" fill="#2da160"/>
  <rect x="18.5" y="16" width="11" height="13" rx="2.5" fill="#e5484d"/>
  <rect x="33.5" y="9" width="11" height="16" rx="2.5" fill="#2da160"/>`)

// One key of the deck, as the plugin draws it.
object('streamdeck-plugin', `
  <rect x="3" y="3" width="42" height="42" rx="9" fill="#15181d" stroke="#6b7480" stroke-width="2"/>
  <g fill="none" stroke="#00d37f" stroke-width="3.5" stroke-linecap="round">
    <path d="M17.2 17.200a10 10 0 1 0 13.6 0"/><path d="M24 13.500v10"/>
  </g>`)

// A thermostat's dial.
object('homebridge-homematicip', `
  <circle cx="24" cy="24" r="22" fill="#eef1f4" stroke="#c3cad1"/>
  <g fill="none" stroke-width="4" stroke-linecap="round">
    <path d="M13.4 34.600a15 15 0 1 1 21.2 0" stroke="#cfd6dc"/>
    <path d="M13.4 34.600a15 15 0 0 1 16.340-24.460" stroke="#f0a020"/>
  </g>
  <circle cx="24" cy="24" r="6.5" fill="#2b323a"/>`)
