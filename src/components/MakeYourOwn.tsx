import { useEffect, useRef, useState } from 'react'
import { TWISTS, promptFor, terms } from '../make'
import type { Project } from '../types'
import { Copy, External } from './Icons'

/** Ideas typed during this visit, so closing a project or changing tabs doesn't lose one. */
const ideas = new Map<string, string>()
const TOOLS = [['Claude', 'https://claude.ai/new'], ['ChatGPT', 'https://chatgpt.com'], ['Gemini', 'https://gemini.google.com']]

/** From "I like this" to "I'm making one": say what you'd change, and get words to paste into an AI tool. No AI runs here. */
export function MakeYourOwn({ p, write }: { p: Project; write: boolean }) {
  const [idea, setIdea] = useState(ideas.get(p.id) ?? '')
  const [state, setState] = useState<'' | 'copied' | 'failed'>('')
  const box = useRef<HTMLTextAreaElement>(null), full = useRef<HTMLPreElement>(null)
  const prompt = promptFor(p, idea)

  // not on touch screens, where the keyboard would cover everything else
  useEffect(() => { if (write && matchMedia('(pointer: fine)').matches) box.current?.focus({ preventScroll: true }) }, [write])

  const change = (s: string) => {
    ideas.set(p.id, s)
    setIdea(s)
    setState('')
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt)
      setState('copied')
    } catch {
      setState('failed')
      const all = full.current!
      ;(all.parentElement as HTMLDetailsElement).open = true
      getSelection()?.selectAllChildren(all)
    }
  }

  return (
    <div className="make">
      <p className="make-lead">Like {p.name}? Make something of your own, even if you’ve never written code. Say what you’d change, and we’ll write the first message for an AI tool that can build it with you.</p>
      <label htmlFor="twist">What would you make?</label>
      <textarea id="twist" ref={box} rows={3} maxLength={600} value={idea} onChange={(e) => change(e.target.value)} placeholder="Like this, but for my grandma’s recipes" />
      {(!idea || TWISTS.includes(idea)) && (
        <div className="chips tight" role="group" aria-label="Or start with one of these">
          {TWISTS.map((t) => <button key={t} className={'chip' + (t === idea ? ' on' : '')} aria-pressed={t === idea} onClick={() => change(t === idea ? '' : t)}>{t}</button>)}
        </div>
      )}
      <button className="btn primary make-copy" onClick={copy}><Copy size={16} /> {state === 'copied' ? 'Copied' : 'Copy the message'}</button>
      <div role="status">
        {state === 'copied' && <p className="make-next">Now open an AI tool, paste the message and send it.</p>}
        {state === 'failed' && <p className="make-next">Your browser wouldn’t let us copy it. The message is selected below, so you can copy it yourself.</p>}
      </div>
      {state && (
        <div className="quick-links">
          {TOOLS.map(([name, url]) => <a key={name} className="btn sm" href={url} target="_blank" rel="noopener noreferrer">{name} <External size={13} /></a>)}
        </div>
      )}
      <details>
        <summary>Read the message</summary>
        <pre ref={full} tabIndex={0}>{prompt}</pre>
      </details>
      <p className="muted small">{terms(p.license)}</p>
    </div>
  )
}
