import { useEffect, useRef, useState } from 'react'

/** Moves focus into a dialog when it opens and back to whatever opened it when it closes. */
export function useDialogFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  // read during the first render, before the page behind becomes inert and drops its focus
  const [opener] = useState(() => document.activeElement as HTMLElement | null)
  useEffect(() => {
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true })
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [opener])
  return ref
}
