import { fireEvent, render, screen } from '@testing-library/react'
import ReadingArticle from '../../components/ReadingArticle'

test('the hint follows section order and the toolbar labels the expand and collapse actions', () => {
  const scrollBy = jest.spyOn(window, 'scrollBy').mockImplementation(() => {})
  try {
    render(<ReadingArticle summaries={{}}>
      <div data-reading-id="first" data-reading-title="First section">
        <div data-reading-id="nested" data-reading-title="First subsection" />
      </div>
      <div data-reading-id="second" data-reading-title="Second section" />
    </ReadingArticle>)

    const hint = () => screen.getByText('[Continue reading]')
    expect(hint().closest('summary')).toHaveAttribute('id', 'nested')
    fireEvent.click(screen.getByText('First subsection'))
    expect(hint().closest('summary')).toHaveAttribute('id', 'second')

    fireEvent.click(screen.getByRole('button', { name: 'Expand sections' }))
    expect(screen.queryByText('[Continue reading]')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sections' }))
    expect(screen.getByRole('button', { name: 'Expand sections' })).toBeEnabled()
    expect(screen.queryByText('[Continue reading]')).toBeNull()
  } finally {
    scrollBy.mockRestore()
  }
})
