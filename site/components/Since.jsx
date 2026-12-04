/**
 * Inline badge marking the config contract version a key first appeared in.
 * Demonstrates the `components` extension point: imported from MDX as `@site/Since`.
 *
 * Usage:  <Since v="0.2" />
 */
export default function Since({ v }) {
  return <span className="chip chip-version">since {v}</span>
}
