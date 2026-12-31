/** Settings as the YAML one would write, to be read on the page and copied from it. */
const PLAIN = /^[\p{L}\p{N}/_.](?:[^#:{}[\]\n]|:(?=\S))*$/u

function word(value, inside) {
  if (typeof value !== 'string') return String(value)
  if (/^https?:\/\/[^\s,[\]{}]+$/.test(value)) return value
  return PLAIN.test(value) && !(inside && value.includes(',')) && !/^(true|false|null|yes|no|~|[\d.]+)$/i.test(value) && value.trim() === value ? value : JSON.stringify(value)
}

const flat = (value, inside) => Array.isArray(value) ? `[${value.map(one => flat(one, true)).join(', ')}]`
  : value && typeof value === 'object' ? `{ ${Object.entries(value).map(([k, v]) => `${word(k)}: ${flat(v, true)}`).join(', ')} }` : word(value, inside)


export function yaml_of(settings, inset = '') {
  /** Short values stand on one line; longer ones each on their own, further in. */
  return Object.entries(settings).filter(([, value]) => value !== undefined).map(([key, value]) => {
    const start = `${inset}${word(key)}:`
    if (typeof value === 'string' && value.includes('\n')) return `${start} |\n${value.trimEnd().split('\n').map(line => `${inset}  ${line}`).join('\n')}`
    const line = `${start} ${flat(value)}`
    if (!value || typeof value !== 'object' || line.length < 72) return line
    if (Array.isArray(value)) return `${start}\n${value.map(one => `${inset}  - ${flat(one)}`).join('\n')}`
    return `${start}\n${yaml_of(value, inset + '  ')}`
  }).join('\n')
}


export function told(section) {
  /** A section's settings as they were written: its title is its heading, and an address alone needs no `url`. */
  const { title, see, ...rest } = section
  const plain = see?.map(one => Object.keys(one).length === 1 ? one.url : one)
  return { ...rest, ...(plain && { see: plain.length === 1 ? plain[0] : plain }) }
}
