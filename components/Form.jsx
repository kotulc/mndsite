/** A form to write to the site's owner (a `form` block). With `to` it opens the reader's own mail program with the message written;
 *  with `action` it is sent to a form service. A static site has nowhere of its own to send one. */
import { useId } from 'react'


function mail(event, to) {
  event.preventDefault()
  const said = [...new FormData(event.currentTarget)].map(([name, value]) => [name, String(value).trim()]).filter(([, value]) => value)
  const subject = said.find(([name]) => /^subject$/i.test(name))?.[1]
  const body = said.filter(([name]) => !/^subject$/i.test(name)).map(([name, value]) => value.includes('\n') || value.length > 60 ? `\n${value}` : `${name}: ${value}`).join('\n').trim()
  const words = Object.entries({ subject, body }).filter(([, value]) => value).map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&')
  window.location.href = `mailto:${to}?${words}`
}


export default function Form({ items: [{ to, action, fields, button = 'Send' }] }) {
  const id = useId()
  return (
    <form className="site-form" {...(action ? { action, method: 'post' } : { onSubmit: event => mail(event, to) })}>
      {fields.map(({ name, type = 'text', required = false }, i) => {
        const told = { id: `${id}${i}`, name, required }
        return <p key={name} data-type={type}>
          <label htmlFor={told.id}>{name}{required && <small> (required)</small>}</label>
          {type === 'long' ? <textarea {...told} rows={6} /> : <input {...told} type={type} autoComplete={type === 'email' ? 'email' : undefined} />}
        </p>
      })}
      <p className="site-form-end"><button type="submit">{button}</button>{to && <small>Opens your mail program, or write to <a href={`mailto:${to}`}>{to}</a>.</small>}</p>
    </form>
  )
}
