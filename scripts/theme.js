/**
 * Theme preset tables for the mndsite CLI.
 * Maps named color palettes to Nextra primaryHue/primarySaturation values and named
 * typesets to system font stacks, resolving a mndsite.yaml theme block for site.config.js.
 */


const DEFAULT_THEME = 'light'
const THEME_MODES = ['dark', DEFAULT_THEME, 'modern', 'neo']


// Palette name -> { hue, saturation }; hues follow Tailwind 600-level colors
const COLOR_PRESETS = {
  default: { hue: { light: 212, dark: 204 }, saturation: 100 },
  slate:   { hue: 215, saturation: 19 },
  gray:    { hue: 220, saturation: 9 },
  blue:    { hue: 221, saturation: 83 },
  indigo:  { hue: 243, saturation: 75 },
  violet:  { hue: 262, saturation: 83 },
  rose:    { hue: 347, saturation: 77 },
  orange:  { hue: 21,  saturation: 90 },
  amber:   { hue: 38,  saturation: 92 },
  emerald: { hue: 161, saturation: 94 },
  teal:    { hue: 175, saturation: 84 },
  cyan:    { hue: 192, saturation: 91 },
}


// Typeset name -> body font stack; '' keeps Nextra's default sans stack
const TYPESETS = {
  sans:      '',
  serif:     "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, Georgia, serif",
  humanist:  "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif",
  geometric: "Avenir, Montserrat, Corbel, 'URW Gothic', source-sans-pro, 'Segoe UI', sans-serif",
  mono:      "ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, 'DejaVu Sans Mono', monospace",
}


// The suite's tokens a site may set (mndmap/theme.css), as `--mnd-<name>`
const TOKENS = ['ground', 'surface', 'ink', 'dim', 'faint', 'accent', 'accent-strong', 'radius-sm', 'radius', 'radius-lg',
  ...Array.from({ length: 8 }, (_, i) => `id-${i + 1}`)]


function resolve_tokens(raw) {
  /** `theme.tokens`: values by theme, or for `all` of them; null when unset. */
  if (raw == null) return null
  const places = ['all', ...THEME_MODES]
  const fail = text => { throw new Error(`mndsite.yaml: theme.tokens${text}`) }
  if (typeof raw !== 'object' || Array.isArray(raw)) fail(' must hold values by theme')
  for (const [place, tokens] of Object.entries(raw)) {
    if (!places.includes(place)) fail(`: unknown theme '${place}' (valid: ${places.join(', ')})`)
    for (const [name, value] of Object.entries(tokens || {})) {
      if (!TOKENS.includes(name)) fail(`.${place}: unknown token '${name}' (valid: ${TOKENS.join(', ')})`)
      if (!/^[^;{}<>\\]+$/.test(String(value ?? ''))) fail(`.${place}.${name} must be a CSS value; quote a colour that starts with #`)
    }
  }
  return raw
}


function token_css(tokens) {
  /** `theme.tokens` as CSS, a step more specific than the suite's own rules. */
  return ['all', ...THEME_MODES].filter(place => tokens?.[place]).map(place => {
    const rules = Object.entries(tokens[place]).map(([name, value]) => `--mnd-${name}:${value}`).join(';')
    return `html:root${place === 'all' ? ':root' : `[data-theme="${place}"]`}{${rules}}`
  }).join('')
}


function resolve_theme(theme) {
  /** Validate a theme block and return resolved values for site.config.js.
   *  navbar/footer are background overrides the loader has already resolved:
   *  '' for the 'none' default, 'primary' for a theme tint, or any CSS color. */
  const { default: mode = DEFAULT_THEME, color, typeset, navbar = '', footer = '' } = theme
  const tokens = resolve_tokens(theme.tokens)

  if (!THEME_MODES.includes(mode)) {
    throw new Error(`mndsite.yaml: unknown theme.default '${mode}' (valid: ${THEME_MODES.join(', ')})`)
  }
  if (!(color in COLOR_PRESETS)) {
    throw new Error(`mndsite.yaml: unknown theme.color '${color}' (valid: ${Object.keys(COLOR_PRESETS).join(', ')})`)
  }
  if (!(typeset in TYPESETS)) {
    throw new Error(`mndsite.yaml: unknown theme.typeset '${typeset}' (valid: ${Object.keys(TYPESETS).join(', ')})`)
  }

  const { hue, saturation } = COLOR_PRESETS[color]
  return { default: mode, color, typeset, navbar, footer, hue, saturation, font_stack: TYPESETS[typeset], ...(tokens && { tokens }) }
}


module.exports = { DEFAULT_THEME, THEME_MODES, COLOR_PRESETS, TYPESETS, resolve_theme, token_css }
