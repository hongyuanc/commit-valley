import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { XIcon } from '@primer/octicons-react'

export function Modal({
  title,
  variant = '',
  children,
  tabs,
  close,
}: {
  title: string
  variant?: string
  tabs?: ReactNode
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
      className={'paper modal ' + variant}
      aria-labelledby="dialog-title"
      onCancel={close}
      onClick={(event) => {
        if (event.target === ref.current) close()
      }}
    >
      <div className="modal-inner">
        <div className="modal-heading">
          <button className="bare close" aria-label="Close" onClick={close}>
            <XIcon size={22} />
          </button>
          <h2 id="dialog-title">{title}</h2>
          {tabs}
        </div>
        {children}
      </div>
    </dialog>
  )
}
