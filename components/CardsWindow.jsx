/** A drawing of the site's cards over the whole window (components/Cards.jsx). */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Player, Problems, visual } from 'mndmap'
import 'mndmap/style.css'
import { find_card } from './cardface.mjs'

const deck_of = async (shown, system) => visual(system, { ...shown, layout: shown.show, cards: shown.cards?.map(n => find_card(system, String(n)).id) })


export default function CardsWindow({ shown, system, onClose }) {
  const dialog = useRef(null)
  const [got, setGot] = useState()
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
    let live = true
    deck_of(shown, system).then(deck => live && setGot({ deck }), e => live && setGot({ problems: e.problems ?? [e.message] }))
    return () => { live = false }
  }, [])
  // On the body: the page's own rules for what is around the opener are not the player's
  return createPortal(<dialog ref={dialog} className="mm-embed" aria-label={got?.deck?.title ?? 'Presentation'} onCancel={e => { e.preventDefault(); onClose() }}>
    {got?.deck && <Player deck={got.deck} focus onLeave={onClose} />}
    {got?.problems && <div className="site-cards-wrong"><Problems problems={got.problems} /><button type="button" onClick={onClose}>Close</button></div>}
  </dialog>, document.body)
}
