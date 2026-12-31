/** A photo whose EXIF names a way up that there is not, as some editors write (0 for "unknown"), stops Next's build. It is given the
 *  usual one, in the copy that is published. */
const fs = require('fs')


function sound(bytes) {
  /** A JPEG's bytes, its orientation put right where it is none of the eight there are. */
  if (bytes.length < 4 || bytes.readUInt16BE(0) !== 0xffd8) return bytes
  for (let at = 2; at + 4 < bytes.length && bytes[at] === 0xff && bytes[at + 1] !== 0xda; at += 2 + bytes.readUInt16BE(at + 2)) {
    if (bytes[at + 1] !== 0xe1 || bytes.toString('latin1', at + 4, at + 8) !== 'Exif') continue
    const start = at + 10
    const little = bytes.toString('latin1', start, start + 2) === 'II'
    const [short, long] = little ? [o => bytes.readUInt16LE(o), o => bytes.readUInt32LE(o)] : [o => bytes.readUInt16BE(o), o => bytes.readUInt32BE(o)]
    try {
      const list = start + long(start + 4)
      for (let n = 0; n < short(list); n++) {
        const entry = list + 2 + n * 12
        if (short(entry) !== 0x112 || (short(entry + 8) >= 1 && short(entry + 8) <= 8)) continue
        const fixed = Buffer.from(bytes)
        little ? fixed.writeUInt16LE(1, entry + 8) : fixed.writeUInt16BE(1, entry + 8)
        return fixed
      }
    } catch { /* cut short: nothing to read there */ }
    return bytes
  }
  return bytes
}


function copy_picture(from, to) {
  fs.copyFileSync(from, to)
  if (!/\.jpe?g$/i.test(from)) return
  const bytes = fs.readFileSync(from)
  const right = sound(bytes)
  if (right !== bytes) fs.writeFileSync(to, right)
}


module.exports = { copy_picture, sound }
