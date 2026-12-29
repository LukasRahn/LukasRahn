// Builds every image the profile README uses, each in a dark and a light variant:
//
//   banner-*.svg           the header: my name in a terminal pane, my projects beside it
//   card-<project>-*.svg   one card per project (the README links each one)
//   network-*.svg          SD-WAN and site-to-site VPNs, as a small topology
//   toolbox-*.svg          what I build with
//   btn-<name>-*.svg       link buttons (the README wraps each one in a link)
//
// All lettering is converted to outlines, so the images look the same on every machine
// and need no font at view time. To rebuild after changing text or colors:
//
//   npm i --no-save opentype.js@1 @fontsource/cascadia-mono@5 @fontsource/inter@5
//   node assets/build-assets.mjs
//
// Typefaces: Cascadia Mono and Inter (both SIL Open Font License 1.1).

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import opentype from 'opentype.js'

const here = dirname(fileURLToPath(import.meta.url))
const fontRoot = join(process.cwd(), 'node_modules/@fontsource')

function loadFont(family, weight) {
  const buf = readFileSync(join(fontRoot, family, 'files', `${family}-latin-${weight}-normal.woff`))
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
  font.key = `${family[0]}${weight}`
  return font
}

const MONO = { 400: loadFont('cascadia-mono', 400), 600: loadFont('cascadia-mono', 600), 700: loadFont('cascadia-mono', 700) }
const SANS = { 400: loadFont('inter', 400), 500: loadFont('inter', 500), 600: loadFont('inter', 600) }

// Every full-width image is drawn on the same 1280-wide canvas, so panes, gaps and
// corners line up from one image to the next when GitHub scales them to the page.
const W = 1280
const GAP = 16
const RADIUS = 12
const HEADER = 42
const INSET = 1 // keeps strokes inside the viewBox

const THEMES = {
  dark: {
    pane: '#12191e',
    header: '#172127',
    border: '#253239',
    active: '#3d918a',
    text: '#e6edf3',
    dim: '#8d9ba3',
    faint: '#5a6a72',
    well: '#0e1418',
    chip: '#1a252b',
    accent: '#6cc8bf',
    onAccent: '#0b1417',
    busy: '#56d364',
    wait: '#e3b341',
    glow: 0.18,
  },
  light: {
    pane: '#f6f8f8',
    header: '#edf2f2',
    border: '#d3dddd',
    active: '#2b8a82',
    text: '#1f2328',
    dim: '#57606a',
    faint: '#9aa7ab',
    well: '#ffffff',
    chip: '#ffffff',
    accent: '#1f7f77',
    onAccent: '#ffffff',
    busy: '#1a7f37',
    wait: '#b7791f',
    glow: 0.1,
  },
}

const LANG = { JavaScript: '#f1e05a', Python: '#3572a5', Rust: '#dea584', Swift: '#f05138', TypeScript: '#3178c6' }

const n = (v) => Math.round(v * 100) / 100

// ---------------------------------------------------------------- lettering

// Each glyph outline is written once per image, in <defs>, and every letter that uses it
// is a <use> of it. svg() writes out the glyphs collected since the previous image.
let glyphDefs = new Map()

function glyphRef(font, size, glyph) {
  const key = `${font.key}/${size}/${glyph.index}`
  let def = glyphDefs.get(key)
  if (!def) {
    def = { id: `g${glyphDefs.size.toString(36)}`, d: glyph.getPath(0, 0, size).toPathData(1) }
    glyphDefs.set(key, def)
  }
  return def
}

// One run of outlined text, kerned. Returns its letters and its extent.
function text(str, x, baseline, size, font, { spacing = 0, anchor = 'start' } = {}) {
  for (const ch of str) {
    if (ch !== ' ' && font.charToGlyphIndex(ch) === 0) throw new Error(`No glyph for "${ch}" in "${str}"`)
  }
  const opts = { kerning: true, letterSpacing: spacing }
  const width = font.forEachGlyph(str, 0, 0, size, opts, () => {}) - (str.length ? spacing * size : 0)
  const x0 = anchor === 'end' ? x - width : anchor === 'middle' ? x - width / 2 : x
  const uses = []
  font.forEachGlyph(str, x0, baseline, size, opts, (glyph, gx, gy) => {
    const def = glyphRef(font, size, glyph)
    if (def.d) uses.push(`<use href="#${def.id}" x="${n(gx)}" y="${n(gy)}"/>`)
  })
  return { uses: uses.join(''), x: x0, width, end: x0 + width }
}

const paint = (fill, ...runs) => `<g fill="${fill}">${runs.map((r) => r.uses).join('')}</g>`

function wrap(str, maxWidth, size, font) {
  const lines = []
  let line = ''
  for (const word of str.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && font.getAdvanceWidth(next, size) > maxWidth) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

// ---------------------------------------------------------------- icons (16 x 16, stroked)

const ICONS = {
  lock: 'M4 7.25h8a1 1 0 0 1 1 1v4.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-4.5a1 1 0 0 1 1-1zM5.25 7.25V5a2.75 2.75 0 0 1 5.5 0v2.25',
  branch: 'M4.5 5.5v5M4.5 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM4.5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM11.5 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM11.5 5.5c0 3-3.5 2.5-6.5 5',
  external: 'M6 3.5h6.5V10M12.5 3.5 3.5 12.5',
  mail: 'M3.5 3.5h9a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM3 4.5l5 4 5-4',
  check: 'M3 8.5 6.5 12 13 4.5',
}

function icon(name, x, y, size, color, width = 1.75) {
  const s = size / 16
  return `<path d="${ICONS[name]}" transform="translate(${n(x)} ${n(y)}) scale(${n(s)})" fill="none" stroke="${color}" stroke-width="${n(width / s)}" stroke-linecap="round" stroke-linejoin="round"/>`
}

// ---------------------------------------------------------------- panes

// A pane is drawn in three layers: its body (and header strip), whatever sits inside,
// and its border on top, so content never covers the outline.
function pane(t, { x, y, w, h, header = true, active = false, glow = null }, inner = []) {
  const r = RADIUS
  const out = [`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${t.pane}"/>`]
  if (glow) out.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="url(#${glow})"/>`)
  if (header) {
    out.push(
      `<path d="M${n(x)},${n(y + HEADER)}V${n(y + r)}a${r},${r} 0 0 1 ${r},${-r}h${n(w - 2 * r)}a${r},${r} 0 0 1 ${r},${r}V${n(y + HEADER)}z" fill="${t.header}"/>`,
      `<path d="M${n(x)},${n(y + HEADER)}h${n(w)}" stroke="${t.border}"/>`,
    )
  }
  out.push(...inner)
  out.push(
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="none" stroke="${active ? t.active : t.border}" stroke-width="${active ? 2 : 1}"/>`,
  )
  return out.join('\n')
}

// The header strip: a status dot, the pane's name, and an optional label on the right.
function header(t, { x, y, w, name, label, dot, pulse = false, arrow = false }) {
  const mid = y + HEADER / 2
  const out = []
  if (pulse) out.push(`<circle class="pulse" cx="${n(x + 22)}" cy="${n(mid)}" r="5" fill="${dot}"/>`)
  out.push(`<circle cx="${n(x + 22)}" cy="${n(mid)}" r="5" fill="${dot}"/>`)
  out.push(paint(t.text, text(name, x + 38, mid + 6.5, 18, MONO[600])))
  if (label) out.push(paint(t.dim, text(label, x + w - 18, mid + 5.5, 15, MONO[400], { anchor: 'end' })))
  if (arrow) out.push(icon('external', x + w - 34, mid - 8, 16, t.dim))
  return out.join('\n')
}

const STYLE = `<style>
.caret{animation:blink 1.2s steps(1,end) infinite}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2.4s ease-out infinite}
.flow{animation:flow 1.6s linear infinite}
@keyframes blink{50%{opacity:0}}
@keyframes flow{to{stroke-dashoffset:-24}}
@keyframes pulse{0%{transform:scale(1);opacity:.55}70%,100%{transform:scale(2.8);opacity:0}}
@media (prefers-reduced-motion:reduce){.caret,.pulse,.flow{animation:none}.pulse{opacity:0}}
</style>`

function svg(w, h, title, body, { style = false } = {}) {
  const glyphs = [...glyphDefs.values()].filter((g) => g.d).map((g) => `<path id="${g.id}" d="${g.d}"/>`)
  glyphDefs = new Map()
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w)} ${n(h)}" width="${n(w)}" height="${n(h)}" role="img" aria-labelledby="t">
<title id="t">${title}</title>
${style ? STYLE + '\n' : ''}<defs>
${glyphs.join('\n')}
</defs>
${body}
</svg>
`
}

// ---------------------------------------------------------------- project sketches

// A countdown spread over four keys, as Streamdeck-Plugin draws it.
function countdown(t, cx, cy, key) {
  const gap = key * 0.2
  const colon = key * 0.3
  let x = cx - (4 * key + 3 * gap + colon) / 2
  const y = cy - key / 2
  const out = []
  ;['0', '4', '5', '9'].forEach((digit, i) => {
    out.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(key)}" height="${n(key)}" rx="${n(key * 0.2)}" fill="${t.well}" stroke="${t.border}"/>`)
    out.push(paint(t.text, text(digit, x + key / 2, cy + key * 0.19, key * 0.54, MONO[600], { anchor: 'middle' })))
    x += key + gap
    if (i === 1) {
      const dx = x - gap / 2 + colon / 2
      for (const dy of [-key * 0.16, key * 0.16]) out.push(`<circle cx="${n(dx)}" cy="${n(cy + dy)}" r="${n(key * 0.05)}" fill="${t.dim}"/>`)
      x += colon
    }
  })
  return out
}

// The top edge of a screen with NotchLock open under the notch, locked.
function notch(t, x, y, w, h) {
  const mid = x + w / 2
  const nw = Math.min(w * 0.72, 200)
  const nh = h * 0.6
  const l = mid - nw / 2
  return [
    `<path d="M${n(x)},${n(y + h)}V${n(y + 10)}a10,10 0 0 1 10,-10H${n(x + w - 10)}a10,10 0 0 1 10,10V${n(y + h)}" fill="${t.well}" stroke="${t.border}"/>`,
    `<path d="M${n(l)},${n(y)}h${n(nw)}v${n(nh - 16)}a16,16 0 0 1 -16,16h${n(32 - nw)}a16,16 0 0 1 -16,-16z" fill="#05080a"/>`,
    icon('lock', l + 18, y + nh / 2 - 11, 22, '#6cc8bf', 2),
    // Its sleepy face.
    `<g fill="none" stroke="#e6edf3" stroke-width="2.5" stroke-linecap="round"><path d="M${n(mid + nw / 2 - 58)},${n(y + nh / 2 - 3)}h.01M${n(mid + nw / 2 - 26)},${n(y + nh / 2 - 3)}h.01" stroke-width="5"/><path d="M${n(mid + nw / 2 - 48)},${n(y + nh / 2)}a6,6 0 0 0 12,0"/></g>`,
  ]
}

// Worktrees and how the agent in each one is doing, as in Trunkr's sidebar.
function worktrees(t, x, y, w, row, size, labels = true) {
  const rows = [
    ['main', 'done', t.faint],
    ['fix/login', 'needs you', t.wait],
    ['feat/search', 'working', t.busy],
  ]
  return rows.flatMap(([name, state, color], i) => {
    const mid = y + i * row + row / 2
    const out = []
    if (i === 1) out.push(`<rect x="${n(x)}" y="${n(mid - row / 2 + 2)}" width="${n(w)}" height="${n(row - 4)}" rx="7" fill="${t.chip}" stroke="${t.border}"/>`)
    out.push(icon('branch', x + 9, mid - 8, 16, t.dim, 1.5))
    out.push(paint(t.text, text(name, x + 33, mid + size * 0.35, size, MONO[400])))
    if (color === t.busy) out.push(`<circle class="pulse" cx="${n(x + w - 14)}" cy="${n(mid)}" r="4.5" fill="${color}"/>`)
    out.push(`<circle cx="${n(x + w - 14)}" cy="${n(mid)}" r="4.5" fill="${color}"/>`)
    if (labels) out.push(paint(t.dim, text(state, x + w - 28, mid + size * 0.33, size - 1, SANS[400], { anchor: 'end' })))
    return out
  })
}

// ---------------------------------------------------------------- banner

function banner(t) {
  const H = 400
  const leftW = 776
  const rx = INSET + leftW + GAP
  const half = (W - INSET - rx - GAP) / 2
  const rowH = (H - 2 * INSET - GAP) / 2

  const me = { x: INSET, y: INSET, w: leftW, h: H - 2 * INSET }
  const left = me.x + 48

  // The left pane is a shell that has just answered `whoami`.
  const prompt = text('~', left, 128, 22, MONO[600])
  const cmd = text('whoami', prompt.end + 14, 128, 22, MONO[400])
  // Two runs, so the word gap can be narrower than a full monospace cell.
  const first = text('Lukas', left - 4, 226, 100, MONO[700], { spacing: -0.03 })
  const last = text('Rahn', first.end + 34, 226, 100, MONO[700], { spacing: -0.03 })
  const line1 = text('I build desktop apps, plugins', left, 282, 26, MONO[400])
  const line2 = text('and small everyday tools.', left, 318, 26, MONO[400])

  // Four projects beside it, all the same size.
  const cell = (col, row) => ({ x: rx + col * (half + GAP), y: INSET + row * (rowH + GAP), w: half, h: rowH })
  const body = (c) => ({ x: c.x + 18, y: c.y + HEADER + 18, w: c.w - 36, h: c.h - HEADER - 36 })

  const tk = cell(0, 0)
  const tb = body(tk)
  const trunkr = [
    header(t, { ...tk, name: 'Trunkr', dot: t.accent }),
    ...worktrees(t, tb.x - 6, tb.y - 2, tb.w + 12, (tb.h + 4) / 3, 15, false),
  ]

  const nl = cell(1, 0)
  const nb = body(nl)
  const notchlock = [header(t, { ...nl, name: 'NotchLock', dot: t.accent }), ...notch(t, nb.x, nb.y + 6, nb.w, nb.h - 6)]

  // TradeRepublicApi: a portfolio line.
  const tr = cell(0, 1)
  const cb = body(tr)
  const pts = [0.72, 0.8, 0.62, 0.68, 0.46, 0.56, 0.4, 0.48, 0.3, 0.38, 0.18, 0.26, 0.08]
  const P = pts.map((v, i) => [n(cb.x + (cb.w * i) / (pts.length - 1)), n(cb.y + cb.h * v)])
  const line = P.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join('')
  const trade = [
    header(t, { ...tr, name: 'TradeRepublicApi', dot: t.accent }),
    `<path d="${line}L${n(cb.x + cb.w)},${n(cb.y + cb.h)}L${n(cb.x)},${n(cb.y + cb.h)}z" fill="url(#area)"/>`,
    `<path d="${line}" fill="none" stroke="${t.accent}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`,
    `<circle cx="${P.at(-1)[0]}" cy="${P.at(-1)[1]}" r="4" fill="${t.accent}"/>`,
  ]

  const sd = cell(1, 1)
  const deck = [
    header(t, { ...sd, name: 'Streamdeck-Plugin', dot: t.accent }),
    ...countdown(t, sd.x + sd.w / 2, sd.y + HEADER + (sd.h - HEADER) / 2, 40),
  ]

  const defs = `<defs>
<radialGradient id="glow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${me.x + 120} ${me.y}) scale(620 360)"><stop offset="0" stop-color="${t.accent}" stop-opacity="${t.glow}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient>
<linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.accent}" stop-opacity=".28"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></linearGradient>
</defs>`

  return svg(
    W,
    H,
    'Lukas Rahn. I build desktop apps, plugins and small everyday tools.',
    [
      defs,
      pane(t, { ...me, active: true, glow: 'glow' }, [
        header(t, { ...me, name: 'LukasRahn', label: 'just coding', dot: t.accent }),
        paint(t.accent, prompt),
        paint(t.dim, cmd),
        paint(t.text, first, last),
        paint(t.dim, line1, line2),
        `<rect class="caret" x="${n(line2.end + 10)}" y="${318 - 23}" width="14" height="29" rx="2" fill="${t.accent}"/>`,
      ]),
      pane(t, tk, trunkr),
      pane(t, nl, notchlock),
      pane(t, tr, trade),
      pane(t, sd, deck),
    ].join('\n'),
    { style: true },
  )
}

// ---------------------------------------------------------------- project cards

const CARDS = [
  {
    slug: 'trunkr',
    name: 'Trunkr',
    lang: 'Rust',
    kind: 'Windows, macOS, Linux',
    blurb: 'A desktop app for working with coding agents, git worktrees and terminals.',
    preview: (t, x, y, w, h) => worktrees(t, x, y + 6, w, (h - 12) / 3, 16),
  },
  {
    slug: 'notchlock',
    name: 'NotchLock',
    lang: 'Swift',
    kind: 'macOS',
    blurb: 'Locks keyboard, mouse and gestures from the notch. Good against cats.',
    preview: (t, x, y, w, h) => notch(t, x, y + 12, w, h - 12),
  },
  {
    slug: 'claude-pulse',
    name: 'claude-pulse',
    lang: 'JavaScript',
    kind: 'Claude Code plugin',
    blurb:
      'Shows what Claude Code is doing, so you don’t have to watch the terminal.',
    preview(t, x, y, w, h) {
      // A notification above the status line it draws.
      const out = []
      const tw = 232
      const tx = x + w - tw
      out.push(`<rect x="${n(tx)}" y="${n(y + 16)}" width="${tw}" height="38" rx="9" fill="${t.chip}" stroke="${t.border}"/>`)
      out.push(`<circle cx="${n(tx + 18)}" cy="${n(y + 35)}" r="4.5" fill="${t.accent}"/>`)
      out.push(paint(t.text, text('Claude needs you', tx + 32, y + 41, 16, SANS[500])))
      const by = y + h - 30
      out.push(`<rect x="${n(x)}" y="${n(by - 18)}" width="${n(w)}" height="36" rx="8" fill="${t.well}" stroke="${t.border}"/>`)
      const badge = text('EDITING', x + 22, by + 5, 14, MONO[700], { spacing: 0.08 })
      out.push(`<rect x="${n(x + 10)}" y="${n(by - 12)}" width="${n(badge.width + 24)}" height="24" rx="6" fill="${t.accent}"/>`)
      out.push(paint(t.onAccent, badge))
      out.push(paint(t.text, text('badge.js', badge.end + 26, by + 5.5, 16, MONO[400])))
      return out
    },
  },
  {
    slug: 'traderepublicapi',
    name: 'TradeRepublicApi',
    lang: 'Python',
    kind: 'command line and library',
    blurb:
      'Unofficial Python client for Trade Republic: portfolio, quotes, orders.',
    preview(t, x, y, w, h) {
      const pts = [0.66, 0.72, 0.58, 0.64, 0.5, 0.56, 0.62, 0.46, 0.4, 0.48, 0.34, 0.38, 0.24, 0.3, 0.18, 0.22, 0.1]
      const top = y + 14
      const ch = h - 28
      const P = pts.map((v, i) => [n(x + (w * i) / (pts.length - 1)), n(top + ch * v)])
      const line = P.map(([px, py], i) => `${i ? 'L' : 'M'}${px},${py}`).join('')
      const out = []
      for (let i = 0; i <= 3; i++) {
        const gy = n(top + (ch * i) / 3)
        out.push(`<path d="M${n(x)},${gy}h${n(w)}" stroke="${t.border}" stroke-dasharray="3 5"/>`)
      }
      out.push(`<path d="${line}L${n(x + w)},${n(top + ch)}L${n(x)},${n(top + ch)}z" fill="url(#area)"/>`)
      out.push(`<path d="${line}" fill="none" stroke="${t.accent}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`)
      out.push(`<circle cx="${P.at(-1)[0]}" cy="${P.at(-1)[1]}" r="9" fill="${t.accent}" opacity=".18"/>`)
      out.push(`<circle cx="${P.at(-1)[0]}" cy="${P.at(-1)[1]}" r="4.5" fill="${t.accent}"/>`)
      return out
    },
  },
  {
    slug: 'streamdeck-plugin',
    name: 'Streamdeck-Plugin',
    lang: 'TypeScript',
    kind: 'Windows',
    blurb:
      'One countdown across several keys, then shutdown, restart or sleep.',
    preview: (t, x, y, w, h) => countdown(t, x + w / 2, y + h / 2, 62),
  },
  {
    slug: 'homebridge-homematicip',
    name: 'homebridge-homematicip',
    lang: 'TypeScript',
    kind: 'contributor',
    blurb: 'Brings Homematic IP devices into Apple Home. I add features and fixes.',
    preview(t, x, y, w, h) {
      // Three tiles of a home: heating, a lamp that is on, a closed door.
      const gap = 12
      const tw = (w - 2 * gap) / 3
      const th = h - 28
      const top = y + 14
      const mid = top + 34
      const tile = (i, on) =>
        `<rect x="${n(x + i * (tw + gap))}" y="${n(top)}" width="${n(tw)}" height="${n(th)}" rx="12" fill="${on ? t.accent : t.well}" stroke="${on ? t.accent : t.border}"/>`
      const cx = (i) => x + i * (tw + gap) + tw / 2
      const label = (i, str, color) => paint(color, text(str, cx(i), top + th - 14, 15, SANS[500], { anchor: 'middle' }))
      const lamp = `<path d="M${n(cx(1) - 5)},${n(mid + 12)}h10M${n(cx(1) - 4)},${n(mid + 6)}c0,-4 -6,-6 -6,-13a10,10 0 0 1 20,0c0,7 -6,9 -6,13z" fill="none" stroke="${t.onAccent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
      return [
        tile(0, false),
        paint(t.text, text('21.5°', cx(0), mid + 7, 24, MONO[600], { anchor: 'middle' })),
        label(0, 'Heating', t.dim),
        tile(1, true),
        lamp,
        label(1, 'Lamp', t.onAccent),
        tile(2, false),
        icon('lock', cx(2) - 13, mid - 15, 26, t.accent, 2),
        label(2, 'Door', t.dim),
      ]
    },
  },
]

// Three cards sit side by side in a row, as separate images. Each image is a third of the
// canvas, and each card is placed inside its third so that, put next to each other, the
// cards line up with the edges and gaps of the full-width images.
function cards(t) {
  const slot = W / 3
  const cw = (W - 2 * INSET - 2 * GAP) / 3
  const pad = 24
  const preview = 124
  const size = 20
  const lh = 29
  const wrapped = CARDS.map((c) => wrap(c.blurb, cw - 2 * pad, size, SANS[400]))
  const lines = Math.max(...wrapped.map((l) => l.length))
  const H = 2 * INSET + HEADER + preview + 18 + lines * lh + 62
  return CARDS.map((c, i) => {
    const col = i % 3
    const x = INSET + col * (cw + GAP) - col * slot
    const y = INSET
    const h = H - 2 * INSET
    const by = y + HEADER + preview + 18 + size
    const fy = y + h - pad
    const meta = text(`${c.lang} · ${c.kind}`, x + pad + 18, fy, 16, SANS[400])
    const defs = `<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.accent}" stop-opacity=".26"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></linearGradient></defs>`
    const body = pane(t, { x, y, w: cw, h }, [
      header(t, { x, y, w: cw, name: c.name, dot: t.accent, arrow: true }),
      ...c.preview(t, x + pad, y + HEADER + 8, cw - 2 * pad, preview - 8),
      `<path d="M${n(x + pad)},${n(y + HEADER + preview + 4)}h${n(cw - 2 * pad)}" stroke="${t.border}"/>`,
      paint(t.text, ...wrapped[i].map((l, j) => text(l, x + pad, by + j * lh, size, SANS[400]))),
      `<circle cx="${n(x + pad + 6)}" cy="${n(fy - 5.5)}" r="6" fill="${LANG[c.lang]}"/>`,
      paint(t.dim, meta),
    ])
    return { slug: c.slug, svg: svg(slot, H, `${c.name}: ${c.blurb}`, defs + '\n' + body, { style: true }) }
  })
}

// ---------------------------------------------------------------- network

// Two hubs on the left, three branches on the right, and a tunnel from every branch to
// both hubs. The tunnels flow; nothing in it is a real network.
const HUBS = ['HQ', 'DC']
const BRANCHES = ['BRANCH-1', 'BRANCH-2', 'BRANCH-3']

function network(t) {
  const H = 300
  const box = { x: INSET, y: INSET, w: W - 2 * INSET, h: H - 2 * INSET }
  const mid = box.y + HEADER + (box.h - HEADER) / 2
  const nodeW = 196
  const nodeH = 54
  const pitch = nodeH + 22
  const hubX = 250
  const branchX = W - 250 - nodeW
  const column = (names, x, spread) =>
    names.map((name, i) => ({ name, x, y: mid + (i - (names.length - 1) / 2) * spread - nodeH / 2 }))
  const hubs = column(HUBS, hubX, pitch * 1.3)
  const branches = column(BRANCHES, branchX, pitch)

  const out = [header(t, { ...box, name: 'sd-wan', label: 'site-to-site', dot: t.busy, pulse: true })]
  // Tunnels first, so the nodes sit on top of their ends. Each node's tunnels leave its
  // edge a little apart from each other instead of from one point.
  const fan = (count, i, step) => (i - (count - 1) / 2) * step
  hubs.forEach((h, hi) => {
    branches.forEach((b, bi) => {
      const x1 = h.x + nodeW
      const y1 = h.y + nodeH / 2 + fan(branches.length, bi, 10)
      const x2 = b.x
      const y2 = b.y + nodeH / 2 + fan(hubs.length, hi, 12)
      const cx = (x1 + x2) / 2
      const d = `M${n(x1)},${n(y1)}C${n(cx)},${n(y1)} ${n(cx)},${n(y2)} ${n(x2)},${n(y2)}`
      out.push(`<path d="${d}" fill="none" stroke="${t.accent}" stroke-width="8" stroke-linecap="round" opacity=".08"/>`)
      out.push(`<path class="flow" d="${d}" fill="none" stroke="${t.accent}" stroke-width="2" stroke-dasharray="6 6" stroke-linecap="round"/>`)
    })
  })
  for (const node of [...hubs, ...branches]) {
    const label = text(node.name, node.x + 40, node.y + nodeH / 2 + 6.5, 18, MONO[600], { spacing: 0.04 })
    out.push(`<rect x="${n(node.x)}" y="${n(node.y)}" width="${nodeW}" height="${nodeH}" rx="10" fill="${t.chip}" stroke="${t.border}"/>`)
    out.push(`<circle cx="${n(node.x + 23)}" cy="${n(node.y + nodeH / 2)}" r="5" fill="${t.busy}"/>`)
    out.push(paint(t.text, label))
  }
  return svg(
    W,
    H,
    'Networking: SD-WAN and site-to-site VPNs. A sketch of two hubs and three branches joined by tunnels.',
    pane(t, box, out),
    { style: true },
  )
}

// ---------------------------------------------------------------- toolbox

const TOOLBOX = [
  ['LANGUAGES', ['TypeScript', 'JavaScript', 'Rust', 'Python', 'Swift', 'C#']],
  ['TOOLS', ['Node.js', 'Playwright', 'GitHub Actions', 'Docker']],
]

function toolbox(t) {
  const pad = 28
  const row = 44
  const rgap = 14
  const labelW = 300
  const H = 2 * INSET + 2 * pad + TOOLBOX.length * row + (TOOLBOX.length - 1) * rgap
  const out = []
  TOOLBOX.forEach(([label, items], i) => {
    const y = INSET + pad + i * (row + rgap)
    out.push(paint(t.dim, text(label, INSET + pad + 4, y + row / 2 + 5, 15, MONO[600], { spacing: 0.08 })))
    let x = INSET + pad + labelW
    for (const item of items) {
      const label = text(item, x + 18, y + row / 2 + 7, 20, SANS[500])
      out.push(`<rect x="${n(x)}" y="${y}" width="${n(label.width + 36)}" height="${row}" rx="10" fill="${t.chip}" stroke="${t.border}"/>`)
      out.push(paint(t.text, label))
      x += label.width + 36 + 12
    }
    if (i) out.push(`<path d="M${INSET + pad},${n(y - rgap / 2)}h${W - 2 * INSET - 2 * pad}" stroke="${t.border}" stroke-dasharray="2 6"/>`)
  })
  const title = TOOLBOX.map(([label, items]) => `${label.toLowerCase()}: ${items.join(', ')}`).join('. ')
  return svg(W, H, `Toolbox. ${title}.`, pane(t, { x: INSET, y: INSET, w: W - 2 * INSET, h: H - 2 * INSET, header: false }, out))
}

// ---------------------------------------------------------------- buttons

const BUTTONS = [
  { slug: 'linkedin', label: 'LinkedIn', icon: 'external' },
  { slug: 'email', label: 'lukas@rahn.email', icon: 'mail' },
]

function button(t, { label, icon: name }) {
  const h = 40
  const run = text(label, 42, 25.5, 15, SANS[600])
  const w = run.end + 18
  return svg(
    w,
    h,
    label,
    [
      `<rect x=".5" y=".5" width="${n(w - 1)}" height="${h - 1}" rx="10" fill="${t.pane}" stroke="${t.border}"/>`,
      icon(name, 16, 12, 16, t.dim),
      paint(t.text, run),
    ].join('\n'),
  )
}

// ---------------------------------------------------------------- write

const files = []
for (const [theme, t] of Object.entries(THEMES)) {
  files.push([`banner-${theme}.svg`, banner(t)])
  for (const c of cards(t)) files.push([`card-${c.slug}-${theme}.svg`, c.svg])
  files.push([`network-${theme}.svg`, network(t)])
  files.push([`toolbox-${theme}.svg`, toolbox(t)])
  for (const b of BUTTONS) files.push([`btn-${b.slug}-${theme}.svg`, button(t, b)])
}
for (const [name, content] of files) {
  writeFileSync(join(here, name), content)
  console.log(`${name.padEnd(36)} ${(content.length / 1024).toFixed(1)} KB`)
}
