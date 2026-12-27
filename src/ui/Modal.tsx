import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { XIcon } from '@primer/octicons-react'

export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const trigger = document.activeElement
    const modal = ref.current!
    modal.showModal()
    return () => {
      modal.close()
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="paper modal"
      aria-labelledby="dialog-title"
      onCancel={close}
      onClick={(event) => {
        if (event.target === ref.current) close()
      }}
    >
      <div className="modal-inner">
        <button className="bare close" aria-label="Close" onClick={close}>
          <XIcon size={22} />
        </button>
        <h2 id="dialog-title">{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
