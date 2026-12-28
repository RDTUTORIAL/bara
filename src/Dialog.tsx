import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icons'

export function Dialog({
  title,
  close,
  side = false,
  children,
}: {
  title: string
  close: () => void
  side?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={'dash-dialog' + (side ? ' side' : '')}
      aria-label={title}
      onClose={() => {
        if (!ref.current?.open) close()
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="dash-sheet">
        <div className="dash-sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-button" aria-label="Tutup" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
