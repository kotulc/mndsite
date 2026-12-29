/** A post's own words, in GitHub's Markdown. */
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export default function FeedMarkdown(props) {
  return <Markdown remarkPlugins={[remarkGfm]} {...props} />
}
