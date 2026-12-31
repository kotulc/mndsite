/** The Pages listing's own blocks in the sidebar, as the Feed's: what kinds of page to show, the sections of the one site picked,
 *  and the tags. */
import Block from './Block'
import Choices from './Choices'
import LabelRow, { has_labels } from './LabelRow'
import { useSiteSearch } from './SiteSearch'
import useResults from './useResults'


export default function BrowseBlocks() {
  const { labels, toggle, update } = useSiteSearch()
  const { rows, shown: groups, kinds, kind, sections, section } = useResults()
  const shown = groups.flatMap(group => group.rows)

  return <>
    <Choices name="Filters" of={kinds} held={kind} pick={media => update({ media })} />
    <Choices name="Sections" of={sections} held={section} pick={name => update({ section: name })} />
    {has_labels(shown, labels) && <Block name="Tags" count={labels.length || undefined}>
      <LabelRow rows={rows} shown={shown} labels={labels} toggle={toggle} />
    </Block>}
  </>
}
